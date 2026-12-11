/* Subsea Explorer – "live sea" layer: cable ships on the map, sea + sonar audio,
   assistant-guided camera, and the visitor report (QR).  Plain JS, works offline (file://). */
(function(){
'use strict';
var SS=window.__SUBSEA,S=window.SUBSEA,HK=window.__SUBSEA_HOOKS,ST=SS.ST,MAP=SS.MAP;
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var D2R=Math.PI/180;
var CFG=window.SUBSEA_CONFIG||{};

/* ------------------------------------------------------------ sea lanes (indicative) */
var N={
COR:[22.89,37.93],CAN:[23.0,37.9],SAR:[23.4,37.6],AEGS:[24.6,36.7],AEGN:[25.0,39.5],CRT:[25.0,35.5],MAL:[23.5,36.1],KYT:[22.0,35.9],
ION1:[19.5,36.3],ION3:[19.3,38.0],OTR:[18.9,39.6],ADR1:[17.0,41.7],ADR2:[15.5,43.0],ION2:[17.5,36.8],SICS:[15.8,36.4],MLT:[14.6,35.3],SC1:[12.0,36.0],SC2:[11.4,37.6],SAR2:[9.5,38.4],BAL:[3.0,38.0],ALB:[-1.5,36.3],GIB:[-5.6,35.95],
ATL1:[-7.5,35.9],ATL2:[-9.8,36.7],ATL3:[-9.8,41.0],ATL4:[-9.9,43.5],BISC:[-5.0,45.0],BRT:[-6.0,48.4],CHN:[-3.0,49.7],DVR:[0.5,50.1],DST:[1.5,51.0],NS1:[2.6,52.0],NS2:[3.5,53.5],GER:[7.0,54.5],DEN:[7.5,55.5],
JW:[7.8,57.5],SKG:[9.5,58.0],SKT:[10.5,58.3],KAT1:[11.6,57.3],KAT2:[11.8,56.0],SND:[12.7,55.7],BA1:[13.0,55.1],BA2:[14.3,54.8],BA3:[17.0,55.0],BA4:[19.0,55.0],
NS3:[2.0,54.8],NS4:[1.5,57.0],SCOT:[-1.0,58.2],NOR:[3.5,60.0],
ME0:[24.5,34.4],ME1:[29.0,33.8],CYP:[33.0,34.1],PSD:[32.3,31.5],SZ:[32.55,29.9],RED1:[33.5,28.2],RED2:[37.0,22.0],RED3:[40.5,16.0],RED4:[42.8,13.0],BAB:[43.4,12.5],GOA:[47.0,12.3],ARB:[60.0,10.0],IND:[75.5,6.5],SL:[82.0,5.0],BEN:[92.0,5.5],MAL1:[98.0,5.5],MAL2:[100.6,3.0],MAL3:[102.5,1.7],SIN:[104.2,1.1],SCS:[107.5,9.5],VN:[110.0,12.0],TW1:[115.0,18.5],TW:[119.3,23.8],
AF1:[-14,28.5],AF2:[-19,20],AF3:[-18.5,14],AF4:[-15,8],AF5:[-9,3.8],AF6:[-3,3.3],AF7:[4,3.5],GAB:[8.5,-0.5],
AZ:[-25,38],MID:[-45,41],USN:[-68,40.0],USNY:[-72.5,39.8],USVA:[-74.5,36.8],NFL:[-50.5,47.0]
};
var CH=[
['COR','CAN','SAR','MAL','KYT','ION1','ION2','SICS','MLT','SC1','SC2','SAR2','BAL','ALB','GIB','ATL1','ATL2','ATL3','ATL4','BISC','BRT','CHN','DVR','DST','NS1','NS2','GER','DEN','JW','SKG','SKT','KAT1','KAT2','SND','BA1','BA2','BA3','BA4'],
['SAR','AEGS','AEGN'],['AEGS','CRT'],['CRT','ME0'],['KYT','ME0'],['ME0','ME1','CYP'],['ME1','PSD','SZ','RED1','RED2','RED3','RED4','BAB','GOA','ARB','IND','SL','BEN','MAL1','MAL2','MAL3','SIN','SCS','VN','TW1','TW'],
['ION1','ION3','OTR','ADR1','ADR2'],['NS2','NS3','NS4','SCOT'],['NS4','NOR'],['ATL1','AF1','AF2','AF3','AF4','AF5','AF6','AF7','GAB'],
['ATL2','AZ','MID','USN','USNY','USVA'],['MID','NFL']
];
var ADJ={}; CH.forEach(function(c){ for(var i=0;i<c.length-1;i++){ var a=c[i],b=c[i+1]; (ADJ[a]=ADJ[a]||[]).push(b); (ADJ[b]=ADJ[b]||[]).push(a); } });
function dist(a,b){ var dx=(a[0]-b[0])*Math.cos((a[1]+b[1])/2*D2R),dy=a[1]-b[1]; return Math.sqrt(dx*dx+dy*dy); }
var DJ_CACHE={};
function dijkstra(){ if(DJ_CACHE.d) return DJ_CACHE; var d={COR:0},prev={},done={},keys=Object.keys(N);
  while(true){ var u=null,ub=1e9; keys.forEach(function(k){ if(!done[k]&&d[k]!=null&&d[k]<ub){ ub=d[k]; u=k; } }); if(!u) break; done[u]=1; (ADJ[u]||[]).forEach(function(v){ var nd=d[u]+dist(N[u],N[v]); if(d[v]==null||nd<d[v]){ d[v]=nd; prev[v]=u; } }); }
  DJ_CACHE.d=d; DJ_CACHE.prev=prev; return DJ_CACHE; }
function smooth(pts,it){ for(var k=0;k<it;k++){ var o=[pts[0]]; for(var i=0;i<pts.length-1;i++){ var a=pts[i],b=pts[i+1]; o.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]); } o.push(pts[pts.length-1]); pts=o; } return pts; }
function routeTo(lon,lat){
  var J=dijkstra(),best=null,bs=1e9; Object.keys(N).forEach(function(k){ if(J.d[k]==null) return; var s=dist(N[k],[lon,lat])*1.0+J.d[k]*0.04; if(s<bs){ bs=s; best=k; } });
  var path=[],c=best; while(c){ path.unshift(N[c]); c=J.prev[c]; }
  if(path.length&&dist(path[path.length-1],[lon,lat])>.05) path.push([lon,lat]);
  if(path.length<2) path=[N.COR,[lon,lat]];
  path=smooth(path,2); path[path.length-1]=[lon,lat];
  var cum=[0]; for(var i=1;i<path.length;i++) cum.push(cum[i-1]+dist(path[i-1],path[i]));
  return {pts:path,cum:cum,len:cum[cum.length-1]};
}
function posAt(r,s){ s=Math.max(0,Math.min(r.len,s)); var i=1; while(i<r.cum.length-1&&r.cum[i]<s) i++; var a=r.pts[i-1],b=r.pts[i],seg=r.cum[i]-r.cum[i-1]||1,f=(s-r.cum[i-1])/seg; return {lon:a[0]+(b[0]-a[0])*f,lat:a[1]+(b[1]-a[1])*f,dx:b[0]-a[0],dy:b[1]-a[1],i:i,f:f}; }

