(() => {
  const PREFIX = 'vanta_';

  if (typeof VS === 'undefined') {
    const ACC = [
      ['#ffb02e', '#ff6b4a'],
      ['#ff6b4a', '#ff3d81'],
      ['#3ddc97', '#2bb5d6'],
      ['#4cc3ff', '#7c6bff'],
      ['#a78bfa', '#ff6fae'],
      ['#8b95ab', '#5b6477']
    ];

    const read = (k, d) => {
      try {
        const v = localStorage.getItem(PREFIX + k);
        return v === null ? d : (JSON.parse(v) ?? d);
      } catch {
        return d;
      }
    };

    const rgb = hex => {
      hex = hex.replace('#', '');
      return [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16));
    };

    const onCol = hex => {
      const [r, g, b] = rgb(hex);
      return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111' : '#fff';
    };

    const hue2 = hex => {
      const [r, g, b] = rgb(hex).map(x => x / 255);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const l = (max + min) / 2;
      let h = 0;
      let s = 0;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0)
          : max === g ? (b - r) / d + 2
          : (r - g) / d + 4;
        h *= 60;
      }
      return `hsl(${Math.round((h + 35) % 360)} ${Math.round(Math.max(s, 0.5) * 100)}% ${Math.round(l * 100)}%)`;
    };

    window.VS = {
      ACC,
      applyBasic() {
        const root = document.documentElement;
        const style = root.style;
        const accentIndex = read('accent', 0);
        const colors = accentIndex === 'custom'
          ? [read('accentC', '#ffb02e'), hue2(read('accentC', '#ffb02e'))]
          : (ACC[accentIndex] || ACC[0]);
        style.setProperty('--ac', colors[0]);
        style.setProperty('--ac2', colors[1]);
        style.setProperty('--on', onCol(colors[0]));
        style.setProperty('--card', { compact: '220px', cozy: '270px', large: '340px' }[read('density', 'cozy')] || '270px');

        let theme = read('theme', 'dark');
        if (theme === 'system') {
          theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
        }
        root.dataset.theme = theme;

        document.body && document.body.classList.toggle('noanim', !read('anim', true));
      },
      reset() {
        ['theme', 'accent', 'accentC', 'density', 'anim', 'autoplay', 'speed', 'vol', 'shmute', 'region']
          .forEach(k => localStorage.removeItem(PREFIX + k));
      }
    };

    addEventListener('DOMContentLoaded', () => VS.applyBasic());
    addEventListener('storage', () => VS.applyBasic());
  }

  const DEFAULTS = {
    /* Fun tab */
    navtabs: 'both',
    /* media + shared layout */
    radius: 'normal',
    navmode: 'hover',
    ratings: true,
    trailers: true,
    hero: false,
    homecount: 18,
    spoiler: false,
    navsvc: true,
    navstudio: true,
    /* music */
    musicNext: true,
    musicRepeat: 'off',
    musicShuffle: false,
    musicVol: 70,
    musicStart: 'search',
    musicKind: 'song',
    musicSort: 'popular',
    musicLimit: 50,
    musicLyrSize: 'medium',
    musicScroll: true,
    musicGlow: true,
    musicMini: true,
    /* chat */
    chatName: '',
    chatSize: 'medium',
    chatTime: true,
    chatPics: true,
    chatJoins: true,
    chatVoiceSend: true,
    chatLang: 'en-US'
  };
  const RADIUS = { sharp: '6px', normal: '14px', round: '22px' };
  const LYR_SIZE = { small: '13px', medium: '15px', large: '18px' };
  const CHAT_SIZE = { small: '13px', medium: '15px', large: '18px' };

  const get = (k, d = DEFAULTS[k]) => {
    try {
      const v = localStorage.getItem(PREFIX + k);
      return v === null ? d : (JSON.parse(v) ?? d);
    } catch {
      return d;
    }
  };

  function apply() {
    const body = document.body;
    if (!body) return;

    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--r', RADIUS[get('radius')] || RADIUS.normal);
    rootStyle.setProperty('--lyr', LYR_SIZE[get('musicLyrSize')] || LYR_SIZE.medium);
    rootStyle.setProperty('--chat', CHAT_SIZE[get('chatSize')] || CHAT_SIZE.medium);
    body.classList.toggle('nav-open', get('navmode') === 'open' && innerWidth > 800);

    [
      ['tabs-icons', get('navtabs') === 'icons'],
      ['tabs-text', get('navtabs') === 'text'],
      ['no-ratings', !get('ratings')],
      ['no-hero', !get('hero') && !get('trailers')],
      ['spoiler', !!get('spoiler')],
      ['hide-svc', !get('navsvc')],
      ['hide-studio', !get('navstudio')],
      ['music-noglow', !get('musicGlow')],
      ['music-nomini', !get('musicMini')],
      ['chat-notime', !get('chatTime')],
      ['chat-nopics', !get('chatPics')]
    ].forEach(([cls, on]) => body.classList.toggle(cls, on));
  }

  /* ---------- Trailer banners (media home page) ---------- */
  function trailerBanner(hero) {
    const slides = [...hero.querySelectorAll('.hs')];
    if (!slides.length) { hero.style.display = 'none'; return; }

    clearInterval(heroTimer); // this code takes over the slide timing

    let current = -1, frame = null, timer = 0, run = 0;

    const stop = () => {
      run++;
      clearTimeout(timer);
      removeEventListener('message', onMessage);
      if (frame) frame.parentNode.remove();
      frame = null;
    };

    let onMessage = () => {};

    const next = () => {
      if (!hero.isConnected) return stop();
      const dots = hero.querySelectorAll('.hd button');
      const n = (current + 1) % slides.length;
      if (slides.length === 1) play(0);
      else dots[n].click();
    };

    const wait = ms => {
      clearTimeout(timer);
      timer = setTimeout(next, ms);
    };

    async function findTrailers(slide) {
      const link = slide.querySelector('a[href^="#/title/"]');
      const [, , kind, id] = link.getAttribute('href').split('/');
      const lang = get('lang', 'en-US').slice(0, 2);
      const data = await tmdb(`${kind}/${id}/videos`, { include_video_language: `${lang},en,null` });
      return (data.results || [])
        .filter(v => v.site === 'YouTube' && v.type === 'Trailer')
        .sort((a, b) => b.official - a.official)
        .slice(0, 3)
        .map(v => v.key);
    }

    async function play(i) {
      stop();
      current = i;
      const mine = run;
      let keys = [];
      try { keys = await findTrailers(slides[i]); } catch {}
      if (mine !== run || !hero.isConnected) return;
      tryKey(slides[i], keys, mine);
    }

    function tryKey(slide, keys, mine) {
      clearTimeout(timer);
      removeEventListener('message', onMessage);
      if (frame) frame.parentNode.remove();
      frame = null;

      const key = keys.shift();
      if (!key) return wait(6500); // no trailer: the picture stays (basic banner)

      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;inset:0;overflow:hidden;container-type:size;pointer-events:none;opacity:0;transition:opacity .8s .5s';
      const f = document.createElement('iframe');
      f.tabIndex = -1;
      f.title = 'Background trailer';
      f.allow = 'autoplay; encrypted-media';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      // oversized on purpose, so YouTube's title and logo are cropped off
      f.style.cssText = 'position:absolute;top:50%;left:50%;border:0;width:max(100cqw,177.78cqh);height:max(56.25cqw,100cqh);transform:translate(-50%,-50%) scale(1.35)';
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?enablejsapi=1&autoplay=1&mute=1&controls=0&disablekb=1&fs=0&rel=0&playsinline=1&iv_load_policy=3`;
      const send = msg => f.contentWindow && f.contentWindow.postMessage(JSON.stringify(msg), '*');
      f.onload = () => {
        send({ event: 'listening', id: 1, channel: 'widget' });
        ['onStateChange', 'onError'].forEach(name =>
          send({ event: 'command', func: 'addEventListener', args: [name], id: 1, channel: 'widget' }));
      };

      let started = false;
      onMessage = e => {
        if (mine !== run || e.source !== f.contentWindow) return;
        let d;
        try { d = JSON.parse(e.data); } catch { return; }
        if (d.event === 'onError') return tryKey(slide, keys, mine);
        const state = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
        if (state === 1 && !started) {
          started = true;
          box.style.opacity = 1;
          wait(30000); // show each trailer for up to 30 seconds
        }
        if (state === 0 && started) next();
      };
      addEventListener('message', onMessage);

      box.append(f);
      slide.querySelector('.hc').before(box);
      frame = f;
      timer = setTimeout(() => tryKey(slide, keys, mine), 8000); // didn't start
    }

    new MutationObserver(() => {
      const i = slides.findIndex(s => s.classList.contains('on'));
      if (i !== current && hero.isConnected) play(i);
    }).observe(hero, { subtree: true, attributes: true, attributeFilter: ['class'] });

    onLeave(stop);
    play(0);
  }

  function watchForBanner() {
    new MutationObserver(() => {
      const hero = document.getElementById('hero');
      if (!hero || hero.dataset.trailer || !hero.querySelector('.hd')) return;
      if (!get('trailers')) return;
      hero.dataset.trailer = '1';
      trailerBanner(hero);
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.VX = {
    D: DEFAULTS,
    get,
    apply,
    reset() {
      Object.keys(DEFAULTS).forEach(k => localStorage.removeItem(PREFIX + k));
      apply();
    }
  };

  apply();
  addEventListener('DOMContentLoaded', apply);
  addEventListener('DOMContentLoaded', watchForBanner);
  addEventListener('pageshow', apply);
  addEventListener('resize', apply);
  addEventListener('storage', apply);
})();
