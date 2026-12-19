/* VANTA shared settings.
   Add to the <head> of every page, BEFORE the page's own script:
     <script src="settings.js" data-format="json"></script>   (yt, index, settings)
     <script src="settings.js" data-format="raw"></script>    (media)
   Settings are kept in one place (vanta_shared). The old vanta_* keys the
   apps already read are redirected to it, so no other code has to change. */
(function(){
  var SCRIPT=document.currentScript;
  var JSONMODE=!(SCRIPT&&SCRIPT.dataset.format==='raw');
  var KEY='vanta_shared';
  var NAMES=['theme','accent','accentC','density','anim','region','autoplay','speed','vol','shmute'];
  var MAP={};NAMES.forEach(function(n){MAP['vanta_'+n]=n});

  var P=Storage.prototype,rawGet=P.getItem,rawSet=P.setItem,rawRem=P.removeItem;
  function parse(v){try{return JSON.parse(v)}catch(e){return v}}
  function load(){try{return JSON.parse(rawGet.call(localStorage,KEY))||{}}catch(e){return{}}}

  // first run: bring over any settings that already exist
  if(rawGet.call(localStorage,KEY)===null){
    var init={};
    NAMES.forEach(function(n){var v=rawGet.call(localStorage,'vanta_'+n);if(v!==null)init[n]=parse(v)});
    rawSet.call(localStorage,KEY,JSON.stringify(init));
  }
  var store=load();
  function persist(){rawSet.call(localStorage,KEY,JSON.stringify(store))}

  // redirect the shared keys
  P.getItem=function(k){
    if(this===localStorage&&MAP[k]){var v=store[MAP[k]];return v===undefined?null:(JSONMODE?JSON.stringify(v):String(v))}
    return rawGet.call(this,k);
  };
  P.setItem=function(k,val){
    if(this===localStorage&&MAP[k]){store[MAP[k]]=parse(val);persist();return}
    return rawSet.call(this,k,val);
  };
  P.removeItem=function(k){
    if(this===localStorage&&MAP[k]){delete store[MAP[k]];persist();return}
    return rawRem.call(this,k);
  };

  // helpers
  var ACC=[['#ffb02e','#ff6b4a'],['#ff6b4a','#ff3d81'],['#3ddc97','#2bb5d6'],['#4cc3ff','#7c6bff'],['#a78bfa','#ff6fae'],['#8b95ab','#5b6477']];
  function hex2rgb(h){h=h.replace('#','');return[0,2,4].map(function(i){return parseInt(h.substr(i,2),16)})}
  function onCol(h){var c=hex2rgb(h);return(.299*c[0]+.587*c[1]+.114*c[2])>150?'#111':'#fff'}
  function hue2(h){var c=hex2rgb(h).map(function(x){return x/255}),r=c[0],g=c[1],b=c[2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,hh=0,sa=0;
    if(mx!==mn){var d=mx-mn;sa=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}
    return'hsl('+Math.round((hh+35)%360)+' '+Math.round(Math.max(sa,.5)*100)+'% '+Math.round(l*100)+'%)'}

  // used by pages that have no apply code of their own (index, settings)
  function applyBasic(){
    var r=document.documentElement,s=r.style,ai=store.accent===undefined?0:store.accent,a;
    if(ai==='custom'){var c=store.accentC||'#ffb02e';a=[c,hue2(c)]}else a=ACC[ai]||ACC[0];
    s.setProperty('--ac',a[0]);s.setProperty('--ac2',a[1]);s.setProperty('--on',onCol(a[0]));
    s.setProperty('--card',{compact:'220px',cozy:'270px',large:'340px'}[store.density||'cozy']||'270px');
    var t=store.theme||'dark';
    if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
    r.dataset.theme=t;
    if(document.body)document.body.classList.toggle('noanim',store.anim===false);
  }

  // re-apply using whatever the page already has
  function refresh(){
    try{
      if(typeof window.applyPrefs==='function')window.applyPrefs();               // yt, settings
      else if(typeof window.applyTheme==='function'){                              // media
        if(window.applyAccent)window.applyAccent();
        window.applyTheme();
        if(window.applyDensity)window.applyDensity();
        document.body.classList.toggle('noanim',store.anim===false);
      }else applyBasic();                                                          // index
    }catch(e){}
  }

  // another page changed a setting -> follow it
  addEventListener('storage',function(e){if(e.key===KEY||e.key===null){store=load();refresh()}});
  document.addEventListener('DOMContentLoaded',refresh);

  window.VS={
    get:function(n,d){return store[n]===undefined?d:store[n]},
    set:function(n,v){store[n]=v;persist();refresh()},
    reset:function(){NAMES.forEach(function(n){delete store[n]});persist();refresh()},
    ACC:ACC,onCol:onCol,hue2:hue2,applyBasic:applyBasic
  };
})();
