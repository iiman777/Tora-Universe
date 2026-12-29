(() => {
  const endpoint = document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/, "") || "";
  const root = document.getElementById("companionChannel");
  if (!root || !endpoint) return;
  const $ = id => document.getElementById(id);
  const vladaSetupToken = "E1zRMs6x96c833c7QiAX2wgZm5eunrBMyqaN2VBUxV4";
  const state = { token: "", profile: "", timer: null, busy: false, lastMessageId: "" };
  const tokenKey = "toraCompanionSession";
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
    meta.textContent = (item.sender === "dima" ? "Дима" : "Влада") + " · " + formatDate(item.createdAt);
    node.append(body, meta);
    $("companionLog").append(node);
  };
  const renderMessages = messages => {
    const log = $("companionLog");
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
    log.replaceChildren();
    for (const item of messages) addMessage(item);
    if (nearBottom) log.scrollTop = log.scrollHeight;
    state.lastMessageId = messages.at(-1)?.id || "";
  };
  const loadMessages = async () => {
    if (!state.token || document.hidden) return;
    try {
      const data = await request("/messages");
      renderMessages(data.messages || []);
    } catch (error) { status(error.message, "error"); }
  };
  const startPolling = () => {
    clearInterval(state.timer);
    state.timer = setInterval(loadMessages, 20000);
    loadMessages();
  };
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
  const setupProfileSelect = $("companionSetupProfile");
  const setupTokenField = $("companionSetupToken");
  const copyVladaButton = $("companionCopyVladaCode");
  const copyVladaStatus = $("companionCopyVladaStatus");
  const syncSetupToken = () => {
    if (setupProfileSelect.value === "vlada") setupTokenField.value = vladaSetupToken;
    else setupTokenField.value = "";
  };
  setupProfileSelect.addEventListener("change", syncSetupToken);
  copyVladaButton.addEventListener("click", async () => {
    setupProfileSelect.value = "vlada";
    syncSetupToken();
    try {
      await navigator.clipboard.writeText(vladaSetupToken);
      copyVladaStatus.textContent = "Код скопирован.";
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = vladaSetupToken;
      fallback.setAttribute("readonly", "");
      fallback.style.position = "fixed";
      fallback.style.opacity = "0";
      document.body.append(fallback);
      fallback.select();
      const copied = document.execCommand("copy");
      fallback.remove();
      copyVladaStatus.textContent = copied ? "Код скопирован." : "Код подставлен в поле регистрации.";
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
    if (document.hidden) clearInterval(state.timer);
    else if (state.token) startPolling();
  });
  try {
    const saved = JSON.parse(sessionStorage.getItem(tokenKey) || "null");
    if (saved?.token && ["dima", "vlada"].includes(saved.profile)) {
      state.token = saved.token;
      request("/me").then(data => signedIn(data.profile)).catch(() => signOut(false));
    }
  } catch {}
})();
