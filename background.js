
const DEFAULTS = {
  protectedTabs: {},
  pinHash: "",
  adminPasswordHash: "",
  protectAll: false,
  allTabsMinutes: 10,
  language: ""
};

const LOCK_TEXTS = {
  pt_BR: {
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
  },
  en: {
    title: "Tab locked",
    description: "This tab was automatically locked due to inactivity.",
    passwordPlaceholder: "Enter password",
    unlock: "Unlock",
    verifying: "Verifying...",
    enterPassword: "Enter the password.",
    noPassword: "No password has been configured in the extension.",
    wrongPassword: "Incorrect password.",
    verifyError: "The password could not be verified.",
    hint: "The tab remains open behind this screen."
  }
};

function detectBrowserLanguage() {
  const uiLanguage = String(chrome.i18n.getUILanguage() || "").toLowerCase();

  // Regra do projeto:
  // somente Português (Brasil) usa PT-BR;
  // qualquer outro idioma, inclusive pt-PT, usa inglês.
  return uiLanguage === "pt-br" || uiLanguage.startsWith("pt-br-")
    ? "pt_BR"
    : "en";
}

function resolveLanguage(language) {
  return language === "pt_BR" || language === "en"
    ? language
    : detectBrowserLanguage();
}

async function getState() {
  const data = await chrome.storage.local.get(DEFAULTS);
  const state = { ...DEFAULTS, ...data };
  state.language = resolveLanguage(state.language);
  return state;
}

function isAllowedUrl(url = "") {
  return url.startsWith("http://") || url.startsWith("https://");
}

function getLockTexts(language) {
  return LOCK_TEXTS[language] || LOCK_TEXTS.pt_BR;
}

async function saveProtectedTabs(protectedTabs) {
  await chrome.storage.local.set({ protectedTabs });
}

async function injectIntoTab(tabId) {
  try {
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ["content.css"]
    });
  } catch (_) {}

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"]
    });
  } catch (error) {
    console.warn("Tab Auto Lock: could not inject into tab", tabId, error);
  }
}

async function configureTab(tabId, minutes, state) {
  await injectIntoTab(tabId);

  try {
    await chrome.tabs.sendMessage(tabId, {
      type: "TAB_LOCK_CONFIG",
      protected: true,
      minutes,
      hasPassword: Boolean(state.pinHash),
      strings: getLockTexts(state.language)
    });
  } catch (_) {}
}

async function unprotectTabRuntime(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: "TAB_LOCK_CONFIG",
      protected: false
    });
  } catch (_) {}
}

