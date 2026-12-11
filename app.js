/* Subsea Explorer – offline touch kiosk (plain JS, works from file://) */
(function(){
'use strict';
var S=window.SUBSEA, D2R=Math.PI/180;
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var KIND={wind:'Offshore wind',inter:'Interconnector',under:'Other subsea'}, KCOL={wind:'#00d4ff',inter:'#ffb333',under:'#b36bff'};
var CONTS=['EUROPE','NORTH AMERICA','ASIA','AFRICA'];
var CVIEW={EUROPE:[12,52,62],'NORTH AMERICA':[-92,45,70],ASIA:[112,16,95],AFRICA:[20,6,85],ALL:[0,8,360]};
var HK=window.__SUBSEA_HOOKS={};
var ST={scr:'intro',cont:null,reg:null,proj:null,type:'All types',fac:0,filmFrom:null,lastInput:performance.now()};
if(/kiosk/.test(location.search)&&!/cursor=1/.test(location.search)) document.body.classList.add('hide-cursor');
(function(){ var m=/[?&]utc=([^&]+)/.exec(location.search); if(m){ var d=new Date(decodeURIComponent(m[1])); if(!isNaN(d)) window.Earth.fakeDate=d; } })();
document.addEventListener('contextmenu',function(e){e.preventDefault();});

/* ------------------------------------------------------------ data helpers */
function typeOf(p){ return (p.type&&p.type!=='—')?p.type:'Unspecified'; }
function okType(p){ return ST.type==='All types'||typeOf(p)===ST.type; }
function regProjects(r){ return r.projects.filter(okType); }
var TYPES=(function(){ var m={}; S.regions.forEach(function(r){r.projects.forEach(function(p){m[typeOf(p)]=(m[typeOf(p)]||0)+1;});}); return Object.keys(m).sort(function(a,b){return m[b]-m[a];}).map(function(k){return [k,m[k]];}); })();
var TOTAL=S.regions.reduce(function(a,r){return a+r.projects.length;},0);
var NCOUNTRY=S.regions.filter(function(r){return r.continent!=='UNLOCATED';}).length;
function flagImg(r){ return r.flag?'<img class="fl" src="assets/flags/'+r.flag+'.png" alt="">':'<span class="fl" style="width:1.9rem"></span>'; }
function toast(t){ var e=$('toast'); e.textContent=t; e.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(function(){e.style.display='none';},2400); }

/* ------------------------------------------------------------ navigation */
var wipe=document.createElement('div'); wipe.style.cssText='position:fixed;inset:0;background:#02060c;opacity:0;pointer-events:none;z-index:90;transition:opacity .5s'; document.body.appendChild(wipe);
function fadeGo(name,opt){ if(fadeGo.busy) return; fadeGo.busy=true; if(ST.scr==='intro'&&glOK) Earth.focusLonLat(23,38,1.7); wipe.style.opacity=1; setTimeout(function(){ go(name,opt); wipe.style.opacity=0; fadeGo.busy=false; },560); }
var SCREENS=['intro','map','fac','films','earth','cable','dive'];
var glOK=false;
function go(name,opt){
  opt=opt||{}; closePlayer(true);
  ST.scr=name; ST.lastInput=performance.now();
  SCREENS.forEach(function(s){ var e=$(s); e.classList.toggle('on',s===name); if(s===name){e.classList.remove('fade');void e.offsetWidth;e.classList.add('fade');} });
  $('bar').classList.toggle('on',name!=='intro');
  var needGL=(name==='intro'||name==='earth'||name==='dive'||name==='cable'); $('gl').style.display=needGL?'block':'none';
  var navs=document.querySelectorAll('.nb[data-go]'); for(var i=0;i<navs.length;i++) navs[i].classList.toggle('act',navs[i].getAttribute('data-go')===name);
  if(needGL&&!glOK){ glOK=Earth.init($('gl')); if(!glOK){ $('noGL').style.display='flex'; return; } }
  if(needGL){ Earth.resize(); }
  if(name==='intro'){ Earth.showGlobe({auto:true,pins:true,arcs:true,dist:4.5,fly:true}); countUp(); $('callout').classList.remove('on'); introNext=performance.now()+1500; ST.cont=null;ST.reg=null;ST.proj=null; }
  else if(name==='earth'){ Earth.showGlobe({auto:false,pins:$('tpins').classList.contains('on'),arcs:$('tarcs').classList.contains('on'),dist:3.9}); $('einfo').classList.remove('on'); }
  else if(name==='cable'){ Earth.startCable(opt.kind||ST.cableKind||'inter'); setCableUI(opt.kind||ST.cableKind||'inter'); }
  else if(name==='dive'){ Earth.startDive(opt.kind); setDiveUI(opt.kind||ST.diveKind||'under',opt.proj); }
  else { Earth.hide&&Earth.hide(); }
  if(name==='map'){ if(opt.keep!==true){ ST.cont=null;ST.reg=null;ST.proj=null; } MAP.resize(); if(opt.keep!==true) MAP.flyTo(CVIEW.ALL,0); renderSide(); }
  if(name==='fac'){ if(opt.fac!=null) ST.fac=opt.fac; HK.onFac&&HK.onFac(S.facilities[ST.fac]); renderFac(); }
  if(name==='films'){ renderFilms(); }
}
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-go]'); if(b){ go(b.getAttribute('data-go')); } });
$('logo').addEventListener('click',function(){go('intro');});
['pointerdown','keydown'].forEach(function(ev){ document.addEventListener(ev,function(){ ST.lastInput=performance.now(); },true); });
document.addEventListener('keydown',function(e){ if(e.key==='h'||e.key==='H') go('intro'); });
var fsTried=false; document.addEventListener('pointerdown',function(){ if(fsTried) return; fsTried=true; try{ if(!document.fullscreenElement&&!/kiosk/.test(location.search)&&document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){}); }catch(e){} },{once:true});
setInterval(function(){ var lim=(ST.scr==='films'&&$('player').classList.contains('on'))?600000:120000; if(ST.scr!=='intro'&&performance.now()-ST.lastInput>lim) go('intro'); },3000);

