
(() => {
  if (window.__TAB_AUTO_LOCK_LOADED__) return;
  window.__TAB_AUTO_LOCK_LOADED__ = true;

  let protectedTab = false;
  let minutes = 10;
  let hasPassword = false;
  let lastActivity = Date.now();
  let locked = false;
  let overlay = null;
  let input = null;
  let errorEl = null;
  let unlockButton = null;

  let strings = {
    title: "Aba bloqueada",
    description: "Esta aba foi bloqueada automaticamente por inatividade.",
    passwordPlaceholder: "Digite a senha",
    unlock: "Desbloquear",
    verifying: "Verificando...",
    enterPassword: "Digite a senha.",
    noPassword: "Nenhuma senha foi configurada na extensão.",
    wrongPassword: "Senha incorreta.",
    verifyError: "Não foi possível verificar a senha.",
    hint: "A aba continua aberta atrás desta tela."
  };

  const ACTIVITY_EVENTS = [
    "pointerdown",
    "pointermove",
    "keydown",
    "wheel",
    "touchstart",
    "scroll"
  ];

  function updateOverlayLanguage() {
    if (!overlay) return;

    overlay.querySelector("[data-tal='title']").textContent = strings.title;
    overlay.querySelector("[data-tal='description']").textContent = strings.description;
    overlay.querySelector("[data-tal='hint']").textContent = strings.hint;

    input.placeholder = strings.passwordPlaceholder;

    if (!unlockButton.disabled) {
      unlockButton.textContent = strings.unlock;
    }
  }

  function ensureOverlay() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.id = "tab-auto-lock-overlay";
    overlay.innerHTML = `
      <div class="tal-card" role="dialog" aria-modal="true">
        <div class="tal-icon">🔒</div>
        <h1 data-tal="title"></h1>
        <p data-tal="description"></p>

        <input
          id="tal-pin"
          type="password"
          autocomplete="current-password"
          maxlength="128"
        />

        <button id="tal-unlock" type="button"></button>
        <div id="tal-error" class="tal-error"></div>
        <small data-tal="hint"></small>
      </div>
    `;

    document.documentElement.appendChild(overlay);

    input = overlay.querySelector("#tal-pin");
    errorEl = overlay.querySelector("#tal-error");
    unlockButton = overlay.querySelector("#tal-unlock");

    updateOverlayLanguage();

    unlockButton.addEventListener("click", unlockAttempt);

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        unlockAttempt();
      }
    });
  }

  function lock() {
    if (!protectedTab || locked) return;

    ensureOverlay();
    locked = true;
    overlay.classList.add("active");
    document.documentElement.classList.add("tal-locked");

    errorEl.textContent = "";
    input.value = "";

    setTimeout(() => {
      try { input.focus(); } catch (_) {}
    }, 50);
  }

  function unlock() {
    locked = false;
    lastActivity = Date.now();

    if (overlay) overlay.classList.remove("active");
    document.documentElement.classList.remove("tal-locked");

    if (errorEl) errorEl.textContent = "";
    if (input) input.value = "";
  }

  async function unlockAttempt() {
    if (!locked) return;

    const typed = input.value;

    if (!typed) {
      errorEl.textContent = strings.enterPassword;
      input.focus();
      return;
    }

    if (!hasPassword) {
      errorEl.textContent = strings.noPassword;
      return;
    }

    unlockButton.disabled = true;
    unlockButton.textContent = strings.verifying;
    errorEl.textContent = "";

    try {
      const result = await chrome.runtime.sendMessage({
        type: "VERIFY_TAB_PASSWORD",
        password: typed
      });

      if (result?.ok) {
        unlock();
      } else if (result?.reason === "NO_PASSWORD") {
        errorEl.textContent = strings.noPassword;
      } else {
        errorEl.textContent = strings.wrongPassword;
        input.value = "";
        input.focus();
      }
    } catch (error) {
      console.error("Tab Auto Lock:", error);
      errorEl.textContent = strings.verifyError;
    } finally {
      unlockButton.disabled = false;
      unlockButton.textContent = strings.unlock;
    }
  }

  function noteActivity() {
    if (!protectedTab || locked) return;
    lastActivity = Date.now();
  }

  function checkTimeout() {
    if (!protectedTab || locked) return;

    const timeout = Math.max(1, Number(minutes) || 10) * 60 * 1000;

    if (Date.now() - lastActivity >= timeout) {
      lock();
    }
  }

  for (const evt of ACTIVITY_EVENTS) {
    window.addEventListener(evt, noteActivity, {
      capture: true,
      passive: true
    });
  }

  window.addEventListener("focus", checkTimeout, true);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkTimeout();
    }
  });

  setInterval(checkTimeout, 1000);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "TAB_LOCK_CONFIG") {
      protectedTab = Boolean(message.protected);
      minutes = Math.max(1, Number(message.minutes) || 10);
      hasPassword = Boolean(message.hasPassword);

      if (message.strings) {
        strings = { ...strings, ...message.strings };
        updateOverlayLanguage();
      }

      if (!protectedTab && locked) {
        unlock();
      }

      if (protectedTab) {
        lastActivity = Date.now();
      }

      sendResponse({ ok: true });
      return true;
    }

    if (message?.type === "PASSWORD_STATE") {
      hasPassword = Boolean(message.hasPassword);
      sendResponse({ ok: true });
      return true;
    }

    if (message?.type === "SET_LANGUAGE") {
      strings = { ...strings, ...(message.strings || {}) };
      updateOverlayLanguage();
      sendResponse({ ok: true });
      return true;
    }

    if (message?.type === "LOCK_NOW") {
      lock();
      sendResponse({ ok: true });
      return true;
    }
  });
})();
