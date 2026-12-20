(function () {
  const script = document.currentScript;
  const jsonMode = !(script && script.dataset.format === 'raw');
  const STORE_KEY = 'vanta_shared';
  const NAMES = ['theme', 'accent', 'accentC', 'density', 'anim', 'region', 'autoplay', 'speed', 'vol', 'shmute'];
  const keyMap = {};
  NAMES.forEach(n => { keyMap['vanta_' + n] = n; });

  const proto = Storage.prototype;
  const rawGet = proto.getItem;
  const rawSet = proto.setItem;
  const rawRemove = proto.removeItem;

  function parse(v) {
    try { return JSON.parse(v); } catch (e) { return v; }
  }

  function load() {
    try { return JSON.parse(rawGet.call(localStorage, STORE_KEY)) || {}; } catch (e) { return {}; }
  }

  if (rawGet.call(localStorage, STORE_KEY) === null) {
    const initial = {};
    NAMES.forEach(n => {
      const v = rawGet.call(localStorage, 'vanta_' + n);
      if (v !== null) initial[n] = parse(v);
    });
    rawSet.call(localStorage, STORE_KEY, JSON.stringify(initial));
  }

  let store = load();
  if (Object.prototype.hasOwnProperty.call(store, 'ipadCursor')) {
    delete store.ipadCursor;
    rawSet.call(localStorage, STORE_KEY, JSON.stringify(store));
  }

  function persist() {
    rawSet.call(localStorage, STORE_KEY, JSON.stringify(store));
  }

  proto.getItem = function (k) {
    if (this === localStorage && keyMap[k]) {
      const v = store[keyMap[k]];
      return v === undefined ? null : (jsonMode ? JSON.stringify(v) : String(v));
    }
    return rawGet.call(this, k);
  };

  proto.setItem = function (k, val) {
    if (this === localStorage && keyMap[k]) {
      store[keyMap[k]] = parse(val);
      persist();
      return;
    }
    return rawSet.call(this, k, val);
  };

  proto.removeItem = function (k) {
    if (this === localStorage && keyMap[k]) {
      delete store[keyMap[k]];
      persist();
      return;
    }
    return rawRemove.call(this, k);
  };

  const ACC = [
    ['#ffb02e', '#ff6b4a'],
    ['#ff6b4a', '#ff3d81'],
    ['#3ddc97', '#2bb5d6'],
    ['#4cc3ff', '#7c6bff'],
    ['#a78bfa', '#ff6fae'],
    ['#8b95ab', '#5b6477']
  ];

  function hex2rgb(hex) {
    hex = hex.replace('#', '');
    return [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16));
  }

  function onCol(hex) {
    const c = hex2rgb(hex);
    return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 150 ? '#111' : '#fff';
  }

  function hue2(hex) {
    const [r, g, b] = hex2rgb(hex).map(x => x / 255);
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
    return 'hsl(' + Math.round((h + 35) % 360) + ' ' + Math.round(Math.max(s, 0.5) * 100) + '% ' + Math.round(l * 100) + '%)';
  }

  function applyBasic() {
    const root = document.documentElement;
    const style = root.style;
    const accentIndex = store.accent === undefined ? 0 : store.accent;
    let colors;
    if (accentIndex === 'custom') {
      const custom = store.accentC || '#ffb02e';
      colors = [custom, hue2(custom)];
    } else {
      colors = ACC[accentIndex] || ACC[0];
    }
    style.setProperty('--ac', colors[0]);
    style.setProperty('--ac2', colors[1]);
    style.setProperty('--on', onCol(colors[0]));
    style.setProperty('--card', { compact: '220px', cozy: '270px', large: '340px' }[store.density || 'cozy'] || '270px');

    let theme = store.theme || 'dark';
    if (theme === 'system') {
      theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    root.dataset.theme = theme;

    if (document.body) document.body.classList.toggle('noanim', store.anim === false);
  }

  function refresh() {
    try {
      if (typeof window.applyPrefs === 'function') {
        window.applyPrefs();
      } else if (typeof window.applyTheme === 'function') {
        if (window.applyAccent) window.applyAccent();
        window.applyTheme();
        if (window.applyDensity) window.applyDensity();
        document.body.classList.toggle('noanim', store.anim === false);
      } else {
        applyBasic();
      }
    } catch (e) {}
  }

  addEventListener('storage', e => {
    if (e.key === STORE_KEY || e.key === null) {
      store = load();
      refresh();
    }
  });
  document.addEventListener('DOMContentLoaded', refresh);
  if (document.readyState !== 'loading') refresh();

  window.VS = {
    get(name, fallback) {
      return store[name] === undefined ? fallback : store[name];
    },
    set(name, value) {
      store[name] = value;
      persist();
      refresh();
    },
    reset() {
      NAMES.forEach(n => { delete store[n]; });
      persist();
      refresh();
    },
    ACC,
    onCol,
    hue2,
    applyBasic
  };
})();
