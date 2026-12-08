/* ============================================================================
   Luar3dLab — static site behaviour
   No dependencies · ES6 · GitHub Pages friendly
   ============================================================================ */

(() => {
  "use strict";

  const CONFIG = {
    supportedLanguages: ["en", "it", "es"],
    defaultLanguage: "en",
    storageKey: "luar3dlab.language",
    email: "info@luar3dlab.com",
    whatsappNumber: "393520443750",
    whatsappDisplay: "+39 352 044 3750",
    formspreeFallbackToken: "[FORMSPREE_URL]",
  };

  const state = {
    language: CONFIG.defaultLanguage,
    dictionary: {},
    requestId: 0,
    lastSubmission: null,
    lastSummary: "",
    fallbackMode: "",
    submitting: false,
  };

  const dictionaries = new Map();
  const bundledDictionaries = window.LUAR3DLAB_DICTIONARIES || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  document.addEventListener("DOMContentLoaded", init);

  /* -----------------------------------------------------------------------
     Boot
     ----------------------------------------------------------------------- */

  async function init() {
    updateYear();
    initHeaderScroll();
    initMobileMenu();
    initTabs();
    initLanguageControls();
    initWhatsAppLinks();
    initForm();
    initReveal();

    const initialLanguage = getInitialLanguage();
    await setLanguage(initialLanguage, { persist: false, announce: false });
    void preloadRemainingLanguages();
  }

  function updateYear() {
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* -----------------------------------------------------------------------
     Language and translations
     ----------------------------------------------------------------------- */

  function getInitialLanguage() {
    try {
      const saved = window.localStorage.getItem(CONFIG.storageKey);
      if (saved && CONFIG.supportedLanguages.includes(saved)) return saved;
    } catch {
      /* Storage can be unavailable in private or file contexts. */
    }

    const candidates = [
      ...(Array.isArray(navigator.languages) ? navigator.languages : []),
      navigator.language,
      navigator.userLanguage,
    ].filter(Boolean);

    for (const candidate of candidates) {
      const base = String(candidate).toLowerCase().split("-")[0];
      if (CONFIG.supportedLanguages.includes(base)) return base;
    }

    return CONFIG.defaultLanguage;
  }

  function initLanguageControls() {
    $$(".lang-btn").forEach((button) => {
      button.addEventListener("click", () => {
        const language = button.dataset.lang;
        if (language) void setLanguage(language, { persist: true, announce: true });
      });
    });
  }

  async function setLanguage(language, options = {}) {
    let target = CONFIG.supportedLanguages.includes(language)
      ? language
      : CONFIG.defaultLanguage;

    const requestId = ++state.requestId;
    const baseDictionary = await loadDictionary(CONFIG.defaultLanguage);
    let targetDictionary = target === CONFIG.defaultLanguage
      ? baseDictionary
      : await loadDictionary(target);

    if (requestId !== state.requestId) return;

    if (!targetDictionary && baseDictionary && target !== CONFIG.defaultLanguage) {
      showTranslationWarning();
      target = CONFIG.defaultLanguage;
      targetDictionary = baseDictionary;
    }

    if (!baseDictionary || !targetDictionary) {
      showTranslationWarning();
      return;
    }

    const merged = target === CONFIG.defaultLanguage
      ? { ...baseDictionary }
      : { ...baseDictionary, ...targetDictionary };

    state.language = target;
    state.dictionary = merged;

    applyLanguage(target, merged);

    if (options.persist !== false) {
      try {
        window.localStorage.setItem(CONFIG.storageKey, target);
      } catch {
        /* Ignore storage failures. */
      }
    }

    hideTranslationWarning();
  }

  async function preloadRemainingLanguages() {
    await Promise.allSettled(
      CONFIG.supportedLanguages.map((language) => loadDictionary(language))
    );
  }

  async function loadDictionary(language) {
    if (dictionaries.has(language)) return dictionaries.get(language);

    const data = bundledDictionaries[language];
    if (data) {
      dictionaries.set(language, data);
      return data;
    }

    console.warn(`[Luar3dLab] Missing ${language} dictionary.`);
    return null;
  }

  function applyLanguage(language, dictionary) {
    document.documentElement.lang = language;
    document.documentElement.dataset.lang = language;

    const title = dictionary["meta.title"];
    if (title) document.title = title;

    const description = dictionary["meta.description"];
    const descriptionElement = $("#meta-description");
    if (description && descriptionElement) descriptionElement.setAttribute("content", description);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (title && ogTitle) ogTitle.setAttribute("content", title);
    if (description && ogDescription) ogDescription.setAttribute("content", description);

    $$("[data-i18n]").forEach((element) => {
      const key = element.getAttribute("data-i18n");
      const value = dictionary[key];
      if (typeof value === "string") element.textContent = value;
    });

    $$("[data-i18n-aria]").forEach((element) => {
      const key = element.getAttribute("data-i18n-aria");
      const value = dictionary[key];
      if (typeof value === "string") element.setAttribute("aria-label", value);
    });

    $$("[data-i18n-placeholder]").forEach((element) => {
      const key = element.getAttribute("data-i18n-placeholder");
      const value = dictionary[key];
      if (typeof value === "string") element.setAttribute("placeholder", value);
    });

    $$("[data-i18n-alt]").forEach((element) => {
      const key = element.getAttribute("data-i18n-alt");
      const value = dictionary[key];
      if (typeof value === "string") element.setAttribute("alt", value);
    });

    $$("[data-i18n-title]").forEach((element) => {
      const key = element.getAttribute("data-i18n-title");
      const value = dictionary[key];
      if (typeof value === "string") element.setAttribute("title", value);
    });

    $$(".lang-btn").forEach((button) => {
      const isActive = button.dataset.lang === language;
      button.setAttribute("aria-pressed", String(isActive));
    });

    updateHiddenFields();
    updateWhatsAppLinks();
    updateMenuLabel();
    refreshVisibleErrors();
    refreshOpenFallback();
  }

  function showTranslationWarning() {
    const warning = $("#translationWarning");
    if (!warning) return;
    warning.hidden = false;

    const closeButton = warning.querySelector("button");
    if (closeButton && !closeButton.dataset.bound) {
      closeButton.dataset.bound = "true";
      closeButton.addEventListener("click", () => {
        warning.hidden = true;
      });
    }
  }

  function hideTranslationWarning() {
    const warning = $("#translationWarning");
    if (warning) warning.hidden = true;
  }

  /* -----------------------------------------------------------------------
     Header, mobile navigation and reveal motion
     ----------------------------------------------------------------------- */

  function initHeaderScroll() {
    const header = $("#siteHeader");
    if (!header) return;

    const update = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function initMobileMenu() {
    const toggle = $("#menuToggle");
    const nav = $("#siteNav");
    if (!toggle || !nav) return;

    const isOpen = () => document.body.classList.contains("menu-open");

    const setMenu = (open, returnFocus = false) => {
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      updateMenuLabel();

      if (open) {
        window.requestAnimationFrame(() => {
          const firstLink = nav.querySelector("a");
          if (firstLink) firstLink.focus();
        });
      } else if (returnFocus) {
        toggle.focus();
      }
    };

    toggle.addEventListener("click", () => setMenu(!isOpen()));

    nav.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (link) setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        setMenu(false, true);
      }
    });

    document.addEventListener("click", (event) => {
      if (!isOpen()) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      setMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980 && isOpen()) setMenu(false);
    });
  }

  function updateMenuLabel() {
    const toggle = $("#menuToggle");
    if (!toggle) return;

    const isOpen = document.body.classList.contains("menu-open");
    const label = isOpen
      ? state.dictionary["nav.close"] || "Close menu"
      : state.dictionary["nav.menu"] || "Open menu";

    toggle.setAttribute("aria-label", label);
  }

  function initTabs() {
    $$("[data-tabs]").forEach((tabGroup) => {
      const tabs = $$('[role="tab"]', tabGroup);
      const panels = tabs
        .map((tab) => document.getElementById(tab.getAttribute("aria-controls")))
        .filter(Boolean);

      if (!tabs.length || !panels.length) return;

      const activate = (index, focusTab) => {
        tabs.forEach((tab, tabIndex) => {
          const selected = tabIndex === index;
          tab.setAttribute("aria-selected", String(selected));
          tab.tabIndex = selected ? 0 : -1;
          if (panels[tabIndex]) panels[tabIndex].hidden = !selected;
        });

        if (focusTab) tabs[index].focus();
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activate(index, false));

        tab.addEventListener("keydown", (event) => {
          const key = event.key;
          let nextIndex = index;

          if (key === "ArrowRight" || key === "ArrowDown") {
            nextIndex = (index + 1) % tabs.length;
          } else if (key === "ArrowLeft" || key === "ArrowUp") {
            nextIndex = (index - 1 + tabs.length) % tabs.length;
          } else if (key === "Home") {
            nextIndex = 0;
          } else if (key === "End") {
            nextIndex = tabs.length - 1;
          } else {
            return;
          }

          event.preventDefault();
          activate(nextIndex, true);
        });
      });

      const initiallySelected = tabs.findIndex(
        (tab) => tab.getAttribute("aria-selected") === "true"
      );
      activate(initiallySelected >= 0 ? initiallySelected : 0, false);
    });
  }

  function initReveal() {
    const elements = $$("[data-reveal]");
    if (!elements.length) return;

    const reduceMotion = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    document.documentElement.classList.add("reveal-armed");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
    );

    elements.forEach((element) => observer.observe(element));
  }

  /* -----------------------------------------------------------------------
     WhatsApp helpers
     ----------------------------------------------------------------------- */

  function initWhatsAppLinks() {
    updateWhatsAppLinks();
  }

  function updateWhatsAppLinks() {
    const message = state.dictionary["contact.whatsappText"]
      || "Hello Luar3dLab, I need a quote for a custom or discontinued plastic part.";
    const href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

    $$("[data-whatsapp]").forEach((link) => {
      link.setAttribute("href", href);
      if (!link.hasAttribute("target")) link.setAttribute("target", "_blank");
      if (!link.hasAttribute("rel")) link.setAttribute("rel", "noopener");
    });
  }

  /* -----------------------------------------------------------------------
     Quote form
     ----------------------------------------------------------------------- */

  const formFields = {};

  function initForm() {
    const form = $("#quoteForm");
    if (!form) return;

    formFields.workshop = {
      input: $("#workshopName"),
      error: $("#workshopNameError"),
      validate: (value) => (value.trim() ? "" : "form.error.required"),
    };
    formFields.contact = {
      input: $("#contact"),
      error: $("#contactError"),
      validate: (value) => {
        if (!value.trim()) return "form.error.required";
        return looksLikeContact(value.trim()) ? "" : "form.error.contact";
      },
    };
    formFields.source = {
      input: $("#partSource"),
      error: $("#partSourceError"),
      validate: (value) => (value ? "" : "form.error.select"),
    };
    formFields.quantity = {
      input: $("#quantity"),
      error: $("#quantityError"),
      validate: (value) => {
        const number = Number(value);
        return Number.isInteger(number) && number >= 1 && number <= 9999
          ? ""
          : "form.error.quantity";
      },
    };
    formFields.environment = {
      input: $("#environment"),
      error: $("#environmentError"),
      validate: (value) => (value ? "" : "form.error.select"),
    };
    formFields.consent = {
      input: $("#consent"),
      error: $("#consentError"),
      validate: (_, input) => (input.checked ? "" : "form.error.consent"),
    };

    Object.values(formFields).forEach((field) => {
      if (!field.input) return;
      const eventName = field.input.tagName === "SELECT" || field.input.type === "checkbox"
        ? "change"
        : "input";
      field.input.addEventListener(eventName, () => clearOneError(field));
    });

    form.addEventListener("submit", handleFormSubmit);

    const sendAnother = $("#sendAnother");
    if (sendAnother) {
      sendAnother.addEventListener("click", () => {
        resetFormView();
        const firstInput = $("#workshopName");
        if (firstInput) firstInput.focus();
      });
    }

    const copyButton = $("#copySummary");
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const copied = await copyToClipboard(state.lastSummary);
        const message = $("#fallbackMessage");
        const label = copyButton.querySelector(".copy-label");
        if (!copied) {
          if (message) message.textContent = state.dictionary["form.fallback.copyError"] || "Copy failed. Select the summary manually.";
          return;
        }
        if (message) message.textContent = state.dictionary["form.fallback.copied"] || "Summary copied";
        if (label) label.textContent = state.dictionary["form.fallback.copied"] || "Summary copied";
        window.setTimeout(() => {
          if (label) label.textContent = state.dictionary["form.fallback.copy"] || "Copy summary";
        }, 2200);
      });
    }

    const draftEmail = $("#draftEmail");
    const draftWhatsapp = $("#draftWhatsapp");
    [draftEmail, draftWhatsapp].forEach((link) => {
      if (!link) return;
      link.addEventListener("click", () => {
        const message = $("#fallbackMessage");
        if (message) {
          message.textContent = state.dictionary["form.fallback.draftOpened"]
            || "Draft opened. Add your files before sending.";
        }
      });
    });

    updateHiddenFields();
  }

  function looksLikeContact(value) {
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const phone = /^\+?[\d\s().-]{6,}$/;
    return email.test(value) || phone.test(value);
  }

  function validateForm() {
    let firstInvalid = null;

    Object.values(formFields).forEach((field) => {
      if (!field.input) return;
      clearOneError(field);

      const value = field.input.type === "checkbox"
        ? field.input.checked
        : field.input.value;
      const errorKey = field.validate(value, field.input);

      if (!errorKey) return;

      if (field.error) {
        field.error.textContent = state.dictionary[errorKey] || "Required.";
        field.error.dataset.errorKey = errorKey;
      }
      field.input.setAttribute("aria-invalid", "true");
      if (!firstInvalid) firstInvalid = field.input;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }

    return true;
  }

  function clearOneError(field) {
    if (!field) return;
    if (field.input) field.input.removeAttribute("aria-invalid");
    if (field.error) {
      field.error.textContent = "";
      delete field.error.dataset.errorKey;
    }
  }

  function clearAllErrors() {
    Object.values(formFields).forEach(clearOneError);
  }

  function refreshVisibleErrors() {
    $$(".field-error[data-error-key]").forEach((element) => {
      const key = element.dataset.errorKey;
      if (key) element.textContent = state.dictionary[key] || "";
    });
  }

  function collectFormData() {
    const sourceKey = $("#partSource")?.value || "";
    const environmentKey = $("#environment")?.value || "";

    return {
      workshop: $("#workshopName")?.value.trim() || "",
      contact: $("#contact")?.value.trim() || "",
      sourceKey,
      environmentKey,
      quantity: $("#quantity")?.value.trim() || "",
      fileReference: $("#fileRef")?.value.trim() || "",
      notes: $("#notes")?.value.trim() || "",
      language: state.language,
    };
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (state.submitting) return;

    const form = $("#quoteForm");
    if (!form) return;

    if (!validateForm()) {
      setStatus(state.dictionary["form.error.fix"] || "Check the highlighted fields.");
      return;
    }

    const data = collectFormData();
    state.lastSubmission = data;
    state.fallbackMode = "";

    if (!isEndpointConfigured(form)) {
      showFallback(data, "ready");
      return;
    }

    setSubmitting(true);
    setStatus(state.dictionary["form.sending"] || "Preparing...");

    try {
      const body = new FormData(form);
      body.set("_language", state.language);
      body.set("_subject", state.dictionary["form.subject"] || "New quote request — Luar3dLab");

      const response = await fetch(form.getAttribute("action"), {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Form endpoint returned HTTP ${response.status}`);
      }

      showSuccess();
    } catch (error) {
      console.warn("[Luar3dLab] Form submission failed; using draft fallback.", error);
      showFallback(data, "error");
    } finally {
      setSubmitting(false);
    }
  }

  function isEndpointConfigured(form) {
    const action = form.getAttribute("action") || "";
    return /^https?:\/\//i.test(action)
      && !action.includes(CONFIG.formspreeFallbackToken)
      && !action.toLowerCase().includes("formspree_url");
  }

  function setSubmitting(submitting) {
    state.submitting = submitting;

    const submit = $("#formSubmit");
    const label = submit?.querySelector(".submit-label");
    if (!submit || !label) return;

    submit.disabled = submitting;
    submit.setAttribute("aria-busy", String(submitting));
    label.textContent = submitting
      ? state.dictionary["form.sending"] || "Preparing..."
      : state.dictionary["form.submit"] || "Request a quote";
  }

  function buildSummary(data) {
    const dictionary = state.dictionary;
    const t = (key) => dictionary[key] || "";
    const empty = t("form.summary.none") || "—";
    const sourceKey = data.sourceKey ? `form.source.${data.sourceKey}` : "";
    const environmentKey = data.environmentKey ? `form.env.${data.environmentKey}` : "";
    const source = sourceKey ? dictionary[sourceKey] || data.sourceKey : empty;
    const environment = environmentKey
      ? dictionary[environmentKey] || data.environmentKey
      : empty;

    const lines = [
      t("form.summary.heading") || "New quote request — Luar3dLab",
      "",
      `${t("form.summary.workshop") || "Workshop"}: ${data.workshop || empty}`,
      `${t("form.summary.contact") || "Contact"}: ${data.contact || empty}`,
      `${t("form.summary.source") || "Part source"}: ${source}`,
      `${t("form.summary.quantity") || "Quantity"}: ${data.quantity || empty}`,
      `${t("form.summary.environment") || "Environment"}: ${environment}`,
      `${t("form.summary.fileRef") || "File reference"}: ${data.fileReference || empty}`,
      `${t("form.summary.notes") || "Notes"}: ${data.notes || empty}`,
      `${t("form.summary.language") || "Language"}: ${state.language.toUpperCase()}`,
      "",
      t("form.summary.filesNote") || "Files to attach: STL, STEP, 3MF, JPG, PNG or PDF.",
    ];

    return lines.join("\n");
  }

  function updateDraftLinks(data) {
    state.lastSummary = buildSummary(data);

    const subject = encodeURIComponent(
      state.dictionary["form.subject"] || "New quote request — Luar3dLab"
    );
    const body = encodeURIComponent(state.lastSummary);
    const emailLink = $("#draftEmail");
    if (emailLink) emailLink.href = `mailto:${CONFIG.email}?subject=${subject}&body=${body}`;

    const whatsappLink = $("#draftWhatsapp");
    if (whatsappLink) {
      whatsappLink.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${body}`;
    }

    const preview = $("#summaryPreview");
    if (preview) preview.textContent = state.lastSummary;
  }

  function showFallback(data, mode, options = {}) {
    const form = $("#quoteForm");
    const fallback = $("#formFallback");
    const success = $("#formSuccess");
    if (!form || !fallback || !success) return;

    state.lastSubmission = data;
    state.fallbackMode = mode;

    success.hidden = true;
    fallback.hidden = false;
    fallback.classList.toggle("is-error", mode === "error");

    updateDraftLinks(data);

    const title = $("#formFallbackTitle");
    const lead = $("#formFallbackLead");
    if (title) {
      title.textContent = mode === "error"
        ? state.dictionary["form.fallback.errorTitle"] || "Direct endpoint unavailable"
        : state.dictionary["form.fallback.title"] || "Your request is ready";
    }
    if (lead) {
      lead.textContent = mode === "error"
        ? state.dictionary["form.fallback.errorLead"]
          || "The direct endpoint did not respond. Use an email or WhatsApp draft below."
        : state.dictionary["form.fallback.lead"]
          || "This static site cannot send email by itself. Open a draft, attach your files and send it.";
    }

    const message = $("#fallbackMessage");
    if (message) message.textContent = "";

    if (options.focus !== false) {
      fallback.focus({ preventScroll: true });
      fallback.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    setStatus(title?.textContent || "");
  }

  function refreshOpenFallback() {
    const fallback = $("#formFallback");
    if (!fallback || fallback.hidden || !state.lastSubmission) return;

    updateDraftLinks(state.lastSubmission);
    showFallback(state.lastSubmission, state.fallbackMode, { focus: false });
  }

  function showSuccess() {
    const form = $("#quoteForm");
    const fallback = $("#formFallback");
    const success = $("#formSuccess");
    if (!form || !fallback || !success) return;

    form.hidden = true;
    fallback.hidden = true;
    success.hidden = false;
    form.reset();
    clearAllErrors();
    updateHiddenFields();
    state.lastSubmission = null;
    state.lastSummary = "";
    state.fallbackMode = "";

    success.focus({ preventScroll: true });
    success.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setStatus(state.dictionary["form.success.title"] || "Request received");
  }

  function resetFormView() {
    const form = $("#quoteForm");
    const fallback = $("#formFallback");
    const success = $("#formSuccess");
    if (!form || !fallback || !success) return;

    form.hidden = false;
    fallback.hidden = true;
    success.hidden = true;
    form.reset();
    clearAllErrors();
    updateHiddenFields();
    state.lastSubmission = null;
    state.lastSummary = "";
    state.fallbackMode = "";
    setStatus("");

    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateHiddenFields() {
    const subject = state.dictionary["form.subject"] || "New quote request — Luar3dLab";
    const subjectInput = $("#formSubject");
    const languageInput = $("#formLanguage");
    if (subjectInput) subjectInput.value = subject;
    if (languageInput) languageInput.value = state.language;
  }

  function setStatus(message) {
    const status = $("#formStatus");
    if (status) status.textContent = message;
  }

  async function copyToClipboard(text) {
    if (!text) return false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* Fall back to a temporary textarea. */
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }
})();
