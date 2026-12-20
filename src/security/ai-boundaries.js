const AI_CALL = /(?:chat\.completions\.create|responses\.create|messages\.create|generateText|streamText|model\.generate|invoke\s*\()/i;
const INPUT = /(?:req(?:uest)?\.(?:body|query|params)|user(?:Input|Message|Prompt)|uploaded|document(?:Text|Content)?|retrieved|searchResults|toolResult|webpage|scraped)/i;
const SYSTEM = /(?:role\s*:\s*['"`]system['"`]|system\s*:|systemPrompt|systemMessage)/i;
const TOOLS = /(?:tool_calls|function_call|executeTool|callTool|\.execute\s*\()/i;
const TOOL_EXEC = /(?:executeTool|callTool|\.execute\s*\()/i;
const AUTHORITY = /(?:authorize|permission|allowedTools|allowlist|userId|tenantId|organizationId|approval|confirmAction)/i;
const OUTPUT = /(?:dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\s*\(|new Function\s*\(|\bexec\s*\()/i;
const PROTECTION = /(?:sanitize|DOMPurify|escapeHtml|allowlist|validate|safeParse|z\.object|jsonSchema)/i;

export function reviewAiBoundaries(files = []) {
  const observations = [];
  const paths = [];
  for (const file of files) {
    const source = file.content || '';
    if (AI_CALL.test(source) || TOOLS.test(source)) paths.push(file.path);
    const lines = source.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const window = lines.slice(Math.max(0, i - 2), Math.min(lines.length, i + 3)).join('\n');
      const line = lines[i];
      if (SYSTEM.test(line) && INPUT.test(window)) observations.push({
        id: 'ai-untrusted-system-context', title: 'Untrusted content may enter a system instruction', severity: 'high', confidence: 'source hypothesis',
        evidence: { location: `${file.path}:${i + 1}`, kind: 'nearby source lines', signal: 'system role and untrusted input appear within five lines' },
        owasp: ['LLM01:2026', 'ASI01'], action: 'Trace the value into the model request. Keep user and retrieved content in data roles; do not interpolate it into system or developer instructions.'
      });
      if (TOOL_EXEC.test(line) && INPUT.test(window) && !AUTHORITY.test(window)) observations.push({
        id: 'ai-tool-authority-gap', title: 'Model or user input may reach a tool without a nearby authority check', severity: 'high', confidence: 'source hypothesis',
        evidence: { location: `${file.path}:${i + 1}`, kind: 'nearby source lines', signal: 'tool call and untrusted input are near; no nearby authorization signal' },
        owasp: ['LLM03:2026', 'ASI02', 'ASI03'], action: 'Trace the entire call path. Validate the tool and arguments, bind them to the initiating user, and require specific approval for consequential actions.'
      });
      if (OUTPUT.test(line) && /(?:model|completion|response|aiOutput|generated)/i.test(window) && !PROTECTION.test(window)) observations.push({
        id: 'ai-output-sink', title: 'Model output may reach a rendering or execution sink', severity: 'high', confidence: 'source hypothesis',
        evidence: { location: `${file.path}:${i + 1}`, kind: 'nearby source lines', signal: 'model response and HTML or execution sink are near; no nearby validation signal' },
        owasp: ['LLM10:2026', 'ASI05'], action: 'Trace the value and use text rendering or a strict schema and allowlist before any HTML, code, shell, or tool sink.'
      });
    }
  }
  const deduped = [...new Map(observations.map(item => [`${item.id}:${item.evidence.location}`, item])).values()];
  return {
    status: !files.length ? 'source unavailable' : paths.length ? 'reviewed source signals; behavior unverified' : 'AI call path not found in sampled source',
    aiPaths: paths.slice(0, 30), observations: deduped.slice(0, 100),
    questions: [
      'Can user, document, webpage, or tool text change higher-priority instructions?',
      'Can a model request a tool or destination outside the user’s permissions?',
      'Can a model response render HTML, execute code, reveal hidden context, or retrieve another tenant’s data?',
      'Are limits and approval enforced outside the model, even when its instructions are ignored?'
    ],
    limitation: 'Static proximity is a lead, not proof of a jailbreak or exploit. No prompts are sent and no AI behavior is exercised.'
  };
}
