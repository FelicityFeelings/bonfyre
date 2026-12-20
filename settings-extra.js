// Extra shared settings. Load AFTER settings.js on the settings page, the media app and the video app.
// Values live in the same vanta_* JSON localStorage keys as everything else.
(()=>{
const P='vanta_';

// Fallback for settings.js: if it isn't loaded (404, wrong path), provide the same VS API so pages don't crash.
if(typeof VS==='undefined'){
  const ACC=[['#ffb02e','#ff6b4a'],['#ff6b4a','#ff3d81'],['#3ddc97','#2bb5d6'],['#4cc3ff','#7c6bff'],['#a78bfa','#ff6fae'],['#8b95ab','#5b6477']];
  const gv=(k,d)=>{try{const v=localStorage.getItem(P+k);return v===null?d:(JSON.parse(v)??d)}catch{return d}};
  const rgb=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
  const onCol=h=>{const[r,g,b]=rgb(h);return(.299*r+.587*g+.114*b)>150?'#111':'#fff'};
  const hue2=h=>{const[r,g,b]=rgb(h).map(x=>x/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let hh=0,sa=0;if(mx!==mn){const d=mx-mn;sa=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}return`hsl(${Math.round((hh+35)%360)} ${Math.round(Math.max(sa,.5)*100)}% ${Math.round(l*100)}%)`};
  window.VS={ACC,
    applyBasic(){const root=document.documentElement,sv=root.style,ai=gv('accent',0);
      const a=ai==='custom'?[gv('accentC','#ffb02e'),hue2(gv('accentC','#ffb02e'))]:(ACC[ai]||ACC[0]);
      sv.setProperty('--ac',a[0]);sv.setProperty('--ac2',a[1]);sv.setProperty('--on',onCol(a[0]));
      sv.setProperty('--card',{compact:'220px',cozy:'270px',large:'340px'}[gv('density','cozy')]||'270px');
      let t=gv('theme','dark');if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';root.dataset.theme=t;
      document.body&&document.body.classList.toggle('noanim',!gv('anim',true))},
    reset(){['theme','accent','accentC','density','anim','autoplay','speed','vol','shmute','region'].forEach(k=>localStorage.removeItem(P+k))}};
  addEventListener('DOMContentLoaded',()=>VS.applyBasic());
  addEventListener('storage',()=>VS.applyBasic());
}

// Defaults for the extra settings
const D={radius:'normal',navmode:'hover',ratings:true,hero:true,homecount:18,spoiler:false,navsvc:true,navstudio:true};
const R={sharp:'6px',normal:'14px',round:'22px'};
const get=(k,d=D[k])=>{try{const v=localStorage.getItem(P+k);return v===null?d:(JSON.parse(v)??d)}catch{return d}};

function apply(){
  const b=document.body;if(!b)return;
  document.documentElement.style.setProperty('--r',R[get('radius')]||R.normal);
  // the always-open sidebar only applies on wider screens; phones keep the rail
  b.classList.toggle('nav-open',get('navmode')==='open'&&innerWidth>800);
  [['no-ratings',!get('ratings')],['no-hero',!get('hero')],['spoiler',!!get('spoiler')],['hide-svc',!get('navsvc')],['hide-studio',!get('navstudio')]]
    .forEach(([c,on])=>b.classList.toggle(c,on));
}
window.VX={D,get,apply,reset(){Object.keys(D).forEach(k=>localStorage.removeItem(P+k));apply()}};

apply();                                   // runs now if <body> already exists
addEventListener('DOMContentLoaded',apply); // and again once the page is ready
addEventListener('pageshow',apply);         // back/forward cache
addEventListener('resize',apply);
addEventListener('storage',apply);          // another tab changed a setting
})();
