(() => {
  const script = document.currentScript;
  const key = script && script.dataset.key;
  if (!key || !/^[A-Za-z0-9_-]{24,80}$/.test(key)) return;
  const apiBase = new URL(script.src).origin;
  fetch(`${apiBase}/api/widget/`${encodeURIComponent(key)}/appearance`, { headers: { Accept: "application/json" }, cache: "no-store" })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data || !data.appearance) return;
      const remoteAppearance = data.appearance;
  const defaults = { primaryColor: "#173c2c", panelColor: "#ffffff", textColor: "#18231c", headerTitle: "Ask us anything", welcomeMessage: "Hi! Ask a question and I’ll look for an answer in our documentation.", launcherLabel: "Chat with us", headerImageUrl: "", launcherStyle: "bubble", launcherImageUrl: "" };

  const host = document.createElement("div");
  host.setAttribute("data-citable-widget", "true");
  host.style.cssText = "position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:2147483000;font-family:Inter,ui-sans-serif,system-ui,sans-serif;line-height:normal;pointer-events:none;";
  document.body.appendChild(host);
  const root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  const style = document.createElement("style");
  style.textContent = `
    :host{all:initial}
    *{box-sizing:border-box}
    .wrap{position:relative;display:flex;flex-direction:column;align-items:flex-end;gap:12px;pointer-events:none}
    button,input{font:inherit}
    button{cursor:pointer}
    .toggle{pointer-events:auto;display:flex;align-items:center;justify-content:center;gap:9px;min-height:54px;max-width:min(260px,calc(100vw - 24px));border:0;border-radius:999px;background:var(--cw-primary);color:#fff;padding:0 19px;font-size:14px;font-weight:650;box-shadow:0 8px 28px #0003;transition:transform .16s ease,box-shadow .16s ease}
    .toggle:hover{transform:translateY(-2px);box-shadow:0 12px 34px #0004}
    .toggle:focus-visible,.close:focus-visible,.send:focus-visible,.input:focus-visible{outline:3px solid color-mix(in srgb,var(--cw-primary),white 35%);outline-offset:2px}
    .toggle-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:50%;background:#ffffff24;font-size:19px;overflow:hidden}
    .toggle-icon img{width:100%;height:100%;object-fit:cover}
    .toggle-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .panel{pointer-events:auto;display:none;flex-direction:column;width:min(390px,calc(100vw - 24px));height:min(590px,calc(var(--cw-vh,100dvh) - 88px));min-height:min(330px,calc(var(--cw-vh,100dvh) - 88px));max-height:calc(var(--cw-vh,100dvh) - 88px);background:var(--cw-panel);color:var(--cw-text);border:1px solid #dfe5df;border-radius:20px;box-shadow:0 20px 64px #0003;overflow:hidden;transform-origin:bottom right;animation:pop .18s ease-out}
    .panel.open{display:flex}
    @keyframes pop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
    .head{display:flex;align-items:center;gap:11px;flex:0 0 auto;padding:16px;background:var(--cw-primary);color:white}
    .avatar{width:40px;height:40px;flex:0 0 40px;display:grid;place-items:center;border-radius:50%;background:#ffffff24;overflow:hidden;font-size:19px}
    .avatar img{width:100%;height:100%;object-fit:cover}
    .heading{min-width:0;flex:1}
    .title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px;font-weight:700;line-height:1.3}
    .sub{margin-top:4px;font-size:11px;font-weight:400;opacity:.8}
    .close{width:34px;height:34px;flex:0 0 34px;border:0;border-radius:50%;background:#ffffff1c;color:white;font-size:21px;line-height:1}
    .messages{padding:16px;overflow:auto;overscroll-behavior:contain;flex:1;min-height:0;background:var(--cw-panel);scrollbar-width:thin}
    .msg{max-width:92%;padding:12px 13px;border-radius:15px;margin:0 0 11px;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
    .bot{background:color-mix(in srgb,var(--cw-panel),var(--cw-text) 4%);border:1px solid color-mix(in srgb,var(--cw-panel),var(--cw-text) 12%);border-top-left-radius:5px}
    .user{background:var(--cw-primary);color:#fff;margin-left:auto;border-top-right-radius:5px}
    .cite{font-size:11px;color:var(--cw-primary);border-top:1px solid #00000018;margin-top:9px;padding-top:8px}
    .cite div+div{margin-top:5px}
    .form{display:flex;align-items:center;gap:8px;padding:12px;border-top:1px solid color-mix(in srgb,var(--cw-panel),var(--cw-text) 12%);background:var(--cw-panel);flex:0 0 auto}
    .input{min-width:0;flex:1;border:1px solid color-mix(in srgb,var(--cw-panel),var(--cw-text) 20%);border-radius:999px;padding:12px 14px;background:var(--cw-panel);color:var(--cw-text);font-size:13px;outline-color:var(--cw-primary)}
    .send{min-height:42px;border:0;border-radius:999px;background:var(--cw-primary);color:white;padding:0 16px;font-size:12px;font-weight:650}
    .send:disabled{opacity:.5;cursor:wait}
    .hint{flex:0 0 auto;font-size:10px;color:color-mix(in srgb,var(--cw-text),transparent 40%);padding:0 12px 10px;text-align:center;background:var(--cw-panel)}
    @media(max-width:480px){
      .wrap{gap:10px}
      .panel{width:calc(100vw - 24px);height:min(590px,calc(var(--cw-vh,100dvh) - 82px));max-height:calc(var(--cw-vh,100dvh) - 82px);min-height:min(300px,calc(var(--cw-vh,100dvh) - 82px));border-radius:18px}
      .toggle{min-height:50px}
    }
    @media(prefers-reduced-motion:reduce){.toggle,.panel{animation:none;transition:none}}
  `;
  root.appendChild(style);

  const wrap = document.createElement("div"); wrap.className = "wrap";
  const panel = document.createElement("section"); panel.className = "panel"; panel.setAttribute("aria-label", "Citable support chat"); panel.setAttribute("aria-hidden", "true");
  const head = document.createElement("div"); head.className = "head";
  const avatar = document.createElement("div"); avatar.className = "avatar";
  const heading = document.createElement("div"); heading.className = "heading";
  const title = document.createElement("div"); title.className = "title"; title.textContent = defaults.headerTitle;
  const sub = document.createElement("div"); sub.className = "sub"; sub.textContent = "Answers grounded in our help documents";
  heading.append(title, sub);
  const close = document.createElement("button"); close.className = "close"; close.type = "button"; close.textContent = "×"; close.setAttribute("aria-label", "Close chat");
  head.append(avatar, heading, close);

  const messages = document.createElement("div"); messages.className = "messages"; messages.setAttribute("aria-live", "polite");
  const intro = document.createElement("div"); intro.className = "msg bot"; intro.textContent = defaults.welcomeMessage; messages.appendChild(intro);
  const form = document.createElement("form"); form.className = "form";
  const input = document.createElement("input"); input.className = "input"; input.placeholder = "Type your question…"; input.maxLength = 2000; input.required = true; input.setAttribute("aria-label", "Your question");
  const send = document.createElement("button"); send.className = "send"; send.type = "submit"; send.textContent = "Send";
  form.append(input, send);
  const hint = document.createElement("div"); hint.className = "hint"; hint.textContent = "Answers include links to their source material.";
  panel.append(head, messages, form, hint);

  const toggle = document.createElement("button"); toggle.className = "toggle"; toggle.type = "button"; toggle.setAttribute("aria-expanded", "false");
  const toggleIcon = document.createElement("span"); toggleIcon.className = "toggle-icon";
  const toggleLabel = document.createElement("span"); toggleLabel.className = "toggle-label"; toggleLabel.textContent = defaults.launcherLabel;
  toggle.append(toggleIcon, toggleLabel);
  function setOpen(open) {
    panel.classList.toggle("open", open); panel.setAttribute("aria-hidden", String(!open));
    toggle.setAttribute("aria-expanded", String(open));
    if (open) { input.focus({ preventScroll: true }); messages.scrollTop = messages.scrollHeight; }
  }
  toggle.addEventListener("click", () => setOpen(!panel.classList.contains("open")));
  close.addEventListener("click", () => { setOpen(false); toggle.focus(); });
  wrap.append(panel, toggle); root.appendChild(wrap);

  function setAvatar(container, imageUrl, fallback) {
    container.replaceChildren();
    if (imageUrl) { const image = document.createElement("img"); image.src = imageUrl; image.alt = ""; image.referrerPolicy = "no-referrer"; container.appendChild(image); }
    else { container.textContent = fallback; }
  }
  function applyAppearance(value) {
    const a = { ...defaults, ...(value || {}) };
    const safeColor = value => /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : null;
    host.style.setProperty("--cw-primary", safeColor(a.primaryColor) || defaults.primaryColor);
    host.style.setProperty("--cw-panel", safeColor(a.panelColor) || defaults.panelColor);
    host.style.setProperty("--cw-text", safeColor(a.textColor) || defaults.textColor);
    title.textContent = typeof a.headerTitle === "string" ? a.headerTitle : defaults.headerTitle;
    intro.textContent = typeof a.welcomeMessage === "string" ? a.welcomeMessage : defaults.welcomeMessage;
    toggleLabel.textContent = typeof a.launcherLabel === "string" ? a.launcherLabel : defaults.launcherLabel;
    const headerImage = typeof a.headerImageUrl === "string" && /^https:\/\//i.test(a.headerImageUrl) ? a.headerImageUrl : "";
    setAvatar(avatar, headerImage, "✦");
    toggleIcon.replaceChildren();
    const launcherImage = typeof a.launcherImageUrl === "string" && /^https:\/\//i.test(a.launcherImageUrl) ? a.launcherImageUrl : "";
    const launcherStyle = ["bubble", "support", "robot", "text", "image"].includes(a.launcherStyle) ? a.launcherStyle : "bubble";
    if (launcherStyle === "image" && launcherImage) setAvatar(toggleIcon, launcherImage, "✦");
    else {
      toggleIcon.textContent = launcherStyle === "robot" ? "🤖" : launcherStyle === "support" ? "☏" : "▰";
      if (launcherStyle === "text") { toggleIcon.style.display = "none"; }
      else { toggleIcon.style.display = "grid"; }
    }
    toggle.style.padding = launcherStyle === "text" ? "0 22px" : "0 16px";
    toggle.style.minHeight = launcherStyle === "text" ? "46px" : "54px";
    toggle.setAttribute("aria-label", typeof a.launcherLabel === "string" && a.launcherLabel ? a.launcherLabel : "Open chat");
  }
  applyAppearance(remoteAppearance);

  function updateViewportHeight() {
    const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    host.style.setProperty("--cw-vh", Math.max(240, Math.round(viewportHeight)) + "px");
  }
  updateViewportHeight();
  window.addEventListener("resize", updateViewportHeight, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", updateViewportHeight, { passive: true });



  function addMessage(text, type, citations) {
    const item = document.createElement("div"); item.className = `msg ${type}`; item.textContent = text;
    if (citations && citations.length) {
      const cite = document.createElement("div"); cite.className = "cite";
      citations.forEach(source => { const line = document.createElement("div"); line.textContent = `Source: ${source.sourceTitle || "Help document"}${source.anchor ? ` · ${source.anchor}` : ""}${source.quote ? ` — “${source.quote}”` : ""}`; cite.appendChild(line); });
      item.appendChild(cite);
    }
    messages.appendChild(item); messages.scrollTop = messages.scrollHeight;
  }
  form.addEventListener("submit", async event => {
    event.preventDefault(); const question = input.value.trim(); if (!question || send.disabled) return;
    addMessage(question, "user"); input.value = ""; send.disabled = true; send.textContent = "…";
    try {
      const response = await fetch(`${apiBase}/api/widget/${encodeURIComponent(key)}/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Unable to answer right now.");
      addMessage(data.covered && data.answer ? data.answer : "I could not find a reliable answer in our documentation. Please contact the team for help.", "bot", data.citations);
    } catch (error) { addMessage(error instanceof Error ? error.message : "Unable to connect. Please try again.", "bot"); }
    finally { send.disabled = false; send.textContent = "Send"; input.focus({ preventScroll: true }); }
  });
})();

    });
})();
