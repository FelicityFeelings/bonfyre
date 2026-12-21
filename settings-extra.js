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
    hero: true,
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
    musicMini: true
  };
  const RADIUS = { sharp: '6px', normal: '14px', round: '22px' };
  const LYR_SIZE = { small: '13px', medium: '15px', large: '18px' };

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
    body.classList.toggle('nav-open', get('navmode') === 'open' && innerWidth > 800);

    [
      ['tabs-icons', get('navtabs') === 'icons'],
      ['tabs-text', get('navtabs') === 'text'],
      ['no-ratings', !get('ratings')],
      ['no-hero', !get('hero')],
      ['spoiler', !!get('spoiler')],
      ['hide-svc', !get('navsvc')],
      ['hide-studio', !get('navstudio')],
      ['music-noglow', !get('musicGlow')],
      ['music-nomini', !get('musicMini')]
    ].forEach(([cls, on]) => body.classList.toggle(cls, on));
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
  addEventListener('pageshow', apply);
  addEventListener('resize', apply);
  addEventListener('storage', apply);
})();
