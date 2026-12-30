(() => {
  "use strict";
  const endpoint = document.querySelector('meta[name="tora-voice-endpoint"]')?.content.trim().replace(/\/$/, "");
  if (!endpoint) return;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function attach(messageNode, reply, context = []) {
    if (!messageNode || !reply) return;
    const controls = document.createElement("div");
    controls.className = "tora-voice-controls";
    controls.style.cssText = "display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "soft tiny";
    button.textContent = "Тора готовит голос…";
    button.disabled = true;
    const status = document.createElement("span");
    status.setAttribute("aria-live", "polite");
    status.style.cssText = "font-size:.78rem;color:#d9c8ee";
    status.textContent = "Текст уже здесь ♡";
    controls.append(button, status);
    messageNode.append(controls);

    try {
      const queued = await fetch(endpoint + "/voice/enqueue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: reply.slice(0, 2400), context: context.slice(-4).map(x => x.content || "").join("\n").slice(0, 2400) }),
        signal: AbortSignal.timeout(10000)
      });
      const job = await queued.json();
      if (!queued.ok || !job.id) throw new Error(job.error || "queue_failed");

      for (let attempt = 0; attempt < 125; attempt++) {
        await sleep(2400);
        const check = await fetch(endpoint + "/voice/status?id=" + encodeURIComponent(job.id), { cache: "no-store", signal: AbortSignal.timeout(10000) });
        const state = await check.json();
        if (state.status === "ready") {
          button.disabled = false;
          button.textContent = "▶ Слушать ответ";
          status.textContent = "Голос готов ♡";
          button.onclick = async () => {
            try {
              const audioResponse = await fetch(endpoint + "/voice/audio?id=" + encodeURIComponent(job.id), { cache: "no-store", signal: AbortSignal.timeout(15000) });
              if (!audioResponse.ok) throw new Error("audio_unavailable");
              const blob = await audioResponse.blob();
              const player = new Audio(URL.createObjectURL(blob));
              player.onended = () => URL.revokeObjectURL(player.src);
              player.onerror = () => URL.revokeObjectURL(player.src);
              await player.play();
            } catch {
              status.textContent = "Не удалось воспроизвести. Попробуй нажать ещё раз.";
            }
          };
          return;
        }
        if (state.status === "failed" || state.status === "expired") throw new Error(state.status);
        status.textContent = "Тора подбирает интонацию и мурлыканье…";
      }
      throw new Error("timeout");
    } catch {
      button.disabled = true;
      button.textContent = "Голос пока недоступен";
      status.textContent = "Текст ответа сохранён — озвучка временно не получилась.";
    }
  }

  window.ToraVoice = { attach };
})();
