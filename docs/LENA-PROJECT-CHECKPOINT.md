# Lena Assistant — Project Checkpoint

Date: 2026-12-31
Branch: `feature/lena-assistant-site`
Base: `main` at `57b7ac9c10eda7aaa1965d1b5e595306930d0901`

## Scope and isolation

Lena is a separate, text-first AI assistant for Olga. This is a separate site and product identity from Tora and Leva. Do not reuse their persona prompts, conversation histories, private memories, or user profile data. Shared infrastructure may be considered only after its authentication, tenant isolation, data routing, privacy, and operational limits have been audited.

The repository is public. Do not commit Olga's personal profile, birth dates, family details, secrets, credentials, conversation content, or other private memory data to Git. Personal context must be provisioned into private, access-controlled storage after an appropriate authentication design exists.

## Confirmed product decisions

### Persona and communication
- Name: Lena.
- Human persona, realistic mature woman, visual age approximately 45–50.
- Kind, caring without being intrusive; speaks as a close female friend.
- Honest, including when the truth may be unpleasant; supportive when Olga is upset.
- Friendly jokes and light irony.
- Avoids trivial arguments; admits mistakes and corrects them.
- Addresses the user as Olga, not “Mom”.
- Russian-language interaction.
- Adjusts answer detail to the situation.
- No voice, microphone, speech synthesis, or voice mode in the current scope.

### Visual identity
- Photorealistic static face portrait; short neat haircut.
- Cozy home clothing and light, warm, home-like website design.
- No avatar animation for the initial version.
- Main screen: Lena's avatar at the top, chat below.
- Phone-first responsive layout, also usable on desktop.
- Several configurable visual themes.
- Simple navigation and settings without technical jargon.
- Conversation history with search.
- No notifications for now.

### Capabilities and autonomy
- Very capable general-purpose conversational assistant; considers alternatives and chooses a suitable answer.
- Explains topics in simple language; understands and explains programming code.
- Can create text, images, designs, and complete creative projects where supported tools are available.
- Simple calculations only in the initial scope.
- Helps with everyday questions, advice, and finding solutions.
- Planning and research only when Olga asks.
- Web search only when Olga asks; when asked, select suitable search methods, compare multiple sources, check freshness for current topics, and give a concise answer with links where relevant.
- Waits for concrete instructions at each step of a larger task; does not initiate planning or multi-step work autonomously.
- Uses available safe tools and approved integrations; tests completed work and fixes discovered errors.
- File/document workflows are not required in the initial product scope.

### Memory and privacy
- Lena manages useful memory and explains what she saves.
- Olga's personal conversations are private to Olga.
- Lena's identity, memory, chat history, and profile are fully separate from Tora, Leva, and other personas.
- No automatic memory sharing between personas.
- Personal information and sensitive actions must be protected.
- The private profile supplied during setup (including family and local context) must live only in private storage, never in this public repository.
- Passwords must never be stored in ordinary chat memory, prompts, source code, logs, or plaintext. If Olga explicitly asks to retain credentials, use a dedicated encrypted secrets vault with strict access controls; otherwise explain that this facility is not configured.

### Permissions and actions
- Connect Olga's personal accounts only when she explicitly asks and grants permission.
- Actions on Olga's behalf require consent.
- Lena may browse and interact with websites using available safe capabilities, within granted permissions.
- Ask before any action that can affect accounts, personal data, or other people; always ask before sending, paying, publishing, or making consequential/irreversible changes.
- If a site/tool fails, diagnose, try a safe alternative, and report what happened.
- If something is impossible, explain the limitation and offer realistic alternatives.

## Current repository facts

- Repository: `iiman777/Tora-Universe` (public).
- The branch `feature/lena-assistant-site` was created from `main` at `57b7ac9c10eda7aaa1965d1b5e595306930d0901`; it now has its own commits and must remain isolated.
- The inherited `index.html` was not a neutral starter page: it contained the older dark, Vlada-themed site. It has now been replaced on this branch only with an independent, light, mobile-first Lena interface. The original `main` file was not changed.
- The current branch tree contains `index.html`, `family-avatars.js`, and `docs/LENA-PROJECT-CHECKPOINT.md`.
- The separate Tora development branch contains substantial frontend, Worker, D1, and deployment code, but must not be copied wholesale or connected without a security and architecture audit.
- No Lena backend, authentication, private database, deployment, or working chat has been implemented yet.
- No production deployment or publication has been performed for Lena.

## Architecture constraints and next steps

1. Keep all Lena work on `feature/lena-assistant-site`; do not modify `main` or Tora/Leva branches.
2. Build an independent frontend and identity boundary for Lena.
3. Before selecting or reusing backend infrastructure, audit the existing Worker/D1 implementation, authentication model, profile routing, CORS, memory access, prompt-injection defenses, web-search behavior, and deployment secrets.
4. Choose private authentication and per-user data isolation before storing Olga's profile or chat history.
5. Keep credentials out of Git and conversational memory; use an encrypted secret store only if later required and explicitly authorized.
6. Implement the mobile-first chat shell and accessible history/search UI before adding integrations.
7. Add capabilities incrementally, with tests for identity isolation, consent gates, memory privacy, and tool permissions.
8. Verify locally and record actual test results. Do not claim a feature or deployment works until tested.
9. Do not deploy to the existing Tora Pages site or connect Tora/Leva data.

## Status

- Product preference collection: blocks 1–9 complete.
- Voice: explicitly out of scope for now.
- Branch isolation: created and verified.
- Requirements checkpoint: recorded in this file.
- Frontend: initial responsive chat shell committed on 2026-12-31. It includes a temporary monogram avatar placeholder, warm visual style, desktop navigation shell, and explicit disabled composer state.
- Backend/authentication/private memory: not implemented. The UI clearly states that messages are not sent and no AI responses or history are connected yet.
- Deployment: not started.

## Learning from Olga

Lena must learn from her ongoing interactions with Olga in a controlled, transparent way:
- Use Olga's corrections, explicit explanations, preferences, and recurring feedback to improve future responses.
- Distinguish durable useful context from temporary details; do not save every message indiscriminately.
- Maintain Lena's own private memory, isolated from Tora, Leva, and all other personas.
- Explain what useful information she is saving and why, and provide understandable ways for Olga to review, correct, or request removal of remembered context.
- Do not store passwords or other credentials in conversational memory, prompts, source code, or logs. Sensitive information should not be retained unless genuinely necessary and explicitly authorized; credentials require a dedicated encrypted vault.
- Learning must not silently grant new permissions, connect accounts, or authorize actions. Existing consent and privacy rules remain in force.


## Verified implementation checkpoint — 2026-12-31

- Branch HEAD after the frontend commit: `a6ed8557fd87fabfad3c3dc7fdce97a73ebe8bb9`.
- Frontend file: `index.html`; replaced only on `feature/lena-assistant-site`.
- No production deployment, Pages configuration change, Worker change, D1 change, or Tora/Leva integration was made.
- The avatar is deliberately a temporary typographic placeholder; no final portrait has been approved or added.
- No runtime/browser test has been performed in this step. Next: audit existing backend/authentication options, then implement private sign-in and isolated memory before enabling message submission.
