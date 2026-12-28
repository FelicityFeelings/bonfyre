/* Bonfyre: profiles, owner tag, free guest names. Load after chat-plus.js */
(() => {
let me = null;
const cache = new Map(), used = new Set();
const FIELDS = 'id,username,display_name,avatar_url,is_owner';
const bad = t => slur(String(t).normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, ''));

document.head.append(el('style', '', `
.who{position:relative;display:inline-block;cursor:help}
.who:hover::after,.who:focus::after{content:attr(data-tip);position:absolute;left:0;bottom:130%;width:max-content;max-width:60vw;background:var(--panel);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:5px 9px;z-index:5}
.me small{opacity:1}.me .time{opacity:.7}
.me .who::after,.me .tag::after{left:auto;right:0}
.tag.owner{background:#ffd54a}
#profile{width:min(360px,92vw)}#profile>*{display:block;width:100%;margin-top:10px}
#profile .danger{border-color:#ff7777;color:#ff7777}`));

const button = el('button', '', 'Profile');
button.type = 'button'; button.id = 'profileButton'; button.hidden = true;
$('menuOut').after(button);

const box = el('dialog', '');
box.id = 'profile';
box.innerHTML = `<h2>Your profile</h2>
<p id="pUser"></p><small>Friends add you by this username. It can't be changed.</small>
<label for="pName">Display name</label><input id="pName" maxlength="32">
<button type="button" class="main" id="pSave">Save name</button>
<small>To delete your account, type your username. This can't be undone.</small>
<input id="pConfirm" autocomplete="off" aria-label="Type your username to delete">
<button type="button" class="danger" id="pDelete" disabled>Delete account</button>
<button type="button" id="pClose">Close</button>`;
document.body.append(box);

async function refreshMe() {
  const { data, error } = await db().from('profiles').select(FIELDS).eq('id', currentUser.id).single();
  if (error) return toast('Could not load your profile: ' + error.message);
  me = data;
  me.display_name ||= me.username;
  $('name').value = me.display_name;
  button.hidden = false;
}

button.onclick = () => {
  $('pUser').textContent = '@' + me.username;
  $('pName').value = me.display_name;
  $('pConfirm').value = ''; $('pDelete').disabled = true;
  box.showModal();
};
$('pClose').onclick = () => box.close();
$('pSave').onclick = async () => {
  const display_name = $('pName').value.trim();
  if (!display_name) return toast('Enter a display name.');
  if (bad(display_name)) return toast(NOPE);
  const { error } = await db().from('profiles').update({ display_name }).eq('id', me.id);
  if (error) return toast(error.message);
  await refreshMe();
  box.close(); toast('Name saved');
};
$('pConfirm').oninput = () => $('pDelete').disabled = $('pConfirm').value.trim() !== me.username;
$('pDelete').onclick = async () => {
  $('pDelete').disabled = true;
  const { error } = await db().rpc('bf_delete_account');
  if (error) { $('pDelete').disabled = false; return toast(error.message); }
  try { localStorage.removeItem('bfOrig' + me.id); } catch {}
  await db().auth.signOut({ scope: 'local' });
  location.reload();
};

const baseEnter = enterWithSession;
enterWithSession = async s => { await baseEnter(s); if (currentUser) await refreshMe(); };
$('guestButton').addEventListener('click', () => { me = null; button.hidden = true; });

/* Guests may use any name: no pattern, no account check, no duplicate check */
$('name').removeAttribute('pattern');
const Drone = ScaleDrone;
ScaleDrone = function (id, opts) { return new Drone(id, guestMode ? {} : opts); };

$('roomJoin').onsubmit = e => {
  e.preventDefault();
  const code = $('code').value.trim();
  name = guestMode ? $('name').value.trim() : me?.display_name;
  if (!name || !code) return toast('Enter a room code and a name.');
  if (bad(name + ' . ' + code)) return toast(NOPE);
  enterChat(code);
  room = 'observable-' + code;
  connect(0);
};

/* Signed-in room messages carry a server receipt, so names can't be faked */
const baseSend = $('send').onsubmit;
$('send').onsubmit = async e => {
  e.preventDefault();
  if (dm) return baseSend(e);
  const text = $('text').value.trim(), s = session;
  if (!text || $('go').disabled) return;
  if (bad(text)) return toast(NOPE);
  $('text').value = '';
  let proof;
  if (currentUser) {
    const { data, error } = await db().rpc('bf_sign', { r: room, b: text });
    if (error) { $('text').value = text; return toast(error.message); }
    proof = data;
  }
  if (s === session) publish({ text, profilePic: pic, proof });
};

function badge(meta, cls, icon, tip) {
  const t = el('span', 'tag ' + cls);
  t.tabIndex = 0; t.dataset.tip = tip;
  t.append(el('i', 'fa-solid ' + icon));
  meta.append(t);
}

function decorate(row, user, fallback) {
  const meta = row.querySelector('.bubble small');
  const label = el('span', user ? 'who' : '', user ? user.display_name || user.username : fallback);
  if (user) { label.tabIndex = 0; label.dataset.tip = '@' + user.username; }
  meta.firstChild.replaceWith(label);
  if (!user) return badge(meta, 'guest', 'fa-user', fallback + ' is a Guest');
  const shown = label.textContent;
  if (user.is_owner) badge(meta, 'owner', 'fa-crown', shown + ' is the owner');
  if (friends.has(user.id)) badge(meta, '', 'fa-user-group', shown + ' is your Friend');
  const face = row.querySelector('.pic');
  if (String(user.avatar_url).startsWith('data:image/')) {
    const img = el('img', 'pic'); img.src = user.avatar_url; img.alt = '';
    face.replaceWith(img);
  } else if (face.tagName !== 'IMG') face.textContent = [...label.textContent][0].toUpperCase();
}

tag = () => {};
const baseShow = show;
show = async (msg, mine) => {
  baseShow(msg, mine);
  const row = $('messages').lastElementChild;
  let user = null;
  if (dm) {
    if (mine) user = me;
    else {
      if (!cache.has(msg.name)) cache.set(msg.name, db().from('profiles').select(FIELDS).eq('username', msg.name).maybeSingle().then(r => r.data));
      user = await cache.get(msg.name);
      if (!user) return;
    }
  } else if (msg.proof && !used.has(msg.proof)) {
    used.add(msg.proof);
    const { data } = await db().rpc('bf_verify', { pid: msg.proof, r: room, b: msg.text });
    user = data?.[0] || null;
  }
  decorate(row, user, String(msg.name));
};

const baseDirect = openDirect;
openDirect = (...args) => { cache.clear(); return baseDirect(...args); };

const baseToast = toast;
toast = m => baseToast(bad(m) ? 'Someone joined' : m);

if (currentUser) refreshMe();
})();