/* ------------------------------------------------------------ project list */
var ALLP=[]; S.regions.forEach(function(r,ri){ r.projects.forEach(function(p){ if(p.lat!=null&&p.lon!=null) ALLP.push({p:p,ri:ri}); }); });
var PBYID={}; ALLP.forEach(function(x){ PBYID[x.p.id]=x; });
function tt(p){ return String(p.title||'').replace(/\s+/g,' ').trim(); }

/* ------------------------------------------------------------ audio */
var AC=null,master=null,sea=null,hum=null,echo=null,muted=false,ready=false;
try{ muted=localStorage.getItem('subsea_mute')==='1'; }catch(e){}
function initAudio(){
  if(AC){ if(AC.state==='suspended') AC.resume(); return; }
  var C=window.AudioContext||window.webkitAudioContext; if(!C) return;
  try{ AC=new C(); }catch(e){ return; }
  master=AC.createGain(); master.gain.value=muted?0:.32; master.connect(AC.destination);
  // sea: noise -> lowpass, slow swell
  var n=AC.sampleRate*4,buf=AC.createBuffer(2,n,AC.sampleRate); for(var ch=0;ch<2;ch++){ var d=buf.getChannelData(ch),b0=0,b1=0,b2=0; for(var i=0;i<n;i++){ var w=Math.random()*2-1; b0=.997*b0+w*.029; b1=.985*b1+w*.032; b2=.95*b2+w*.048; d[i]=(b0+b1+b2+w*.05)*3.2; } }
  var src=AC.createBufferSource(); src.buffer=buf; src.loop=true;
  var lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=520; lp.Q.value=.6;
  sea=AC.createGain(); sea.gain.value=.05; src.connect(lp); lp.connect(sea); sea.connect(master); src.start();
  var lfo=AC.createOscillator(); lfo.frequency.value=.09; var lg=AC.createGain(); lg.gain.value=.018; lfo.connect(lg); lg.connect(sea.gain); lfo.start();
  var lfo2=AC.createOscillator(); lfo2.frequency.value=.13; var lg2=AC.createGain(); lg2.gain.value=110; lfo2.connect(lg2); lg2.connect(lp.frequency); lfo2.start();
  // engine hum
  var o=AC.createOscillator(); o.type='sawtooth'; o.frequency.value=48; var hf=AC.createBiquadFilter(); hf.type='lowpass'; hf.frequency.value=120; hum=AC.createGain(); hum.gain.value=0; o.connect(hf); hf.connect(hum); hum.connect(master); o.start();
  // echo bus for sonar
  echo=AC.createGain(); var dl=AC.createDelay(1.0); dl.delayTime.value=.42; var fb=AC.createGain(); fb.gain.value=.38; var ef=AC.createBiquadFilter(); ef.type='lowpass'; ef.frequency.value=2400;
  echo.connect(dl); dl.connect(ef); ef.connect(fb); fb.connect(dl); ef.connect(master);
  ready=true;
}
function unlock(){ initAudio(); }
['pointerdown','keydown','touchstart'].forEach(function(ev){ document.addEventListener(ev,unlock,{once:false,passive:true}); });
function ping(vol,f0){ if(!AC||muted||!ready) return; var t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(); f0=(f0||1250)*.62; vol=(vol||.3)*.3; o.type='sine'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f0*.97,t+1.4);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.05); g.gain.exponentialRampToValueAtTime(.0001,t+1.5); o.connect(g); g.connect(master); var eg=AC.createGain(); eg.gain.value=.35; g.connect(eg); eg.connect(echo); o.start(t); o.stop(t+1.7); }
function blip(f){ ping(.12,f); }
function horn(){ return; if(!AC||muted||!ready) return; var t=AC.currentTime; [98,147].forEach(function(f){ var o=AC.createOscillator(),g=AC.createGain(),l=AC.createBiquadFilter(); o.type='sawtooth'; o.frequency.value=f; l.type='lowpass'; l.frequency.value=420; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(.12,t+.08); g.gain.setValueAtTime(.12,t+.8); g.gain.exponentialRampToValueAtTime(.0001,t+1.5); o.connect(l); l.connect(g); g.connect(master); o.start(t); o.stop(t+1.6); }); }
function setHum(v){ if(hum&&AC) hum.gain.setTargetAtTime(v,AC.currentTime,.4); }
function setMuted(m){ muted=m; try{ localStorage.setItem('subsea_mute',m?'1':'0'); }catch(e){} if(master&&AC) master.gain.setTargetAtTime(m?0:.32,AC.currentTime,.15); var b=$('sndbtn'); if(b){ b.classList.toggle('off',m); b.setAttribute('aria-pressed',m?'true':'false'); } }

