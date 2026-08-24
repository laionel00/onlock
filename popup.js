
const TRANSLATIONS = {
  pt_BR: {
    language: "Idioma",
    detectedLanguage: "Idioma detectado do navegador",
    automaticLanguage: "Automático pelo navegador",
    firstAccess: "Primeiro acesso",
    createMasterPassword: "Crie a senha principal da extensão.",
    newPassword: "Nova senha",
    confirmPassword: "Confirmar senha",
    minimumFour: "Mínimo de 4 caracteres",
    typeAgain: "Digite novamente",
    createPassword: "Criar senha",
    extensionLocked: "Extensão bloqueada",
    enterToAccess: "Digite sua senha para acessar as configurações.",
    password: "Senha",
    enterPassword: "Digite sua senha",
    enter: "Entrar",
    chooseTabAndTime: "Escolha a aba e o tempo.",
    lockExtension: "Bloquear extensão",
    blockAllTabs: "Bloquear todas as abas",
    blockAllHint: "Inclui novas abas abertas depois.",
    no: "Não",
    yes: "Sim",
    tabToProtect: "Aba para proteger",
    lockAfter: "Bloquear após",
    minutesWithoutInteraction: "minutos sem interação",
    tabUnlockPassword: "Senha para desbloquear a aba",
    canUseSamePassword: "Pode usar a mesma senha",
    protectTab: "Proteger aba",
    protectAll: "Proteger todas as abas",
    lockNow: "Bloquear agora",
    removeProtection: "Remover proteção",
    removeAllProtection: "Remover proteção de todas",
    protectedTabs: "Abas protegidas",
    extensionPassword: "Senha da extensão",
    confirmNewPassword: "Confirmar nova senha",
    changeExtensionPassword: "Alterar senha da extensão",
    internalPagesNote: "Páginas internas como chrome:// e opera:// não podem ser protegidas.",
    noCompatibleTabs: "Nenhuma aba compatível",
    noProtectedTabs: "Nenhuma aba protegida.",
    allTabsModeActive: "Modo todas as abas ativo",
    min: "min",
    chooseValidTab: "Escolha uma aba válida.",
    invalidTab: "Essa aba não pode ser protegida.",
    passwordMin: "A senha deve ter pelo menos 4 caracteres.",
    defineUnlockPassword: "Defina uma senha para desbloquear as abas.",
    tabProtectionEnabled: "Proteção ativada: {minutes} min.",
    allProtectionEnabled: "{count} abas protegidas. Novas abas também serão protegidas.",
    protectionRemoved: "Proteção removida dessa aba.",
    allProtectionRemoved: "Proteção removida de todas as abas.",
    protectFirst: "Primeiro proteja essa aba.",
    noProtectedToLock: "Não há abas protegidas para bloquear.",
    tabLocked: "Aba bloqueada.",
    tabsLocked: "{count} abas bloqueadas.",
    couldNotLock: "Não foi possível bloquear a aba.",
    useFour: "Use uma senha com pelo menos 4 caracteres.",
    passwordsMismatch: "As senhas não coincidem.",
    wrongPassword: "Senha incorreta.",
    typePassword: "Digite a senha.",
    passwordChanged: "Senha da extensão alterada.",
    allModeDisabled: "Modo todas as abas desativado. As proteções globais foram removidas."
  },

  en: {
    language: "Language",
    detectedLanguage: "Browser language detected",
    automaticLanguage: "Automatic from browser",
    firstAccess: "First access",
    createMasterPassword: "Create the extension master password.",
    newPassword: "New password",
    confirmPassword: "Confirm password",
    minimumFour: "Minimum 4 characters",
    typeAgain: "Type it again",
    createPassword: "Create password",
    extensionLocked: "Extension locked",
    enterToAccess: "Enter your password to access settings.",
    password: "Password",
    enterPassword: "Enter your password",
    enter: "Sign in",
    chooseTabAndTime: "Choose the tab and timeout.",
    lockExtension: "Lock extension",
    blockAllTabs: "Lock all tabs",
    blockAllHint: "New tabs opened later are included.",
    no: "No",
    yes: "Yes",
    tabToProtect: "Tab to protect",
    lockAfter: "Lock after",
    minutesWithoutInteraction: "minutes without interaction",
    tabUnlockPassword: "Password to unlock the tab",
    canUseSamePassword: "You can use the same password",
    protectTab: "Protect tab",
    protectAll: "Protect all tabs",
    lockNow: "Lock now",
    removeProtection: "Remove protection",
    removeAllProtection: "Remove protection from all",
    protectedTabs: "Protected tabs",
    extensionPassword: "Extension password",
    confirmNewPassword: "Confirm new password",
    changeExtensionPassword: "Change extension password",
    internalPagesNote: "Internal pages such as chrome:// and opera:// cannot be protected.",
    noCompatibleTabs: "No compatible tabs",
    noProtectedTabs: "No protected tabs.",
    allTabsModeActive: "All-tabs mode active",
    min: "min",
    chooseValidTab: "Choose a valid tab.",
    invalidTab: "This tab cannot be protected.",
    passwordMin: "The password must have at least 4 characters.",
    defineUnlockPassword: "Set a password to unlock tabs.",
    tabProtectionEnabled: "Protection enabled: {minutes} min.",
    allProtectionEnabled: "{count} tabs protected. New tabs will also be protected.",
    protectionRemoved: "Protection removed from this tab.",
    allProtectionRemoved: "Protection removed from all tabs.",
    protectFirst: "Protect this tab first.",
    noProtectedToLock: "There are no protected tabs to lock.",
    tabLocked: "Tab locked.",
    tabsLocked: "{count} tabs locked.",
    couldNotLock: "The tab could not be locked.",
    useFour: "Use a password with at least 4 characters.",
    passwordsMismatch: "Passwords do not match.",
    wrongPassword: "Incorrect password.",
    typePassword: "Enter the password.",
    passwordChanged: "Extension password changed.",
    allModeDisabled: "All-tabs mode disabled. Global tab protections were removed."
  }
};