async function protectEveryCompatibleTab(minutes) {
  const state = await getState();
  const protectedTabs = { ...state.protectedTabs };
  const tabs = await chrome.tabs.query({});

  for (const tab of tabs) {
    if (!tab.id || !isAllowedUrl(tab.url || "")) continue;

    const key = String(tab.id);
    const existing = protectedTabs[key];

    // Se a aba já era protegida manualmente, preservamos sua configuração
    // original. Enquanto o modo global estiver ativo, ela usa temporariamente
    // o tempo global; quando o modo global for desligado, volta ao tempo manual.
    if (!existing || existing.source !== "individual") {
      protectedTabs[key] = {
        minutes,
        title: tab.title || "",
        url: tab.url || "",
        protectedAt: existing?.protectedAt || Date.now(),
        source: "all"
      };
    }

    await configureTab(tab.id, minutes, {
      ...state,
      protectAll: true,
      allTabsMinutes: minutes
    });
  }

  await chrome.storage.local.set({
    protectAll: true,
    allTabsMinutes: minutes,
    protectedTabs
  });

  return protectedTabs;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    const state = await getState();

    if (message?.type === "GET_STATE") {
      sendResponse(state);
      return;
    }

    if (message?.type === "GET_BROWSER_LANGUAGE") {
      sendResponse({
        ok: true,
        uiLanguage: chrome.i18n.getUILanguage(),
        language: detectBrowserLanguage()
      });
      return;
    }

    if (message?.type === "RESET_LANGUAGE_AUTO") {
      const language = detectBrowserLanguage();
      await chrome.storage.local.set({ language });

      const refreshed = await getState();
      for (const tabIdStr of Object.keys(refreshed.protectedTabs)) {
        try {
          await chrome.tabs.sendMessage(Number(tabIdStr), {
            type: "SET_LANGUAGE",
            strings: getLockTexts(language)
          });
        } catch (_) {}
      }

      sendResponse({ ok: true, language });
      return;
    }

    if (message?.type === "SET_LANGUAGE") {
      const language = message.language === "en" ? "en" : "pt_BR";
      await chrome.storage.local.set({ language });

      const refreshed = await getState();
      for (const tabIdStr of Object.keys(refreshed.protectedTabs)) {
        try {
          await chrome.tabs.sendMessage(Number(tabIdStr), {
            type: "SET_LANGUAGE",
            strings: getLockTexts(language)
          });
        } catch (_) {}
      }

      sendResponse({ ok: true, language });
      return;
    }

    if (message?.type === "SET_ADMIN_PASSWORD_HASH") {
      await chrome.storage.local.set({
        adminPasswordHash: message.adminPasswordHash || ""
      });
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "SET_PIN_HASH") {
      const pinHash = message.pinHash || "";
      await chrome.storage.local.set({ pinHash });

      const refreshed = await getState();
      for (const tabIdStr of Object.keys(refreshed.protectedTabs)) {
        try {
          await chrome.tabs.sendMessage(Number(tabIdStr), {
            type: "PASSWORD_STATE",
            hasPassword: Boolean(pinHash)
          });
        } catch (_) {}
      }

      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "VERIFY_TAB_PASSWORD") {
      const typed = String(message.password || "");

      if (!state.pinHash) {
        sendResponse({ ok: false, reason: "NO_PASSWORD" });
        return;
      }

      try {
        const data = new TextEncoder().encode(typed);
        const digest = await crypto.subtle.digest("SHA-256", data);
        const typedHash = Array.from(new Uint8Array(digest))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");

        sendResponse({
          ok: typedHash === state.pinHash,
          reason: typedHash === state.pinHash ? "MATCH" : "WRONG_PASSWORD"
        });
      } catch (error) {
        sendResponse({
          ok: false,
          reason: "VERIFY_ERROR",
          error: String(error)
        });
      }
      return;
    }

    if (message?.type === "DISABLE_ALL_MODE") {
      const protectedTabs = { ...state.protectedTabs };
      const individualTabs = {};
      const removedTabIds = [];

      for (const [tabIdStr, cfg] of Object.entries(protectedTabs)) {
        if (cfg?.source === "individual") {
          individualTabs[tabIdStr] = cfg;
        } else {
          removedTabIds.push(Number(tabIdStr));
        }
      }

      await chrome.storage.local.set({
        protectAll: false,
        protectedTabs: individualTabs
      });

      // Remove imediatamente a proteção das abas que foram adicionadas
      // exclusivamente pelo modo "todas as abas".
      for (const tabId of removedTabIds) {
        await unprotectTabRuntime(tabId);
      }

      // As abas que já eram protegidas manualmente permanecem protegidas
      // e voltam ao seu tempo individual original.
      const refreshed = await getState();
      for (const [tabIdStr, cfg] of Object.entries(individualTabs)) {
        try {
          const tab = await chrome.tabs.get(Number(tabIdStr));
          if (tab && isAllowedUrl(tab.url || "")) {
            await configureTab(Number(tabIdStr), cfg.minutes, refreshed);
          }
        } catch (_) {}
      }

      sendResponse({
        ok: true,
        removedCount: removedTabIds.length,
        individualCount: Object.keys(individualTabs).length
      });
      return;
    }

    if (message?.type === "PROTECT_TAB") {
      const tabId = Number(message.tabId);
      const minutes = Math.max(1, Number(message.minutes) || 10);

      let tab;
      try {
        tab = await chrome.tabs.get(tabId);
      } catch (_) {}

      if (!tab || !isAllowedUrl(tab.url || "")) {
        sendResponse({ ok: false, reason: "INVALID_TAB" });
        return;
      }

      const protectedTabs = { ...state.protectedTabs };
      protectedTabs[String(tabId)] = {
        minutes,
        title: tab.title || message.title || "",
        url: tab.url || message.url || "",
        protectedAt: Date.now(),
        source: "individual"
      };

      await chrome.storage.local.set({
        protectAll: false,
        protectedTabs
      });

      await configureTab(tabId, minutes, {
        ...state,
        protectAll: false
      });

      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "PROTECT_ALL") {
      const minutes = Math.max(1, Number(message.minutes) || 10);
      const protectedTabs = await protectEveryCompatibleTab(minutes);

      sendResponse({
        ok: true,
        count: Object.keys(protectedTabs).length
      });
      return;
    }

    if (message?.type === "UNPROTECT_TAB") {
      const tabId = Number(message.tabId);
      const protectedTabs = { ...state.protectedTabs };

      delete protectedTabs[String(tabId)];

      await chrome.storage.local.set({
        protectAll: false,
        protectedTabs
      });

      await unprotectTabRuntime(tabId);

      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "UNPROTECT_ALL") {
      const tabIds = Object.keys(state.protectedTabs).map(Number);

      await chrome.storage.local.set({
        protectAll: false,
        protectedTabs: {}
      });

      for (const tabId of tabIds) {
        await unprotectTabRuntime(tabId);
      }

      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "LOCK_NOW") {
      const tabId = Number(message.tabId);

      try {
        await chrome.tabs.sendMessage(tabId, { type: "LOCK_NOW" });
        sendResponse({ ok: true });
      } catch (error) {
        sendResponse({ ok: false, error: String(error) });
      }
      return;
    }

    if (message?.type === "LOCK_ALL_NOW") {
      let lockedCount = 0;

      for (const tabIdStr of Object.keys(state.protectedTabs)) {
        try {
          await chrome.tabs.sendMessage(Number(tabIdStr), {
            type: "LOCK_NOW"
          });
          lockedCount++;
        } catch (_) {}
      }

      sendResponse({ ok: true, count: lockedCount });
      return;
    }
  })();

  return true;
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const state = await getState();
  if (!state.protectedTabs[String(tabId)]) return;

  const protectedTabs = { ...state.protectedTabs };
  delete protectedTabs[String(tabId)];
  await saveProtectedTabs(protectedTabs);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete") return;

  const state = await getState();
  const allowed = isAllowedUrl(tab.url || "");

  if (state.protectAll && allowed) {
    const minutes = Math.max(1, Number(state.allTabsMinutes) || 10);
    const protectedTabs = { ...state.protectedTabs };
    const key = String(tabId);
    const existing = protectedTabs[key];

    // Não sobrescreve a origem/configuração de uma proteção manual.
    if (!existing || existing.source !== "individual") {
      protectedTabs[key] = {
        minutes,
        title: tab.title || "",
        url: tab.url || "",
        protectedAt: existing?.protectedAt || Date.now(),
        source: "all"
      };

      await saveProtectedTabs(protectedTabs);
    }

    // Enquanto o modo global estiver ligado, usa o tempo global.
    await configureTab(tabId, minutes, state);
    return;
  }

  const cfg = state.protectedTabs[String(tabId)];
  if (cfg && allowed) {
    await configureTab(tabId, cfg.minutes, state);
  }
});


chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason !== "install") return;

  const language = detectBrowserLanguage();

  // No primeiro uso, o idioma parte automaticamente do navegador.
  // PT-BR => Português. Qualquer outro => Inglês.
  await chrome.storage.local.set({ language });
});