/* ------------------------------------------------------------ ships */
var ships=[],pulses=[],lastNow=0,featured=null;
function newShip(dest,opt){
  opt=opt||{}; var r=routeTo(dest.p.lon,dest.p.lat); var dur=opt.dur||Math.max(3,Math.min(26,r.len/7));
  if(opt.sail){ var s0=Math.max(0,r.len-opt.sail),pts=[],nn=14; for(var q=0;q<=nn;q++){ var pp=posAt(r,s0+(r.len-s0)*q/nn); pts.push([pp.lon,pp.lat]); } pts[nn]=[dest.p.lon,dest.p.lat]; var cum=[0]; for(q=1;q<pts.length;q++) cum.push(cum[q-1]+dist(pts[q-1],pts[q])); r={pts:pts,cum:cum,len:cum[cum.length-1]}; }
  var sh={r:r,t0:performance.now(),dur:dur*1000,dest:dest,feat:!!opt.feat,fade:1,done:false,wake:[],onArrive:opt.onArrive,pos:{lon:N.COR[0],lat:N.COR[1],dx:1,dy:0},s:0,hdg:0,doneAt:0,silent:!!opt.silent};
  ships.push(sh); return sh; }
// smooth ease with short in/out (normalised)
function eio(t){ var a=.07; if(t<=0) return 0; if(t>=1) return 1; var v=1/(1-a); if(t<a) return v*t*t/(2*a); if(t>1-a) return 1-v*(1-t)*(1-t)/(2*a); return v*(t-a/2); }
function pulse(lon,lat,col,n,quiet){ pulses.push({lon:lon,lat:lat,t0:performance.now(),col:col||'#00e5ff',n:n||3,dur:2200}); }
function drawShip(ctx,x,y,h,s,alpha,moving){
  ctx.save(); ctx.translate(x,y); ctx.rotate(h); ctx.scale(s,s); ctx.globalAlpha=alpha;
  // soft glow + wake
  var g=ctx.createRadialGradient(0,0,2,0,0,34); g.addColorStop(0,'rgba(0,229,255,.28)'); g.addColorStop(1,'rgba(0,229,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,34,0,6.3); ctx.fill();
  if(moving){ var wg=ctx.createLinearGradient(-14,0,-80,0); wg.addColorStop(0,'rgba(255,255,255,.55)'); wg.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=wg; ctx.beginPath(); ctx.moveTo(-14,-3); ctx.lineTo(-80,-15); ctx.lineTo(-80,15); ctx.lineTo(-14,3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(15,0); ctx.quadraticCurveTo(7,-9,-6,-11); ctx.moveTo(15,0); ctx.quadraticCurveTo(7,9,-6,11); ctx.stroke(); }
  // hull
  function hull(k){ ctx.beginPath(); ctx.moveTo(16*k,0); ctx.quadraticCurveTo(12*k,-6.4*k,4*k,-6.6*k); ctx.lineTo(-13*k,-6.6*k); ctx.lineTo(-16*k,-3.6*k); ctx.lineTo(-16*k,3.6*k); ctx.lineTo(-13*k,6.6*k); ctx.lineTo(4*k,6.6*k); ctx.quadraticCurveTo(12*k,6.4*k,16*k,0); ctx.closePath(); }
  hull(1); var hg=ctx.createLinearGradient(0,-7,0,7); hg.addColorStop(0,'#f7fbfe'); hg.addColorStop(.5,'#dce8f0'); hg.addColorStop(1,'#a9bccb'); ctx.fillStyle=hg; ctx.fill(); ctx.strokeStyle='#0b2233'; ctx.lineWidth=1.4; ctx.stroke();
  hull(.82); ctx.strokeStyle='rgba(10,134,176,.9)'; ctx.lineWidth=1; ctx.stroke();
  // working deck (aft) with two cable tanks
  ctx.fillStyle='#8fa4b3'; ctx.fillRect(-14,-4.6,13,9.2);
  [[-9,0],[-3,0]].forEach(function(c){ ctx.fillStyle='#ffb333'; ctx.strokeStyle='#7a4d00'; ctx.lineWidth=.9; ctx.beginPath(); ctx.arc(c[0],c[1],3.5,0,6.3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(c[0],c[1],2,0,6.3); ctx.stroke(); ctx.fillStyle='#5a3900'; ctx.beginPath(); ctx.arc(c[0],c[1],.9,0,6.3); ctx.fill(); });
  // stern A-frame
  ctx.strokeStyle='#e8590c'; ctx.lineWidth=1.8; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(-15,-4); ctx.lineTo(-18.5,-4); ctx.lineTo(-18.5,4); ctx.lineTo(-15,4); ctx.stroke();
  // bridge + funnel
  ctx.fillStyle='#0a86b0'; ctx.fillRect(5.2,-4.2,5.4,8.4); ctx.strokeStyle='#04101c'; ctx.lineWidth=.9; ctx.strokeRect(5.2,-4.2,5.4,8.4);
  ctx.fillStyle='#bff3ff'; ctx.fillRect(9,-3.4,1.4,6.8); ctx.fillStyle='#e8590c'; ctx.fillRect(2.4,-2.2,2.4,4.4);
  ctx.fillStyle='rgba(255,255,255,.9)'; ctx.fillRect(6,-.5,2.4,1);
  ctx.restore(); }
function overlay(ctx,o){
  var now=o.now,dt=Math.min(.1,Math.max(0,(now-lastNow)/1000)); lastNow=now; var sx=o.sx,sy=o.sy,v=o.v,W=o.W,H=o.H;
  // ambient traffic
  if(!ambientOff){ var amb=ships.filter(function(s){return !s.feat&&!s.done;}).length; if(amb<2&&now>ambNext){ var d=ALLP[(Math.random()*ALLP.length)|0]; newShip(d,{silent:true}); ambNext=now+2500+Math.random()*3000; } }
  var moving=false;
  ships.forEach(function(sh){
    if(sh.done){ sh.fade=Math.max(0,sh.fade-dt*(sh.feat?0:.7)); } else {
      var t=(now-sh.t0)/sh.dur; var k=eio(Math.min(1,t)); sh.s=sh.r.len*k; var p=posAt(sh.r,sh.s); sh.pos=p; moving=true;
      if(t>=1){ sh.pos=posAt(sh.r,sh.r.len); sh.done=true; sh.doneAt=now; pulse(sh.dest.p.lon,sh.dest.p.lat,sh.feat?'#ffb333':'#00e5ff',2); if(sh.feat){ ping(.34,1250); } if(sh.onArrive) try{ sh.onArrive(sh); }catch(e){} }
    }
    // wake particles
    var p2=sh.pos; if(!sh.done&&Math.random()<.9) sh.wake.push({lon:p2.lon-p2.dx*0,lat:p2.lat,a:1}); sh.wake.forEach(function(w){ w.a-=dt*.7; }); sh.wake=sh.wake.filter(function(w){return w.a>0;});
    if(sh.fade<=0) return;
    var al=sh.fade;
    // laid cable (trail from Corinth to ship)
    var upto=sh.done?sh.r.len:sh.s,step=Math.max(1,(sh.r.pts.length/160)|0); ctx.save(); ctx.globalAlpha=al*.85; ctx.lineJoin='round'; ctx.lineCap='round';
    var pts=[]; for(var i=0;i<sh.r.pts.length;i++){ if(sh.r.cum[i]>upto) break; pts.push(sh.r.pts[i]); } pts.push([sh.pos.lon,sh.pos.lat]); if(sh.done) pts[pts.length-1]=sh.r.pts[sh.r.pts.length-1];
    // wrap-safe: skip long jumps
    function path(){ ctx.beginPath(); for(var j=0;j<pts.length;j++){ var x=sx(pts[j][0]),y=sy(pts[j][1]); if(j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } }
    path(); ctx.strokeStyle='rgba(255,179,51,.22)'; ctx.lineWidth=7; ctx.stroke();
    path(); ctx.strokeStyle=sh.feat?'#ffcf6a':'rgba(0,229,255,.8)'; ctx.lineWidth=sh.feat?2.2:1.4; ctx.setLineDash([9,7]); ctx.lineDashOffset=-now/45; ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    // wake
    ctx.save(); sh.wake.forEach(function(w){ var x=sx(w.lon),y=sy(w.lat); ctx.globalAlpha=w.a*.55*al; ctx.fillStyle='#d8f4ff'; ctx.beginPath(); ctx.arc(x+(Math.random()-.5)*3,y+(Math.random()-.5)*3,2.4*w.a+.6,0,6.3); ctx.fill(); }); ctx.restore();
    if(!sh.done||sh.feat){ var x=sx(sh.pos.lon),y=sy(sh.pos.lat); var h=Math.atan2(-(sh.pos.dy),(sh.pos.dx)*1); // lon/lat grid: screen y inverted
      sh.hdg=sh.hdg+(( (function(a,b){ var d=b-a; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; return d; })(sh.hdg,h))*Math.min(1,dt*6));
      if(x>-60&&x<W+60&&y>-60&&y<H+60){ drawShip(ctx,x,y,sh.hdg,sh.feat?2.1:1.3,al,!sh.done); if(sh.feat){ var lab=tt(sh.dest.p); o.label(x,y-26,'CABLE SHIP → '+lab,'#ffb333'); } } }
  });
  ships=ships.filter(function(s){ return s.fade>0&&(s.feat||!s.done||s.fade>0); });
  if(featured&&ships.indexOf(featured)<0) featured=null;
  setHum(moving&&ST.scr==='map'?.012:0);
  // sonar pulses
  pulses=pulses.filter(function(p){ return now-p.t0<p.dur+(p.n-1)*450; });
  ctx.save(); pulses.forEach(function(p){ var x=sx(p.lon),y=sy(p.lat); for(var i=0;i<p.n;i++){ var t=(now-p.t0-i*450)/p.dur; if(t<0||t>1) continue; var r=10+t*70; ctx.globalAlpha=(1-t)*.9; ctx.strokeStyle=p.col; ctx.lineWidth=2.4*(1-t)+.6; ctx.beginPath(); ctx.arc(x,y,r,0,6.3); ctx.stroke(); } }); ctx.restore();
  // selected-project beacon
  if(ST.proj!=null&&PBYID[ST.proj]){ var sp=PBYID[ST.proj].p,tt2=(now%3200)/3200,bx=sx(sp.lon),by=sy(sp.lat); ctx.save(); ctx.globalAlpha=(1-tt2)*.5; ctx.strokeStyle='#ffffff'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(bx,by,12+tt2*34,0,6.3); ctx.stroke(); ctx.restore();  }
}
var ambNext=0,ambientOff=true,beaconT=0;
MAP.addOverlay(overlay);

function sendShip(dest,opts){ opts=opts||{}; ships.forEach(function(s){ if(s.feat){ s.feat=false; s.done=true; s.fade=Math.min(s.fade,.9); } }); var sh=newShip(dest,{feat:true,sail:opts.sail||1.5,dur:opts.dur||3.4,onArrive:opts.onArrive}); featured=sh; horn(); return sh; }

/* ------------------------------------------------------------ guide (assistant drives the camera) */
var cam=null,guideToken=0;
function clampSpan(len){ return Math.max(7,Math.min(46,len*0.55)); }
function guide(act,info){
  info=info||{}; var token=++guideToken;
  var W=MAP.width();
  if(ST.scr!=='map'){ SS.go('map'); }
  setTimeout(function(){
    if(token!==guideToken) return; initAudio();
    if(act.project){ var e=act.project; var dest=PBYID[e.p.id]||{p:e.p,ri:e.ri};
      MAP.unfollow(); ST.cont=null;ST.reg=null;ST.proj=null; lastShipId=dest.p.id;
      ships.forEach(function(s){ s.fade=0; });
      var cur=MAP.view(); MAP.flyTo({cx:dest.p.lon,cy:dest.p.lat,k:MAP.width()/7},1500);
      showCap(info,{title:tt(e.p)});
      setTimeout(function(){ if(token!==guideToken) return; sendShip(dest,{sail:1.6,dur:3.6,onArrive:function(){ if(token===guideToken) landing(dest,token); }}); },1250);
    } else if(act.region!=null){ var r=S.regions[act.region]; MAP.unfollow(); SS.selectRegion(act.region); showCap(info,{title:r.region});
      var ps=r.projects.filter(function(p){return p.lat!=null;}); ps.slice(0,24).forEach(function(p,i){ setTimeout(function(){ if(token!==guideToken||ST.scr!=='map') return; pulse(p.lon,p.lat,'#00e5ff',1); if(i<10) blip(900+i*90); },1100+i*160); });
    } else if(act.fac!=null){ var f=S.facilities[act.fac]; MAP.unfollow(); ST.cont=null;ST.reg=null;ST.proj=null; MAP.flyTo({cx:f.lon,cy:f.lat,k:MAP.width()/(f.lon<-30?7:5)},1200); showCap(info,{title:f.name}); HK.onFac&&HK.onFac(f);
      setTimeout(function(){ if(token!==guideToken) return; pulse(f.lon,f.lat,'#ffb333',3); ping(.3,1100); },1200); }
  },ST.scr==='map'?30:260);
}
function landing(dest,token){
  var ri=dest.ri; SS.selectRegion(ri); lastShipId=dest.p.id; SS.selectProject(dest.p.id);
  MAP.flyTo({cx:dest.p.lon,cy:dest.p.lat,k:MAP.width()/7},1100);
}
/* caption card (assistant's answer while the chat panel is tucked away) */
var capEl=null;
function showCap(info,meta){
  if(!capEl){ capEl=document.createElement('div'); capEl.id='guidecap'; document.body.appendChild(capEl); }
  var txt=(info&&info.text||'').replace(/\*\*/g,'').replace(/\s*\n\s*/g,' ').slice(0,300);
  capEl.innerHTML='<div class="gct">'+esc(meta&&meta.title||'')+'</div><div class="gcx">'+esc(txt)+'</div><div class="gcb"><button id="gcchat">'+esc(info&&info.askLabel||'ASK')+'</button><button id="gcx2">✕</button></div>';
  capEl.classList.add('on');
  $('gcchat').onclick=function(){ capEl.classList.remove('on'); if(info&&info.onChat) info.onChat(); };
  $('gcx2').onclick=function(){ capEl.classList.remove('on'); };
}
function hideCap(){ if(capEl) capEl.classList.remove('on'); }
SS.guide=guide; SS.hideCap=hideCap;

/* manual selection: send a ship when a visitor taps a project */
var lastShipId=null;
HK.onProject=function(id){ track('p',id); if(guideSkip) return; var d=PBYID[id]; if(!d||lastShipId===id) return; lastShipId=id; setTimeout(function(){ if(ST.scr==='map'&&ST.proj===id){ initAudio(); sendShip(d,{sail:1.2,dur:3}); } },700); };
var guideSkip=false;
HK.onRegion=function(r,i){ track('r',i); lastShipId=null; };
HK.onFac=function(f){ track('f',S.facilities.indexOf(f)); };
HK.onFilm=function(m){ track('m',S.media?S.media.indexOf(m):-1); };

/* ------------------------------------------------------------ visitor log */
var VIS={p:[],f:[],m:[],r:[]};
function track(k,id){ if(id==null||id<0) return; var a=VIS[k]; if(!a) return; var i=a.indexOf(id); if(i>=0) a.splice(i,1); a.push(id); updBadge(); }
function visitCount(){ return VIS.p.length+VIS.f.length+VIS.m.length; }
function updBadge(){ var b=$('visitbadge'); if(b){ var n=visitCount(); b.textContent=n; b.style.display=n?'flex':'none'; } }
function resetVisit(){ VIS={p:[],f:[],m:[],r:[]}; lastShipId=null; ships=[]; pulses=[]; featured=null; guideToken++; hideCap(); MAP.unfollow(); updBadge(); }
function langPref(){ var c=window.__SUBSEA_CHAT; var l=c&&c.lang&&c.lang(); if(l==='el'||l==='gr') return 'el'; if(l==='en') return 'en'; return (navigator.language||'en').slice(0,2)==='el'?'el':'en'; }
var repLang=null;
function reportURL(l){
  var base=CFG.reportUrl||'https://vassilisnikolaou-png.github.io/subsea-/report.html';
  var p=VIS.p.slice(-70).map(function(x){return x.toString(36);}).join('.'),f=VIS.f.join('.'),m=VIS.m.filter(function(x){return x>=0;}).join('.');
  return base+'#l='+l+'&p='+p+(f?'&f='+f:'')+(m?'&m='+m:'');
}
function openReport(){
  initAudio(); var mod=$('visitmod'); if(!mod){ mod=document.createElement('div'); mod.id='visitmod'; document.body.appendChild(mod); }
  if(!repLang) repLang=langPref(); renderReport(); mod.classList.add('on');
}
function renderReport(){
  var mod=$('visitmod'),l=repLang,T={el:{h:'Η ΕΠΙΣΚΕΨΗ ΜΟΥ',s:'Σκάναρε το QR με το κινητό σου για να πάρεις μαζί σου τα έργα που είδες.',pr:'έργα',fa:'εγκαταστάσεις',fi:'ταινίες',empty:'Δεν έχεις δει ακόμη κάποιο έργο. Άγγιξε μια καρφίτσα στον χάρτη ή ρώτα τον βοηθό και ξαναδες εδώ!',nw:'ΝΕΑ ΕΠΙΣΚΕΨΗ',cl:'ΚΛΕΙΣΙΜΟ',note:'Η αναφορά ανοίγει από το internet του κινητού σου. Δεν αποθηκεύονται προσωπικά δεδομένα.'},
    en:{h:'MY VISIT',s:'Scan the QR with your phone to take the projects you explored with you.',pr:'projects',fa:'facilities',fi:'films',empty:'You have not explored any project yet. Tap a pin on the map or ask the assistant, then come back here!',nw:'NEW VISIT',cl:'CLOSE',note:'The report opens over your phone\'s internet. No personal data is stored.'}}[l];
  var n=visitCount(),h='<div class="vbox"><div class="vh"><b>'+T.h+'</b><span class="vl"><button data-l="el" class="'+(l==='el'?'on':'')+'">EL</button><button data-l="en" class="'+(l==='en'?'on':'')+'">EN</button></span></div>';
  if(!n){ h+='<p class="ve">'+T.empty+'</p>'; }
  else { h+='<div class="vbody"><div class="vqr" id="vqr"></div><div class="vtx"><p>'+T.s+'</p><div class="vst"><span><b>'+VIS.p.length+'</b>'+T.pr+'</span><span><b>'+VIS.f.length+'</b>'+T.fa+'</span><span><b>'+VIS.m.length+'</b>'+T.fi+'</span></div><ul>'+VIS.p.slice(-6).reverse().map(function(id){ var d=PBYID[id]; return d?'<li>'+esc(tt(d.p))+'</li>':''; }).join('')+'</ul></div></div>'; }
  h+='<div class="vf"><button id="vnew">'+T.nw+'</button><button id="vcl" class="pri">'+T.cl+'</button></div><div class="vn">'+T.note+'</div></div>';
  mod.innerHTML=h;
  if(n&&window.qrcode){ try{ var q=qrcode(0,'L'); q.addData(reportURL(l)); q.make(); $('vqr').innerHTML=q.createSvgTag({cellSize:5,margin:3,scalable:true}); }catch(e){ $('vqr').textContent='QR error'; } }
  Array.prototype.forEach.call(mod.querySelectorAll('.vl button'),function(b){ b.onclick=function(){ repLang=b.getAttribute('data-l'); renderReport(); }; });
  $('vcl').onclick=function(){ mod.classList.remove('on'); }; $('vnew').onclick=function(){ resetVisit(); renderReport(); };
  mod.onclick=function(e){ if(e.target===mod) mod.classList.remove('on'); };
}
window.__SUBSEA_LIFE={reportURL:reportURL,VIS:function(){return VIS;},route:routeTo,sendShip:function(id){ var d=PBYID[id]; if(d) return sendShip(d); },ships:function(){return ships;},reset:resetVisit,N:N};

setInterval(function(){ if(ST.scr!=='map') hideCap(); },700);
/* ------------------------------------------------------------ UI buttons */
(function(){
  var bar=$('bar'),sp=bar&&bar.querySelector('.sp'); if(!bar||!sp) return;
  var wrap=document.createElement('div'); wrap.className='lifebtns';
  wrap.innerHTML='<button id="sndbtn" aria-label="Sound"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/><path class="w" d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="x" d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button id="visitbtn" aria-label="My visit"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM18 18h2v2h-2zM17 14h3v2h-3z" fill="currentColor"/></svg><span id="visitlab">MY VISIT</span><i id="visitbadge" style="display:none">0</i></button>';
  bar.insertBefore(wrap,sp);
  $('sndbtn').onclick=function(e){ initAudio(); setMuted(!muted); if(!muted) ping(.2,1250); };
  $('visitbtn').onclick=openReport; setMuted(muted);
  // reset everything when the kiosk returns to the intro screen
  new MutationObserver(function(){ if($('intro').classList.contains('on')){ resetVisit(); var m=$('visitmod'); if(m) m.classList.remove('on'); repLang=null; } }).observe($('intro'),{attributes:true,attributeFilter:['class']});
  // leave the map -> stop camera chase
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-go]'); if(b){ guideToken++; MAP.unfollow(); hideCap(); } },true);
})();
})();
