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
  var NAMES=['theme','accent','accentC','density','anim','region','autoplay','speed','vol','shmute','ipadCursor'];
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
    if(this===localStorage&&MAP[k]){store[MAP[k]]=parse(val);persist();if(MAP[k]==='ipadCursor')applyCursor();return}
    return rawSet.call(this,k,val);
  };
  P.removeItem=function(k){
    if(this===localStorage&&MAP[k]){delete store[MAP[k]];persist();if(MAP[k]==='ipadCursor')applyCursor();return}
    return rawRem.call(this,k);
  };

  // helpers
  var ACC=[['#ffb02e','#ff6b4a'],['#ff6b4a','#ff3d81'],['#3ddc97','#2bb5d6'],['#4cc3ff','#7c6bff'],['#a78bfa','#ff6fae'],['#8b95ab','#5b6477']];
  function hex2rgb(h){h=h.replace('#','');return[0,2,4].map(function(i){return parseInt(h.substr(i,2),16)})}
  function onCol(h){var c=hex2rgb(h);return(.299*c[0]+.587*c[1]+.114*c[2])>150?'#111':'#fff'}
  function hue2(h){var c=hex2rgb(h).map(function(x){return x/255}),r=c[0],g=c[1],b=c[2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,hh=0,sa=0;
    if(mx!==mn){var d=mx-mn;sa=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}
    return'hsl('+Math.round((hh+35)%360)+' '+Math.round(Math.max(sa,.5)*100)+'% '+Math.round(l*100)+'%)'}

  // iPad-style pointer. The expanded state covers the entire hovered control.
  var cursorEl=null,moveHandler=null,overHandler=null,outHandler=null;
  function applyCursor(){
    var enabled=store.ipadCursor!==false&&matchMedia('(pointer:fine)').matches;
    document.documentElement.classList.toggle('ipad-cursor-ready',enabled);
    if(!enabled){
      if(moveHandler)document.removeEventListener('pointermove',moveHandler);
      if(overHandler)document.removeEventListener('pointerover',overHandler,true);
      if(outHandler)document.removeEventListener('pointerout',outHandler,true);
      moveHandler=overHandler=outHandler=null;
      if(cursorEl){cursorEl.remove();cursorEl=null}
      return;
    }
    if(cursorEl)return;
    var style=document.getElementById('vanta-cursor-style');
    if(!style){
      style=document.createElement('style');style.id='vanta-cursor-style';
      style.textContent=[
        'html.ipad-cursor-ready,html.ipad-cursor-ready *{cursor:none!important}',
        '#vanta-ipad-cursor{position:fixed;left:0;top:0;width:30px;height:30px;z-index:2147483647;pointer-events:none;border:1.5px solid rgba(255,255,255,.88);background:rgba(255,255,255,.13);box-shadow:0 2px 12px rgba(0,0,0,.22),inset 0 0 0 1px rgba(0,0,0,.08);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);border-radius:50%;transform:translate3d(-50%,-50%,0);transition:width .2s cubic-bezier(.2,.8,.2,1),height .2s cubic-bezier(.2,.8,.2,1),border-radius .2s,background .2s,border-color .2s,opacity .15s;opacity:0}',
        '#vanta-ipad-cursor.visible{opacity:1}',
        '#vanta-ipad-cursor.button{border-color:color-mix(in srgb,var(--ac,#ffb02e) 75%,white);background:color-mix(in srgb,var(--ac,#ffb02e) 17%,transparent);box-shadow:0 3px 18px rgba(0,0,0,.16),inset 0 0 0 1px color-mix(in srgb,var(--ac,#ffb02e) 24%,transparent)}',
        '#vanta-ipad-cursor.text{width:3px!important;height:25px!important;border:0;border-radius:3px;background:var(--ac,#ffb02e);box-shadow:0 0 9px color-mix(in srgb,var(--ac,#ffb02e) 55%,transparent);backdrop-filter:none}',
        '@media(pointer:coarse){html.ipad-cursor-ready,html.ipad-cursor-ready *{cursor:auto!important}#vanta-ipad-cursor{display:none!important}}'
      ].join('');
      document.head.appendChild(style);
    }
    cursorEl=document.createElement('div');cursorEl.id='vanta-ipad-cursor';document.body.appendChild(cursorEl);
    moveHandler=function(e){
      cursorEl.style.left=e.clientX+'px';cursorEl.style.top=e.clientY+'px';cursorEl.classList.add('visible');
      if(cursorEl.classList.contains('button')){
        var t=cursorEl._target;
        if(t&&!t.isConnected){cursorEl.classList.remove('button');cursorEl._target=null;return}
        if(t){var r=t.getBoundingClientRect();cursorEl.style.width=Math.max(1,r.width)+'px';cursorEl.style.height=Math.max(1,r.height)+'px';cursorEl.style.borderRadius=getComputedStyle(t).borderRadius||'12px'}
      }
    };
    overHandler=function(e){
      var t=e.target&&e.target.closest?e.target.closest('button,a,[role="button"],input[type="button"],input[type="submit"],.btn,.chip,.dot,.ib'):null;
      if(t){
        var r=t.getBoundingClientRect();cursorEl._target=t;cursorEl.classList.remove('text');cursorEl.classList.add('button');
        cursorEl.style.width=Math.max(1,r.width)+'px';cursorEl.style.height=Math.max(1,r.height)+'px';cursorEl.style.borderRadius=getComputedStyle(t).borderRadius||'12px';
      }else{
        cursorEl._target=null;cursorEl.classList.remove('button');
        var text=e.target&&e.target.closest?e.target.closest('p,h1,h2,h3,h4,h5,h6,span,label,li,a,small,strong,em,.ti,.sub'):null;
        cursorEl.classList.toggle('text',!!text);
        if(!text){cursorEl.style.width='30px';cursorEl.style.height='30px';cursorEl.style.borderRadius='50%'}
      }
    };
    outHandler=function(e){if(e.relatedTarget==null)cursorEl.classList.remove('visible')};
    document.addEventListener('pointermove',moveHandler,{passive:true});
    document.addEventListener('pointerover',overHandler,true);
    document.addEventListener('pointerout',outHandler,true);
  }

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

  function refresh(){
    try{
      if(typeof window.applyPrefs==='function')window.applyPrefs();
      else if(typeof window.applyTheme==='function'){
        if(window.applyAccent)window.applyAccent();
        window.applyTheme();
        if(window.applyDensity)window.applyDensity();
        document.body.classList.toggle('noanim',store.anim===false);
      }else applyBasic();
    }catch(e){}
    applyCursor();
  }

  addEventListener('storage',function(e){if(e.key===KEY||e.key===null){store=load();refresh()}});
  document.addEventListener('DOMContentLoaded',refresh);
  if(document.readyState!=='loading')refresh();

  window.VS={
    get:function(n,d){return store[n]===undefined?d:store[n]},
    set:function(n,v){store[n]=v;persist();refresh()},
    reset:function(){NAMES.forEach(function(n){delete store[n]});persist();refresh()},
    ACC:ACC,onCol:onCol,hue2:hue2,applyBasic:applyBasic
  };
})();