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

function setComposerEnabled(enabled) {
  if (input) input.disabled = !enabled;
  if (send) send.disabled = !enabled;
}

function showAuth(error = "") {
  chat.replaceChildren();
  conversationId = null;
  const panel = el("section", { className: "auth-panel" });
  panel.append(el("h2", {}, "Вход в личное пространство"));
  panel.append(el("p", {}, "Твои разговоры и воспоминания будут доступны только после входа."));
  const email = el("input", { type: "email", autocomplete: "email", placeholder: "Электронная почта", required: "true" });
  const password = el("input", { type: "password", autocomplete: "current-password", placeholder: "Пароль", required: "true", minlength: "8" });
  const name = el("input", { type: "text", autocomplete: "name", placeholder: "Имя для регистрации (необязательно)" });
  const feedback = el("p", { className: "auth-feedback", role: "status" }, error);
  const actions = el("div", { className: "auth-actions" });

  const showVerification = (address, passwordValue) => {
    chat.replaceChildren();
    const verifyPanel = el("section", { className: "auth-panel" });
    verifyPanel.append(el("h2", {}, "Подтверждение почты"));
    verifyPanel.append(el("p", {}, "Мы отправили шестизначный код на " + address + ". Введи его, чтобы открыть личное пространство."));
    const code = el("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", placeholder: "Код из письма", maxlength: "6", required: "true" });
    const status = el("p", { className: "auth-feedback", role: "status" });
    const verify = el("button", { type: "button", className: "send", onclick: async () => {
      const otp = code.value.trim();
      if (!/^\d{6}$/.test(otp)) { status.textContent = "Введи шестизначный код из письма."; return; }
      verify.disabled = true;
      status.textContent = "Проверяю код…";
      try {
        await authClient.emailOtp.verifyEmail({ email: address, otp });
        const session = await authClient.getSession();
        if (!session?.data?.user && passwordValue) {
          await authClient.signIn.email({ email: address, password: passwordValue });
        }
        await boot();
      } catch (e) {
        status.textContent = e?.message || "Не удалось подтвердить почту. Проверь код и попробуй ещё раз.";
        verify.disabled = false;
      }
    } }, "Подтвердить почту");
    const resend = el("button", { type: "button", className: "auth-secondary", onclick: async () => {
      resend.disabled = true;
      try {
        await authClient.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" });
        status.textContent = "Новый код отправлен.";
      } catch (e) {
        status.textContent = e?.message || "Не удалось отправить новый код.";
      } finally { resend.disabled = false; }
    } }, "Отправить код повторно");
    const back = el("button", { type: "button", className: "auth-secondary", onclick: () => showAuth() }, "← Назад ко входу");
    verifyPanel.append(code, verify, resend, back, status);
    chat.append(verifyPanel);
    setComposerEnabled(false);
    code.focus();
  };

  const run = async (mode) => {
    feedback.textContent = "";
    const address = email.value.trim().toLowerCase();
    if (!address || !password.value) { feedback.textContent = "Укажи почту и пароль."; return; }
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({
          email: address,
          password: password.value,
          name: name.value.trim() || "Ольга"
        });
        if (result?.error) throw new Error(result.error.message || "Не удалось создать аккаунт.");
        showVerification(address, password.value);
        return;
      }
      const result = await authClient.signIn.email({ email: address, password: password.value });
      if (result?.error) throw new Error(result.error.message || "Не удалось выполнить вход.");
      await boot();
    } catch (e) {
      const message = e?.message || "Не удалось выполнить вход.";
      const needsVerification = mode === "signin" &&
        /email.*(not verified|unverified|verification required)|verify.*email|почт.*(не подтвержд|подтвержден)/i.test(message);
      if (needsVerification) {
        try {
          await authClient.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" });
          showVerification(address, password.value);
          return;
        } catch (otpError) {
          feedback.textContent = otpError?.message || message;
          return;
        }
      }
      feedback.textContent = message;
    }
  };

  actions.append(el("button", { type: "button", className: "send", onclick: () => run("signin") }, "Войти"));
  actions.append(el("button", { type: "button", className: "auth-secondary", onclick: () => run("signup") }, "Создать аккаунт"));
  panel.append(email, password, name, actions, feedback);
  chat.append(panel);
  setComposerEnabled(false);
}

async function token() {
  // Managed Neon Auth exposes the API JWT through authClient.token(),
  // not through getSession().session.token.
  const result = await authClient.token();
  const bearer = result?.data?.token;
  if (result?.error || typeof bearer !== "string" || !bearer) {
    throw new Error("Не удалось получить токен авторизации. Войди снова.");
  }
  return bearer;
}

async function api(path, options = {}) {
  const bearer = await token();
  const response = await fetch(new URL(path, apiUrl), {
    ...options,
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + bearer,
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    showAuth("Сессия завершилась. Войди снова.");
    throw new Error("unauthorized");
  }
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
      await api("/api/memories", {
        method: "POST",
        body: JSON.stringify({ content, category: "preference" })
      });
      field.value = "";
      status.textContent = "Сохранено в твоей личной памяти.";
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
  const session = await authClient.getSession();
  if (session?.error || !session?.data?.user) {
    showAuth();
    return;
  }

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
  const logout = el("button", {
    type: "button",
    className: "auth-secondary",
    onclick: async () => {
      await authClient.signOut();
      showAuth();
    }
  }, "Выйти");
  bar.append(fresh, memories, logout);
  chat.append(bar);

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

// Render an actionable first-visit screen immediately. Do not leave the
// static, intentionally disabled demo composer visible while Neon Auth loads.
showAuth("Подключаю защищённый вход…");

if (!authUrl || !apiUrl) {
  showAuth("Подключение ещё не настроено. Нужны отдельные адреса Neon Auth и Lena API.");
} else {
  try {
    authClient = createAuthClient(authUrl);
    // Session discovery may be slow or temporarily unreachable on mobile
    // networks; the sign-in/sign-up controls must remain usable meanwhile.
    await boot();
  } catch (error) {
    showAuth(error?.message || "Не удалось подключиться к авторизации.");
  }
}
