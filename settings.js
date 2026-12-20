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

  // iPad-style magnetic cursor: use the same ipad-cursor package and
  // configuration as the supplied Bonfyre reference files.
  var cursorModule=null,cursorActive=false,targetObserver=null;
  // Pages can include shared settings more than once; keep one cursor instance per document.
  if(window.__vantaIpadCursorStarted){cursorActive=true;} else {window.__vantaIpadCursorStarted=false;}
  var finePointer=matchMedia('(pointer: fine)').matches;
  var motionAllowed=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!document.getElementById('vanta-ipad-cursor-hide-style')){var cursorHideStyle=document.createElement('style');cursorHideStyle.id='vanta-ipad-cursor-hide-style';cursorHideStyle.textContent='@media (pointer:fine) and (prefers-reduced-motion:no-preference){html.ipad-cursor-ready,html.ipad-cursor-ready *{cursor:none!important}}';(document.head||document.documentElement).appendChild(cursorHideStyle);}
  function cursorEnabled(){return store.ipadCursor!==false;}
  function tagCursorTargets(root){
    root=root||document;
    if(!root)return;
    // The package measures the element carrying data-cursor. Use the actual
    // thumbnail frame (not the card or the img's intrinsic box), and the
    // complete nav link (icon + label) as a single target.
    var selector='.th,.po,.tile,nav a,a,button,[role="button"],[data-c],[data-m],[data-a]';
    var nodes=[];
    if(root.nodeType===1&&root.matches&&root.matches(selector))nodes.push(root);
    if(root.querySelectorAll)nodes=nodes.concat(Array.from(root.querySelectorAll(selector)));
    nodes.forEach(function(el){
      // Do not let nested anchors/buttons/icons create a second overlapping target.
      if(el.closest('.th')&& !el.classList.contains('th'))return;
      if(el.closest('nav a')&&el.tagName!=='A')return;
      if(!el.hasAttribute('data-cursor'))el.setAttribute('data-cursor','block');
      el.querySelectorAll('svg,img,span,i').forEach(function(child){
        if(child!==el&&child.getAttribute('data-cursor')==='block')child.removeAttribute('data-cursor');
      });
    });
    var fields=[];
    if(root.nodeType===1&&root.matches&&root.matches('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]'))fields.push(root);
    if(root.querySelectorAll)fields=fields.concat(Array.from(root.querySelectorAll('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]')));
    fields.forEach(function(el){el.setAttribute('data-cursor','text');});
  }
  function cursorConfig(){
    var light=document.documentElement.dataset.theme==='light';
    var stroke=light?'rgba(25,29,36,0.88)':'rgba(255,255,255,0.9)';
    var fill=light?'rgba(25,29,36,0.88)':'rgba(255,255,255,0.9)';
    return {
      enableLighting:false,
      enableMouseDownEffect:true,
      enableAutoTextCursor:true,
      enableAutoUpdateCursor:true,
      normalStyle:{width:16,height:16,radius:'50%',background:'transparent',border:'1px solid '+stroke,backdropBlur:'0px',durationPosition:65},
      textStyle:{width:3,height:22,radius:'3px',background:fill,border:'0',backdropBlur:'0px',durationPosition:55},
      blockStyle:{radius:'auto',background:'transparent',border:'1px solid '+stroke,backdropBlur:'0px',durationPosition:70},
      mouseDownStyle:{scale:0.94,background:'transparent',backdropBlur:'0px'}
    };
  }
  function startCursor(){
    if(!cursorModule||cursorActive||window.__vantaIpadCursorStarted||!finePointer||!motionAllowed||!cursorEnabled())return;
    try{
      if(document.querySelector('[data-vanta-cursor-instance]'))return;
      tagCursorTargets(document);
      cursorModule.initCursor(cursorConfig());
      var cursorInstance=document.createElement('span');cursorInstance.setAttribute('data-vanta-cursor-instance','');cursorInstance.hidden=true;document.documentElement.appendChild(cursorInstance);
      cursorActive=true;window.__vantaIpadCursorStarted=true;
      document.documentElement.classList.add('ipad-cursor-ready');
      if(!targetObserver){
        targetObserver=new MutationObserver(function(records){
          records.forEach(function(record){record.addedNodes.forEach(function(node){if(node.nodeType===1)tagCursorTargets(node);});});
        });
        targetObserver.observe(document.body,{childList:true,subtree:true});
      }
    }catch(e){document.documentElement.classList.remove('ipad-cursor-ready');cursorActive=false;console.warn('iPad cursor unavailable',e);}
  }
  function stopCursor(){
    document.documentElement.classList.remove('ipad-cursor-ready');
    var cursorInstance=document.querySelector('[data-vanta-cursor-instance]');if(cursorInstance)cursorInstance.remove();
    if(cursorActive&&cursorModule&&typeof cursorModule.disposeCursor==='function'){
      try{cursorModule.disposeCursor();}catch(e){console.warn('iPad cursor cleanup failed',e);}
    }
    cursorActive=false;window.__vantaIpadCursorStarted=false;
  }
  function applyCursor(){
    if(!cursorEnabled()){stopCursor();return;}
    if(cursorActive&&cursorModule&&typeof cursorModule.updateConfig==='function'){
      try{cursorModule.updateConfig(cursorConfig());}catch(e){}
    }
    if(cursorModule)startCursor();
  }
  window.setBonfyreCursorEnabled=function(enabled){store.ipadCursor=!!enabled;persist();applyCursor();};
  if(finePointer&&motionAllowed){
    import('https://unpkg.com/ipad-cursor@0.5.2').then(function(mod){
      cursorModule=mod.default||mod;
      if(cursorEnabled())startCursor();
      new MutationObserver(function(){
        if(cursorActive&&cursorModule&&typeof cursorModule.updateConfig==='function'){
          try{cursorModule.updateConfig(cursorConfig());}catch(e){}
        }
      }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    }).catch(function(e){document.documentElement.classList.remove('ipad-cursor-ready');console.warn('iPad cursor failed to load',e);});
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