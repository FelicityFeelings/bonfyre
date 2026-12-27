<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Settings</title>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;800&display=swap" rel="stylesheet">
<script src="settings.js" data-format="json"></script>
<script src="settings-extra.js"></script>
<script src="tab-cloak.js?v=2"></script>
<style>
:root{--bg:#0c0f16;--panel:#141925;--line:#222a3b;--tx:#eef1f7;--mut:#8a94aa;--ac:#ffb02e;--ac2:#ff6b4a;--r:14px;--on:#111;color-scheme:dark}
html[data-theme=light]{--bg:#f4f6fa;--panel:#fff;--line:#dde2ec;--tx:#141824;--mut:#5b6478;color-scheme:light}
html{background:var(--bg)}
html[data-theme=light] .sc,html[data-theme=light] .btn:not(.pri):not(.on){border:1px solid var(--line)}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--tx);font:14px/1.45 Sora,system-ui,sans-serif;overflow-x:hidden;padding:20px}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
input,select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 12px;outline:none}
input:focus,select:focus,button:focus-visible{outline:2px solid var(--ac)}
body.noanim *{animation:none!important;transition:none!important}
.set{max-width:760px;margin:auto;display:grid;gap:18px}
.sc{background:var(--panel);border-radius:var(--r);padding:6px 20px 10px}
.sc h3{padding:14px 0 6px;font-size:15px}
.sr{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:14px 0;border-top:1px solid var(--line)}
.sc h3+.sr{border-top:0}
.sub{color:var(--mut);font-size:12.5px}
.warn{background:#5a1f1f;color:#ffd9d9;border-radius:var(--r);padding:12px 16px}
.seg{display:flex;background:var(--bg);border-radius:10px;padding:3px;gap:2px;flex-wrap:wrap}
.seg button{padding:6px 12px;border-radius:8px;color:var(--mut);transition:.2s}
.seg button.on{background:var(--ac);color:var(--on,#111);font-weight:600}
.dots{display:flex;gap:10px}
.dot{width:28px;height:28px;border-radius:50%;border:2px solid transparent;outline-offset:2px}
.dot.on{border-color:var(--tx)}
.cust{position:relative;background:conic-gradient(#ff4d4d,#ffb02e,#3ddc97,#4cc3ff,#a78bfa,#ff4d4d)}
.cust input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;border:0}
.sw{position:relative;display:block;width:44px;height:26px;flex:none}
.sw input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0}
.sw i{display:block;width:44px;height:26px;border-radius:13px;background:var(--line);position:relative;transition:.2s}
.sw i::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s}
.sw input:checked+i{background:var(--ac)}
.sw input:checked+i::after{transform:translateX(18px)}
.sw input:focus-visible+i{outline:2px solid var(--ac)}
.keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px 24px;padding:6px 0 14px}
.keys kbd{background:var(--bg);border-radius:6px;padding:1px 8px;font:inherit;font-size:12px;margin-right:8px}
.btn{padding:9px 18px;border-radius:22px;background:var(--panel);transition:.2s;display:inline-flex;gap:8px;align-items:center}
.btn:hover{background:var(--line)}
.btns{display:flex;gap:8px;flex-wrap:wrap}
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--ac);color:var(--on,#111);padding:10px 20px;border-radius:20px;z-index:99;font-weight:600}
@media (max-width:600px){.sr{flex-direction:column;align-items:flex-start}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<main id="app"></main>
<script>
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('vanta_' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('vanta_' + k, JSON.stringify(v)); }
};

/* Music library data is saved by music.html under these keys (no vanta_ prefix) */
const MUSIC_KEYS = ['music-favorites', 'music-artists', 'music-albums'];
const musicList = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}

const HAS = typeof VS !== 'undefined';
const ACC = HAS ? VS.ACC : [];
const st = { subs: ls.get('subs', []), liked: ls.get('liked', []), hist: ls.get('hist', []) };
const save = k => ls.set(k, st[k]);

function applyPrefs() {
  VS.applyBasic();
  window.VX && VX.apply();
}

const isBackupKey = k => (k.startsWith('vanta_') && k !== 'vanta_key') || MUSIC_KEYS.includes(k);

