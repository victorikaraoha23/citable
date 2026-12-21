(() => {
  const script = document.currentScript;
  const key = script && script.dataset.key;
  if (!key || !/^[A-Za-z0-9_-]{24,80}$/.test(key)) return;
  const apiBase = new URL(script.src).origin;
  const host = document.createElement('div');
  host.style.position = 'fixed'; host.style.right = '20px'; host.style.bottom = '20px';
  host.style.zIndex = '2147483000'; host.style.fontFamily = 'Inter, ui-sans-serif, system-ui, sans-serif';
  document.body.appendChild(host);
  const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  const style = document.createElement('style');
  style.textContent = `:host{all:initial}*{box-sizing:border-box}.toggle{border:0;border-radius:999px;background:#173c2c;color:#fff;padding:14px 18px;font:600 14px system-ui,sans-serif;box-shadow:0 8px 28px #0003;cursor:pointer}.panel{display:none;position:absolute;right:0;bottom:66px;width:min(360px,calc(100vw - 32px));height:min(520px,calc(100vh - 110px));background:#fff;color:#18231c;border:1px solid #dfe5df;border-radius:18px;box-shadow:0 18px 60px #0003;overflow:hidden}.panel.open{display:flex;flex-direction:column}.head{padding:16px;background:#173c2c;color:white;font-size:15px;font-weight:650}.sub{font-size:11px;font-weight:400;opacity:.8;margin-top:4px}.messages{padding:14px;overflow:auto;flex:1;background:#fafbf9}.msg{max-width:92%;padding:11px 12px;border-radius:12px;margin:0 0 10px;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.bot{background:#fff;border:1px solid #e5e9e4}.user{background:#e6f0e7;margin-left:auto}.cite{font-size:11px;color:#3e684a;border-top:1px solid #e6e9e5;margin-top:9px;padding-top:7px}.form{display:flex;gap:8px;padding:12px;border-top:1px solid #e6e9e5;background:white}.input{min-width:0;flex:1;border:1px solid #dce2dc;border-radius:10px;padding:10px;font:13px system-ui,sans-serif;outline-color:#39704c}.send{border:0;border-radius:10px;background:#173c2c;color:white;padding:0 13px;font:600 12px system-ui,sans-serif;cursor:pointer}.send:disabled{opacity:.5;cursor:wait}.hint{font-size:10px;color:#788279;padding:0 12px 10px;background:white}.error{color:#a33;font-size:12px}`;
  root.appendChild(style);
  const panel = document.createElement('section'); panel.className = 'panel'; panel.setAttribute('aria-label','Citable support chat');
  const head = document.createElement('div'); head.className = 'head'; head.textContent = 'Ask us anything';
  const sub = document.createElement('div'); sub.className = 'sub'; sub.textContent = 'Answers grounded in our help documents'; head.appendChild(sub);
  const messages = document.createElement('div'); messages.className = 'messages';
  const intro = document.createElement('div'); intro.className = 'msg bot'; intro.textContent = 'Hi! Ask a question and I’ll look for an answer in our documentation.'; messages.appendChild(intro);
  const form = document.createElement('form'); form.className = 'form';
  const input = document.createElement('input'); input.className = 'input'; input.placeholder = 'Type your question…'; input.maxLength = 2000; input.required = true; input.setAttribute('aria-label','Your question');
  const send = document.createElement('button'); send.className = 'send'; send.type = 'submit'; send.textContent = 'Send';
  form.append(input,send);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = 'Answers include links to their source material.';
  panel.append(head,messages,form,hint);
  const toggle = document.createElement('button'); toggle.className = 'toggle'; toggle.type = 'button'; toggle.textContent = 'Chat with us'; toggle.setAttribute('aria-expanded','false');
  toggle.addEventListener('click', () => { const open = panel.classList.toggle('open'); toggle.setAttribute('aria-expanded',String(open)); if(open) input.focus(); });
  root.append(panel,toggle);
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
