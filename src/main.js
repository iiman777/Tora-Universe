import { createAuthClient } from "@neon/auth";

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const apiUrl = import.meta.env.VITE_LENA_API_URL;
const chat = document.querySelector(".chat");
const composer = document.querySelector(".composer");
const input = composer?.querySelector("input");
const send = composer?.querySelector("button");
let authClient = null;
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
function showAuth(error = "") {
  chat.replaceChildren();
  const panel = el("section", { className: "auth-panel" });
  panel.append(el("h2", {}, "Вход в личное пространство"));
  panel.append(el("p", {}, "Твои разговоры и воспоминания будут доступны только после входа."));
  const email = el("input", { type: "email", autocomplete: "email", placeholder: "Электронная почта", required: "true" });
  const password = el("input", { type: "password", autocomplete: "current-password", placeholder: "Пароль", required: "true", minlength: "8" });
  const name = el("input", { type: "text", autocomplete: "name", placeholder: "Имя для регистрации (необязательно)" });
  const feedback = el("p", { className: "auth-feedback", role: "status" }, error);
  const actions = el("div", { className: "auth-actions" });
  const run = async (mode) => {
    feedback.textContent = "";
    if (!email.value.trim() || !password.value) { feedback.textContent = "Укажи почту и пароль."; return; }
    try {
      const result = mode === "signup"
        ? await authClient.signUp.email({ email: email.value.trim(), password: password.value, name: name.value.trim() || "Ольга" })
        : await authClient.signIn.email({ email: email.value.trim(), password: password.value });
      if (result?.error) throw new Error(result.error.message || "Не удалось выполнить вход.");
      await boot();
    } catch (e) { feedback.textContent = e?.message || "Не удалось выполнить вход."; }
  };
  actions.append(el("button", { type: "button", className: "send", onclick: () => run("signin") }, "Войти"));
  actions.append(el("button", { type: "button", className: "auth-secondary", onclick: () => run("signup") }, "Создать аккаунт"));
  panel.append(email, password, name, actions, feedback);
  chat.append(panel);
  input.disabled = true; send.disabled = true;
}
async function token() {
  const result = await authClient.token();
  if (result?.error || !result?.data?.token) throw new Error("Сессия истекла. Войди снова.");
  return result.data.token;
}
async function api(path, options = {}) {
  const bearer = await token();
  const response = await fetch(new URL(path, apiUrl), {
    ...options,
    headers: { "content-type": "application/json", authorization: "Bearer " + bearer, ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) { showAuth("Сессия завершилась. Войди снова."); throw new Error("unauthorized"); }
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
  const result = await api("/api/conversations", { method: "POST", body: JSON.stringify({ title: "Новый разговор" }) });
  conversationId = result.id;
}

async function showMemories() {
  chat.replaceChildren();
  const back = el("button", { type: "button", className: "auth-secondary", onclick: boot }, "← К разговору");
  const heading = el("h2", {}, "Что Лена запомнила");
  const intro = el("p", { className: "memory-intro" }, "Здесь можно посмотреть личные воспоминания, добавить полезное или удалить ненужное. Эти записи принадлежат только твоему аккаунту.");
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
      await api("/api/memories", { method: "POST", body: JSON.stringify({ content, category: "preference" }) });
      field.value = ""; status.textContent = "Сохранено в твоей личной памяти.";
      await renderList();
    } catch (e) { status.textContent = e.message; }
    finally { save.disabled = false; }
  });
  async function renderList() {
    list.replaceChildren();
    const result = await api("/api/memories");
    if (!result.memories?.length) { list.append(el("p", { className: "memory-empty" }, "Пока нет сохранённых воспоминаний.")); return; }
    for (const memory of result.memories) {
      const item = el("article", { className: "memory-item" });
      item.append(el("p", {}, memory.content));
      const remove = el("button", { type: "button", className: "auth-secondary", onclick: async () => {
        remove.disabled = true;
        try { await api("/api/memories/" + memory.id, { method: "DELETE" }); await renderList(); }
        catch (e) { status.textContent = e.message; remove.disabled = false; }
      } }, "Удалить");
      item.append(remove); list.append(item);
    }
  }
  chat.append(back, heading, intro, form, status, list);
  try { await renderList(); } catch (e) { status.textContent = e.message; }
}
\nasync function boot() {
  const session = await authClient.getSession();
  if (session?.error || !session?.data?.user) { showAuth(); return; }
  chat.replaceChildren();
  const bar = el("div", { className: "chat-toolbar" });
  const fresh = el("button", { type: "button", className: "auth-secondary", onclick: async () => { try { await newConversation(); chat.replaceChildren(); appendMessage("assistant", "Я рядом, Ольга. О чём поговорим?"); } catch (e) { appendMessage("assistant", e.message); } } }, "Новый разговор");
  const memories = el("button", { type: "button", className: "auth-secondary", onclick: showMemories }, "Память");\n  const logout = el("button", { type: "button", className: "auth-secondary", onclick: async () => { await authClient.signOut(); showAuth(); } }, "Выйти");
  bar.append(fresh, memories, logout); chat.append(bar);
  const list = await api("/api/conversations");
  const latest = list.conversations?.[0];
  if (latest) {
    conversationId = latest.id;
    const history = await api("/api/conversations/" + latest.id + "/messages");
    for (const item of history.messages || []) appendMessage(item.role, item.content);
  } else {
    await newConversation();
    appendMessage("assistant", "Я рядом, Ольга. Я буду внимательно тебя слушать и учиться на твоих поправках. Важные воспоминания можно будет сохранять и редактировать отдельно.");
  }
  input.disabled = false; send.disabled = false;
  input.placeholder = "Написать Лене…";
}
composer?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || pending || !conversationId) return;
  pending = true; input.value = ""; input.disabled = true; send.disabled = true;
  appendMessage("user", message);
  const wait = el("div", { className: "message lena" }, "Лена думает…"); chat.append(wait);
  try {
    const result = await api("/api/chat", { method: "POST", body: JSON.stringify({ conversationId, message }) });
    wait.remove(); appendMessage("assistant", result.answer);
  } catch (e) { wait.remove(); appendMessage("assistant", e.message || "Не удалось отправить сообщение."); }
  finally { pending = false; input.disabled = false; send.disabled = false; input.focus(); }
});
if (!authUrl || !apiUrl) {
  showAuth("Подключение ещё не настроено. Нужны отдельные адреса Neon Auth и Lena API.");
} else {
  try { authClient = createAuthClient(authUrl); await boot(); }
  catch (error) { showAuth(error?.message || "Не удалось подключиться к авторизации."); }
}
