# Tora Voice Streaming Architecture — 2026-12-31

## Current verified baseline

- Existing local synthesizer: **C:\ToraVoice\tora_speak_fish.py**.
- Its **make_prompt(text, context)** calls **ask_director()**, validates that director segments reconstruct the original text exactly, and falls back to **fallback_segments()** if direction fails.
- The prompt encodes emotion, intensity, delivery, and connected Russian speech. The function also returns the director's purr flag.
- The current CLI invokes **llama-tts.exe** and then optionally overlays the separate purr recording with FFmpeg.
- The production script and reference voice files must remain unchanged during the experiment.
- Local **llama-server POST /tts** with **stream: true**, **raw_prompt: true**, and **response_format: pcm16** has been tested. A short greeting produced PCM16; the user confirmed the converted WAV sounded good.
- Benchmark: first PCM arrived in 3.858 seconds; the request completed in 12.10 seconds; 102,400 bytes at 44.1 kHz mono PCM16 is approximately 1.16 seconds of audio.
- This is a raw-prompt short-phrase benchmark, not yet a full emotional-director integration benchmark.

## Architecture decision

Use a separate streaming path, leaving the current CLI path intact as fallback.

1. **Director/prompt layer:** call the existing **make_prompt(text, context)** unchanged. Send the entire prompt to one Fish S2 Pro streaming request to preserve connected prosody and segment transitions selected by the director.
2. **Local TTS adapter:** call the already tested local **llama-server /tts** endpoint and read the PCM response incrementally. Do not start a second model instance; use the existing server on port 9931.
3. **Transport:** use a dedicated Durable Object as a per-reply relay. Browser connects as a consumer using a short-lived session credential. The local voice agent connects as a producer using a credential derived server-side from the existing agent secret. Do not expose the agent secret or producer credential to the browser.
4. **Browser audio:** create/resume AudioContext synchronously from the user's send gesture (important for iOS Safari), enqueue ordered PCM16 frames, and schedule them through Web Audio. No manual listen button.
5. **Text/audio presentation:** keep the AI response stream and audio stream tied to the same reply ID. Text can be buffered while the director and TTS run, then revealed progressively against the audio playback clock. Initial implementation should use sentence/word timing estimates and must not claim phoneme-perfect alignment.
6. **Purr:** the current purr overlay is post-generation FFmpeg mixing. A streaming implementation must preserve it with a separate PCM mixing stage, or defer purr to a bounded post-speech tail. Do not silently drop it or alter its sound. Validate this separately.

## Why Durable Objects

Use the Hibernation WebSocket API for the browser-facing connection. Cloudflare recommends it because a Durable Object can hibernate while connected clients remain connected, reducing idle duration charges. Use **ctx.acceptWebSocket()** rather than the standard **ws.accept()** API. Batch small PCM frames to avoid excessive per-message overhead.

References:
- Cloudflare, Use WebSockets: https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- Cloudflare, Durable Object lifecycle: https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/

## Security and reliability constraints

- Keep the existing **TORA_VOICE_AGENT_TOKEN** only in Worker secrets and the local config file; never return it to the browser.
- Use distinct browser-consumer and local-agent-producer credentials, scoped to one random reply ID and short expiry.
- Validate allowed Origin for browser websocket upgrades.
- Bound reply length, stream duration, total PCM bytes, and per-frame size.
- Include ordered sequence numbers, an explicit start/end/error message, and cancellation on browser disconnect.
- Ensure one producer and one consumer per reply; reject duplicate producer sessions.
- Do not persist PCM chunks in D1. D1 remains for queue/metadata only.
- Keep existing voice queue and agent endpoints intact until the streaming path is independently validated.
- Do not deploy the isolated branch or change the live Worker/AI Worker without explicit approval.

## Implementation sequence

1. Build a local adapter that imports the existing synthesizer module without running its CLI entry point, calls **make_prompt()** once, and streams its prompt to **http://127.0.0.1:9931/tts**.
2. Validate complete PCM byte count, duration, and sound against the same phrase and reference voice. Confirm director invocation and fallback behavior.
3. Add a dedicated Durable Object relay and versioned streaming endpoints to the isolated voice-bridge branch.
4. Extend the local agent to publish ordered PCM frames and completion/error events.
5. Add browser playback queue and user-gesture AudioContext initialization; keep the existing manual MP3 path as fallback during testing.
6. Integrate with AI SSE only after isolated audio transport passes. Ensure no overlapping reply, cancellation, or memory regression.
7. Test desktop Chrome and iPhone Safari, including background/foreground transitions and interrupted connections.
8. Deploy only after explicit user approval and a documented rollback plan.

## Current status

- [x] Existing make_prompt() and purr behavior inspected.
- [x] Short raw-prompt streaming audio heard and accepted by user.
- [x] Cloudflare Hibernation WebSocket approach checked against current documentation.
- [ ] Full director-driven streaming benchmark.
- [ ] Local adapter implementation and test.
- [ ] Durable Object relay implementation.
- [ ] Browser/iPhone Safari playback and synchronization.
- [ ] Deployment approval.
