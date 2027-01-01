const apiUrl = import.meta.env.VITE_LENA_API_URL;
const chat = document.querySelector(".chat");
const composer = document.querySelector(".composer");
const input = composer?.querySelector("input");
const send = composer?.querySelector("button");
let conversationId = null;
let pending = false;

function el(tag, attrs = {}, text = "") {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "className") node.className = value;
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value);
  }
  if (text) node.textContent = text;
  return node;
}

function setComposerEnabled(enabled) {
  if (input) input.disabled = !enabled;
  if (send) send.disabled = !enabled;
}

function showConnectionError(error = "Не удалось подключиться к Лене.") {
  chat.replaceChildren();
  conversationId = null;
  const panel = el("section", { className: "auth-panel" });
  panel.append(el("h2", {}, "Лена временно не отвечает"));
  panel.append(el("p", { className: "auth-feedback", role: "status", "aria-live": "polite" }, error));
  panel.append(el("button", { type: "button", className: "send", onclick: () => location.reload() }, "Повторить подключение"));
  chat.append(panel);
  setComposerEnabled(false);
  if (input) input.placeholder = "Сначала восстанови соединение с Леной";
}

async function api(path, options = {}) {
  const response = await fetch(new URL(path, apiUrl), {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ошибка сервера");
  return data;
}

function appendMessage(role, content) {
  const bubble = el("div", { className: "message " + (role === "user" ? "user" : "lena") });
  bubble.append(el("small", {}, role === "user" ? "Ольга" : "Лена"));
  bubble.append(document.createTextNode(content));
  chat.append(bubble);
  bubble.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

async function newConversation() {
  const result = await api("/api/conversations", {
    method: "POST",
    body: JSON.stringify({ title: "Новый разговор" })
  });
  conversationId = result.id;
}

async function showMemories() {
  chat.replaceChildren();
  const back = el("button", { type: "button", className: "auth-secondary", onclick: boot }, "← К разговору");
  const heading = el("h2", {}, "Что Лена запомнила");
  const intro = el("p", { className: "memory-intro" }, "Здесь можно посмотреть личные воспоминания, добавить полезное или удалить ненужное. Эти записи видны всем, кто откроет общую ссылку.");
  const form = el("form", { className: "memory-form" });
  const field = el("textarea", { placeholder: "Например: предпочитаю короткие и понятные объяснения", rows: "3", required: "true" });
  const save = el("button", { type: "submit", className: "send" }, "Сохранить воспоминание");
  form.append(field, save);
  const list = el("div", { className: "memory-list" });
  const status = el("p", { className: "auth-feedback", role: "status" });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = field.value.trim();
    if (!content) return;
    save.disabled = true;
    try {
      await api("/api/memories", {
        method: "POST",
        body: JSON.stringify({ content, category: "preference" })
      });
      field.value = "";
      status.textContent = "Сохранено в общей памяти Лены.";
      await renderList();
    } catch (e) {
      status.textContent = e.message;
    } finally {
      save.disabled = false;
    }
  });

  async function renderList() {
    list.replaceChildren();
    const result = await api("/api/memories");
    if (!result.memories?.length) {
      list.append(el("p", { className: "memory-empty" }, "Пока нет сохранённых воспоминаний."));
      return;
    }
    for (const memory of result.memories) {
      const item = el("article", { className: "memory-item" });
      item.append(el("p", {}, memory.content));
      const remove = el("button", {
        type: "button",
        className: "auth-secondary",
        onclick: async () => {
          remove.disabled = true;
          try {
            await api("/api/memories/" + memory.id, { method: "DELETE" });
            await renderList();
          } catch (e) {
            status.textContent = e.message;
            remove.disabled = false;
          }
        }
      }, "Удалить");
      item.append(remove);
      list.append(item);
    }
  }

  chat.append(back, heading, intro, form, status, list);
  try {
    await renderList();
  } catch (e) {
    status.textContent = e.message;
  }
}

async function boot() {

  chat.replaceChildren();
  const bar = el("div", { className: "chat-toolbar" });
  const fresh = el("button", {
    type: "button",
    className: "auth-secondary",
    onclick: async () => {
      try {
        await newConversation();
        chat.replaceChildren(bar);
        appendMessage("assistant", "Я рядом, Ольга. О чём поговорим?");
      } catch (e) {
        appendMessage("assistant", e.message);
      }
    }
  }, "Новый разговор");
  const memories = el("button", { type: "button", className: "auth-secondary", onclick: showMemories }, "Память");
  bar.append(fresh, memories);
  chat.append(bar);

  const list = await api("/api/conversations");
  const latest = list.conversations?.[0];
  if (latest) {
    conversationId = latest.id;
    const history = await api("/api/conversations/" + latest.id + "/messages");
    for (const item of history.messages || []) appendMessage(item.role, item.content);
    if (!history.messages?.length) appendMessage("assistant", "Я рядом, Ольга. О чём поговорим?");
  } else {
    await newConversation();
    appendMessage("assistant", "Я рядом, Ольга. Я буду внимательно тебя слушать и учиться на твоих поправках. Важные воспоминания можно будет сохранять и редактировать отдельно.");
  }
  setComposerEnabled(true);
  if (input) input.placeholder = "Написать Лене…";
}

composer?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input?.value.trim();
  if (!message || pending || !conversationId) return;
  pending = true;
  input.value = "";
  setComposerEnabled(false);
  appendMessage("user", message);
  const wait = el("div", { className: "message lena" }, "Лена думает…");
  chat.append(wait);
  try {
    const result = await api("/api/chat", {
      method: "POST",
      body: JSON.stringify({ conversationId, message })
    });
    wait.remove();
    appendMessage("assistant", result.answer);
  } catch (e) {
    wait.remove();
    appendMessage("assistant", e.message || "Не удалось отправить сообщение.");
  } finally {
    pending = false;
    setComposerEnabled(true);
    input?.focus();
  }
});

// Public shared Lena workspace: no invitation, account, or browser session is required.
if (!apiUrl) {
  showConnectionError("Адрес сервера Лены не настроен. Попробуй позже.");
} else {
  try { await boot(); }
  catch (error) { showConnectionError(error?.message || "Не удалось загрузить разговоры."); }
}
