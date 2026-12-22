// Continue Watching row for the home page
(() => {
  const read = () => ls.get('cw', []);
  const write = (list) => {
    try {
      ls.set('cw', list.slice(0, 20));
    } catch {}
  };

  const style = document.createElement('style');
  style.textContent = `
    #cw .pc { position: relative; color: inherit; }
    #cw a { color: inherit; text-decoration: none; display: block; }
    #cw .x { position: absolute; top: 6px; right: 6px; width: 28px; height: 28px;
      border-radius: 50%; background: rgba(0,0,0,.8); color: #fff; }
    #cw { margin-bottom: 14px; }
  `;
  document.head.append(style);

  function draw() {
    const hero = $('#hero');
    if (!hero) return; // not on the home page
    $('#cw')?.remove();
    const list = read();
    if (!list.length) return;

    const cards = list
      .map((x, i) => {
        const link =
          `#/watch/${x.kind}/${x.id}` + (x.kind === 'tv' ? `/${x.season}/${x.episode}` : '');
        return `<div class="pc"><a href="${link}">
          <div class="po">${x.poster ? `<img src="${IMG}w342${x.poster}" alt="">` : ''}</div>
          <div class="ti">${esc(x.name)}</div>
          <div class="sub">${x.kind === 'tv' ? `Season ${x.season}, episode ${x.episode}` : 'Movie'}</div>
        </a><button class="x" data-rm="${i}" aria-label="Remove ${esc(x.name)}">✕</button></div>`;
      })
      .join('');

    hero.insertAdjacentHTML(
      'afterend',
      `<section id="cw"><div class="sh"><h2>Continue watching</h2><span>
        <button class="ib" data-sc="cwrow:-1" aria-label="Scroll left">‹</button>
        <button class="ib" data-sc="cwrow:1" aria-label="Scroll right">›</button>
      </span></div><div class="car" id="cwrow">${cards}</div></section>`,
    );

    $('#cw').addEventListener('click', (e) => {
      const b = e.target.closest('[data-rm]');
      if (!b) return;
      const items = read();
      items.splice(+b.dataset.rm, 1);
      write(items);
      draw();
    });
  }

  async function remember(kind, id) {
    const here = location.hash;
    if (!$('#player-frame')) return; // player didn't load
    const d = await tmdb(`${kind}/${id}`);
    if (location.hash !== here) return; // you already moved on
    const item = { kind, id, name: titleOf(d), poster: d.poster_path };
    if (kind === 'tv') {
      item.season = +($('#ws')?.value || 1);
      item.episode = +($('#we')?.value || 1);
    }
    const others = read().filter((x) => !(x.kind === kind && String(x.id) === String(id)));
    write([item, ...others]);
  }

  const oldHome = home;
  home = function () {
    const done = oldHome();
    draw();
    return done;
  };

  const oldWatch = watchPage;
  watchPage = async function (kind, id, season, episode) {
    await oldWatch(kind, id, season, episode);
    remember(kind, id).catch(() => {});
  };

  // the page already loaded once before this file ran
  draw();
  if ((location.hash || '').startsWith('#/watch/')) route();
})();