const setupView = document.getElementById("setupView");
const loginView = document.getElementById("loginView");
const mainView = document.getElementById("mainView");

const languageSelect = document.getElementById("languageSelect");
const tabSelect = document.getElementById("tabSelect");
const minutesInput = document.getElementById("minutes");
const pinInput = document.getElementById("pin");
const statusEl = document.getElementById("status");
const protectedList = document.getElementById("protectedList");
const protectAllToggle = document.getElementById("protectAllToggle");
const allTabsState = document.getElementById("allTabsState");
const individualTabArea = document.getElementById("individualTabArea");
const protectButton = document.getElementById("protect");
const unprotectButton = document.getElementById("unprotect");

let tabsCache = [];
let currentLanguage = "en";
let lastState = null;

function t(key, vars = {}) {
  let value =
    TRANSLATIONS[currentLanguage]?.[key] ??
    TRANSLATIONS.pt_BR[key] ??
    key;

  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }

  return value;
}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getState() {
  return await chrome.runtime.sendMessage({ type: "GET_STATE" });
}

function showOnly(view) {
  [setupView, loginView, mainView].forEach(v => v.classList.add("hidden"));
  view.classList.remove("hidden");
}

function setMsg(el, text, error = false) {
  el.textContent = text;
  el.style.color = error ? "#ff9b9b" : "#aeb6c4";
}

function isAllowedUrl(url = "") {
  return url.startsWith("http://") || url.startsWith("https://");
}

function applyTranslations() {
  document.documentElement.lang = currentLanguage === "en" ? "en" : "pt-BR";

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    el.placeholder = t(key);
  });

  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.dataset.i18nTitle;
    el.title = t(key);
  });

  updateAllTabsUI();
}

function updateAllTabsUI() {
  const all = protectAllToggle.checked;

  tabSelect.disabled = all;
  individualTabArea.classList.toggle("disabled", all);

  allTabsState.textContent = all ? t("yes") : t("no");
  protectButton.textContent = all ? t("protectAll") : t("protectTab");
  unprotectButton.textContent = all ? t("removeAllProtection") : t("removeProtection");
}

async function loadTabs() {
  tabsCache = await chrome.tabs.query({});

  const currentTabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });
  const activeId = currentTabs[0]?.id;

  tabSelect.innerHTML = "";

  const allowedTabs = tabsCache.filter(tab =>
    tab.id && isAllowedUrl(tab.url || "")
  );

  for (const tab of allowedTabs) {
    const option = document.createElement("option");
    option.value = tab.id;

    let host = "";
    try {
      host = new URL(tab.url).hostname;
    } catch (_) {}

    option.textContent =
      `${tab.title || "Tab"}${host ? " — " + host : ""}`;

    if (tab.id === activeId) {
      option.selected = true;
    }

    tabSelect.appendChild(option);
  }

  if (!allowedTabs.length) {
    const option = document.createElement("option");
    option.textContent = t("noCompatibleTabs");
    option.disabled = true;
    option.selected = true;
    tabSelect.appendChild(option);
  }
}

