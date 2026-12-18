/* Optional analytics: default deny, explicit consent only. */
(() => {
  "use strict";
  const KEY = "sr-privacy-choice-v1";
  const TTL = 180 * 24 * 60 * 60 * 1000;
  const TOKEN = "335e5c5f0e7b44e38f03c2e3c458755c";
  const notice = document.getElementById("privacy-notice");
  const status = document.getElementById("privacy-status");
  const allow = document.getElementById("privacy-allow");
  const decline = document.getElementById("privacy-decline");
  if (!notice || !status || !allow || !decline) return;
  let loaded = false;
  let lastTrigger = null;
  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(KEY) || "null");
      if (item && ["allow","decline"].includes(item.choice) &&
          Number.isFinite(item.at) && item.at <= Date.now() &&
          Date.now() - item.at < TTL) return item.choice;
    } catch (_) {}
    return null;
  }
  function save(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({choice, at: Date.now()}));
      return read() === choice;
    } catch (_) { return false; }
  }
  function start() {
    if (loaded || read() !== "allow") return;
    loaded = true;
    const script = document.createElement("script");
    script.id = "privacy-analytics-beacon";
    script.type = "module";
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.setAttribute("data-cf-beacon", JSON.stringify({token:TOKEN}));
    document.body.appendChild(script);
  }
  function show(trigger) {
    lastTrigger = trigger || null;
    const current = read();
    status.textContent = current === "allow" ? "Current choice: analytics allowed." :
      current === "decline" ? "Current choice: analytics declined." : "Analytics is off until you allow it.";
    notice.hidden = false;
    if (trigger) decline.focus();
  }
  function hide() {
    notice.hidden = true;
    if (lastTrigger) lastTrigger.focus();
    lastTrigger = null;
  }
  function choose(choice) {
    const saved = save(choice);
    if (!saved) {
      status.textContent = "Your browser could not save this choice. Analytics will not be enabled without a saved permission.";
      if (loaded && choice === "decline") {
        try { localStorage.removeItem(KEY); } catch (_) {}
        // If storage is unavailable or cannot be changed, reload with a session-independent opt-out flag.
        const url = new URL(location.href);
        url.searchParams.set("privacy", "off");
        location.replace(url.href);
      }
      return;
    }
    hide();
    if (choice === "decline" && loaded) {
      // Removing an executed script cannot undo its listeners. Reload without it.
      location.reload();
      return;
    }
    if (choice === "allow") start();
  }
  // Emergency opt-out when persistent browser storage cannot be modified.
  const forcedOff = new URL(location.href).searchParams.get("privacy") === "off";
  if (forcedOff) {
    try { localStorage.removeItem(KEY); } catch (_) {}
    status.textContent = "Analytics is disabled on this page.";
    notice.hidden = false;
    return;
  }
  allow.addEventListener("click", () => choose("allow"));
  decline.addEventListener("click", () => choose("decline"));
  document.querySelectorAll("[data-privacy-settings]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => show(button));
  });
  const choice = read();
  if (choice === "allow") start();
  else if (!choice) show(null);
  window.addEventListener("storage", event => {
    if (event.key !== KEY && event.key !== null) return;
    const next = read();
    if (loaded && next !== "allow") location.reload();
    else if (!next) show(null);
    else if (next === "allow") { hide(); start(); }
    else hide();
  });
})();