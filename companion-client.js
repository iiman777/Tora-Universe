(() => {
  const endpoint = document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/, "") || "";
  const root = document.getElementById("companionChannel");
  if (!root || !endpoint) return;
  const $ = id => document.getElementById(id);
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
  const renderAlerts = alerts => {
    const ownLatest = alerts.filter(item => item.sender === state.profile).sort((a, b) => b.createdAt - a.createdAt)[0];
    const feedback = $("companionSosFeedback");
    if (feedback && state.profile === "vlada") {
      feedback.textContent = !ownLatest ? "" : ownLatest.status === "acknowledged" ? "Дима подтвердил, что увидел сигнал." : ownLatest.status === "delivered" ? "Уведомление отправлено в Telegram. Ожидаем подтверждения Димы." : "Сигнал сохранён, но внешняя доставка ещё не подтверждена.";
    }
    const host = $("companionAlerts");
    host.replaceChildren();
    const incoming = alerts.filter(item => item.sender !== state.profile && item.status !== "acknowledged");
    if (!incoming.length) {
      const empty = document.createElement("p");
      empty.className = "companion-intro";
      empty.textContent = "Новых сигналов нет.";
      host.append(empty);
      return;
    }
    for (const alert of incoming) {
      const card = document.createElement("article");
      card.className = "companion-alert";
      const title = document.createElement("strong");
      title.textContent = "Сигнал «Я в беде»";
      const note = document.createElement("p");
      note.textContent = alert.message || "Дополнительного сообщения нет.";
      const meta = document.createElement("small");
      meta.textContent = formatDate(alert.createdAt) + " · " +
        (alert.status === "delivered" ? "уведомление отправлено" : "ожидает внешней доставки");
      const button = document.createElement("button");
      button.className = "soft tiny";
      button.type = "button";
      button.textContent = "Я увидел сигнал";
      button.addEventListener("click", async () => {
        button.disabled = true;
        try { await request("/sos/ack", { method: "POST", body: { id: alert.id } }); await loadAlerts(); }
        catch (error) { button.disabled = false; status(error.message, "error"); }
      });
      card.append(title, note, meta, button);
      host.append(card);
    }
  };
  const loadAlerts = async () => {
    if (!state.token || document.hidden) return;
    try {
      const data = await request("/sos");
      renderAlerts(data.alerts || []);
    } catch (error) { status(error.message, "error"); }
  };
  const startPolling = () => {
    clearInterval(state.timer);
    state.timer = setInterval(() => { loadMessages(); loadAlerts(); }, 20000);
    loadMessages(); loadAlerts();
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
    $("companionSosWrap").hidden = profile !== "vlada";
    $("companionInbox").hidden = profile !== "dima";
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
  $("companionSosButton").addEventListener("click", async () => {
    const confirmed = window.confirm("Отправить Диме сигнал, что тебе нужна помощь? Он получит уведомление, если канал доставки настроен.");
    if (!confirmed) return;
    $("companionSosButton").disabled = true;
    try {
      const data = await request("/sos", { method: "POST", body: { message: $("companionSosNote").value.trim() } });
      $("companionSosNote").value = "";
      status(data.message || (data.status === "delivered" ? "Сигнал отправлен в Telegram. Это не подтверждает, что Дима его прочитал." : "Сигнал сохранён, но внешняя доставка пока не подтверждена."), data.status === "delivered" ? "success" : "error");
    } catch (error) { status(error.message, "error"); }
    finally { $("companionSosButton").disabled = false; }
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
