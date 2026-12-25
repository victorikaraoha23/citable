(() => {
  const script = document.currentScript;
  const key = script && script.dataset.key;
  if (!key || !/^[A-Za-z0-9_-]{24,80}$/.test(key)) return;
  const apiBase = new URL(script.src).origin;
  const appearanceDefaults = { primaryColor:'#173c2c', panelColor:'#ffffff', textColor:'#18231c', headerTitle:'Ask us anything', welcomeMessage:'Hi! Ask a question and I’ll look for an answer in our documentation.', launcherLabel:'Chat with us', headerImageUrl:'' };
  const host = document.createElement('div');
  host.style.position = 'fixed'; host.style.right = 'clamp(12px, 2vw, 20px)'; host.style.bottom = 'clamp(12px, 2vh, 20px)';
  host.style.zIndex = '2147483000'; host.style.fontFamily = 'Inter, ui-sans-serif, system-ui, sans-serif';
  document.body.appendChild(host);
  const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  const style = document.createElement('style');
  style.textContent = `:host{all:initial}*{box-sizing:border-box}.toggle{border:0;border-radius:999px;background:var(--cw-primary,#173c2c);color:#fff;padding:14px 18px;font:600 14px system-ui,sans-serif;box-shadow:0 8px 28px #0003;cursor:pointer}.panel{display:none;position:absolute;right:0;bottom:66px;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 100px));height:min(560px,calc(100dvh - 100px));max-height:calc(100vh - 96px);max-height:calc(100dvh - 96px);background:var(--cw-panel,#fff);color:var(--cw-text,#18231c);border:1px solid #dfe5df;border-radius:18px;box-shadow:0 18px 60px #0003;overflow:hidden}.panel.open{display:flex;flex-direction:column}.head{padding:16px;background:var(--cw-primary,#173c2c);color:white;font-size:15px;font-weight:650}.sub{font-size:11px;font-weight:400;opacity:.8;margin-top:4px}.messages{padding:14px;overflow:auto;flex:1;min-height:0;background:var(--cw-panel,#fafbf9)}.msg{max-width:92%;padding:11px 12px;border-radius:12px;margin:0 0 10px;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.bot{background:var(--cw-panel,#fff);border:1px solid #e5e9e4}.user{background:color-mix(in srgb,var(--cw-primary) 14%,white);margin-left:auto}.cite{font-size:11px;color:var(--cw-primary,#3e684a);border-top:1px solid #e6e9e5;margin-top:9px;padding-top:7px}.form{display:flex;gap:8px;padding:12px;border-top:1px solid #e6e9e5;background:var(--cw-panel,#fff)}.input{min-width:0;flex:1;border:1px solid #dce2dc;border-radius:10px;padding:10px;font:13px system-ui,sans-serif;outline-color:var(--cw-primary,#39704c)}.send{border:0;border-radius:10px;background:var(--cw-primary,#173c2c);color:white;padding:0 13px;font:600 12px system-ui,sans-serif;cursor:pointer}.send:disabled{opacity:.5;cursor:wait}.hint{font-size:10px;color:#788279;padding:0 12px 10px;background:var(--cw-panel,#fff)}.error{color:#a33;font-size:12px}`;
  root.appendChild(style);
  const panel = document.createElement('section'); panel.className = 'panel'; panel.setAttribute('aria-label','Citable support chat');
  const head = document.createElement('div'); head.className = 'head';
  const heading = document.createElement('div'); heading.textContent = appearanceDefaults.headerTitle; head.appendChild(heading);
  const sub = document.createElement('div'); sub.className = 'sub'; sub.textContent = 'Answers grounded in our help documents'; head.appendChild(sub);
  const messages = document.createElement('div'); messages.className = 'messages';
  const intro = document.createElement('div'); intro.className = 'msg bot'; intro.textContent = appearanceDefaults.welcomeMessage; messages.appendChild(intro);
  const form = document.createElement('form'); form.className = 'form';
  const input = document.createElement('input'); input.className = 'input'; input.placeholder = 'Type your question…'; input.maxLength = 2000; input.required = true; input.setAttribute('aria-label','Your question');
  const send = document.createElement('button'); send.className = 'send'; send.type = 'submit'; send.textContent = 'Send';
  form.append(input,send);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = 'Answers include links to their source material.';
  panel.append(head,messages,form,hint);
  const toggle = document.createElement('button'); toggle.className = 'toggle'; toggle.type = 'button'; toggle.textContent = appearanceDefaults.launcherLabel; toggle.setAttribute('aria-expanded','false');
  toggle.addEventListener('click', () => { const open = panel.classList.toggle('open'); toggle.setAttribute('aria-expanded',String(open)); if(open) input.focus(); });
  root.append(panel,toggle);
  function applyAppearance(value) {
    const a = { ...appearanceDefaults, ...(value || {}) };
    const safeColor = value => /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : null;
    host.style.setProperty('--cw-primary', safeColor(a.primaryColor) || appearanceDefaults.primaryColor);
    host.style.setProperty('--cw-panel', safeColor(a.panelColor) || appearanceDefaults.panelColor);
    host.style.setProperty('--cw-text', safeColor(a.textColor) || appearanceDefaults.textColor);
    heading.textContent = a.headerTitle;
    intro.textContent = a.welcomeMessage;
    toggle.textContent = a.launcherLabel;
    const existingImage = head.querySelector('img');
    if (existingImage) existingImage.remove();
    if (typeof a.headerImageUrl === 'string' && /^https:\/\//i.test(a.headerImageUrl)) {
      const image = document.createElement('img'); image.src = a.headerImageUrl; image.alt = ''; image.width = 36; image.height = 36;
      image.style.cssText = 'display:block;width:36px;height:36px;object-fit:cover;border-radius:10px;margin-bottom:8px';
      head.insertBefore(image, heading);
    }
  }
  applyAppearance(appearanceDefaults);
  fetch(`${apiBase}/api/widget/${encodeURIComponent(key)}/appearance`, { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => { if (data && data.appearance) applyAppearance(data.appearance); })
    .catch(() => {});
  function addMessage(text, type, citations) {
    const item = document.createElement('div'); item.className = `msg ${type}`; item.textContent = text;
    if (citations && citations.length) {
      const cite = document.createElement('div'); cite.className = 'cite';
      citations.forEach((source) => { const line = document.createElement('div'); line.textContent = `Source: ${source.sourceTitle || 'Help document'}${source.anchor ? ` · ${source.anchor}` : ''}${source.quote ? ` — “${source.quote}”` : ''}`; cite.appendChild(line); });
      item.appendChild(cite);
    }
    messages.appendChild(item); messages.scrollTop = messages.scrollHeight;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); const question = input.value.trim(); if(!question || send.disabled) return;
    addMessage(question,'user'); input.value=''; send.disabled=true; send.textContent='…';
    try {
      const response = await fetch(`${apiBase}/api/widget/${encodeURIComponent(key)}/ask`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({question}) });
      const data = await response.json();
      if(!response.ok) throw new Error(data.error?.message || 'Unable to answer right now.');
      addMessage(data.covered && data.answer ? data.answer : 'I could not find a reliable answer in our documentation. Please contact the team for help.', 'bot', data.citations);
    } catch (error) { addMessage(error instanceof Error ? error.message : 'Unable to connect. Please try again.', 'bot'); }
    finally { send.disabled=false; send.textContent='Send'; input.focus(); }
  });
})();
