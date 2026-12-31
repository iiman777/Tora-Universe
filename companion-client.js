(() => {
  const endpoint = document.querySelector('meta[name="tora-api-endpoint"]')?.content.trim().replace(/\/$/, "") || "";
  const root = document.getElementById("companionChannel");
  if (!root || !endpoint) return;
  const $ = id => document.getElementById(id);
  const state = { token: "", profile: "", timer: null, busy: false, lastMessageId: "", knownIncoming: new Set(), messagesInitialized: false, readPending: false };
  const tokenKey = "toraCompanionSession";
  const saveSession = value => {
    try {
      localStorage.setItem(tokenKey, JSON.stringify(value));
      sessionStorage.removeItem(tokenKey);
    } catch {
      try { sessionStorage.setItem(tokenKey, JSON.stringify(value)); } catch {}
    }
  };
  const clearSavedSession = () => {
    try { localStorage.removeItem(tokenKey); } catch {}
    clearSavedSession();
  };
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
  let stickerSequence = 0;
  const stickerNames = {
    heart: "Сердечко", shy: "Смущение", angry: "Злость",
    confused: "Недоумение", sad: "Грусть", joy: "Радость", flustered: "Смятение"
  };
  const cloneSticker = (key, className) => {
    const source = root.querySelector('.cosmic-reaction[data-reaction="' + key + '"] svg');
    if (!source) return null;
    const sticker = source.cloneNode(true);
    const suffix = "-sticker-" + (++stickerSequence);
    const ids = new Map();
    sticker.querySelectorAll("[id]").forEach(el => {
      const oldId = el.id, newId = oldId + suffix;
      ids.set(oldId, newId); el.id = newId;
    });
    const all = [sticker, ...sticker.querySelectorAll("*")];
    for (const el of all) for (const attr of [...el.attributes]) {
      let value = attr.value;
      for (const [oldId, newId] of ids) value = value.replaceAll("#" + oldId, "#" + newId);
      if (value !== attr.value) el.setAttribute(attr.name, value);
    }
    sticker.classList.add(className);
    sticker.setAttribute("role", "img");
    sticker.setAttribute("aria-label", stickerNames[key]);
    return sticker;
  };
  const renderMessageBody = (container, raw) => {
    const token = /\[\[tora-sticker:(heart|shy|angry|confused|sad|joy|flustered)\]\]|✧(Сердечко|Смущение|Злость|Недоумение|Грусть|Радость|Смятение)✧/g;
    const text = String(raw ?? "");
    let cursor = 0, match;
    while ((match = token.exec(text))) {
      if (match.index > cursor) container.append(document.createTextNode(text.slice(cursor, match.index)));
      const key = match[1] || Object.keys(stickerNames).find(item => stickerNames[item] === match[2]);
      const sticker = key && cloneSticker(key, "cosmic-message-sticker");
      if (sticker) container.append(sticker);
      else container.append(document.createTextNode(match[0]));
      cursor = token.lastIndex;
    }
    if (cursor < text.length) container.append(document.createTextNode(text.slice(cursor)));
  };
  const serializeComposer = field => {
    const walk = node => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      if (node.matches("[data-tora-sticker]")) return "[[tora-sticker:" + node.dataset.toraSticker + "]]";
      if (node.tagName === "BR") return "\n";
      const value = [...node.childNodes].map(walk).join("");
      return value + (["DIV", "P"].includes(node.tagName) ? "\n" : "");
    };
    return [...field.childNodes].map(walk).join("").replace(/\n+$/g, "").trim();
  };
  const addMessage = item => {
    const node = document.createElement("article");
    node.className = "companion-message" + (item.sender === state.profile ? " mine" : "");
    const body = document.createElement("div");
    body.classList.add("companion-message-body");
    renderMessageBody(body, item.body);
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
    if (state.messagesInitialized && document.hidden && !pushSubscription && "Notification" in window && Notification.permission === "granted") {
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
  const decodeVapidKey = value => {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, char => char.charCodeAt(0));
  };
  let serviceWorkerRegistration = null;
  let pushSubscription = null;
  const refreshPushButton = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    try {
      serviceWorkerRegistration = await navigator.serviceWorker.getRegistration("./");
      pushSubscription = await serviceWorkerRegistration?.pushManager.getSubscription();
      if (pushSubscription) notificationButton.textContent = "Отключить уведомления";
    } catch (error) { console.warn("Не удалось проверить push-подписку:", error); }
  };
  notificationButton.addEventListener("click", async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      status("Этот браузер не поддерживает фоновые push-уведомления.", "error");
      return;
    }
    notificationButton.disabled = true;
    try {
      if (pushSubscription) {
        const endpointUrl = pushSubscription.endpoint;
        await pushSubscription.unsubscribe();
        await request("/push/unsubscribe", { method: "POST", body: { endpoint: endpointUrl } });
        pushSubscription = null;
        notificationButton.textContent = "Включить уведомления";
        status("Уведомления отключены на этом устройстве.", "success");
        return;
      }
      const permission = Notification.permission === "granted"
        ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") {
        status("Разрешение не выдано. Разреши уведомления в настройках браузера.", "error");
        return;
      }
      const config = await request("/push/config");
      if (!config.enabled || !config.publicKey) throw new Error("Серверные push-уведомления ещё не настроены.");
      serviceWorkerRegistration = await navigator.serviceWorker.register("./service-worker.js", {
        scope: "./", updateViaCache: "none"
      });
      await navigator.serviceWorker.ready;
      pushSubscription = await serviceWorkerRegistration.pushManager.getSubscription();
      if (!pushSubscription) {
        pushSubscription = await serviceWorkerRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(config.publicKey)
        });
      }
      await request("/push/subscribe", {
        method: "POST",
        body: pushSubscription.toJSON()
      });
      notificationButton.textContent = "Отключить уведомления";
      status("Фоновые уведомления включены на этом устройстве.", "success");
    } catch (error) {
      status(error.message || "Не удалось включить уведомления.", "error");
    } finally {
      notificationButton.disabled = false;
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
    refreshPushButton();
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
      saveSession({ token: data.token, profile: data.profile });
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
  root.querySelector(".cosmic-reactions")?.addEventListener("click", event => {
    const button = event.target.closest("[data-reaction]");
    if (!button || !root.contains(button)) return;
    const field = $("companionMessage");
    if (!field || field.getAttribute("aria-disabled") === "true" || $("companionChat").hidden) return;
    const reaction = button.dataset.reaction || "";
    if (!stickerNames[reaction]) return;
    const selection = window.getSelection();
    let range;
    if (selection?.rangeCount && field.contains(selection.anchorNode)) {
      range = selection.getRangeAt(0);
    } else {
      range = document.createRange();
      range.selectNodeContents(field);
      range.collapse(false);
    }
    range.deleteContents();
    const sticker = cloneSticker(reaction, "cosmic-composer-sticker");
    if (!sticker) return;
    sticker.dataset.toraSticker = reaction;
    range.insertNode(sticker);
    const spacer = document.createTextNode("\u00a0");
    range.setStartAfter(sticker);
    range.insertNode(spacer);
    range.setStartAfter(spacer);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    field.focus();
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  $("companionSend").addEventListener("click", async () => {
    const field = $("companionMessage");
    const message = serializeComposer(field);
    if (!message || state.busy) return;
    if (message.length > 4000) { status("Сообщение не должно превышать 4000 символов.", "error"); return; }
    state.busy = true; $("companionSend").disabled = true;
    try { await request("/messages", { method: "POST", body: { message } }); field.replaceChildren(); await loadMessages(); status("Сообщение отправлено.", "success"); }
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
    const saved = JSON.parse(localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey) || "null");
    if (saved?.token && ["dima", "vlada"].includes(saved.profile)) {
      state.token = saved.token;
      // Upgrade a valid legacy tab-only session to this device's persistent session.
      saveSession(saved);
      request("/me").then(data => signedIn(data.profile)).catch(() => signOut(false));
    }
  } catch {}
})();