async function renderProtected() {
  const state = await getState();
  lastState = state;

  const entries = Object.entries(state.protectedTabs || {});
  protectedList.innerHTML = "";

  if (state.protectAll) {
    const badge = document.createElement("div");
    badge.className = "allModeBadge";
    badge.textContent = t("allTabsModeActive");
    protectedList.appendChild(badge);
  }

  if (!entries.length) {
    const empty = document.createElement("div");
    empty.textContent = t("noProtectedTabs");
    protectedList.appendChild(empty);
    return;
  }

  for (const [tabId, cfg] of entries) {
    const item = document.createElement("div");
    item.className = "item";

    let title = cfg.title || `Tab ${tabId}`;

    try {
      const tab = await chrome.tabs.get(Number(tabId));
      if (tab?.title) title = tab.title;
    } catch (_) {}

    item.innerHTML = `<strong></strong><span></span>`;
    item.querySelector("strong").textContent = title;
    item.querySelector("span").textContent = `${cfg.minutes} ${t("min")}`;

    protectedList.appendChild(item);
  }
}

async function openMain() {
  showOnly(mainView);
  await loadTabs();

  const state = await getState();
  lastState = state;

  protectAllToggle.checked = Boolean(state.protectAll);

  if (state.protectAll && state.allTabsMinutes) {
    minutesInput.value = state.allTabsMinutes;
  }

  updateAllTabsUI();
  await renderProtected();
}

languageSelect.addEventListener("change", async () => {
  currentLanguage = languageSelect.value === "en" ? "en" : "pt_BR";
  applyTranslations();
  await chrome.runtime.sendMessage({
    type: "SET_LANGUAGE",
    language: currentLanguage
  });

  await loadTabs();
  await renderProtected();
});

protectAllToggle.addEventListener("change", async () => {
  const wasAllActive = Boolean(lastState?.protectAll);

  if (!protectAllToggle.checked && wasAllActive) {
    await chrome.runtime.sendMessage({
      type: "DISABLE_ALL_MODE"
    });

    lastState = await getState();
    setMsg(statusEl, t("allModeDisabled"));
  }

  updateAllTabsUI();
});

document.getElementById("createPassword").addEventListener("click", async () => {
  const p1 = document.getElementById("setupPassword").value;
  const p2 = document.getElementById("setupPassword2").value;
  const msg = document.getElementById("setupStatus");

  if (p1.length < 4) {
    setMsg(msg, t("useFour"), true);
    return;
  }

  if (p1 !== p2) {
    setMsg(msg, t("passwordsMismatch"), true);
    return;
  }

  const hash = await sha256(p1);

  await chrome.runtime.sendMessage({
    type: "SET_ADMIN_PASSWORD_HASH",
    adminPasswordHash: hash
  });

  await chrome.runtime.sendMessage({
    type: "SET_PIN_HASH",
    pinHash: hash
  });

  await openMain();
});

document.getElementById("unlockExtension").addEventListener("click", async () => {
  const typed = document.getElementById("loginPassword").value;
  const msg = document.getElementById("loginStatus");
  const state = await getState();

  if (!typed) {
    setMsg(msg, t("typePassword"), true);
    return;
  }

  const hash = await sha256(typed);

  if (hash !== state.adminPasswordHash) {
    setMsg(msg, t("wrongPassword"), true);
    return;
  }

  document.getElementById("loginPassword").value = "";
  await openMain();
});

document.getElementById("loginPassword").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    document.getElementById("unlockExtension").click();
  }
});

document.getElementById("lockExtension").addEventListener("click", () => {
  showOnly(loginView);
  document.getElementById("loginPassword").focus();
});