function exportAll() {
  const out = {};
  Object.keys(localStorage).filter(isBackupKey).forEach(k => { out[k] = localStorage.getItem(k); });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  a.download = 'settings-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importAll(file) {
  file.text().then(text => {
    const data = JSON.parse(text);
    let count = 0;
    Object.entries(data).forEach(([k, v]) => {
      if (isBackupKey(k) && typeof v === 'string') {
        localStorage.setItem(k, v);
        count++;
      }
    });
    if (!count) throw 0;
    applyPrefs();
    toast('Backup restored');
    settings();
  }).catch(() => toast("That file isn't a valid backup"));
}

function settings() {
  const seg = (key, options, current) =>
    `<div class="seg" data-k="${key}">${options.map(([v, label]) =>
      `<button data-val="${v}" class="${String(v) === String(current) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const sw = (key, def) =>
    `<label class="sw"><input type="checkbox" data-k="${key}" ${ls.get(key, def) ? 'checked' : ''}><i></i></label>`;
  const row = (title, desc, control = '') =>
    `<div class="sr"><div><b>${title}</b>${desc ? `<div class="sub">${desc}</div>` : ''}</div>${control}</div>`;

  const accent = ls.get('accent', 0);
  const customColor = ls.get('accentC', '#ffb02e');
  const dots = `<div class="dots">${ACC.map((a, i) =>
    `<button class="dot ${i === accent ? 'on' : ''}" data-a="${i}" style="background:linear-gradient(135deg,${a[0]},${a[1]})" aria-label="Accent color ${i + 1}"></button>`).join('')}<label class="dot cust ${accent === 'custom' ? 'on' : ''}" title="Pick your own color" style="${accent === 'custom' ? 'background:' + customColor : ''}"><input type="color" id="cc" value="${customColor}" aria-label="Pick your own color"></label></div>`;

  const clearables = [
    ['Watch history', st.hist.length + ' videos', () => { st.hist = []; save('hist'); }],
    ['Search history', ls.get('shist', []).length + ' searches (video and media)', () => ls.set('shist', [])],
    ['Liked videos', st.liked.length + ' videos', () => { st.liked = []; save('liked'); }],
    ['Subscriptions', st.subs.length + ' channels', () => { st.subs = []; save('subs'); }],
    ['Favorite songs', musicList('music-favorites').length + ' songs', () => localStorage.removeItem('music-favorites')],
    ['Followed artists', musicList('music-artists').length + ' artists', () => localStorage.removeItem('music-artists')],
    ['Saved albums', musicList('music-albums').length + ' albums', () => localStorage.removeItem('music-albums')]
  ];

  const shortcuts = [
    ['Space / K', 'Play or pause'], ['J / L', 'Back or forward 10s'], ['← →', 'Seek 5s'], ['↑ ↓', 'Volume'],
    ['M', 'Mute'], ['F', 'Fullscreen'], ['T', 'Theater mode'], ['0–9', 'Jump to 0–90%'],
    ['/', 'Focus search (video and media)'], ['Space (music)', 'Play or pause a song'], ['← → (music)', 'Seek 5s in a song']
  ];

  const warning = window.VX ? '' : '<div class="warn"><b>settings-extra.js did not load.</b><br>Tab labels, corner style, sidebar and the Media, Music and Chat settings will not work until it does. Make sure <code>settings-extra.js</code> is in the same folder as this page, spelled exactly like that, then hard-refresh (Ctrl/Cmd+Shift+R).</div>';

  const regions = ['US', 'GB', 'CA', 'AU', 'IN', 'DE', 'FR', 'JP', 'BR'];
  const langs = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['es-ES', 'Spanish'], ['fr-FR', 'French'], ['de-DE', 'German']];

  $('#app').innerHTML = `<div class="set"><h2>Settings</h2>${warning}
  <section class="sc"><h3>General</h3>
   ${row('Theme', 'Dark, light, or match your device. Applies to video, media, music and chat', seg('theme', [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']], ls.get('theme', 'dark')))}
   ${row('Accent color', 'Buttons, progress bars and highlights', dots)}
   ${row('Tab labels', 'What the tabs in the top bar show', seg('navtabs', [['both', 'Icon &amp; text'], ['icons', 'Just icon'], ['text', 'Just text']], ls.get('navtabs', 'both')))}
   ${row('Thumbnail, poster &amp; album art size', 'How large videos, posters and album art appear', seg('density', [['compact', 'Small'], ['cozy', 'Medium'], ['large', 'Large']], ls.get('density', 'cozy')))}
   ${row('Corner style', 'Roundness of cards, posters, album art and panels', seg('radius', [['sharp', 'Sharp'], ['normal', 'Normal'], ['round', 'Round']], ls.get('radius', 'normal')))}
   ${row('Sidebar', 'Expand on hover, or keep it open on wide screens', seg('navmode', [['hover', 'Hover to expand'], ['open', 'Always open']], ls.get('navmode', 'hover')))}
   ${row('Animations', 'Turn off for a calmer, faster feel', sw('anim', true))}
   ${row('Tab Cloaking', 'Change this browser tab’s name and icon. Pick a preset or paste a link')}
   <div id="cloak"></div>
  </section>
  <section class="sc"><h3>Media</h3>
   ${row('Poster ratings', 'Show the ★ score on posters', sw('ratings', true))}
   ${row('Trailer Banners', 'Play a muted trailer in the banner on the media home page', sw('trailers', true))}
   ${row('Basic Banner', 'The large rotating picture banner on the media home page', sw('hero', false))}
   ${row('Home row length', 'How many titles each home row shows', seg('homecount', [[10, '10'], [18, '18'], [20, '20']], ls.get('homecount', 18)))}
   ${row('Spoiler protection', 'Blur episode thumbnails and descriptions until you hover them', sw('spoiler', false))}
   ${row('Sidebar: Streaming services', 'Show the streaming services list', sw('navsvc', true))}
   ${row('Sidebar: Studios &amp; networks', 'Show the studios and networks list', sw('navstudio', true))}</section>
  <section class="sc"><h3>Music</h3>
   ${row('Autoplay next song', 'Keep playing the next song in the queue when one ends', sw('musicNext', true))}
   ${row('Repeat', 'What happens when the queue or a song ends', seg('musicRepeat', [['off', 'Off'], ['all', 'Queue'], ['one', 'Song']], ls.get('musicRepeat', 'off')))}
   ${row('Shuffle by default', 'Start every session with shuffle turned on', sw('musicShuffle', false))}
   ${row('Volume', 'Remembers the last level you used in the music player', `<input type="range" id="mv" min="0" max="100" value="${ls.get('musicVol', 70)}" style="accent-color:var(--ac);padding:0">`)}
   ${row('Open on', 'Which tab the music player starts on', seg('musicStart', [['search', 'Search'], ['player', 'Player'], ['lyrics', 'Lyrics'], ['favs', 'Library']], ls.get('musicStart', 'search')))}
   ${row('Search for', 'What music searches look for by default', seg('musicKind', [['song', 'Songs'], ['album', 'Albums'], ['artist', 'Artists']], ls.get('musicKind', 'song')))}
   ${row('Sort results', 'Default order of music search results', seg('musicSort', [['popular', 'Popular'], ['newest', 'Newest'], ['az', 'A to Z']], ls.get('musicSort', 'popular')))}
   ${row('Results per search', 'How many songs, albums or artists to load', seg('musicLimit', [[25, '25'], [50, '50'], [100, '100']], ls.get('musicLimit', 50)))}
   ${row('Lyrics size', 'Text size on the Lyrics tab', seg('musicLyrSize', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']], ls.get('musicLyrSize', 'medium')))}
   ${row('Auto-scroll lyrics', 'Follow the current line while a song plays', sw('musicScroll', true))}
   ${row('Album art glow', 'Blurred cover art behind the player', sw('musicGlow', true))}
   ${row('Mini player', 'Show the now-playing bar on the other music tabs', sw('musicMini', true))}</section>
  <section class="sc"><h3>Chat</h3>
   ${row('Display name', 'Filled in for you when you join a room', '<input id="cn" maxlength="24" placeholder="Your name" aria-label="Display name">')}
   ${row('Message size', 'Text size of chat messages', seg('chatSize', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']], ls.get('chatSize', 'medium')))}
   ${row('Timestamps', 'Show the time on each message', sw('chatTime', true))}
   ${row('Profile pictures', 'Show pictures next to messages', sw('chatPics', true))}
   ${row('Join notices', 'Say when someone joins the room', sw('chatJoins', true))}
   ${row('Send voice messages right away', 'Turn off to check the text before sending', sw('chatVoiceSend', true))}
   ${row('Voice language', 'Language used by the Speak button', `<select id="cl" aria-label="Voice language">${langs.map(([v, t]) => `<option value="${v}" ${v === ls.get('chatLang', 'en-US') ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}</section>
  <section class="sc"><h3>Video playback</h3>
   ${row('Autoplay', 'Start videos as soon as the page opens', sw('autoplay', true))}
   ${row('Default speed', '', seg('speed', [[0.75, '0.75x'], [1, '1x'], [1.25, '1.25x'], [1.5, '1.5x'], [2, '2x']], ls.get('speed', 1)))}
   ${row('Volume', 'Remembers the last level you used', `<input type="range" id="sv" min="0" max="100" value="${ls.get('vol', 80)}" style="accent-color:var(--ac);padding:0">`)}
   ${row('Start Shorts muted', 'Browsers may block sound until you tap', sw('shmute', true))}</section>
  <section class="sc"><h3>Content</h3>
   ${row('Region', 'Popular videos, which streaming services and titles are shown in media, and which music store is searched', `<select id="rg">${regions.map(r => `<option ${r === ls.get('region', 'US') ? 'selected' : ''}>${r}</option>`).join('')}</select>`)}
   ${row('API usage', 'Video searches cost 100 of your 10,000 daily YouTube units. Other pages cost about 1–3. Playing a song in music searches YouTube too. The limit resets at midnight Pacific.')}</section>
  <section class="sc"><h3>Your data</h3>
   ${clearables.map((c, i) => row(c[0], c[1], `<button class="btn" data-d="${i}">Clear</button>`)).join('')}
   ${row('Backup', 'Save or restore your settings, history, likes, subscriptions and music library (the API key is not included)', `<div class="btns"><button class="btn" id="ex">Export</button><button class="btn" id="im">Import</button><input type="file" id="imf" accept="application/json,.json" hidden></div>`)}
   ${row('Reset settings', 'Puts every setting above back to its default', '<button class="btn" id="rs">Reset</button>')}</section>
  <section class="sc"><h3>Keyboard shortcuts</h3><div class="keys">${shortcuts.map(k => `<div><kbd>${k[0]}</kbd>${k[1]}</div>`).join('')}</div></section></div>`;

  window.TabCloak
    ? TabCloak.ui($('#cloak'))
    : $('#cloak').innerHTML = '<div class="warn">tab-cloak.js did not load. Put it in the same folder as this page.</div>';

  $$('.seg').forEach(group => {
    group.onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const val = isNaN(btn.dataset.val) ? btn.dataset.val : +btn.dataset.val;
      ls.set(group.dataset.k, val);
      $$('button', group).forEach(x => x.classList.toggle('on', x === btn));
      applyPrefs();
    };
  });

  $$('.sw input').forEach(input => {
    input.onchange = () => { ls.set(input.dataset.k, input.checked); applyPrefs(); };
  });

  $$('.dot[data-a]').forEach(dot => {
    dot.onclick = () => {
      ls.set('accent', +dot.dataset.a);
      $$('.dot').forEach(x => x.classList.toggle('on', x === dot));
      $('.cust').style.background = '';
      applyPrefs();
    };
  });

  $('#cc').oninput = e => {
    ls.set('accent', 'custom');
    ls.set('accentC', e.target.value);
    $$('.dot').forEach(x => x.classList.toggle('on', x === e.target.parentNode));
    e.target.parentNode.style.background = e.target.value;
    applyPrefs();
  };

  $('#cn').value = ls.get('chatName', '');
  $('#cn').oninput = e => ls.set('chatName', e.target.value);
  $('#cl').onchange = e => ls.set('chatLang', e.target.value);
  $('#sv').oninput = e => ls.set('vol', +e.target.value);
  $('#mv').oninput = e => ls.set('musicVol', +e.target.value);
  $('#rg').onchange = e => { ls.set('region', e.target.value); toast('Region updated'); };

  $$('[data-d]').forEach(btn => {
    btn.onclick = () => {
      const item = clearables[btn.dataset.d];
      if (confirm('Clear ' + item[0].toLowerCase() + '? This can\'t be undone.')) {
        item[2]();
        toast(item[0] + ' cleared');
        settings();
      }
    };
  });

  $('#ex').onclick = exportAll;
  $('#im').onclick = () => $('#imf').click();
  $('#imf').onchange = e => e.target.files[0] && importAll(e.target.files[0]);
  $('#rs').onclick = () => {
    VS.reset();
    window.VX && VX.reset();
    window.TabCloak && TabCloak.off();
    applyPrefs();
    toast('Settings reset');
    settings();
  };
}

if (HAS) {
  applyPrefs();
  settings();
} else {
  document.body.innerHTML = '<p style="padding:20px">Couldn\'t load settings.js. Put it in the same folder as this page and reload.</p>';
}
</script>
</body>
</html>
