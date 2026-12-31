# Tora voice streaming checkpoint — 2026-12-31

## Safety boundary
- All work remains on `feature/tora-streaming-voice`.
- Do not deploy Pages, `tora-universe-ai`, or `tora-voice-bridge` as part of this checkpoint.
- Preserve the approved Fish Audio S2 Pro voice reference, `make_prompt()`, emotion director, memory, and existing production configuration.

## Confirmed local experiment
- The installed `llama-server.exe` exposes a working `POST /tts` endpoint for Fish Audio S2 Pro.
- A request with `stream: true`, `raw_prompt: true`, the approved speaker reference and transcript returned PCM16 at 44.1 kHz.
- The captured stream was 380,928 bytes (about 4.32 seconds of mono PCM), converted successfully to WAV with FFmpeg.
- User listened and confirmed that the voice sounds good.
- First PCM data arrived after 12.734 seconds; total generation was 24.24 seconds. Streaming works technically, but the latency is not yet acceptable for live dialogue.
- Do not interpret PowerShell read count as network packet count.

## Root cause of website behavior
- `index.html` currently consumes the AI Worker's SSE `token` events and renders text incrementally.
- `tora-voice.js` still implements the legacy full-answer workflow: enqueue the complete reply, poll status, wait for a completed MP3, then expose a manual “Слушать ответ” button.
- `sendToraMessage()` does not invoke that legacy attachment. Thus the current streaming text path and the legacy voice path are not connected; automatic playback and text/audio synchronization are absent by design in this branch.
- `voice-bridge/src/index.js` stores one complete MP3 blob per job. `voice-bridge/agent/tora_voice_agent.py` invokes the full `tora_speak_fish.py` process and uploads only after synthesis and MP3 conversion. It is not a streaming transport.

## Changes in this checkpoint
- `worker/src/index.js`: flushes a final provider SSE data line when the upstream closes without a trailing newline. This avoids silently losing the final token in that edge case.
- Commit: `8dbfe75385ad22d7418dda51b1f1b1ee320ce43a`.

## Next implementation stages
1. Measure short-phrase TTS latency using the already-running local llama-server; compare “Владочка, привет.” against the 4.3-second baseline.
2. Keep the approved `make_prompt()` path and emotion direction intact while exposing a local streaming TTS adapter that calls llama-server `/tts`.
3. Add a bounded, authenticated chunk transport to the voice bridge; stream PCM16 chunks from the local agent to the browser instead of storing one final MP3 in D1.
4. In the browser, create/resume AudioContext synchronously inside the send gesture (iOS Safari requirement), enqueue PCM chunks in order, and align sentence-level text highlighting with audio playback.
5. Add cancellation, timeouts, backpressure, per-session authorization, and cleanup. Avoid unbounded D1 polling or excessive API calls.
6. Run local syntax/unit/integration tests on the isolated branch. Only after user-visible validation discuss deployment.

## Not yet done / not verified
- No automatic voice playback is implemented yet.
- No sentence-level synchronization is implemented yet.
- No mobile Safari validation has been performed.
- No Worker or Pages deployment has been performed.
- No test suite has been run for this checkpoint.


## Short-phrase benchmark — user confirmed audio quality
- Test phrase: `Владочка, привет.`
- Fish S2 Pro server returned HTTP 200 and streamed 102,400 bytes of PCM16.
- First PCM bytes arrived after 3.858 seconds; full request completed in 12.10 seconds.
- User converted the PCM to WAV and confirmed the short phrase sounds good.
- Compared with the earlier longer prompt's 12.734-second first-audio latency, this short request reduced time-to-first-audio by about 70%.
- The 102,400-byte result is approximately 1.16 seconds of mono PCM at 44.1 kHz, consistent with a short greeting; no audio truncation was reported by the user.
- This remains a raw-prompt benchmark, not yet a full `make_prompt()` / emotion-director integration benchmark.
