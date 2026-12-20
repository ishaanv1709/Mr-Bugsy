const references = {
  auth: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
  jwt: 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html',
  csrf: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html',
  session: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html',
  ssrf: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html',
  xss: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
  upload: 'https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html',
  prompt: 'https://genai.owasp.org/llm2026/llm012026-prompt-injection/',
  agency: 'https://genai.owasp.org/llm2026/llm032026-excessive-agency/',
  output: 'https://genai.owasp.org/llm2026/llm102026-improper-output-handling/',
  retrieval: 'https://genai.owasp.org/llm2026/llm092026-vector-and-embedding-weaknesses/',
  budget: 'https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/'
};

const scenarios = [
  {ids:['unscoped-record-read','permissive-rls','request-body-mass-assignment','retrieval-scope-unverified'],path:'A request or retrieval operation may reach another customer’s record if ownership is not enforced at the data boundary.',precondition:'The route handles customer-owned data and an identity can influence the object or query.',verify:'Trace owner checks in source and use two owner-authorized disposable staging accounts to check each read and write surface.',reference:references.auth},
  {ids:['unverified-jwt-decode','jwt-expiry-bypass','jwt-none-algorithm'],path:'An authentication decision may rely on claims whose signature, issuer, audience, or lifetime is not adequately checked.',precondition:'The token is used to grant access.',verify:'Inspect the verifier configuration and its unit tests for signature, algorithm, issuer, audience, expiration, and revocation. Do not submit forged tokens to a live site.',reference:references.jwt},
  {ids:['csrf-disabled'],path:'A cookie-authenticated state change may accept a cross-site request if origin or CSRF checks are absent.',precondition:'The route changes state using ambient browser credentials.',verify:'Inspect route middleware and require a safe staging test with a disposable account if behavior must be confirmed.',reference:references.csrf},
  {ids:['insecure-session-cookie-source','token-in-browser-storage','session-cookie-no-secure','session-cookie-no-httponly'],path:'Session material may be exposed to scripts or sent in a weaker context.',precondition:'The value authenticates a user and the affected browser context is reachable.',verify:'Inspect cookie or token purpose and configuration; verify attributes in a normal authorized session.',reference:references.session},
  {ids:['user-controlled-fetch','ai-network-sink'],path:'Untrusted or model-chosen input may steer a server-side request to a destination outside the product’s intent.',precondition:'The value reaches a network sink after validation.',verify:'Trace the complete URL and redirect handling in source; confirm an allowlist, DNS checks, scheme restriction, and response limits without making target requests.',reference:references.ssrf},
  {ids:['user-controlled-file-path'],path:'A user-controlled name may select a file outside the intended storage scope.',precondition:'The resolved path is used for a filesystem operation.',verify:'Trace canonicalization and authorization after resolution; inspect tests for storage-root containment.',reference:references.auth},
  {ids:['raw-html','ai-output-sink'],path:'Untrusted text may be interpreted as HTML or executable content.',precondition:'The value reaches the sink without context-appropriate handling.',verify:'Trace the value into its rendering or execution sink and confirm a safe text API or maintained sanitizer in code.',reference:references.xss},
  {ids:['ai-untrusted-system-context'],path:'User or retrieved content may be promoted into a higher-priority model instruction.',precondition:'The nearby values are actually combined in the model request.',verify:'Trace message construction and keep untrusted material in data roles; review tests for instruction/data separation without sending adversarial prompts.',reference:references.prompt},
  {ids:['ai-tool-authority-gap','model-tool-dispatch','ai-tool-schema-unverified','agent-approval-unverified'],path:'Model-selected actions may inherit authority broader than the initiating user intended.',precondition:'A tool can perform a consequential action and the model request reaches dispatch.',verify:'Review typed tool schemas, per-user authorization, destination limits, and specific approval gates in source and tests.',reference:references.agency},
  {ids:['model-exec','model-unsafe-execution-flag','unsafe-evaluation','shell-execution'],path:'Dynamic execution may turn model or user-controlled text into code or a command.',precondition:'Untrusted text reaches the interpreter or shell.',verify:'Trace data provenance and sandbox boundaries; prefer fixed operations and inspect unit tests for rejection of unsupported actions.',reference:references.output},
  {ids:['ai-budget-unverified'],path:'A user may consume excessive inference resources or costs if limits are missing.',precondition:'The AI endpoint is available to users.',verify:'Inspect per-user and per-tenant request, token, concurrency, timeout, and spend controls; use only owner-approved bounded staging checks.',reference:references.budget},
  {ids:['webhook-signature-unverified','webhook-replay-unverified'],path:'A payment event may be accepted without provider authenticity or one-time processing.',precondition:'The webhook changes entitlement or billing state.',verify:'Inspect signature verification, event-ID deduplication, transaction boundaries, and owner-controlled tests using provider fixtures.',reference:references.auth},
  {ids:['upload-limit-unverified'],path:'Unbounded or unvalidated uploads may exhaust resources or deliver unsafe file content.',precondition:'Users can upload files.',verify:'Inspect size, count, type, signature, storage, and download policies; use fixture files in local tests.',reference:references.upload}
];

export function explainAttackPaths(findings = []) {
  return findings.map(finding => {
    const scenario = scenarios.find(item => item.ids.includes(finding.id));
    return {
      findingId: finding.id,
      evidence: finding.evidence,
      sourceFact: finding.confidence === 'observed pattern' || finding.confidence === 'observed response' ? 'The stated source pattern or response configuration was observed.' : 'A source hypothesis or missing-evidence signal was recorded.',
      possibility: scenario?.path || 'This signal may expose a security boundary; actual impact depends on the surrounding code and deployment.',
      precondition: scenario?.precondition || 'The signaled code or configuration must be reachable and relevant to sensitive data or behavior.',
      blueTeamAction: finding.action,
      safeVerification: scenario?.verify || 'Trace the relevant code path and verify the intended control with owner-approved fixtures or staging accounts.',
      reference: scenario?.reference || 'https://owasp.org/Top10/',
      exploitability: 'not tested',
      attackerActivity: 'none'
    };
  });
}