protectButton.addEventListener("click", async () => {
  const minutes = Math.max(1, Number(minutesInput.value) || 10);
  const typedPin = pinInput.value.trim();

  if (typedPin) {
    if (typedPin.length < 4) {
      setMsg(statusEl, t("passwordMin"), true);
      return;
    }

    const pinHash = await sha256(typedPin);
    await chrome.runtime.sendMessage({
      type: "SET_PIN_HASH",
      pinHash
    });
  }

  const state = await getState();

  if (!state.pinHash) {
    setMsg(statusEl, t("defineUnlockPassword"), true);
    return;
  }

  if (protectAllToggle.checked) {
    const result = await chrome.runtime.sendMessage({
      type: "PROTECT_ALL",
      minutes
    });

    pinInput.value = "";
    lastState = await getState();

    setMsg(
      statusEl,
      t("allProtectionEnabled", { count: result?.count || 0 })
    );

    await renderProtected();
    return;
  }

  const tabId = Number(tabSelect.value);

  if (!tabId) {
    setMsg(statusEl, t("chooseValidTab"), true);
    return;
  }

  const selected = tabsCache.find(tab => tab.id === tabId);

  if (!selected || !isAllowedUrl(selected.url || "")) {
    setMsg(statusEl, t("invalidTab"), true);
    return;
  }

  const result = await chrome.runtime.sendMessage({
    type: "PROTECT_TAB",
    tabId,
    minutes,
    title: selected.title || "",
    url: selected.url || ""
  });

  if (!result?.ok) {
    setMsg(statusEl, t("invalidTab"), true);
    return;
  }

  pinInput.value = "";
  lastState = await getState();

  setMsg(
    statusEl,
    t("tabProtectionEnabled", { minutes })
  );

  await renderProtected();
});

unprotectButton.addEventListener("click", async () => {
  if (protectAllToggle.checked) {
    await chrome.runtime.sendMessage({
      type: "UNPROTECT_ALL"
    });

    protectAllToggle.checked = false;
    lastState = await getState();

    updateAllTabsUI();
    setMsg(statusEl, t("allProtectionRemoved"));
    await renderProtected();
    return;
  }

  const tabId = Number(tabSelect.value);
  if (!tabId) return;

  await chrome.runtime.sendMessage({
    type: "UNPROTECT_TAB",
    tabId
  });

  lastState = await getState();
  setMsg(statusEl, t("protectionRemoved"));
  await renderProtected();
});

document.getElementById("lockNow").addEventListener("click", async () => {
  if (protectAllToggle.checked) {
    const state = await getState();

    if (!Object.keys(state.protectedTabs || {}).length) {
      setMsg(statusEl, t("noProtectedToLock"), true);
      return;
    }

    const result = await chrome.runtime.sendMessage({
      type: "LOCK_ALL_NOW"
    });

    setMsg(
      statusEl,
      t("tabsLocked", { count: result?.count || 0 })
    );
    return;
  }

  const tabId = Number(tabSelect.value);
  if (!tabId) return;

  const state = await getState();

  if (!state.protectedTabs?.[String(tabId)]) {
    setMsg(statusEl, t("protectFirst"), true);
    return;
  }

  const result = await chrome.runtime.sendMessage({
    type: "LOCK_NOW",
    tabId
  });

  if (result?.ok) {
    setMsg(statusEl, t("tabLocked"));
  } else {
    setMsg(statusEl, t("couldNotLock"), true);
  }
});

document.getElementById("changeAdminPassword").addEventListener("click", async () => {
  const p1 = document.getElementById("newAdminPassword").value;
  const p2 = document.getElementById("newAdminPassword2").value;
  const msg = document.getElementById("passwordStatus");

  if (p1.length < 4) {
    setMsg(msg, t("useFour"), true);
    return;
  }

  if (p1 !== p2) {
    setMsg(msg, t("passwordsMismatch"), true);
    return;
  }

  const hash = await sha256(p1);

  await chrome.runtime.sendMessage({
    type: "SET_ADMIN_PASSWORD_HASH",
    adminPasswordHash: hash
  });

  document.getElementById("newAdminPassword").value = "";
  document.getElementById("newAdminPassword2").value = "";

  setMsg(msg, t("passwordChanged"));
});

(async function init() {
  const state = await getState();
  lastState = state;

  // O background já aplica a regra:
  // pt-BR => Português; qualquer outro idioma => Inglês.
  currentLanguage = state.language === "pt_BR" ? "pt_BR" : "en";
  languageSelect.value = currentLanguage;

  applyTranslations();

  if (!state.adminPasswordHash) {
    showOnly(setupView);
    document.getElementById("setupPassword").focus();
  } else {
    showOnly(loginView);
    document.getElementById("loginPassword").focus();
  }
})();
