(() => {
  const endpoint = document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/, "") || "";
  const root = document.getElementById("companionChannel");
  if (!root || !endpoint) return;
  const $ = id => document.getElementById(id);
  const state = { token: "", profile: "", timer: null, busy: false, lastMessageId: "", knownIncoming: new Set(), messagesInitialized: false, readPending: false };
  const tokenKey = "toraCompanionSession";
  const setupProfile = $("companionSetupProfile");
  const setupToken = $("companionSetupToken");
  const copyVladaCode = $("companionCopyVladaCode");
  const vladaCodeHint = $("companionVladaCodeHint");
  const syncSetupCode = () => {
    // Invite secrets are no longer embedded in public frontend assets.
    if (copyVladaCode) copyVladaCode.hidden = true;
    if (vladaCodeHint) vladaCodeHint.hidden = true;
    if (setupToken) {
      setupToken.value = "";
      setupToken.readOnly = false;
    }
  };
  setupProfile?.addEventListener("change", syncSetupCode);
  syncSetupCode();
  const request = async (path, options = {}) => {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (state.token) headers.Authorization = "Bearer " + state.token;
    const response = await fetch(endpoint + "/companion" + path, {
      method: options.method || "GET", headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store", signal: AbortSignal.timeout(15000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) signOut(false);
      throw new Error(data.error || "Не удалось выполнить запрос.");
    }
    return data;
  };
  const status = (message, kind = "") => {
    const node = $("companionStatus");
    node.textContent = message;
    node.dataset.kind = kind;
  };
  const formatDate = value => new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
  const addMessage = item => {
    const node = document.createElement("article");
    node.className = "companion-message" + (item.sender === state.profile ? " mine" : "");
    const body = document.createElement("div");
    body.textContent = item.body;
    const meta = document.createElement("small");
    const readLabel = item.sender === state.profile ? (item.readAt ? " · Прочитано" : " · Отправлено") : "";
    meta.textContent = (item.sender === "dima" ? "Дима" : "Влада") + " · " + formatDate(item.createdAt) + readLabel;
    node.append(body, meta);
    $("companionLog").append(node);
  };
  const channelIsActuallyVisible = () => {
    if (document.hidden || $("companionChat").hidden) return false;
    const rect = root.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0;
  };
  const renderMessages = messages => {
    const log = $("companionLog");
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
    log.replaceChildren();
    for (const item of messages) addMessage(item);
    if (nearBottom) log.scrollTop = log.scrollHeight;
    state.lastMessageId = messages.at(-1)?.id || "";
  };
  const notifyNewMessages = messages => {
    const incoming = messages.filter(item => item.sender !== state.profile);
    if (state.messagesInitialized && document.hidden && "Notification" in window && Notification.permission === "granted") {
      for (const item of incoming) {
        if (!state.knownIncoming.has(item.id)) {
          new Notification(item.sender === "dima" ? "Новое сообщение от Димы" : "Новое сообщение от Влады", {
            body: "У вас новое сообщение в личном чате.",
            tag: "companion-" + item.id
          });
        }
      }
    }
    for (const item of incoming) state.knownIncoming.add(item.id);
    state.messagesInitialized = true;
  };
  const markIncomingRead = async () => {
    if (!channelIsActuallyVisible() || state.readPending) return;
    state.readPending = true;
    try { await request("/messages/read", { method: "POST", body: {} }); }
    catch (error) { console.warn("Не удалось обновить отметку прочтения:", error); }
    finally { state.readPending = false; }
  };
  const loadMessages = async () => {
    if (!state.token) return;
    try {
      const data = await request("/messages");
      const messages = data.messages || [];
      notifyNewMessages(messages);
      renderMessages(messages);
      await markIncomingRead();
    } catch (error) { status(error.message, "error"); }
  };
  const startPolling = () => {
    clearInterval(state.timer);
    state.timer = setInterval(loadMessages, 20000);
    loadMessages();
  };
  const notificationButton = document.createElement("button");
  notificationButton.type = "button";
  notificationButton.className = "soft tiny";
  notificationButton.textContent = "Включить уведомления";
  notificationButton.addEventListener("click", async () => {
    if (!("Notification" in window)) { status("Этот браузер не поддерживает уведомления.", "error"); return; }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      notificationButton.textContent = "Уведомления включены";
      status("Уведомления включены для этого браузера. Сайт должен оставаться открытым.", "success");
    } else {
      status("Разрешение на уведомления не выдано. Проверь настройки сайта в браузере.", "error");
    }
  });
  const toolbar = $("companionLogout")?.parentElement;
  if (toolbar) toolbar.insertBefore(notificationButton, $("companionLogout"));
  const signOut = async (notify = true) => {
    clearInterval(state.timer);
    if (state.token && notify) { try { await request("/logout", { method: "POST" }); } catch {} }
    state.token = ""; state.profile = "";
    try { sessionStorage.removeItem(tokenKey); } catch {}
    $("companionAuth").hidden = false;
    $("companionChat").hidden = true;
    status("Войди в личный канал. У каждого участника свой пароль.");
  };
  const signedIn = profile => {
    state.profile = profile;
    $("companionAuth").hidden = true;
    $("companionChat").hidden = false;
    $("companionIdentity").textContent = profile === "dima" ? "Ты вошёл как Дима" : "Ты вошла как Влада";
    status("Личный канал подключён.", "success");
    startPolling();
  };
  $("companionLogin").addEventListener("submit", async event => {
    event.preventDefault();
    if (state.busy) return;
    state.busy = true;
    const button = $("companionLoginButton");
    button.disabled = true;
    try {
      const data = await request("/login", { method: "POST", body: {
        profile: $("companionLoginProfile").value,
        password: $("companionLoginPassword").value
      }});
      state.token = data.token;
      try { sessionStorage.setItem(tokenKey, JSON.stringify({ token: data.token, profile: data.profile })); } catch {}
      $("companionLoginPassword").value = "";
      signedIn(data.profile);
    } catch (error) { status(error.message, "error"); }
    finally { state.busy = false; button.disabled = false; }
  });
  $("companionPasswordChange").addEventListener("submit", async event => {
    event.preventDefault();
    if (state.busy) return;
    const currentPassword = $("companionCurrentPassword").value;
    const newPassword = $("companionNewPassword").value;
    if (newPassword !== $("companionConfirmNewPassword").value) {
      status("Новые пароли не совпадают.", "error");
      return;
    }
    if (newPassword.length < 16) {
      status("Новый пароль должен содержать не менее 16 символов.", "error");
      return;
    }
    state.busy = true;
    const button = $("companionPasswordChangeButton");
    button.disabled = true;
    try {
      await request("/change-password", {
        method: "POST",
        body: { currentPassword, newPassword }
      });
      $("companionPasswordChange").reset();
      status("Пароль изменён. Переписка сохранена.", "success");
    } catch (error) {
      status(error.message, "error");
    } finally {
      state.busy = false;
      button.disabled = false;
    }
  });
  $("companionSetup").addEventListener("submit", async event => {
    event.preventDefault();
    if (state.busy) return;
    const setupProfile = $("companionSetupProfile").value;
    const password = $("companionSetupPassword").value;
    if (password !== $("companionSetupConfirm").value) { status("Пароли не совпадают.", "error"); return; }
    state.busy = true;
    const button = $("companionSetupButton");
    button.disabled = true;
    try {
      await request("/setup", { method: "POST", body: {
        profile: setupProfile,
        password,
        setupToken: $("companionSetupToken").value
      }});
      $("companionSetup").reset();
      status("Аккаунт создан. Теперь можно войти.", "success");
      $("companionLoginProfile").value = setupProfile;
      $("companionLoginPassword").focus();
    } catch (error) { status(error.message, "error"); }
    finally { state.busy = false; button.disabled = false; }
  });
  $("companionSend").addEventListener("click", async () => {
    const field = $("companionMessage");
    const message = field.value.trim();
    if (!message || state.busy) return;
    state.busy = true; $("companionSend").disabled = true;
    try { await request("/messages", { method: "POST", body: { message } }); field.value = ""; await loadMessages(); status("Сообщение отправлено.", "success"); }
    catch (error) { status(error.message, "error"); }
    finally { state.busy = false; $("companionSend").disabled = false; }
  });
  $("companionMessage").addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); $("companionSend").click(); }
  });
  $("companionLogout").addEventListener("click", () => signOut(true));
  document.addEventListener("visibilitychange", () => {
    if (state.token && !document.hidden) loadMessages();
  });
  window.addEventListener("focus", () => { if (state.token) loadMessages(); });
  try {
    const saved = JSON.parse(sessionStorage.getItem(tokenKey) || "null");
    if (saved?.token && ["dima", "vlada"].includes(saved.profile)) {
      state.token = saved.token;
      request("/me").then(data => signedIn(data.profile)).catch(() => signOut(false));
    }
  } catch {}
})();
