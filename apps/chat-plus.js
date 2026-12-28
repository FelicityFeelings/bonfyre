/* Bonfyre Chat Plus: persistent DMs, group chats, profile photos, and friend labels. */
(() => {
  const $p = id => document.getElementById(id);
  const client = () => window.BonfyreSupabase?.client;
  let plusMode = false;
  let conversation = null;
  let messageChannel = null;
  let friendProfiles = [];
  let friendIds = new Set();
  let cropImage = null;
  let cropState = { x: 0, y: 0, w: 512, h: 512, zoom: 1, dragging: false, px: 0, py: 0 };

  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const say = msg => {
    if (typeof toast === 'function') toast(msg);
    else alert(msg);
  };
  const avatar = (url, label) => {
    const img = el('img', 'avatarPreview');
    img.alt = label || 'Profile photo';
    if (url && /^https?:\/\//i.test(url)) img.src = url;
    else img.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#252c3b"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#ffb02e" font-size="28" font-family="Arial">' + (label || '?').slice(0,1).toUpperCase() + '</text></svg>');
    return img;
  };
  const makeRow = (profile, buttonText, action) => {
    const row = el('div', 'miniRow');
    const left = el('div', '');
    left.style.cssText = 'display:flex;align-items:center;gap:9px;min-width:0';
    left.append(avatar(profile.avatar_url, profile.username), el('span', '', '@' + profile.username));
    const button = el('button', '', buttonText);
    button.type = 'button';
    button.addEventListener('click', action);
    row.append(left, button);
    return row;
  };
  const setFriendIds = profiles => {
    friendProfiles = profiles;
    friendIds = new Set(profiles.map(p => p.id));
    window.bonfyreFriendIds = friendIds;
  };

  async function loadFriendsPlus() {
    if (!window.currentUser && typeof currentUser === 'undefined') return;
    if (!currentUser) return;
    const db = client();
    const [requests, links] = await Promise.all([
      db.from('friend_requests').select('id,sender_id,recipient_id,status,created_at').or('sender_id.eq.' + currentUser.id + ',recipient_id.eq.' + currentUser.id).order('created_at', { ascending: false }),
      db.from('friendships').select('friend_id').eq('user_id', currentUser.id)
    ]);
    if (requests.error || links.error) {
      $p('friendNote').textContent = requests.error?.message || links.error?.message || 'Could not load friends.';
      return;
    }
    const incoming = (requests.data || []).filter(x => x.recipient_id === currentUser.id && x.status === 'pending');
    const outgoing = (requests.data || []).filter(x => x.sender_id === currentUser.id && x.status === 'pending');
    const ids = [...new Set([...(links.data || []).map(x => x.friend_id), ...incoming.map(x => x.sender_id), ...outgoing.map(x => x.recipient_id)])];
    const result = ids.length ? await db.from('profiles').select('id,username,display_name,avatar_url').in('id', ids) : { data: [], error: null };
    if (result.error) {
      $p('friendNote').textContent = result.error.message;
      return;
    }
    const profiles = result.data || [];
    const byId = new Map(profiles.map(p => [p.id, p]));
    const friends = (links.data || []).map(x => byId.get(x.friend_id)).filter(Boolean);
    setFriendIds(friends);

    const requestBox = $p('friendRequests');
    const friendBox = $p('friendList');
    requestBox.replaceChildren();
    friendBox.replaceChildren();
    if (!incoming.length && !outgoing.length) requestBox.append(el('p', '', 'No pending requests.'));
    for (const req of incoming) {
      const p = byId.get(req.sender_id) || { username: 'Unknown user' };
      const row = makeRow(p, 'Accept', async () => {
        const { error } = await db.from('friend_requests').update({ status: 'accepted', updated_at: new Date().toISOString() }).eq('id', req.id);
        if (error) say(error.message);
        else { say('Friend added!'); await loadFriendsPlus(); }
      });
      const decline = el('button', '', 'Decline');
      decline.type = 'button';
      decline.addEventListener('click', async () => {
        const { error } = await db.from('friend_requests').update({ status: 'declined', updated_at: new Date().toISOString() }).eq('id', req.id);
        if (error) say(error.message);
        else loadFriendsPlus();
      });
      row.append(decline);
      requestBox.append(row);
    }
    for (const req of outgoing) {
      const p = byId.get(req.recipient_id) || { username: 'Unknown user' };
      requestBox.append(makeRow(p, 'Pending', () => {}));
    }
    if (!friends.length) friendBox.append(el('p', '', 'No friends yet. Search for a username above.'));
    for (const p of friends) friendBox.append(makeRow(p, 'Message', () => openConversation({ type: 'dm', id: p.id, title: '@' + p.username, profile: p })));

    const dmList = $p('dmList');
    dmList.replaceChildren();
    if (!friends.length) dmList.append(el('p', '', 'Add a friend to start messaging.'));
    for (const p of friends) dmList.append(makeRow(p, 'Open', () => openConversation({ type: 'dm', id: p.id, title: '@' + p.username, profile: p })));

    const selector = $p('groupMembers');
    const selected = new Set(Array.from(selector.selectedOptions).map(o => o.value));
    selector.replaceChildren();
    for (const p of friends) {
      const option = document.createElement('option');
      option.value = p.id;
      option.textContent = '@' + p.username;
      option.selected = selected.has(p.id);
      selector.append(option);
    }
    $p('friendNote').textContent = 'Friends can message you directly or be added to a group chat.';
    await loadGroups();
  }

  async function searchFriendsPlus() {
    if (!currentUser) return;
    const term = $p('friendSearch').value.trim().replace(/[%_]/g, '');
    const box = $p('friendResults');
    box.replaceChildren();
    if (!term) return;
    const { data, error } = await client().from('profiles')
      .select('id,username,display_name,avatar_url')
      .ilike('username', term + '%').neq('id', currentUser.id).limit(8);
    if (error) { $p('friendNote').textContent = error.message; return; }
    if (!data?.length) { box.textContent = 'No users found.'; return; }
    for (const p of data) {
      const already = friendIds.has(p.id);
      const row = makeRow(p, already ? 'Friends' : 'Add', async () => {
        if (already) return;
        const { error: sendError } = await client().from('friend_requests').insert({ sender_id: currentUser.id, recipient_id: p.id });
        if (sendError) {
          if (sendError.code === '23505') say('A request is already pending.');
          else say(sendError.message);
          await loadFriendsPlus();
        } else {
          say('Friend request sent!');
          await loadFriendsPlus();
        }
      });
      if (already) row.querySelector('button').disabled = true;
      box.append(row);
    }
  }

  window.searchFriends = searchFriendsPlus;

  async function loadGroups() {
    if (!currentUser) return;
    const box = $p('groupList');
    const { data, error } = await client().from('groups').select('id,name,owner_id').order('updated_at', { ascending: false });
    box.replaceChildren();
    if (error) { box.textContent = error.message; return; }
    if (!data?.length) { box.append(el('p', '', 'No group chats yet.')); return; }
    for (const group of data) {
      const row = el('div', 'miniRow');
      row.append(el('span', '', group.name || 'Group chat'));
      const open = el('button', '', 'Open');
      open.type = 'button';
      open.addEventListener('click', () => openConversation({ type: 'group', id: group.id, title: group.name || 'Group chat' }));
      row.append(open);
      box.append(row);
    }
  }

  async function openConversation(next) {
    if (!currentUser) return say('Sign in to use direct and group messaging.');
    if (drone) { try { drone.close(); } catch (_) {} drone = null; }
    if (messageChannel) { await client().removeChannel(messageChannel); messageChannel = null; }
    conversation = next;
    plusMode = true;
    $p('join').hidden = true;
    $p('auth').hidden = true;
    $p('chat').hidden = false;
    $p('title').textContent = next.title;
    $p('go').disabled = false;
    $p('status').textContent = next.type === 'group' ? 'Group chat · saved messages' : 'Direct message · saved messages';
    $p('signOut').textContent = 'Back';
    await loadConversationMessages();
    messageChannel = client().channel('bonfyre-' + next.type + '-' + next.id + '-' + currentUser.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        const m = payload.new;
        if (next.type === 'group' ? m.group_id === next.id : ((m.sender_id === currentUser.id && m.recipient_id === next.id) || (m.sender_id === next.id && m.recipient_id === currentUser.id))) {
          loadConversationMessages();
        }
      }).subscribe();
  }

  async function loadConversationMessages() {
    if (!conversation) return;
    const db = client();
    let query = db.from('messages').select('id,sender_id,recipient_id,group_id,body,created_at').order('created_at', { ascending: true }).limit(250);
    if (conversation.type === 'group') query = query.eq('group_id', conversation.id);
    else query = query.or('and(sender_id.eq.' + currentUser.id + ',recipient_id.eq.' + conversation.id + '),and(sender_id.eq.' + conversation.id + ',recipient_id.eq.' + currentUser.id + ')');
    const { data, error } = await query;
    if (error) { say(error.message); return; }
    const ids = [...new Set((data || []).map(m => m.sender_id))];
    const p = ids.length ? await db.from('profiles').select('id,username,avatar_url').in('id', ids) : { data: [] };
    const people = new Map((p.data || []).map(x => [x.id, x]));
    const box = $p('messages');
    box.replaceChildren();
    for (const m of data || []) {
      const mine = m.sender_id === currentUser.id;
      const person = people.get(m.sender_id) || (mine ? { username: name, avatar_url: pic } : { username: 'User' });
      const row = el('div', mine ? 'msg me' : 'msg');
      const face = avatar(person.avatar_url, person.username);
      face.className = 'pic';
      const bubble = el('div', 'bubble');
      const meta = el('small', '', (mine ? 'You' : '@' + person.username) + ' · ' + new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
      const body = el('div', '', m.body);
      bubble.append(meta, body);
      row.append(face, bubble);
      box.append(row);
    }
    box.scrollTop = box.scrollHeight;
  }

  async function sendConversationMessage(event) {
    event.preventDefault();
    const body = $p('text').value.trim();
    if (!body || !conversation) return;
    $p('go').disabled = true;
    const payload = { sender_id: currentUser.id, recipient_id: conversation.type === 'dm' ? conversation.id : null, group_id: conversation.type === 'group' ? conversation.id : null, body };
    const { error } = await client().from('messages').insert(payload);
    $p('go').disabled = false;
    if (error) say(error.message);
    else {
      $p('text').value = '';
      await loadConversationMessages();
    }
  }

  function backToLobby() {
    if (messageChannel) { client().removeChannel(messageChannel); messageChannel = null; }
    conversation = null;
    plusMode = false;
    if (drone) { try { drone.close(); } catch (_) {} drone = null; }
    $p('messages').replaceChildren();
    $p('chat').hidden = true;
    $p('go').disabled = true;
    $p('join').hidden = false;
    $p('signOut').textContent = 'Leave chat';
    if (guestMode) {
      $p('join').classList.add('guest-layout');
      $p('friends').hidden = true;
    } else {
      $p('join').classList.remove('guest-layout');
      $p('friends').hidden = !currentUser;
      loadFriendsPlus();
    }
  }

  async function signOutToAuth() {
    backToLobby();
    await client().auth.signOut();
    currentUser = null;
    guestMode = false;
    $p('join').hidden = true;
    $p('auth').hidden = false;
    if (typeof setAuthMode === 'function') setAuthMode('signin');
  }

  // Image cropper: square 512px output, draggable framing, zoom, and cloud persistence.
  function drawCrop() {
    const canvas = $p('cropCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    if (cropImage) ctx.drawImage(cropImage, cropState.x, cropState.y, cropState.w, cropState.h);
  }
  function openCrop(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        cropImage = img;
        const scale = Math.max(512 / img.width, 512 / img.height);
        cropState = { x: (512 - img.width * scale) / 2, y: (512 - img.height * scale) / 2, w: img.width * scale, h: img.height * scale, zoom: 1, dragging: false, px: 0, py: 0 };
        $p('cropZoom').value = '1';
        $p('cropModal').hidden = false;
        drawCrop();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  $p('file').onchange = null;
  $p('file').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (file) openCrop(file);
    e.target.value = '';
  });
  $p('cropZoom').addEventListener('input', e => {
    const z = Number(e.target.value);
    const ratio = z / cropState.zoom;
    cropState.x = 256 - (256 - cropState.x) * ratio;
    cropState.y = 256 - (256 - cropState.y) * ratio;
    cropState.w *= ratio;
    cropState.h *= ratio;
    cropState.zoom = z;
    drawCrop();
  });
  const cropCanvas = $p('cropCanvas');
  cropCanvas.addEventListener('pointerdown', e => {
    cropState.dragging = true;
    cropState.px = e.clientX;
    cropState.py = e.clientY;
    cropCanvas.setPointerCapture(e.pointerId);
  });
  cropCanvas.addEventListener('pointermove', e => {
    if (!cropState.dragging) return;
    const rect = cropCanvas.getBoundingClientRect();
    const scale = 512 / rect.width;
    cropState.x = Math.min(0, Math.max(512 - cropState.w, cropState.x + (e.clientX - cropState.px) * scale));
    cropState.y = Math.min(0, Math.max(512 - cropState.h, cropState.y + (e.clientY - cropState.py) * scale));
    cropState.px = e.clientX;
    cropState.py = e.clientY;
    drawCrop();
  });
  cropCanvas.addEventListener('pointerup', () => cropState.dragging = false);
  cropCanvas.addEventListener('pointercancel', () => cropState.dragging = false);
  $p('cropCancel').addEventListener('click', () => { $p('cropModal').hidden = true; cropImage = null; });
  $p('cropSave').addEventListener('click', async () => {
    if (!cropImage) return;
    const canvas = $p('cropCanvas');
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
    if (!blob) return say('Could not create that photo.');
    if (currentUser) {
      const path = currentUser.id + '/avatar.jpg';
      const { error } = await client().storage.from('bonfyre-avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (error) return say('Photo upload failed: ' + error.message);
      const url = client().storage.from('bonfyre-avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
      const { error: profileError } = await client().from('profiles').update({ avatar_url: url, updated_at: new Date().toISOString() }).eq('id', currentUser.id);
      if (profileError) return say('Photo saved, but profile update failed: ' + profileError.message);
      pic = url;
    } else {
      pic = canvas.toDataURL('image/jpeg', .9);
    }
    $p('picLabel').textContent = 'Change profile photo';
    $p('avatarCurrent').src = pic;
    $p('cropModal').hidden = true;
    cropImage = null;
    say('Profile photo saved!');
  });

  $p('createGroup').addEventListener('click', async () => {
    if (!currentUser) return say('Sign in to create a group chat.');
    const groupName = $p('groupName').value.trim();
    const ids = Array.from($p('groupMembers').selectedOptions).map(o => o.value);
    if (!groupName) return say('Give your group a name.');
    if (!ids.length) return say('Choose at least one friend.');
    const { data, error } = await client().rpc('bf_make_group', { gname: groupName, ids });
    if (error) return say(error.message);
    $p('groupName').value = '';
    await loadGroups();
    say('Group chat created!');
    openConversation({ type: 'group', id: data, title: groupName });
  });

  $p('friendSearch').addEventListener('input', () => {
    clearTimeout(window.bonfyreFriendSearchTimer);
    window.bonfyreFriendSearchTimer = setTimeout(searchFriendsPlus, 250);
  });
  $p('refreshFriends').onclick = loadFriendsPlus;
  const previousSendHandler = $p('send').onsubmit;
  $p('send').onsubmit = event => {
    if (plusMode) sendConversationMessage(event);
    else if (previousSendHandler) previousSendHandler.call($p('send'), event);
  };
  $p('signOut').onclick = event => {
    event.preventDefault();
    backToLobby();
  };
  $p('logout').addEventListener('click', signOutToAuth);

  // Guests get a centered, single-column room picker. Account users get the separate friends panel.
  const originalGuest = $p('guestButton').onclick;
  $p('guestButton').onclick = event => {
    if (originalGuest) originalGuest.call($p('guestButton'), event);
    $p('join').classList.add('guest-layout');
    $p('friends').hidden = true;
  };
  const authToggle = $p('authToggle');
  authToggle.addEventListener('click', () => $p('join').classList.remove('guest-layout'));
  const publicButton = $p('public');
  publicButton.addEventListener('click', () => {
    if (guestMode) {
      $p('join').classList.add('guest-layout');
      $p('friends').hidden = true;
    }
  });

  // Re-run friend and group panels after a successful sign-in.
  const authForm = $p('auth');
  authForm.addEventListener('submit', () => setTimeout(() => {
    if (currentUser) {
      $p('join').classList.remove('guest-layout');
      $p('friends').hidden = false;
      loadFriendsPlus();
    }
  }, 500));

  // Existing inline handlers use this list to mark known friends in Scaledrone rooms.
  window.bonfyreFriendIds = friendIds;
  const previousEnter = window.enterWithSession;
  if (typeof previousEnter === 'function') {
    window.enterWithSession = async session => {
      await previousEnter(session);
      if (currentUser) {
        $p('join').classList.remove('guest-layout');
        $p('friends').hidden = false;
        loadFriendsPlus();
      }
    };
  }
  if (currentUser) loadFriendsPlus();
})();