/* ------------------------------------------------------------ world map (canvas 2D) */
var MAP=(function(){
  var cv=$('mapc'),ctx=cv.getContext('2d'),W=1,H=1,dpr=1;
  var v={cx:12,cy:22,k:4}, followFn=null, ovl=[], tw=null, hits=[], img=new Image(), imgOK=false, night=document.createElement('canvas'), nightMin=-1, borders=null;
  night.width=180; night.height=90;
  img.onload=function(){imgOK=true;}; img.src='assets/earth.jpg';
  function minK(){ return W/360; }
  function clampView(){ v.k=Math.max(minK(),Math.min(v.k,W/2.2)); var hw=W/2/v.k,hh=H/2/v.k; v.cx=(hw>=180)?0:Math.max(-180+hw,Math.min(180-hw,v.cx)); v.cy=(hh>=88)?8:Math.max(-90+hh,Math.min(90-hh,v.cy)); }
  function fit(c){ // c=[lon,lat,spanLon]
    var k=W/c[2]; return {cx:c[0],cy:c[1],k:k}; }
  function resize(){ var r=cv.parentNode.getBoundingClientRect(); W=Math.max(1,r.width); H=Math.max(1,r.height); dpr=Math.min(window.devicePixelRatio||1,1.5); cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); if(!tw){ clampView(); } }
  function flyTo(c,dur){ followFn=null; var t=(c.k!=null)?c:fit(c); t.k=Math.max(minK(),t.k); if(!dur){ v.cx=t.cx;v.cy=t.cy;v.k=t.k; clampView(); tw=null; return; } tw={a:{cx:v.cx,cy:v.cy,k:v.k},b:t,t0:performance.now(),d:dur||800}; }
  function regionView(r){
    var ps=regProjects(r).filter(function(p){return p.lat!=null&&p.lon!=null;}); if(!ps.length){ ps=r.projects.filter(function(p){return p.lat!=null;}); }
    if(!ps.length) return {cx:r.lon,cy:r.lat,k:W/18};
    var a=1e9,b=-1e9,c=1e9,d=-1e9; ps.forEach(function(p){a=Math.min(a,p.lon);b=Math.max(b,p.lon);c=Math.min(c,p.lat);d=Math.max(d,p.lat);});
    var dl=Math.max(b-a,2.5)*1.7,dh=Math.max(d-c,1.5)*1.9; var k=Math.min(W/dl,H/dh); k=Math.min(k,W/8); return {cx:(a+b)/2,cy:(c+d)/2,k:k};
  }
  function sx(lon){return W/2+(lon-v.cx)*v.k;} function sy(lat){return H/2-(lat-v.cy)*v.k;}
  function ensureBorders(){ if(borders) return; borders=new Path2D(); S.world.forEach(function(ring){ ring.forEach(function(p,i){ if(i===0) borders.moveTo(p[0],p[1]); else borders.lineTo(p[0],p[1]); }); borders.closePath(); }); }
  function updateNight(){ var m=Math.floor(Date.now()/60000); if(m===nightMin) return; nightMin=m; var s=Earth.sunState(Earth.fakeDate); var g=night.getContext('2d'),id=g.createImageData(180,90),i=0;
    for(var y=0;y<90;y++) for(var x=0;x<180;x++){ var lon=-180+(x+.5)*2,lat=90-(y+.5)*2,a=Earth.sunAlt(lon,lat,s); var t=Math.max(0,Math.min(1,(a+.12)/.24)); t=t*t*(3-2*t); id.data[i++]=2;id.data[i++]=8;id.data[i++]=26;id.data[i++]=Math.round(255*.68*(1-t)); } g.putImageData(id,0,0); }
  function pin(x,y,r,col,txt,sel){
    var g=ctx.createRadialGradient(x,y,r*.3,x,y,r*2.4); g.addColorStop(0,col+'88'); g.addColorStop(1,col+'00'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r*2.4,0,6.3); ctx.fill();
    ctx.fillStyle='#04101c'; ctx.beginPath(); ctx.arc(x,y,r+2,0,6.3); ctx.fill(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y,r,0,6.3); ctx.fill();
    if(sel){ ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,r+6,0,6.3); ctx.stroke(); }
    if(txt!=null){ ctx.fillStyle='#02101c'; ctx.font='700 '+Math.round(r*1.05)+'px Segoe UI,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(txt,x,y+1); }
  }
  function label(x,y,t,col){ ctx.font='600 14px Segoe UI,sans-serif'; var w=ctx.measureText(t).width+16; var lx=Math.min(Math.max(4,x+14),W-w-4),ly=y-12; ctx.fillStyle='rgba(4,14,26,.88)'; ctx.fillRect(lx,ly,w,24); ctx.fillStyle=col||'#fff'; ctx.fillRect(lx,ly,3,24); ctx.fillStyle='#e8f1fa'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(t,lx+10,ly+12.5); }
  function draw(now){
    if(tw){ var t=Math.min(1,(now-tw.t0)/tw.d),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2; // lon-aware ease, zoom in log space
      v.cx=tw.a.cx+(tw.b.cx-tw.a.cx)*e; v.cy=tw.a.cy+(tw.b.cy-tw.a.cy)*e; v.k=Math.exp(Math.log(tw.a.k)+(Math.log(tw.b.k)-Math.log(tw.a.k))*e); if(t>=1) tw=null; }
    if(followFn&&!tw){ var fo=followFn(); if(fo){ v.cx=fo.cx; v.cy=fo.cy; if(fo.k) v.k=fo.k; } else followFn=null; }
    clampView(); hits=[];
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.fillStyle='#02070e'; ctx.fillRect(0,0,W,H);
    var x0=sx(-180),y0=sy(90),w=360*v.k,h=180*v.k;
    if(imgOK){ ctx.imageSmoothingQuality='high'; ctx.drawImage(img,x0,y0,w,h); } else { ctx.fillStyle='#0a2a4a'; ctx.fillRect(x0,y0,w,h); }
    ctx.fillStyle='rgba(2,10,24,.30)'; ctx.fillRect(x0,y0,w,h);
    updateNight(); ctx.imageSmoothingEnabled=true; ctx.drawImage(night,x0,y0,w,h);
    // graticule + borders
    ctx.strokeStyle='rgba(120,200,255,.07)'; ctx.lineWidth=1; ctx.beginPath(); for(var lo=-180;lo<=180;lo+=15){ var gx=sx(lo); if(gx>=0&&gx<=W){ctx.moveTo(gx,0);ctx.lineTo(gx,H);} } for(var la=-60;la<=80;la+=15){ var gy=sy(la); if(gy>=0&&gy<=H){ctx.moveTo(0,gy);ctx.lineTo(W,gy);} } ctx.stroke();
    ensureBorders(); ctx.save(); ctx.setTransform(dpr*v.k,0,0,-dpr*v.k,dpr*(W/2-v.cx*v.k),dpr*(H/2+v.cy*v.k)); ctx.strokeStyle='rgba(150,225,255,.38)'; ctx.lineWidth=(v.k>12?1.2:.8)/v.k; ctx.stroke(borders); ctx.restore();
    // Facilities (amber diamonds)
    S.facilities.forEach(function(f,i){ var x=sx(f.lon),y=sy(f.lat); if(x<-20||x>W+20||y<-20||y>H+20) return; var r=v.k>10?9:7;
      ctx.fillStyle='rgba(255,179,51,.25)'; ctx.beginPath(); ctx.arc(x,y,r*2,0,6.3); ctx.fill();
      ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4); ctx.fillStyle='#ffb333'; ctx.strokeStyle='#04101c'; ctx.lineWidth=2; ctx.fillRect(-r*.75,-r*.75,r*1.5,r*1.5); ctx.strokeRect(-r*.75,-r*.75,r*1.5,r*1.5); ctx.restore();
      hits.push({x:x,y:y,r:r+12,t:'fac',i:i}); if(v.k>30) label(x,y-4,f.name,'#ffb333'); });
    var now2=now/1000,selLab=null;
    if(ST.reg==null){ var hubR=S.regions.filter(function(r){return r.region==='Greece';})[0]; if(hubR){ var hx=sx(hubR.lon),hy=sy(hubR.lat); S.regions.forEach(function(r,i){ if(r===hubR||r.lat==null||r.continent==='UNLOCATED') return; if(ST.cont&&r.continent!==ST.cont) return; if(!regProjects(r).length) return; var x=sx(r.lon),y=sy(r.lat),dd=Math.hypot(x-hx,y-hy); if(dd<30) return; var mx=(x+hx)/2,my=(y+hy)/2-dd*.22; ctx.strokeStyle='rgba(0,212,255,.22)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(hx,hy); ctx.quadraticCurveTo(mx,my,x,y); ctx.stroke(); var u=(now2*.18+i*.137)%1,qx=(1-u)*(1-u)*hx+2*(1-u)*u*mx+u*u*x,qy=(1-u)*(1-u)*hy+2*(1-u)*u*my+u*u*y; var gg=ctx.createRadialGradient(qx,qy,0,qx,qy,9); gg.addColorStop(0,'rgba(200,245,255,.95)'); gg.addColorStop(1,'rgba(0,212,255,0)'); ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(qx,qy,9,0,6.3); ctx.fill(); }); } }
    if(ST.reg==null){
      S.regions.forEach(function(r,i){ if(r.continent==='UNLOCATED'||r.lat==null) return; var n=regProjects(r).length; var dim=(ST.cont&&r.continent!==ST.cont)||n===0; var x=sx(r.lon),y=sy(r.lat); if(x<-30||x>W+30||y<-30||y>H+30) return;
        var rad=Math.min(24,11+Math.sqrt(n)*2.4)*(1+.04*Math.sin(now2*3+i)); ctx.globalAlpha=dim?.28:1; pin(x,y,rad,'#00d4ff',n||''); ctx.globalAlpha=1; if(!dim) hits.push({x:x,y:y,r:rad+14,t:'reg',i:i});
        if(!dim&&(v.k>5.5||ST.cont)) label(x+rad*.4,y-rad-4,r.region,'#00d4ff'); });
    } else {
      var rg=S.regions[ST.reg];
      S.regions.forEach(function(r,i){ if(i===ST.reg||r.lat==null||r.continent==='UNLOCATED') return; var x=sx(r.lon),y=sy(r.lat); ctx.globalAlpha=.35; pin(x,y,8,'#00d4ff',null); ctx.globalAlpha=1; hits.push({x:x,y:y,r:20,t:'reg',i:i}); });
      regProjects(rg).forEach(function(p){ if(p.lat==null) return; var x=sx(p.lon),y=sy(p.lat),sel=(ST.proj===p.id); var col=KCOL[p.kind]; pin(x,y,sel?11:8,col,null,sel); hits.push({x:x,y:y,r:22,t:'proj',id:p.id}); if(sel) selLab={x:x,y:y,t:p.title,c:col}; });
      if(selLab) label(selLab.x,selLab.y,selLab.t,selLab.c);
    }
    ovl.forEach(function(o){ try{ o(ctx,{sx:sx,sy:sy,now:now,v:v,W:W,H:H,label:label,pin:pin}); }catch(e){} });
    var s=Earth.sunState(Earth.fakeDate); var d=new Date(Earth.fakeDate||Date.now());
    $('utc').textContent='UTC '+('0'+d.getUTCHours()).slice(-2)+':'+('0'+d.getUTCMinutes()).slice(-2)+'  ·  SUN OVER '+Math.abs(s.lon).toFixed(0)+'°'+(s.lon<0?'W':'E')+'  ·  LIVE DAY / NIGHT';
  }
  // input
  var P={},drag=0,pinch0=null;
  cv.addEventListener('pointerdown',function(e){ followFn=null; cv.setPointerCapture(e.pointerId); P[e.pointerId]={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}; drag=0; tw=null; var ids=Object.keys(P); if(ids.length===2){ var a=P[ids[0]],b=P[ids[1]]; pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),k:v.k}; } });
  cv.addEventListener('pointermove',function(e){ var p=P[e.pointerId]; if(!p) return; var ids=Object.keys(P);
    if(ids.length>=2&&pinch0){ P[e.pointerId].x=e.clientX; P[e.pointerId].y=e.clientY; var a=P[ids[0]],b=P[ids[1]]; var d=Math.hypot(a.x-b.x,a.y-b.y); v.k=pinch0.k*d/pinch0.d; drag=99; clampView(); return; }
    var dx=e.clientX-p.x,dy=e.clientY-p.y; p.x=e.clientX;p.y=e.clientY; drag+=Math.abs(dx)+Math.abs(dy); if(drag>10){ v.cx-=dx/v.k; v.cy+=dy/v.k; clampView(); } });
  function up(e){ var p=P[e.pointerId]; if(!p) return; delete P[e.pointerId]; if(Object.keys(P).length<2) pinch0=null; if(drag<=10&&e.type==='pointerup'){ var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,best=null,bd=1e9; for(var i=hits.length-1;i>=0;i--){ var h=hits[i],d=Math.hypot(h.x-x,h.y-y); if(d<h.r&&d<bd){bd=d;best=h;} } if(best) tap(best); } }
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',function(e){ e.preventDefault(); v.k*=e.deltaY<0?1.15:.87; clampView(); },{passive:false});
  function zoomBy(f){ flyTo({cx:v.cx,cy:v.cy,k:v.k*f},300); }
  $('zin').onclick=function(){zoomBy(1.6);}; $('zout').onclick=function(){zoomBy(1/1.6);}; $('zhome').onclick=function(){ ST.cont=null;ST.reg=null;ST.proj=null; flyTo(CVIEW.ALL,700); renderSide(); };
  function tap(h){ if(h.t==='reg'){ selectRegion(h.i); } else if(h.t==='proj'){ selectProject(h.id); } else if(h.t==='fac'){ go('fac',{fac:h.i}); } }
  window.addEventListener('resize',function(){ if(ST.scr==='map') resize(); });
  (function loop(t){ requestAnimationFrame(loop); if(ST.scr==='map') draw(t); })(0);
  return {width:function(){return W;},height:function(){return H;},view:function(){return v;},addOverlay:function(f){ovl.push(f);},follow:function(f){ tw=null; followFn=f; },unfollow:function(){followFn=null;},resize:resize,flyTo:flyTo,regionView:regionView,CV:function(c){return fit(c);}};
})();

