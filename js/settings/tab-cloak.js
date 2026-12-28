/* Tab cloak: load with <script src="js/settings/tab-cloak.js"></script> inside <head>. */
(() => {
  const KEY = 'vanta_cloak';
  const g = id => `https://img.icons8.com/?size=100&id=${id}&format=png&color=000000`;
  const fav = host => `https://www.google.com/s2/favicons?domain=${host}&sz=64`;

  // [button name, tab title, icon, address it matches]
  const PRESETS = [
    ['Classroom', 'Home', g('31057'), 'classroom.google.com'],
    ['Drive', 'My Drive - Google Drive', g('ya4CrqO7PgnY'), 'drive.google.com'],
    ['Docs', 'Google Docs', g('v0YYnU84T2c4'), 'docs.google.com/document'],
    ['Slides', 'Google Slides', g('joSAjc9l7dOp'), 'docs.google.com/presentation'],
    ['Sheets', 'Google Sheets', g('6yIWVyFTE0no'), 'docs.google.com/spreadsheets'],
    ['Gmail', 'Inbox - Gmail', g('P7UIlhbpWzZm'), 'mail.google.com'],
    ['Calendar', 'Google Calendar', g('WKF3bm1munsk'), 'calendar.google.com'],
    ['Canva', 'Home - Canva', fav('canva.com'), 'canva.com'],
    ['IXL', 'IXL', fav('ixl.com'), 'ixl.com'],
    ['i-Ready', 'Math To Do, i-Ready', 'https://assets.clever.com/resource-icons/apps/5148b6242e35482071000011/icon_964188f.png', 'i-ready.com']
  ];

  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  let realTitle = null, realIcons = [], link = null;

  function apply() {
    const c = get();
    if (!c) {
      if (realTitle === null) return;
      document.title = realTitle;
      link.remove();
      realIcons.forEach(l => document.head.append(l));
      if (!realIcons.length) {
        const l = document.createElement('link');
        l.rel = 'icon'; l.href = '/favicon.ico';
        document.head.append(l);
      }
      realTitle = link = null; realIcons = [];
      return;
    }
    if (realTitle === null) {
      realTitle = document.title;
      link = document.createElement('link');
      link.rel = 'icon';
    }
    if (document.title !== c.title) {
      if (document.title) realTitle = document.title;
      document.title = c.title;
    }
    document.querySelectorAll('link[rel~="icon"]').forEach(l => {
      if (l !== link) { realIcons.push(l); l.remove(); }
    });
    if (link.getAttribute('href') !== c.icon) link.href = c.icon;
    if (!link.isConnected) document.head.append(link);
  }

  function set(title, icon) { title = title.replace(/\s+/g, ' ').trim(); localStorage.setItem(KEY, JSON.stringify({ title, icon })); apply(); }
  function off() { localStorage.removeItem(KEY); apply(); }

  async function fromLink(text) {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    if (!url.hostname.includes('.')) throw new Error('bad link');
    const host = url.hostname.replace(/^www\./, '');
    const hit = PRESETS.find(p => (host + url.pathname).startsWith(p[3]));
    if (hit) return set(hit[1], hit[2]);
    let title = host;
    try {
      const res = await fetch('https://api.microlink.io/?url=' + encodeURIComponent(url.href));
      title = (await res.json()).data.title || host;
    } catch { /* lookup unavailable: keep the site address as the name */ }
    set(title, fav(url.hostname));
  }

  // Draws the controls on the Settings page
  function ui(box) {
    box.innerHTML = `<div style="display:grid;gap:10px;padding:0 0 14px">
      <div class="btns">${PRESETS.map((p, i) => `<button class="btn" style="border:1px solid var(--line)" data-p="${i}"><img src="${p[2]}" alt="" width="16" height="16">${p[0]}</button>`).join('')}</div>
      <div class="btns"><input id="tcl" placeholder="Paste a link, like wikipedia.org" aria-label="Link to copy" style="flex:1;min-width:180px"><button class="btn" style="border:1px solid var(--line)" id="tcgo">Use link</button></div>
      <div class="btns"><input id="tcn" placeholder="Tab name" aria-label="Tab name" style="flex:1;min-width:180px"><button class="btn" style="border:1px solid var(--line)" id="tcoff">Turn off</button></div>
      <div class="sub" id="tcs" role="status"></div></div>`;
    const q = s => box.querySelector(s);
    const show = () => {
      const c = get();
      q('#tcn').value = c ? c.title : '';
      q('#tcn').disabled = !c;
      q('#tcs').textContent = c ? 'Tab is disguised as: ' + c.title : 'Tab cloaking is off.';
    };
    box.querySelectorAll('[data-p]').forEach(b => {
      b.onclick = () => { const p = PRESETS[b.dataset.p]; set(p[1], p[2]); show(); };
    });
    const go = async () => {
      const text = q('#tcl').value.trim();
      if (!text) return;
      q('#tcs').textContent = 'Looking up that link…';
      try { await fromLink(text); show(); }
      catch { q('#tcs').textContent = 'That link doesn’t look right. Try something like wikipedia.org'; }
    };
    q('#tcgo').onclick = go;
    q('#tcl').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
    q('#tcn').onkeydown = e => e.stopPropagation();
    q('#tcn').onchange = e => { const c = get(); if (c && e.target.value.trim()) set(e.target.value.trim(), c.icon); show(); };
    q('#tcoff').onclick = () => { off(); show(); };
    show();
  }

  window.TabCloak = { set, off, fromLink, ui };

  const start = () => {
    apply();
    new MutationObserver(apply).observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) apply(); });
})();
