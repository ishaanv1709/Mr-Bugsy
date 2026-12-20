export const frameworks=[
  {id:'WEB2025',name:'OWASP Top 10 Web 2025',url:'https://top10.owasp.org/2025/0x00_2025-Introduction/',categories:[
    ['A01:2025','Broken Access Control','Verify object, tenant, and role authorization on every read and write.'],
    ['A02:2025','Security Misconfiguration','Review deployment, headers, CORS, defaults, and exposed debug features.'],
    ['A03:2025','Software Supply Chain Failures','Review dependency, build, provenance, and update controls.'],
    ['A04:2025','Cryptographic Failures','Verify transport, secret storage, password hashing, and key rotation.'],
    ['A05:2025','Injection','Trace untrusted data into SQL, commands, templates, and interpreters.'],
    ['A06:2025','Insecure Design','Review trust boundaries, abuse cases, and risky business workflows.'],
    ['A07:2025','Authentication Failures','Check signup, login, reset, MFA, and session lifecycle.'],
    ['A08:2025','Software or Data Integrity Failures','Verify webhook signatures, updates, and untrusted deserialization.'],
    ['A09:2025','Security Logging and Alerting Failures','Confirm security events are recorded and actionable alerts exist.'],
    ['A10:2025','Mishandling of Exceptional Conditions','Check fail-closed behavior, error disclosure, and partial failure recovery.']
  ]},
  {id:'API2023',name:'OWASP API Security Top 10 2023',url:'https://api-security.owasp.org/editions/2023/en/0x11-t10/',categories:[
    ['API1:2023','Broken Object Level Authorization','Use two accounts to verify object ownership on ID-based endpoints.'],
    ['API2:2023','Broken Authentication','Review token validation, expiry, reset, and session revocation.'],
    ['API3:2023','Broken Object Property Level Authorization','Verify read and write field allowlists for each role.'],
    ['API4:2023','Unrestricted Resource Consumption','Check per-user quotas, pagination, payload limits, and AI spend caps.'],
    ['API5:2023','Broken Function Level Authorization','Verify admin and privileged functions reject ordinary users.'],
    ['API6:2023','Unrestricted Access to Sensitive Business Flows','Review abuse controls for signup, invites, billing, and generation.'],
    ['API7:2023','Server Side Request Forgery','Validate destinations and redirects for user-supplied URLs.'],
    ['API8:2023','Security Misconfiguration','Review production API configuration, CORS, and debug endpoints.'],
    ['API9:2023','Improper Inventory Management','Inventory public, deprecated, and shadow API versions.'],
    ['API10:2023','Unsafe Consumption of APIs','Validate third-party responses, redirects, timeouts, and signatures.']
  ]},
  {id:'LLM2026',name:'OWASP GenAI LLM Top 10 2026',url:'https://genai.owasp.org/top-10-for-llm-applications-2026/',categories:[
    ['LLM01:2026','Prompt Injection','Separate untrusted content from instructions and constrain downstream actions.'],
    ['LLM02:2026','Sensitive Information Disclosure','Verify prompts, logs, and responses never cross user or tenant boundaries.'],
    ['LLM03:2026','Excessive Agency','Limit tool authority and require approval for consequential actions.'],
    ['LLM04:2026','Supply Chain','Review model, prompt, plugin, dataset, and tool provenance.'],
    ['LLM05:2026','Data and Model Poisoning','Control ingestion provenance, review, rollback, and retraining inputs.'],
    ['LLM06:2026','Unbounded Consumption','Enforce model token, rate, cost, concurrency, and timeout budgets.'],
    ['LLM07:2026','Misinformation','Show uncertainty, verify high-impact outputs, and give a correction path.'],
    ['LLM08:2026','Hidden Context Exposure','Keep system instructions, secrets, and private context outside user-visible output.'],
    ['LLM09:2026','Vector and Embedding Weaknesses','Apply tenant filters and source provenance to retrieval.'],
    ['LLM10:2026','Improper Output Handling','Validate model output before rendering, storing, executing, or calling tools.']
  ]},
  {id:'AGENT2026',name:'OWASP Agentic Applications Top 10 2026',url:'https://genai.owasp.org/top-10-for-agentic-applications-2026/',categories:[
    ['ASI01','Agent Goal Hijack','Keep external content from changing the agent goal or approval policy.'],
    ['ASI02','Tool Misuse and Exploitation','Constrain tool arguments, destinations, scope, and side effects.'],
    ['ASI03','Identity and Privilege Abuse','Bind each agent action to the initiating user and least privilege.'],
    ['ASI04','Agentic Supply Chain Vulnerabilities','Pin and review tools, MCP servers, prompts, and dependencies.'],
    ['ASI05','Unexpected Code Execution (RCE)','Avoid unsandboxed code and command execution from model output.'],
    ['ASI06','Memory and Context Poisoning','Partition and verify persistent memory and retrieved context.'],
    ['ASI07','Insecure Inter-Agent Communication','Authenticate and validate messages between agents.'],
    ['ASI08','Cascading Failures','Bound retries, propagation, and multi-step failure blast radius.'],
    ['ASI09','Human-Agent Trust Exploitation','Make approvals specific, truthful, and resistant to persuasive output.'],
    ['ASI10','Rogue Agents','Monitor behavior drift and provide revocation and containment.']
  ]}
];

export const asvs={version:'5.0.0',url:'https://asvs.owasp.org/downloads/',chapters:[
  'Encoding and Sanitization','Validation and Business Logic','Web Frontend Security','API and Web Service','File Handling','Authentication','Session Management','Authorization','Self Contained Tokens','OAuth and OIDC','Cryptography','Secure Communication','Configuration','Data Protection','Secure Coding and Architecture','Security Logging and Error Handling','WebRTC'
]};