/* ------------------------------------------------------------ map side panel */
function selectCont(c){ ST.cont=c; ST.reg=null; ST.proj=null; MAP.flyTo(CVIEW[c],800); renderSide(); }
function selectRegion(i){ var r=S.regions[i]; HK.onRegion&&HK.onRegion(r,i); ST.reg=i; ST.cont=r.continent; ST.proj=null; MAP.flyTo(MAP.regionView(r),900); renderSide(); }
function selectProject(id){ ST.proj=id; HK.onProject&&HK.onProject(id); var r=S.regions[ST.reg==null?findReg(id):ST.reg]; if(ST.reg==null){ ST.reg=findReg(id); r=S.regions[ST.reg]; } var p=r.projects.filter(function(q){return q.id===id;})[0]; if(p&&p.lat!=null){ var cur=MAP.regionView(r); MAP.flyTo({cx:p.lon,cy:p.lat,k:Math.max(cur.k,MAP.width()/16)},800); } renderSide(); }
function findReg(id){ for(var i=0;i<S.regions.length;i++){ if(S.regions[i].projects.some(function(p){return p.id===id;})) return i; } return 0; }
function typeDD(){
  var cnt=ST.type==='All types'?TOTAL:(TYPES.filter(function(t){return t[0]===ST.type;})[0]||[0,0])[1];
  return '<div class="dd"><div class="lbl" style="margin-bottom:.35rem">Type</div><button class="ddb" id="ddb"><span>'+esc(ST.type.toUpperCase())+'</span><span>'+cnt+' ▾</span></button><div class="ddl" id="ddl"><button data-t="All types" class="'+(ST.type==='All types'?'act':'')+'"><span>ALL TYPES</span><span>'+TOTAL+'</span></button>'+TYPES.map(function(t){return '<button data-t="'+esc(t[0])+'" class="'+(ST.type===t[0]?'act':'')+'"><span>'+esc(t[0].toUpperCase())+'</span><span>'+t[1]+'</span></button>';}).join('')+'</div></div>';
}
function renderSide(){
  var el=$('side'),h='';
  if(ST.proj!=null){ var r=S.regions[ST.reg],p=r.projects.filter(function(q){return q.id===ST.proj;})[0];
    h+='<button class="back" id="bk">◀ '+esc(r.region.toUpperCase())+'</button><div class="lbl" style="color:'+KCOL[p.kind]+'">'+esc(KIND[p.kind])+'</div><h2 style="font-size:1.35rem;line-height:1.25">'+esc(p.title)+'</h2><div><span class="chip">'+esc((p.status||'').toUpperCase())+'</span></div><div class="fields">';
    h+='<div class="btns"><button class="btn" id="pdive">▼ DIVE INTO THIS PROJECT</button></div>'; p.fields.forEach(function(f){ h+='<div><i>'+esc(f[0])+'</i><span>'+esc(f[1])+'</span></div>'; }); h+='</div>';
    if(!p.fields.length) h+='<p class="mu">No further public details.</p>';
  } else if(ST.reg!=null){ var rg=S.regions[ST.reg],ps=regProjects(rg);
    h+='<button class="back" id="bk">◀ '+esc((rg.continent||'WORLD'))+'</button><h2>'+flagImg(rg)+' '+esc(rg.region)+'</h2>'+typeDD()+'<div class="lbl" style="margin-bottom:.5rem">'+ps.length+(ps.length===1?' project':' projects')+'</div>';
    if(!ps.length) h+='<p class="mu">No projects of this type in '+esc(rg.region)+'.</p>';
    ps.forEach(function(p){ h+='<button class="row" data-p="'+p.id+'"><span class="dot k-'+p.kind+'"></span><span class="col"><div>'+esc(p.title)+'</div><div class="st">'+esc((p.length||'')+(p.cable?'  ·  '+p.cable:''))+'</div></span></button>'; });
  } else if(ST.cont){ var list=S.regions.map(function(r,i){return [r,i];}).filter(function(a){return a[0].continent===ST.cont;});
    h+='<button class="back" id="bk">◀ WORLD</button><h2>'+esc(ST.cont)+'</h2>'+typeDD();
    list.forEach(function(a){ var n=regProjects(a[0]).length; if(!n&&ST.type!=='All types') return; h+='<button class="row" data-r="'+a[1]+'">'+flagImg(a[0])+'<span>'+esc(a[0].region)+'</span><span class="n">'+n+'</span></button>'; });
  } else {
    var nt=S.regions.reduce(function(a,r){return a+regProjects(r).length;},0);
    h+='<div class="lbl">Hellenic Cables</div><h2>SUBMARINE PROJECT MAP</h2><div class="tiles"><div class="tile"><b>'+nt+'</b><span>PROJECTS</span></div><div class="tile"><b>'+NCOUNTRY+'</b><span>COUNTRIES</span></div><div class="tile"><b>'+S.facilities.length+'</b><span>FACILITIES</span></div></div>'+typeDD()+'<div class="lbl" style="margin-bottom:.5rem">Choose a region</div>';
    CONTS.concat(['UNLOCATED']).forEach(function(c){ var n=S.regions.filter(function(r){return r.continent===c;}).reduce(function(a,r){return a+regProjects(r).length;},0); if(c==='UNLOCATED'&&!n) return; h+='<button class="row" data-c="'+c+'"><span>'+esc(c==='UNLOCATED'?'OTHER / UNSPECIFIED':c)+'</span><span class="n">'+n+'</span></button>'; });
    h+='<p class="note">TAP A PIN ON THE MAP, OR PICK A REGION. ◆ = HELLENIC CABLES FACILITY.</p>';
  }
  el.innerHTML=h; el.scrollTop=0; bindSide();
}
function bindSide(){
  var el=$('side'); var pd=$('pdive'); if(pd) pd.onclick=function(){ var r=S.regions[ST.reg],p=r.projects.filter(function(q){return q.id===ST.proj;})[0]; go('dive',{kind:p.kind,proj:p}); };
  var b=$('bk'); if(b) b.onclick=function(){ if(ST.proj!=null){ ST.proj=null; MAP.flyTo(MAP.regionView(S.regions[ST.reg]),700); } else if(ST.reg!=null){ var c=S.regions[ST.reg].continent; ST.reg=null; if(c&&CVIEW[c]){ ST.cont=c; MAP.flyTo(CVIEW[c],800);} else { ST.cont=null; MAP.flyTo(CVIEW.ALL,800);} } else { ST.cont=null; MAP.flyTo(CVIEW.ALL,800); } renderSide(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-c]'),function(x){ x.onclick=function(){ var c=x.getAttribute('data-c'); if(c==='UNLOCATED'){ ST.cont=c; ST.reg=null; renderSide(); } else selectCont(c); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-r]'),function(x){ x.onclick=function(){ selectRegion(+x.getAttribute('data-r')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-p]'),function(x){ x.onclick=function(){ selectProject(+x.getAttribute('data-p')); }; });
  var db=$('ddb'); if(db){ db.onclick=function(e){ e.stopPropagation(); $('ddl').classList.toggle('on'); }; Array.prototype.forEach.call(el.querySelectorAll('#ddl button'),function(x){ x.onclick=function(){ ST.type=x.getAttribute('data-t'); ST.proj=null; renderSide(); if(ST.reg!=null) MAP.flyTo(MAP.regionView(S.regions[ST.reg]),600); }; }); }
}
document.addEventListener('pointerdown',function(e){ var l=$('ddl'); if(l&&l.classList.contains('on')&&!e.target.closest('.dd')) l.classList.remove('on'); },true);

/* ------------------------------------------------------------ facilities */
function siteSum(){ var t=0; S.facilities.forEach(function(f){ var m=/([\d,]+)\s*m/.exec(f.site||''); if(m) t+=parseInt(m[1].replace(/,/g,''),10); }); return t; }
var FMAP={cv:null,ctx:null,imgs:{},labels:{}};
function renderFac(){
  var f=S.facilities[ST.fac],stI=ST.facImg||0; if(ST.facPrev!==ST.fac){ ST.facImg=0; stI=0; ST.facPrev=ST.fac; }
  var h='<div class="lbl" style="color:'+(f.type==='Cable plant'?'#00d4ff':f.type==='Supporting facility'?'#ffb333':'#b36bff')+'">'+esc(f.country.toUpperCase())+' / '+esc(f.type.toUpperCase())+'</div><h1>'+esc(f.name)+'</h1>';
  h+='<div class="hero">'+(f.stills.length?'<img id="fimg" src="'+f.stills[stI]+'" alt="">'+(f.stills.length>1?'<button class="arr l" id="fl">◀</button><button class="arr r" id="fr">▶</button>':'')+'<div class="cap">'+(stI+1)+' / '+f.stills.length+'  ·  FRAME FROM OFFICIAL FOOTAGE</div>':'<div class="none">NO APPROVED PHOTOGRAPH</div>')+'</div>';
  h+='<div class="lbl">Key figures</div><div class="ktiles"><div class="kt"><b>'+esc(f.output)+'</b><span>CAPACITY / OUTPUT</span></div><div class="kt"><b>'+esc(f.site)+'</b><span>SITE AREA</span></div><div class="kt"><b>'+esc(f.covered)+'</b><span>COVERED AREA</span></div></div>';
  h+='<div class="fblock"><div class="lbl">Address</div><p>'+esc(f.address)+'</p></div><div class="fblock"><div class="lbl">Production &amp; capabilities</div><p>'+esc(f.about)+'</p></div><div class="fblock"><div class="lbl">Contact</div><p>'+esc(f.phone)+'</p></div>';
  h+='<div class="btns">'+(f.video?'<button class="btn" id="fvid">▶ WATCH FACILITY FILM</button>':'<span class="btn" style="opacity:.45">FACILITY FILMS / NONE YET</span>')+'<button class="btn am" id="fcorp">▶ CORPORATE FILM</button></div>';
  h+='<div class="lbl">Facilities map</div><canvas id="fmap"></canvas><div class="note">LOCATIONS APPROXIMATE / FOR ORIENTATION · SOURCE: HELLENIC CABLES OFFICIAL WEBSITE (CONTACT PAGE), 30 NOV 2026</div>';
  $('facmain').innerHTML=h; $('facmain').scrollTop=0;
  var s='<div class="lbl">Our facilities</div><div style="height:.6rem"></div>';
  S.facilities.forEach(function(q,i){ s+='<button class="row'+(i===ST.fac?' act':'')+'" data-f="'+i+'"><span class="col"><div>'+esc(q.name)+'</div><div class="st">'+esc(q.country.toUpperCase())+'</div></span></button>'; });
  var ctry={}; S.facilities.forEach(function(q){ctry[q.country]=1;});
  s+='<div style="height:.6rem"></div><div class="kt"><b>'+S.facilities.length+'</b><span>FACILITIES IN THE NETWORK</span></div><div class="kt" style="border-color:#b36bff;margin-top:.6rem"><b>'+Object.keys(ctry).length+'</b><span>COUNTRIES</span></div><div class="kt" style="border-color:#ffb333;margin-top:.6rem"><b>'+siteSum().toLocaleString('en-US')+' m²</b><span>PUBLISHED SITE AREA</span></div>';
  $('facside').innerHTML=s;
  Array.prototype.forEach.call($('facside').querySelectorAll('[data-f]'),function(x){ x.onclick=function(){ ST.fac=+x.getAttribute('data-f'); renderFac(); }; });
  var l=$('fl'),r=$('fr'); if(l){ l.onclick=function(){ ST.facImg=(stI+f.stills.length-1)%f.stills.length; renderFac(); }; r.onclick=function(){ ST.facImg=(stI+1)%f.stills.length; renderFac(); }; }
  if($('fvid')) $('fvid').onclick=function(){ playFilm({video:f.video,title:f.name,poster:f.stills[0]},'fac'); };
  $('fcorp').onclick=function(){ playFilm(S.media[0],'fac'); };
  FMAP.cv=$('fmap'); FMAP.ctx=FMAP.cv.getContext('2d'); fmapSize();
}
function fmapSize(){ var c=FMAP.cv; if(!c) return; var r=c.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5); c.width=Math.round(r.width*d); c.height=Math.round(r.height*d); FMAP.d=d; FMAP.W=r.width; FMAP.H=r.height; }
function loadImg(src){ if(!FMAP.imgs[src]){ var i=new Image(); i.src=src; FMAP.imgs[src]=i; } return FMAP.imgs[src]; }
var FOFF={corinth:[-120,78],thiva:[-200,6],eleonas:[-190,-62],inofyta:[70,70],lesco:[-150,-26],bucharest:[34,-38],baltimore:[-40,48]};
function drawFMap(now){
  var c=FMAP.cv; if(!c||!c.isConnected) return; var ctx=FMAP.ctx,W=FMAP.W,H=FMAP.H,d=FMAP.d; ctx.setTransform(d,0,0,d,0,0); ctx.fillStyle='#030a12'; ctx.fillRect(0,0,W,H);
  var gap=10,w2=Math.max(120,W*.24),w1=W-w2-gap,span=11,pins={};
  var panels=[{x:0,w:w1,clon:23.6,clat:40.6,src:'assets/fac_eu.jpg',hl:24,hh:9,title:null},{x:w1+gap,w:w2,clon:-76.6,clat:39.3,src:'assets/fac_us.jpg',hl:14,hh:9,title:'UNITED STATES'}];
  panels.forEach(function(p){ var im=loadImg(p.src); var lonspan=Math.min(span*p.w/H,2*p.hl-1),lon0=p.clon-lonspan/2,lat0=p.clat-span/2;
    ctx.save(); ctx.beginPath(); ctx.rect(p.x,0,p.w,H); ctx.clip();
    if(im.complete&&im.naturalWidth){ var sx0=(lon0-(p.clon-p.hl))/(2*p.hl)*im.naturalWidth,sw=lonspan/(2*p.hl)*im.naturalWidth,sy0=((p.clat+p.hh)-(lat0+span))/(2*p.hh)*im.naturalHeight,sh=span/(2*p.hh)*im.naturalHeight; ctx.drawImage(im,sx0,sy0,sw,sh,p.x,0,p.w,H); }
    var g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'rgba(0,6,16,.38)'); g.addColorStop(1,'rgba(0,10,26,.10)'); ctx.fillStyle=g; ctx.fillRect(p.x,0,p.w,H);
    ctx.strokeStyle='rgba(140,210,255,.09)'; ctx.beginPath(); for(var k=Math.ceil(lon0/2)*2;k<lon0+lonspan;k+=2){ var gx=p.x+(k-lon0)/lonspan*p.w; ctx.moveTo(gx,0); ctx.lineTo(gx,H); } for(k=Math.ceil(lat0/2)*2;k<lat0+span;k+=2){ var gy=H-(k-lat0)/span*H; ctx.moveTo(p.x,gy); ctx.lineTo(p.x+p.w,gy); } ctx.stroke();
    ctx.restore(); ctx.strokeStyle='rgba(0,204,255,.55)'; ctx.strokeRect(p.x+.5,.5,p.w-1,H-1);
    if(p.title){ ctx.fillStyle='#cfe8f6'; ctx.font='600 11px Segoe UI'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(p.title,p.x+8,8); }
    S.facilities.forEach(function(f,i){ if(f.lon>lon0&&f.lon<lon0+lonspan&&f.lat>lat0&&f.lat<lat0+span) pins[i]={x:p.x+(f.lon-lon0)/lonspan*p.w,y:H-(f.lat-lat0)/span*H,px:p.x,pw:p.w}; }); });
  // supply arcs from Corinth
  var hub=pins[0],t=now/1000;
  if(hub){ S.facilities.forEach(function(f,i){ if(i===0||!pins[i]||pins[i].px!==hub.px) return; var a=hub,b=pins[i],mx=(a.x+b.x)/2,my=(a.y+b.y)/2-Math.hypot(a.x-b.x,a.y-b.y)*.28; ctx.strokeStyle='rgba(120,220,255,.5)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.quadraticCurveTo(mx,my,b.x,b.y); ctx.stroke(); var u=(t*.25+i*.17)%1,qx=(1-u)*(1-u)*a.x+2*(1-u)*u*mx+u*u*b.x,qy=(1-u)*(1-u)*a.y+2*(1-u)*u*my+u*u*b.y; ctx.fillStyle='#c8f4ff'; ctx.beginPath(); ctx.arc(qx,qy,2.6,0,6.3); ctx.fill(); }); }
  // pins + label chips
  Object.keys(pins).forEach(function(k){ var i=+k,f=S.facilities[i],p=pins[k],col=f.type==='Cable plant'?'#00d4ff':f.type==='Supporting facility'?'#ffb333':'#b36bff',sel=i===ST.fac;
    var off=FOFF[f.id]||[30,-30]; var tw=ctx.measureText(f.name).width; ctx.font='600 14px Segoe UI'; var w=ctx.measureText(f.name).width+18; var lx=Math.max(p.px+4,Math.min(p.px+p.pw-w-4,p.x+off[0])),ly=Math.max(4,Math.min(H-30,p.y+off[1]-12));
    ctx.strokeStyle=col+'aa'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(lx+w/2,ly+12); ctx.stroke();
    ctx.fillStyle=sel?'rgba(0,70,100,.95)':'rgba(5,15,28,.9)'; ctx.fillRect(lx,ly,w,24); ctx.fillStyle=sel?'#00d4ff':col; ctx.fillRect(lx,ly,3,24); ctx.fillStyle=sel?'#00d4ff':'#e8f1fa'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(f.name,lx+10,ly+12.5);
    var pul=sel?1+.25*Math.sin(t*4):1; ctx.fillStyle='rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(p.x,p.y,8*pul,0,6.3); ctx.fill(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(p.x,p.y,5.5*pul,0,6.3); ctx.fill(); if(sel){ ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(p.x,p.y,11,0,6.3); ctx.stroke(); }
    FMAP.labels[i]={x:lx,y:ly,w:w,h:24,px:p.x,py:p.y}; });
  var lg=[['CABLE PLANT','#00d4ff'],['SUPPORTING FACILITY','#ffb333'],['UNDER DEVELOPMENT','#b36bff']]; ctx.font='600 10px Segoe UI'; var lx2=10; lg.forEach(function(q){ ctx.fillStyle=q[1]; ctx.beginPath(); ctx.arc(lx2+4,H-12,4,0,6.3); ctx.fill(); ctx.fillStyle='#d6e8f5'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(q[0],lx2+14,H-12); lx2+=ctx.measureText(q[0]).width+34; });
}
document.addEventListener('pointerup',function(e){ if(ST.scr!=='fac'||!FMAP.cv||e.target!==FMAP.cv) return; var r=FMAP.cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top; for(var k in FMAP.labels){ var l=FMAP.labels[k]; if((x>=l.x&&x<=l.x+l.w&&y>=l.y&&y<=l.y+l.h)||Math.hypot(x-l.px,y-l.py)<16){ ST.fac=+k; renderFac(); return; } } });
window.addEventListener('resize',function(){ if(ST.scr==='fac') fmapSize(); });
(function floop(t){ requestAnimationFrame(floop); if(ST.scr==='fac') drawFMap(t); })(0);

/* ------------------------------------------------------------ films */
function renderFilms(){ $('fgrid').innerHTML=S.media.map(function(m,i){ return '<button class="fcard" data-m="'+i+'"><div class="ph"><img src="'+m.poster+'" alt=""></div><div class="tt"><b>'+esc(m.title)+'</b><span>'+esc(m.sub.toUpperCase())+'</span></div></button>'; }).join(''); Array.prototype.forEach.call($('fgrid').querySelectorAll('[data-m]'),function(x){ x.onclick=function(){ playFilm(S.media[+x.getAttribute('data-m')],'films'); }; }); }
var pv=$('pv');
function fmt(t){ t=Math.max(0,t|0); return ('0'+((t/60)|0)).slice(-2)+':'+('0'+(t%60)).slice(-2); }
function playFilm(m,from){ HK.onFilm&&HK.onFilm(m); ST.filmFrom=from; $('ptitle').textContent=(m.title||'').toUpperCase(); $('pbox').classList.remove('full'); $('pfs').textContent='FULL SCREEN'; $('player').classList.add('on'); pv.src=m.video; pv.muted=false; pv.play().catch(function(){ pv.muted=true; pv.play().catch(function(){}); }); $('pplay').textContent='PAUSE'; $('pmute').textContent=pv.muted?'SOUND OFF':'SOUND'; }
function closePlayer(quiet){ if(!$('player').classList.contains('on')) return; pv.pause(); pv.removeAttribute('src'); pv.load(); $('player').classList.remove('on'); }
$('pclose').onclick=function(){ closePlayer(); };
$('player').addEventListener('pointerdown',function(e){ if(e.target===$('player')) closePlayer(); });
$('pfs').onclick=function(){ var f=$('pbox').classList.toggle('full'); $('pfs').textContent=f?'WINDOW':'FULL SCREEN'; };
$('pplay').onclick=function(){ if(pv.paused){ pv.play(); $('pplay').textContent='PAUSE'; } else { pv.pause(); $('pplay').textContent='PLAY'; } };
$('pmute').onclick=function(){ pv.muted=!pv.muted; $('pmute').textContent=pv.muted?'SOUND OFF':'SOUND'; };
pv.addEventListener('timeupdate',function(){ $('pfill').style.width=(pv.duration?pv.currentTime/pv.duration*100:0)+'%'; $('pt').textContent=fmt(pv.currentTime)+' / '+fmt(pv.duration||0); });
pv.addEventListener('ended',function(){ $('pplay').textContent='REPLAY'; });
$('pseek').addEventListener('pointerdown',function(e){ var r=$('pseek').getBoundingClientRect(); if(pv.duration) pv.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*pv.duration; });
$('pplay').addEventListener('click',function(){ if(pv.ended){ pv.currentTime=0; pv.play(); } });

/* ------------------------------------------------------------ GL canvas input (intro / earth / dive) */
var gl=$('gl'),GP={},gdrag=0,gpinch=null;
gl.addEventListener('pointerdown',function(e){ gl.setPointerCapture(e.pointerId); GP[e.pointerId]={x:e.clientX,y:e.clientY}; gdrag=0; var ids=Object.keys(GP); if(ids.length===2){ var a=GP[ids[0]],b=GP[ids[1]]; gpinch=Math.hypot(a.x-b.x,a.y-b.y); } });
gl.addEventListener('pointermove',function(e){ var p=GP[e.pointerId]; if(!p) return; var ids=Object.keys(GP);
  if(ids.length>=2&&gpinch){ GP[e.pointerId].x=e.clientX; GP[e.pointerId].y=e.clientY; var a=GP[ids[0]],b=GP[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y); var f=gpinch/d; gpinch=d; gdrag=99; if(ST.scr==='dive') Earth.diveZoom(f); else if(ST.scr==='cable') Earth.cableZoom(f); else Earth.zoom(f); return; }
  var dx=e.clientX-p.x,dy=e.clientY-p.y; p.x=e.clientX;p.y=e.clientY; gdrag+=Math.abs(dx)+Math.abs(dy); if(gdrag>10){ if(ST.scr==='dive') Earth.diveDrag(dx,dy); else if(ST.scr==='cable') Earth.cableDrag(dx,dy); else if(ST.scr!=='intro') Earth.drag(dx,dy); else Earth.drag(dx*.5,dy*.5); } });
function gup(e){ var p=GP[e.pointerId]; if(!p) return; delete GP[e.pointerId]; if(Object.keys(GP).length<2) gpinch=null; if(e.type!=='pointerup'||gdrag>10) return;
  if(ST.scr==='intro'){ fadeGo('map'); return; }
  if(ST.scr==='earth'){ var r=gl.getBoundingClientRect(),m=Earth.screenPinAt(e.clientX-r.left,e.clientY-r.top); if(m) showPin(m); else $('einfo').classList.remove('on'); } }
gl.addEventListener('pointerup',gup); gl.addEventListener('pointercancel',gup);
gl.addEventListener('wheel',function(e){ e.preventDefault(); var f=e.deltaY<0?.9:1.1; if(ST.scr==='dive') Earth.diveZoom(f); else if(ST.scr==='cable') Earth.cableZoom(f); else Earth.zoom(f); },{passive:false});

function showPin(m){
  var el=$('einfo'),h='';
  if(m.type==='region'){ var r=S.regions[m.index]; Earth.focusLonLat(r.lon,r.lat,2.3);
    h='<div class="lbl">Project region</div><h3>'+flagImg(r)+' '+esc(r.region)+'</h3><div class="mu" style="margin-bottom:.6rem">'+r.projects.length+' PROJECTS</div>'+r.projects.slice(0,4).map(function(p){return '<div style="padding:.3rem 0;border-bottom:1px solid rgba(255,255,255,.07)"><span class="dot k-'+p.kind+'" style="display:inline-block;margin-right:.5rem"></span>'+esc(p.title)+'</div>';}).join('')+(r.projects.length>4?'<div class="mu" style="padding-top:.4rem">+ '+(r.projects.length-4)+' more</div>':'')+'<div class="btns"><button class="btn" id="eopen">OPEN ON MAP</button></div>';
    el.innerHTML=h; el.classList.add('on'); $('eopen').onclick=function(){ go('map'); selectRegion(m.index); };
  } else { var f=S.facilities[m.index]; Earth.focusLonLat(f.lon,f.lat,2.1);
    h='<div class="lbl" style="color:#ffb333">Hellenic Cables facility</div><h3>'+esc(f.name)+'</h3><div class="mu">'+esc(f.country.toUpperCase())+' / '+esc(f.type.toUpperCase())+'</div><p style="font-size:.95rem;line-height:1.4">'+esc(f.about)+'</p><div class="btns"><button class="btn am" id="eopen">OPEN FACILITY</button></div>';
    el.innerHTML=h; el.classList.add('on'); $('eopen').onclick=function(){ go('fac',{fac:m.index}); }; }
}
$('tpins').onclick=function(){ this.classList.toggle('on'); Earth.pins=this.classList.contains('on'); Earth.setGlobe({pins:Earth.pins,arcs:$('tarcs').classList.contains('on')}); };
$('tarcs').onclick=function(){ this.classList.toggle('on'); Earth.setGlobe({pins:$('tpins').classList.contains('on'),arcs:this.classList.contains('on')}); };
$('edive').onclick=function(){ go('dive'); };
/* cable cut-away */
function setCableUI(k){ ST.cableKind=k; Earth.setCableKind(k); var I=Earth.cableInfo(); $('ckind').textContent='Cable cut-away'; $('ctitle').textContent=I.title; $('csub').textContent=I.sub; $('cdesc').innerHTML='<div class="lbl">Tap a layer name</div><p class="mu">Rotate the cable with your finger and pinch to zoom.</p>'; Earth.cableSelect(-1);
  Array.prototype.forEach.call(document.querySelectorAll('.ck'),function(b){ b.classList.toggle('act',b.getAttribute('data-k')===k); });
  var h=''; I.layers.forEach(function(L,i){ h+='<div class="cl" data-i="'+i+'">'+L.n+'</div>'; }); $('clabels').innerHTML=h;
  Array.prototype.forEach.call(document.querySelectorAll('.cl'),function(el){ el.onclick=function(){ selLayer(+el.getAttribute('data-i')); }; }); }
function selLayer(i){ var L=Earth.cableInfo().layers[i]; Earth.cableSelect(i); $('cdesc').innerHTML='<b>'+L.n+'</b><em>'+L.m+'</em><p>'+L.d+'</p>'; Array.prototype.forEach.call(document.querySelectorAll('.cl'),function(el){ el.classList.toggle('on',+el.getAttribute('data-i')===i); }); }
Array.prototype.forEach.call(document.querySelectorAll('.ck'),function(b){ b.onclick=function(){ setCableUI(b.getAttribute('data-k')); }; });
$('cexp').onclick=function(){ this.classList.toggle('on'); Earth.cableExplode(this.classList.contains('on')); };
$('cdive').onclick=function(){ go('dive',{kind:ST.cableKind==='inter'?'inter':ST.cableKind}); };
$('dcable').onclick=function(){ go('cable',{kind:ST.diveKind==='under'?'under':ST.diveKind}); };
Earth.onCable=function(){ var P=Earth.cableLabels(),els=$('clabels').children; for(var i=0;i<P.length&&i<els.length;i++){ var hh=34+i*30; els[i].style.left=P[i].x+'px'; els[i].style.top=(P[i].y-hh+22)+'px'; els[i].style.setProperty('--h',hh+'px'); } };
function setDiveUI(k,pr){ ST.diveKind=k; if(pr!==undefined) ST.diveProj=pr; Earth.setDiveKind(k); Array.prototype.forEach.call(document.querySelectorAll('.dk'),function(b){ b.classList.toggle('act',b.getAttribute('data-k')===k); });
  var P=ST.diveProj; $('dproj').textContent=P?'Project dive':'Scene'; $('dtitle').textContent=P?P.title:({wind:'OFFSHORE WIND FARM',inter:'INTERCONNECTOR CROSSING',under:'TELECOM / SUBSEA CABLE'})[k]; }
Array.prototype.forEach.call(document.querySelectorAll('.dk'),function(b){ b.onclick=function(){ setDiveUI(b.getAttribute('data-k'),null); }; });
$('tflow').onclick=function(){ this.classList.toggle('on'); Earth.setPower(this.classList.contains('on')); };
$('dfollow').onclick=function(){ Earth.diveFollow(); };
$('dexit').onclick=function(){ go(ST.diveProj?'map':'earth',ST.diveProj?{keep:true}:{}); ST.diveProj=null; };

/* ------------------------------------------------------------ intro: stats + roaming callouts, earth sun line, dive HUD */
function countUp(){ var els=document.querySelectorAll('#istats b'),t0=performance.now(); els.forEach(function(e){ e.dataset.v=e.dataset.v||e.textContent; }); (function f(){ var k=Math.min(1,(performance.now()-t0)/1800); k=1-Math.pow(1-k,3); els.forEach(function(e){ e.textContent=Math.round(+e.dataset.v*k); }); if(k<1&&ST.scr==='intro') requestAnimationFrame(f); })(); }
$('istats').innerHTML='<div class="stat"><b>'+TOTAL+'</b><span>PROJECTS</span></div><div class="stat"><b>'+NCOUNTRY+'</b><span>COUNTRIES</span></div><div class="stat"><b>'+S.facilities.length+'</b><span>FACILITIES</span></div>';
var introNext=0,introReg=null,introHide=0;
function introTick(now){
  if(ST.scr!=='intro'||!glOK) return; var co=$('callout');
  if(introReg!=null){ var pp=Earth.pinScreen('region',introReg); if(pp&&pp.visible){ co.style.left=pp.x+'px'; co.style.top=pp.y+'px'; } else co.classList.remove('on'); if(now>introHide){ co.classList.remove('on'); introReg=null; introNext=now+1400; } }
  else if(now>introNext){ var order=S.regions.map(function(r,i){return i;}).filter(function(i){return S.regions[i].lat!=null&&S.regions[i].continent!=='UNLOCATED';}).sort(function(){return Math.random()-.5;});
    for(var k=0;k<order.length;k++){ var pp2=Earth.pinScreen('region',order[k]); if(pp2&&pp2.visible&&pp2.x>Earth.w*.2&&pp2.x<Earth.w*.8){ introReg=order[k]; var r=S.regions[introReg],p=r.projects[Math.floor(Math.random()*r.projects.length)]; co.querySelector('i').textContent=(r.region+' · '+r.projects.length+' PROJECTS').toUpperCase(); co.querySelector('b').textContent=p.title; co.querySelector('span').textContent=(p.length||'')+(p.cable?' · '+p.cable:''); co.style.left=pp2.x+'px'; co.style.top=pp2.y+'px'; co.classList.add('on'); introHide=now+4200; break; } }
    if(introReg==null) introNext=now+700; }
}
function hudTick(){
  if(ST.scr==='earth'){ var s=Earth.sunState(Earth.fakeDate),d=new Date(Earth.fakeDate||Date.now()); $('esun').innerHTML='UTC '+('0'+d.getUTCHours()).slice(-2)+':'+('0'+d.getUTCMinutes()).slice(-2)+':'+('0'+d.getUTCSeconds()).slice(-2)+'<br>SUN OVER '+Math.abs(s.lon).toFixed(1)+'°'+(s.lon<0?'W':'E')+' / '+Math.abs(s.lat).toFixed(1)+'°'+(s.lat<0?'S':'N')+'<br><span style="color:var(--cy)">LIVE DAY / NIGHT</span>'; }
  if(ST.scr==='dive'){ var i=Earth.diveInfo(); if(i){ $('ddepth').textContent=i.depth.toLocaleString('en-US')+' m'; $('dinfo').innerHTML='CABLE: 220 kV HVAC<br>POSITION: KP '+(Math.max(0,i.x+64)/1.28).toFixed(1)+'<br>CAMERA: '+(i.free?'MANUAL':'FOLLOWING ROV'); } }
}
(function tl(t){ requestAnimationFrame(tl); introTick(t); })(0);
setInterval(hudTick,500);

/* ------------------------------------------------------------ staff exit: hold the logo for 3 seconds */
(function(){ var tm=null,held=false; function arm(e){ held=false; clearTimeout(tm); tm=setTimeout(function(){ held=true; $('staff').classList.add('on'); $('shint').textContent=''; },3000); } function disarm(){ clearTimeout(tm); }
  [$('logo'),document.querySelector('#intro .top img')].forEach(function(el){ if(!el) return; el.addEventListener('pointerdown',arm); el.addEventListener('pointerup',disarm); el.addEventListener('pointerleave',disarm); el.addEventListener('pointercancel',disarm); el.addEventListener('click',function(e){ if(held){ e.stopImmediatePropagation(); held=false; } },true); });
  $('scancel').onclick=function(){ $('staff').classList.remove('on'); };
  $('sexit').onclick=function(){ try{ window.open('','_self'); window.close(); }catch(e){} setTimeout(function(){ $('shint').textContent='If the window did not close: press Alt+F4 (keyboard), or swipe up from the bottom edge to show the taskbar.'; },700); };
})();
/* ------------------------------------------------------------ start */
go('intro');
window.__SUBSEA={MAP:MAP,findReg:findReg,go:go,ST:ST,selectRegion:selectRegion,selectProject:selectProject,selectCont:selectCont,playFilm:playFilm,Earth:Earth};
})();
