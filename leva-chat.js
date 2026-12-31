(() => {
  "use strict";
  const endpoint = document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/, "") || "";
  const root = document.getElementById("levaChat");
  if (!root || !endpoint) return;
  const $ = id => document.getElementById(id);
  const memoryKey = "leva-universe-memory-v1";
  const historyKey = "leva-universe-history-v1";
  const history = [];
  let busy = false;

  const readHistory = () => {
    try {
      const value = JSON.parse(localStorage.getItem(historyKey) || "[]");
      return Array.isArray(value) ? value.filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").slice(-10) : [];
    } catch { return []; }
  };
  const persistHistory = () => {
    while (history.length > 10 || history.reduce((sum, item) => sum + item.content.length, 0) > 9000) history.shift();
    try { localStorage.setItem(historyKey, JSON.stringify(history)); } catch {}
  };
  const readMemories = () => {
    try {
      const value = JSON.parse(localStorage.getItem(memoryKey) || "[]");
      return Array.isArray(value) ? value.filter(item => item && typeof item.text === "string").slice(0, 200) : [];
    } catch { return []; }
  };
  const writeMemories = items => {
    try { localStorage.setItem(memoryKey, JSON.stringify(items.slice(0, 200))); return true; }
    catch { return false; }
  };
  const addMemory = text => {
    const clean = String(text || "").trim().slice(0, 500);
    if (!clean) return false;
    const items = readMemories();
    const duplicate = items.findIndex(item => item.text.toLocaleLowerCase("ru") === clean.toLocaleLowerCase("ru"));
    const next = { text: clean, updatedAt: Date.now() };
    if (duplicate >= 0) items.splice(duplicate, 1);
    items.unshift(next);
    return writeMemories(items);
  };
  const captureExplicit = message => {
    const match = String(message || "").trim().match(/^(?:л[её]ва[,! ]*)?(?:запомни(?:, пожалуйста)?|сохрани в памяти|не забудь)\s*[,:-]?\s*(.+)$/i);
    return match ? addMemory(match[1]) : false;
  };
  const findRelevant = query => {
    const words = String(query || "").toLocaleLowerCase("ru").match(/[а-яёa-z0-9]{3,}/gi) || [];
    const stop = new Set(["что","как","это","для","мне","меня","тебе","тебя","они","его","есть","был","будет","очень","просто","может","хочу","чтобы","тогда","сейчас","пожалуйста"]);
    const wanted = [...new Set(words.filter(word => !stop.has(word)))];
    return readMemories().map(item => {
      const text = item.text.toLocaleLowerCase("ru");
      const score = wanted.reduce((sum, word) => sum + (text.includes(word) ? (word.length >= 6 ? 3 : 1) : 0), 0);
      return { ...item, score };
    }).filter(item => item.score > 0).sort((a,b) => b.score-a.score || b.updatedAt-a.updatedAt).slice(0,8).map(item => item.text);
  };
  const renderMemories = () => {
    const host = $("levaMemoryList");
    host.replaceChildren();
    const items = readMemories();
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "tora-memory-empty";
      empty.textContent = "Пока здесь нет сохранённых воспоминаний.";
      host.append(empty);
      return;
    }
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "tora-memory-item";
      const text = document.createElement("span");
      text.textContent = item.text;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Забыть";
      remove.addEventListener("click", () => {
        writeMemories(readMemories().filter(memory => memory.text !== item.text));
        renderMemories();
      });
      row.append(text, remove);
      host.append(row);
    }
  };
  const addMessage = (role, text) => {
    const node = document.createElement("div");
    node.className = "tora-message " + (role === "user" ? "guest" : "pet");
    node.textContent = text;
    $("levaChatLog").append(node);
    $("levaChatLog").scrollTop = $("levaChatLog").scrollHeight;
    return node;
  };
  const setStatus = (message, kind = "") => {
    const node = $("levaChatStatus");
    node.textContent = message;
    node.dataset.kind = kind;
  };
  const send = async event => {
    event.preventDefault();
    if (busy) return;
    const field = $("levaChatInput");
    const message = field.value.trim();
    if (!message) return;
    if (message.length > 5000) return;
    field.value = "";
    addMessage("user", message);
    history.push({ role: "user", content: message });
    persistHistory();
    const saved = captureExplicit(message);
    if (saved) {
      $("levaMemoryStatus").textContent = "Воспоминание сохранено на этом устройстве.";
      renderMemories();
    }
    busy = true;
    $("levaChatSend").disabled = true;
    setStatus("Лёва задумался…");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: "leva",
          profile: "shared",
          messages: history,
          memory: findRelevant(message)
        }),
        signal: AbortSignal.timeout(25000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Не удалось получить ответ.");
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Лёва задумался и пока не смог ответить.");
      const reply = data.reply.trim().slice(0, 2400);
      addMessage("assistant", reply);
      history.push({ role: "assistant", content: reply });
      persistHistory();
      setStatus(saved ? "Запомнил! Мур-р-р." : "");
    } catch (error) {
      const detail = error?.name === "TimeoutError" || error?.name === "AbortError"
        ? "сервер не ответил вовремя" : (error?.message || "неизвестная ошибка");
      addMessage("assistant", "Мяу… Пока не получается связаться со мной: " + detail + ". Попробуем ещё раз?");
      setStatus("Соединение временно недоступно.", "error");
    } finally {
      busy = false;
      $("levaChatSend").disabled = false;
      field.focus();
    }
  };

  const savedHistory = readHistory();
  if (savedHistory.length) {
    history.push(...savedHistory);
    $("levaChatLog").replaceChildren();
    for (const item of savedHistory) addMessage(item.role, item.content);
  }
  $("levaHistoryClear").addEventListener("click", () => {
    history.length = 0;
    try { localStorage.removeItem(historyKey); } catch {}
    $("levaChatLog").replaceChildren();
    addMessage("assistant", "Мр-р-р! Привет, мам! Привет, пап! Я тут кое-что нашёл… Оно похоже на дверцу. Интересно, что будет, если попробовать открыть? 🐾");
    setStatus("История переписки очищена на этом устройстве.", "success");
  });
  $("levaMemoryToggle").addEventListener("click", () => {
    const panel = $("levaMemoryPanel");
    const open = panel.hidden;
    panel.hidden = !open;
    $("levaMemoryToggle").setAttribute("aria-expanded", String(open));
    if (open) renderMemories();
  });
  $("levaChatForm").addEventListener("submit", send);
  $("levaChatInput").addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("levaChatForm").requestSubmit();
    }
  });
})();