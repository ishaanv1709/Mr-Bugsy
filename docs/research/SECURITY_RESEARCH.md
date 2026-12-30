# Defensive security research and review boundaries

This catalog informs the MCP's read-only source and public-page review. It describes plausible failure paths and blue-team controls. It contains no payloads, attack runs, or claims that a specific app is exploitable.

## Web and API boundaries

| Surface | Plausible failure path | Defensive control and safe evidence | Reference |
| --- | --- | --- | --- |
| Customer records | An object ID is resolved without checking the current tenant or role. | Enforce ownership on every read and write at the data boundary; inspect route and query code; use only owner-authorized disposable staging accounts for behavioral proof. | [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) |
| JWT and sessions | Claims are trusted without signature, issuer, audience, expiry, or revocation checks. | Pin algorithms server-side, verify required claims and session state; inspect verifier configuration and unit tests. | [OWASP REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) |
| Browser state change | Cookie-backed mutation lacks CSRF or origin validation. | Use server-validated tokens or strict origin checks; inspect middleware and route scope. | [OWASP CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |
| Session storage | Session material is script-readable or sent without Secure. | Use appropriate Secure, HttpOnly, and SameSite attributes; confirm purpose before judging token storage. | [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) |
| Server fetch | User or model text selects a server-side URL, including a redirect target. | Restrict scheme, host, DNS resolution, redirects, and response size; inspect all path transitions without making target requests. | [OWASP SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) |
| Rendering | Untrusted or model text enters an HTML or code-interpreting sink. | Use text sinks or maintained context-appropriate sanitization; trace exact data flow. | [OWASP XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) |
| Uploads | User files consume unbounded resources or are served with unsafe interpretation. | Limit size/count, validate content and storage, and inspect serving policy. | [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) |

## AI and agent boundaries

| Surface | Plausible failure path | Defensive control and safe evidence | Reference |
| --- | --- | --- | --- |
| Prompt construction | User, document, webpage, or tool text is promoted into system instructions. | Keep untrusted material in data roles and separate it from authority; trace message construction. | [OWASP LLM01](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) |
| Agent tools | A model selects an action using authority broader than the initiating user intended. | Validate tool names and arguments, authorize each action for that user, constrain destinations, and require specific approval for consequential actions. | [OWASP LLM03](https://genai.owasp.org/llm2026/llm032026-excessive-agency/) |
| Agent identity | Delegation passes overly broad credentials or context. | Scope delegated identity and permissions to the task and user; inspect credential flow. | [OWASP ASI03](https://genai.owasp.org/agentic-applications-2026/asi03-identity-and-privilege-abuse/) |
| Model output | AI content reaches HTML, a URL, tool dispatch, or an interpreter without validation. | Use typed outputs and fixed operation maps; trace each sink. | [OWASP LLM10](https://genai.owasp.org/llm2026/llm102026-improper-output-handling/) |
| Retrieval | Similarity search or a shared index sees cross-tenant material before scoping. | Enforce tenant filtering before retrieval and recheck source ownership before model context assembly. | [OWASP LLM09](https://genai.owasp.org/llm2026/llm092026-vector-and-embedding-weaknesses/) |
| Persistent memory | Untrusted stored content steers later sessions. | Partition memory by tenant and user, track provenance, and review writes and reads. | [OWASP ASI06](https://genai.owasp.org/agentic-applications-2026/asi06-memory-context-poisoning/) |
| Cost and availability | Requests, tokens, tool loops, or retries grow without bounds. | Enforce per-user and tenant budgets, concurrency, timeout, and action limits outside the model. | [OWASP LLM06](https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/) |

## Evidence rules

The MCP reports an exact source pattern or HTTP response property as observed only when it sees that fact. Nearby code patterns and absent signals are hypotheses or missing evidence. None of these facts alone proves exploitability. A public website cannot reveal private tenant controls, internal prompt construction, or agent permissions. The MCP performs no jailbreak prompts, adversarial inputs, exploit attempts, or live attacks.
