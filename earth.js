/* Subsea Explorer – WebGL scenes: live Earth globe + Dive Below. Plain script (no modules) so it works from file:// */
(function(){
'use strict';
var D2R=Math.PI/180;
function ll(lon,lat,r){ var cl=Math.cos(lat*D2R); return new THREE.Vector3(r*cl*Math.cos(lon*D2R), r*Math.sin(lat*D2R), -r*cl*Math.sin(lon*D2R)); }

/* ---------- live sun (UTC) ---------- */
function sunState(date){
  date=date||new Date();
  var start=Date.UTC(date.getUTCFullYear(),0,0), n=Math.floor((date-start)/864e5);
  var B=(360/365)*(n-81)*D2R, eqt=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  var dec=-23.44*Math.cos((360/365)*(n+10)*D2R);
  var h=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
  var lon=-15*(h-12)-eqt/4; lon=((lon+540)%360)-180;
  return {lon:lon,lat:dec};
}
function sunAlt(lon,lat,s){ // sine of sun altitude at lon/lat
  var a=lat*D2R,d=s.lat*D2R,h=(lon-s.lon)*D2R;
  return Math.sin(a)*Math.sin(d)+Math.cos(a)*Math.cos(d)*Math.cos(h);
}

var Earth={ sunState:sunState, sunAlt:sunAlt, mode:'off', ready:false, onPick:null, pins:true, arcs:true, w:0,h:0 };
window.Earth=Earth;

var R,scene,cam,canvas,clock=0,last=0,loopOn=false;
var G={}; // globe objects
var V={}; // dive objects

Earth.init=function(cv){
  canvas=cv;
  try{
    R=new THREE.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'});
  }catch(e){ Earth.failed=true; return false; }
  R.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  R.setClearColor(0x03070d,1);
  Earth.resize();
  buildGlobe();
  Earth.ready=true;
  last=performance.now(); if(!loopOn){ loopOn=true; requestAnimationFrame(loop); }
  return true;
};
Earth.resize=function(){
  if(!R) return;
  var w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight; Earth.w=w; Earth.h=h;
  R.setSize(w,h,false);
  if(G.cam){ G.cam.aspect=w/h; G.cam.updateProjectionMatrix(); }
  if(V.cam){ V.cam.aspect=w/h; V.cam.updateProjectionMatrix(); }
  if(C.cam){ C.cam.aspect=w/h; C.cam.updateProjectionMatrix(); }
};
window.addEventListener('resize',function(){Earth.resize();});

/* =================================================================== GLOBE */
function buildGlobe(){
  var S=window.SUBSEA;
  G.scene=new THREE.Scene(); G.cam=new THREE.PerspectiveCamera(32,Earth.w/Earth.h,.1,100);
  G.lon=20; G.lat=22; G.dist=4.5; G.vlon=0; G.vlat=0; G.auto=true; G.idle=0;
  var tex=new THREE.TextureLoader().load(window.EARTH_DATA||'assets/earth.jpg',function(){Earth.texLoaded=true;});
  tex.anisotropy=4; tex.minFilter=THREE.LinearMipmapLinearFilter;
  G.sun=new THREE.Vector3(1,0,0);
  G.mat=new THREE.ShaderMaterial({
    uniforms:{map:{value:tex},sun:{value:G.sun},night:{value:1},t:{value:0},fx:{value:1}},
    vertexShader:'varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:[
      'uniform sampler2D map;uniform vec3 sun;uniform float night;uniform float t;uniform float fx;varying vec2 vUv;varying vec3 vP;',
      'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
      'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
      'void main(){vec3 n=normalize(vP);float d=dot(n,sun);vec3 c=texture2D(map,vUv).rgb;',
      'float day=smoothstep(-.10,.16,d);',
      'vec3 lit=c*(.62+.58*max(d,0.))+vec3(.02,.03,.05);',
      'float ocean=step(c.r+c.g*.3,c.b*.9);lit+=ocean*pow(max(dot(reflect(-sun,n),normalize(cameraPosition-vP)),0.),24.)*.45;',
      'vec3 nt=c*vec3(.085,.13,.25)*night+vec3(.004,.014,.04);',
      // city lights on the night side
      'if(fx>.5){float land=1.-ocean;float lat=abs(n.y);float veg=smoothstep(-.03,.05,c.g-c.r);float pch=smoothstep(.5,.72,n3(n*9.+3.))*(1.-smoothstep(.55,.9,lat))*smoothstep(.12,.3,lat+.1)*veg;vec2 gg=vUv*vec2(2800.,1400.);float cell=h3(vec3(floor(gg),2.));float dt2=length(fract(gg)-.5);float li=step(.9,cell)*smoothstep(.5,.05,dt2)*land*pch;nt+=vec3(1.,.74,.34)*li*1.4+vec3(1.,.62,.28)*land*pch*.035;}',
      'float tw=exp(-pow((d-.02)/.07,2.));lit+=vec3(.55,.28,.08)*tw*.22;',
      'vec3 col=mix(nt,lit,day);',
      // drifting clouds
      'if(fx>.5){float a=t*.012;vec3 q=vec3(n.x*cos(a)-n.z*sin(a),n.y,n.x*sin(a)+n.z*cos(a))*3.1;float cl=n3(q)*.55+n3(q*2.2)*.3+n3(q*4.7)*.15;cl=smoothstep(.54,.8,cl);vec3 cc=mix(vec3(.04,.06,.1),vec3(1.)*(.3+.85*max(d,0.)),day);col=mix(col,cc,cl*.78);}',
      'float fr=pow(1.-max(dot(n,normalize(cameraPosition-vP)),0.),3.);col+=vec3(.25,.55,1.)*fr*(.25+.55*day);',
      'gl_FragColor=vec4(col,1.);}'].join('\n')});
  G.globe=new THREE.Mesh(new THREE.SphereGeometry(1,72,48),G.mat); G.scene.add(G.globe);
  // atmosphere halo
  var atm=new THREE.Mesh(new THREE.SphereGeometry(1.13,48,32),new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,side:THREE.BackSide,depthWrite:false,
    uniforms:{sun:{value:G.sun}},
    vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(normalMatrix*normal);vW=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 sun;varying vec3 vN;varying vec3 vW;void main(){float i=pow(max(.62-dot(vN,vec3(0.,0.,1.)),0.),2.4);float l=.35+.65*smoothstep(-.3,.4,dot(vW,sun));gl_FragColor=vec4(.25,.6,1.,1.)*i*1.6*l;}'}));
  G.scene.add(atm);
  // stars
  var sp=[],i; for(i=0;i<900;i++){ var v=new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1); if(v.lengthSq()>1||v.lengthSq()<.05){i--;continue;} v.normalize().multiplyScalar(40+Math.random()*10); sp.push(v.x,v.y,v.z); }
  var sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  G.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xaac8ff,size:1.1,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false})); G.scene.add(G.stars);
  // pins: regions (cyan) + facilities (amber diamonds)
  var pos=[],col=[],siz=[],meta=[];
  S.regions.forEach(function(r,idx){ if(r.continent==='UNLOCATED'||r.lat==null) return; var p=ll(r.lon,r.lat,1.014); pos.push(p.x,p.y,p.z); col.push(0,.82,1); siz.push(16+Math.min(20,r.projects.length*1.6)); meta.push({type:'region',index:idx,p:p}); });
  S.facilities.forEach(function(f,idx){ var p=ll(f.lon,f.lat,1.016); pos.push(p.x,p.y,p.z); col.push(1,.7,.2); siz.push(20); meta.push({type:'facility',index:idx,p:p}); });
  var pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); pg.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); pg.setAttribute('size',new THREE.Float32BufferAttribute(siz,1));
  var kind=[]; meta.forEach(function(m){kind.push(m.type==='facility'?1:0);}); pg.setAttribute('kind',new THREE.Float32BufferAttribute(kind,1));
  G.pinMeta=meta;
  G.pinMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},pr:{value:R.getPixelRatio()},focus:{value:-1}},
    vertexShader:'attribute vec3 color;attribute float size;attribute float kind;uniform float t;uniform float pr;varying vec3 vC;varying float vK;varying float vA;void main(){vC=color;vK=kind;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float pulse=1.+.18*sin(t*3.+position.x*9.);gl_PointSize=size*pr*pulse;vec3 nn=normalize(position);vec3 toCam=normalize(cameraPosition-position);vA=smoothstep(.02,.14,dot(nn,toCam));}',
    fragmentShader:'varying vec3 vC;varying float vK;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float r;if(vK>.5){r=abs(p.x)+abs(p.y);}else{r=length(p);}if(r>1.)discard;float ring=smoothstep(.45,.6,r);float core=1.-smoothstep(.0,.55,r);vec3 c=mix(vC*1.25,vec3(1.),core*.55);float a=(.35+.65*(1.-ring)+.0)*vA;a=mix(a,.95*vA,core);gl_FragColor=vec4(c,a);}'});
  G.pins=new THREE.Points(pg,G.pinMat); G.scene.add(G.pins);
  // arcs from the Corinth hub
  G.arcGroup=new THREE.Group(); G.scene.add(G.arcGroup);
  var hub=[22.95,37.9];
  S.regions.forEach(function(r){ if(r.continent==='UNLOCATED'||r.lat==null) return; var a=ll(hub[0],hub[1],1).normalize(),b=ll(r.lon,r.lat,1).normalize(); var ang=a.angleTo(b); if(ang<.08) return;
    var N=48,pts=[],tt=[]; for(var k=0;k<=N;k++){ var u=k/N; var s=Math.sin((1-u)*ang)/Math.sin(ang),s2=Math.sin(u*ang)/Math.sin(ang); var p=a.clone().multiplyScalar(s).add(b.clone().multiplyScalar(s2)).normalize().multiplyScalar(1.004+Math.sin(u*Math.PI)*.12*Math.min(1,ang/1.5)); pts.push(p.x,p.y,p.z); tt.push(u); }
    var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); g.setAttribute('u',new THREE.Float32BufferAttribute(tt,1));
    var m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},ph:{value:Math.random()}},
      vertexShader:'attribute float u;varying float vu;void main(){vu=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float t;uniform float ph;varying float vu;void main(){float f=fract(t*.22+ph);float d=abs(vu-f);d=min(d,1.-d);float b=exp(-d*d*260.);gl_FragColor=vec4(.2,.8,1.,.16+.85*b);}'});
    G.arcGroup.add(new THREE.Line(g,m)); });
  // sun marker (small glow) handled via lighting only
  G.focus=null; Earth.updateSun();
}
Earth.updateSun=function(){
  var s=sunState(Earth.fakeDate), v=ll(s.lon,s.lat,1); G.sun.copy(v); Earth.sub=s;
};
Earth.setGlobe=function(o){ G.pins.visible=o.pins!==false; G.arcGroup.visible=o.arcs!==false; };
Earth.focusLonLat=function(lon,lat,dist){ G.tLon=lon; G.tLat=lat; G.tDist=dist||2.4; G.auto=false; G.idle=0; };
Earth.screenPinAt=function(x,y){
  var best=null,bd=1e9,v=new THREE.Vector3(),w=Earth.w,h=Earth.h;
  G.pinMeta.forEach(function(m){ var toCam=G.cam.position.clone().normalize(); if(m.p.clone().normalize().dot(toCam)<.12) return;
    v.copy(m.p).project(G.cam); var sx=(v.x*.5+.5)*w, sy=(-v.y*.5+.5)*h, d=Math.hypot(sx-x,sy-y); if(d<bd){bd=d;best=m;} });
  return bd<44*(Earth.w/1920+.4)?best:null;
};
Earth.pinScreen=function(type,index){ // for HTML callouts
  var m=G.pinMeta.filter(function(q){return q.type===type&&q.index===index;})[0]; if(!m) return null;
  var toCam=G.cam.position.clone().normalize(); var vis=m.p.clone().normalize().dot(toCam)>.05;
  var v=m.p.clone().project(G.cam); return {x:(v.x*.5+.5)*Earth.w,y:(-v.y*.5+.5)*Earth.h,visible:vis};
};
Earth.drag=function(dx,dy){ var k=.25*G.dist/3.4; G.lon-=dx*k; G.lat+=dy*k; G.lat=Math.max(-75,Math.min(75,G.lat)); G.vlon=-dx*k*30; G.vlat=dy*k*30; G.auto=false; G.idle=0; G.tLon=null; };
Earth.zoom=function(f){ G.goalDist=null; G.dist=Math.max(1.7,Math.min(5.2,G.dist*f)); G.idle=0; G.tDist=null; };
Earth.release=function(){ G.idle=0; };
Earth.state=function(){ return {lon:G.lon,lat:G.lat,dist:G.dist}; };
Earth.showGlobe=function(opts){
  opts=opts||{}; Earth.mode='globe'; if(V.scene) Earth.stopDive();
  G.auto=opts.auto!==false; G.idle=0; Earth.setGlobe(opts); Earth.resize();
  if(opts.lon!=null){G.lon=opts.lon;G.lat=opts.lat;} if(opts.dist){ if(opts.fly){ G.dist=opts.dist*2.4; G.goalDist=opts.dist; } else { G.dist=opts.dist; G.goalDist=null; } }
};
Earth.hide=function(){ Earth.mode='off'; };

/* =================================================================== DIVE */
function noise(x,z){ return Math.sin(x*.21+1.3)*Math.cos(z*.27)*.55+Math.sin(x*.55+z*.4+2.)*.22+Math.sin(x*1.7-z*1.3)*.07+Math.sin(x*4.1+z*3.3)*.02; }
function route(x){ return 3.2*Math.sin(x*.07)+1.2*Math.sin(x*.19+1.); }
function terrain(x,z){ var d=Math.abs(z-route(x)); var w=Math.exp(-(d/1.3)*(d/1.3)); var h=noise(x,z)*(1-.75*w)-.22*w; h+=.12*Math.exp(-Math.pow((d-.7)/.28,2)); return h; }
Earth.terrain=terrain; Earth.route=route;

function stripeTex(){
  var c=document.createElement('canvas'); c.width=64; c.height=64; var g=c.getContext('2d'); g.fillStyle='#1b2433'; g.fillRect(0,0,64,64);
  for(var i=-4;i<12;i++){ g.fillStyle=(i%2)?'#2e3c52':'#121a27'; g.beginPath(); g.moveTo(i*8,0); g.lineTo(i*8+10,0); g.lineTo(i*8+26,64); g.lineTo(i*8+16,64); g.fill(); }
  g.fillStyle='rgba(60,200,255,.55)'; g.fillRect(0,28,64,3);
  var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(150,1); t.anisotropy=4; return t;
}
function pulseTex(){
  var c=document.createElement('canvas'); c.width=256; c.height=4; var g=c.getContext('2d'); var gr=g.createLinearGradient(0,0,256,0);
  gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(.35,'rgba(0,0,0,0)'); gr.addColorStop(.5,'rgba(120,230,255,1)'); gr.addColorStop(.65,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr; g.fillRect(0,0,256,4); var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(40,1); return t;
}
function dotTex(){ var c=document.createElement('canvas'); c.width=c.height=32; var g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.6,'rgba(255,255,255,.7)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,32,32); return new THREE.CanvasTexture(c); }
function mergeGeo(parts){ // parts: [{pos:[],col:[],idx:[]}] -> BufferGeometry (indexed)
  var P=[],C=[],I=[],off=0; parts.forEach(function(p){ for(var i=0;i<p.pos.length;i++){P.push(p.pos[i]);} for(i=0;i<p.col.length;i++){C.push(p.col[i]);} p.idx.forEach(function(k){I.push(k+off);}); off+=p.pos.length/3; });
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function fishGeometry(H,W,L,c){ // nose at +x, belly down; c={back,flank,belly,fin,eye}
  var N=16,M=10,P=[],C=[],I=[];
  function g(u){ return Math.pow(u,.45)*Math.pow(1-u,.9)/.4235; }
  for(var j=0;j<=N;j++){ var u=j/N,x=L*(.5-u),h=H*(g(u)*.92+.08*u),w=W*(g(u)*.92+.08*u);
    for(var k=0;k<M;k++){ var a=k*Math.PI*2/M,s=Math.sin(a),co=Math.cos(a); P.push(x,h*s*(s>0?1:.8),w*co);
      var cc=s>.5?c.back:(s<-.3?c.belly:c.flank); var mixv=THREE.MathUtils.smoothstep(s,.2,.6); var col=s>.5?c.back:s<-.3?c.belly:c.flank; C.push(col[0],col[1],col[2]); } }
  for(j=0;j<N;j++) for(k=0;k<M;k++){ var a0=j*M+k,a1=j*M+(k+1)%M,b0=(j+1)*M+k,b1=(j+1)*M+(k+1)%M; I.push(a0,b0,a1,a1,b0,b1); }
  var body={pos:P,col:C,idx:I};
  function tri(pts,col){ var p=[],cc=[]; pts.forEach(function(q){p.push(q[0],q[1],q[2]);cc.push(col[0],col[1],col[2]);}); return {pos:p,col:cc,idx:[0,1,2,0,2,1]}; }
  var X=function(u){return L*(.5-u);}, hh=function(u){return H*(g(u)*.92+.08*u);};
  var parts=[body,
    tri([[X(.28),hh(.28)*.95,0],[X(.37),hh(.35)+H*.55,0],[X(.52),hh(.52)*.95,0]],c.fin),
    tri([[X(.62),-hh(.62)*.8,0],[X(.7),-hh(.68)*.8-H*.3,0],[X(.8),-hh(.8)*.8,0]],c.fin),
    tri([[X(.98),0,0],[X(1.14),H*.62,0],[X(1.08),0,0]],c.fin),tri([[X(.98),0,0],[X(1.14),-H*.62,0],[X(1.08),0,0]],c.fin),
    tri([[X(.26),-hh(.26)*.4,W*.85],[X(.3),-hh(.26)*.8,W*1.9],[X(.33),-hh(.26)*.4,W*.9]],c.fin),
    tri([[X(.26),-hh(.26)*.4,-W*.85],[X(.3),-hh(.26)*.8,-W*1.9],[X(.33),-hh(.26)*.4,-W*.9]],c.fin)];
  [-1,1].forEach(function(sd){ var e=new THREE.IcosahedronGeometry(H*.11,0),ep=e.attributes.position,pp=[],cc=[],ii=[]; for(var i=0;i<ep.count;i++){ pp.push(ep.getX(i)+X(.07),ep.getY(i)+hh(.07)*.3,ep.getZ(i)+sd*W*.8*(g(.07)*.92+.08*.07)); cc.push(c.eye[0],c.eye[1],c.eye[2]); } for(i=0;i<ep.count;i++) ii.push(i); parts.push({pos:pp,col:cc,idx:ii}); });
  return mergeGeo(parts);
}
function rnd(seed){ var s=seed; return function(){ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }

function buildDive(){
  var r=rnd(12345),i;
  V.scene=new THREE.Scene(); V.scene.background=new THREE.Color(0x06384f); V.scene.fog=new THREE.FogExp2(0x06384f,.055);
  V.cam=new THREE.PerspectiveCamera(58,Earth.w/Earth.h,.05,120);
  V.scene.add(new THREE.HemisphereLight(0x8fd8f2,0x6a5a3c,.78));
  var dl=new THREE.DirectionalLight(0xcdf1ff,.9); dl.position.set(-6,20,8); V.scene.add(dl);
  // seabed
  var seg=150,SZ=130,pg=new THREE.PlaneGeometry(SZ,SZ,seg,seg); pg.rotateX(-Math.PI/2); var pa=pg.attributes.position,col=[];
  for(i=0;i<pa.count;i++){ var x=pa.getX(i),z=pa.getZ(i),h=terrain(x,z); pa.setY(i,h); var d=Math.abs(z-route(x)),n=.5+.5*Math.sin(x*.9+z*1.7)*Math.sin(z*.6); var b=.78+.2*n-.2*Math.exp(-d*d/2.2); var pt=.5+.5*Math.sin(x*.11+Math.sin(z*.09)*2.2)*Math.cos(z*.13+Math.sin(x*.07)*1.7); pt=pt*pt*(3-2*pt); var cr=.66*(1-pt)+.36*pt,cg=.60*(1-pt)+.40*pt,cb=.46*(1-pt)+.36*pt; col.push(cr*b,cg*b,cb*b); }
  pg.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); pg.computeVertexNormals();
  V.caus={value:1}; V.tU={value:0};
  var sbm=new THREE.MeshLambertMaterial({vertexColors:true});
  sbm.onBeforeCompile=function(sh){ sh.uniforms.uT=V.tU; sh.uniforms.uC=V.caus;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform float uT;uniform float uC;').replace('#include <dithering_fragment>','float rpl=.5+.5*sin(vWp.x*6.2+sin(vWp.z*1.7+vWp.x*.4)*2.4+sin(vWp.z*.5)*3.); gl_FragColor.rgb*=.88+.14*rpl;float cA=sin(vWp.x*1.9+uT*.9+sin(vWp.z*1.4+uT*.6)*1.6)*sin(vWp.z*2.1-uT*.8+sin(vWp.x*1.2+uT*.3)*1.4);cA=pow(1.-abs(cA),7.);float cB=sin(vWp.x*3.1-uT*.7+sin(vWp.z*2.4)*1.3)*sin(vWp.z*3.3+uT*.9);cB=pow(1.-abs(cB),9.);gl_FragColor.rgb+=vec3(.30,.62,.72)*(cA*.38+cB*.22)*uC*exp(-vWp.y*.0);\n#include <dithering_fragment>'); };
  V.seabed=new THREE.Mesh(pg,sbm); V.scene.add(V.seabed);
  // cable
  var cp=[]; for(i=-64;i<=64;i+=2){ cp.push(new THREE.Vector3(i,terrain(i,route(i))+.15,route(i))); }
  V.curve=new THREE.CatmullRomCurve3(cp); V.cableLen=V.curve.getLength();
  var tex=stripeTex();
  V.cable=new THREE.Mesh(new THREE.TubeGeometry(V.curve,260,.13,14,false),new THREE.MeshLambertMaterial({map:tex,color:0xffffff})); V.scene.add(V.cable);
  V.ptex=pulseTex();
  V.flow=new THREE.Mesh(new THREE.TubeGeometry(V.curve,260,.15,14,false),new THREE.MeshBasicMaterial({map:V.ptex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.0})); V.scene.add(V.flow);
  // ---- scene variants per project kind: wind farm / interconnector / telecom & other
  V.groups={wind:new THREE.Group(),inter:new THREE.Group(),under:new THREE.Group()};
  var steel=new THREE.MeshLambertMaterial({color:0xcfd5db}),yelm=new THREE.MeshLambertMaterial({color:0xe2b400}),growth=new THREE.MeshLambertMaterial({color:0x3f4a2c}),rockm=new THREE.MeshLambertMaterial({color:0x6a6e74,flatShading:true}),cabm=new THREE.MeshLambertMaterial({map:tex2(),color:0xffffff});
  function tex2(){ return null; }
  [-12,16].forEach(function(tx,ti){ var gp=V.groups.wind; var rz=route(tx)-(ti?6:4.5),by=terrain(tx,rz); var pile=new THREE.Mesh(new THREE.CylinderGeometry(.85,.9,46,24),steel); pile.position.set(tx,by+23-1,rz); gp.add(pile);
    var gr=new THREE.Mesh(new THREE.CylinderGeometry(.93,.97,5.5,24),growth); gr.position.set(tx,by+1.8,rz); gp.add(gr);
    var tp=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,3.2,24),yelm); tp.position.set(tx,by+13.5,rz); gp.add(tp);
    var jt=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,7,10),new THREE.MeshLambertMaterial({color:0x2b3340})); jt.position.set(tx+.95,by+3.2,rz); gp.add(jt);
    for(var q=0;q<14;q++){ var a2=q/14*6.28+ti,rr=1.5+r()*.9,rk=new THREE.Mesh(new THREE.IcosahedronGeometry(.3+r()*.35,0),rockm); rk.position.set(tx+Math.cos(a2)*rr*1.4,by+.05,rz+Math.sin(a2)*rr*1.4); rk.scale.y=.6; gp.add(rk); }
    var bp=[]; var rp=V.curve.getPointAt(Math.min(.98,Math.max(.02,(tx+64)/128))); bp.push(new THREE.Vector3(rp.x,rp.y,rp.z)); bp.push(new THREE.Vector3((rp.x+tx)/2,terrain((rp.x+tx)/2,(rp.z+rz)/2)+.14,(rp.z+rz)/2)); bp.push(new THREE.Vector3(tx+.95,terrain(tx+.95,rz)+.14,rz)); bp.push(new THREE.Vector3(tx+.95,by+1.5,rz));
    gp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp),40,.09,10,false),new THREE.MeshLambertMaterial({color:0x232b38}))); });
  (function(){ var gp=V.groups.inter,x=-11,z0=route(x); // crossing cable + concrete mattresses
    var cp2=[]; for(var zz=-14;zz<=14;zz+=2){ var zw=z0+zz; cp2.push(new THREE.Vector3(x+Math.sin(zz*.2)*.6,terrain(x,zw)+.17,zw)); }
    gp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp2),60,.16,12,false),new THREE.MeshLambertMaterial({color:0x4a5260})));
    var mm=new THREE.MeshLambertMaterial({color:0x9aa0a6}); for(var q=-1;q<=1;q++){ var m=new THREE.Mesh(new THREE.BoxGeometry(2.2,.2,1.6),mm); m.position.set(x+q*1.6,terrain(x,z0)+.22,z0); gp.add(m); }
    var cap=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.3,16),new THREE.MeshLambertMaterial({color:0xffb333})); cap.position.set(x,terrain(x,z0+4)+.2,z0+4); gp.add(cap); })();
  (function(){ var gp=V.groups.under,x=-11,rp=V.curve.getPointAt((x+64)/128),tg=V.curve.getTangentAt((x+64)/128); var rep=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,2.4,20),new THREE.MeshLambertMaterial({color:0xb9c0c7})); rep.rotation.z=Math.PI/2; rep.position.set(rp.x,rp.y+.12,rp.z); rep.rotation.y=-Math.atan2(tg.z,tg.x); rep.rotation.order='YZX'; gp.add(rep);
    var ring=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.18,20),new THREE.MeshLambertMaterial({color:0xe2b400})); ring.rotation.copy(rep.rotation); ring.position.copy(rep.position); gp.add(ring);
    var bm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.4,.8),new THREE.MeshLambertMaterial({color:0x6e757d})); bm.position.set(rp.x+2.6,terrain(rp.x+2.6,rp.z+1)+.2,rp.z+1); gp.add(bm); })();
  for(var gk in V.groups) V.scene.add(V.groups[gk]);
  // mattresses along the route
  var mat=new THREE.MeshLambertMaterial({color:0x8d9399});
  [-18,-9,6,15,27,38].forEach(function(x){ var y=terrain(x,route(x)); var m=new THREE.Mesh(new THREE.BoxGeometry(2.6,.12,1.4),mat); var t=V.curve.getPointAt((x+64)/128); m.position.set(t.x,t.y-.04,t.z); var tg=V.curve.getTangentAt((x+64)/128); m.rotation.y=-Math.atan2(tg.z,tg.x); V.scene.add(m); });
  // boulders
  var rmat=new THREE.MeshLambertMaterial({color:0x5b5f66,flatShading:true});
  for(i=0;i<46;i++){ var bx=(r()-.5)*110,bz=(r()-.5)*110; if(Math.abs(bz-route(bx))<2.2) continue; var s=.25+r()*r()*1.4,g=new THREE.IcosahedronGeometry(1,1),pa2=g.attributes.position; for(var k=0;k<pa2.count;k++){ var f=1+.25*Math.sin(pa2.getX(k)*3.1+i)*Math.cos(pa2.getY(k)*2.7)+(r()-.5)*.12; pa2.setXYZ(k,pa2.getX(k)*f*1.15,Math.max(pa2.getY(k)*f*.6,-.35),pa2.getZ(k)*f*.9); } g.computeVertexNormals(); var m2=new THREE.Mesh(g,rmat); m2.position.set(bx,terrain(bx,bz)+s*.1,bz); m2.scale.setScalar(s); m2.rotation.y=r()*6.28; V.scene.add(m2); }
  // kelp (sways in the vertex shader)
  var kp=[],kc=[],ki=[],ka=[],base=0;
  for(i=0;i<70;i++){ var kx=(r()-.5)*100,kz=(r()-.5)*100; if(Math.abs(kz-route(kx))<1.8) continue; var cnt=3+Math.floor(r()*4); for(var b2=0;b2<cnt;b2++){ var ox=kx+(r()-.5)*.8,oz=kz+(r()-.5)*.8,hgt=1.2+r()*2.2,yb=terrain(ox,oz),ang=r()*6.28,sx=Math.cos(ang),sz=Math.sin(ang),segs=8;
      for(var q=0;q<=segs;q++){ var u=q/segs,wd=.07*(1-u*.8); kp.push(ox-sz*wd,yb+u*hgt,oz+sx*wd, ox+sz*wd,yb+u*hgt,oz-sx*wd); ka.push(u*hgt,u*hgt); var gcol=[.12+.1*u,.4+.2*u,.16]; kc.push(gcol[0],gcol[1],gcol[2],gcol[0],gcol[1],gcol[2]); }
      for(q=0;q<segs;q++){ var a=base+q*2; ki.push(a,a+1,a+2,a+1,a+3,a+2); } base+=(segs+1)*2; } }
  for(i=0;i<260;i++){ var gx=(r()-.5)*110,gz=(r()-.5)*110; if(Math.abs(gz-route(gx))<1.6) continue; var gn=5+Math.floor(r()*6); for(var b3=0;b3<gn;b3++){ var ox2=gx+(r()-.5)*.5,oz2=gz+(r()-.5)*.5,hg=.35+r()*.55,yb2=terrain(ox2,oz2),an2=r()*6.28,sx2=Math.cos(an2),sz2=Math.sin(an2),sg2=4;
      for(var q3=0;q3<=sg2;q3++){ var u3=q3/sg2,wd3=.035*(1-u3*.9); kp.push(ox2-sz2*wd3,yb2+u3*hg,oz2+sx2*wd3, ox2+sz2*wd3,yb2+u3*hg,oz2-sx2*wd3); ka.push(u3*hg*1.6,u3*hg*1.6); var c3=[.30+.2*u3,.52+.18*u3,.2]; kc.push(c3[0],c3[1],c3[2],c3[0],c3[1],c3[2]); }
      for(q3=0;q3<sg2;q3++){ var a3=base+q3*2; ki.push(a3,a3+1,a3+2,a3+1,a3+3,a3+2); } base+=(sg2+1)*2; } }
  var kg=new THREE.BufferGeometry(); kg.setAttribute('position',new THREE.Float32BufferAttribute(kp,3)); kg.setAttribute('color',new THREE.Float32BufferAttribute(kc,3)); kg.setAttribute('aH',new THREE.Float32BufferAttribute(ka,1)); kg.setIndex(ki); kg.computeVertexNormals();
  V.kelpUni={value:0};
  var km=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  km.onBeforeCompile=function(sh){ sh.uniforms.uT=V.kelpUni; sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aH;uniform float uT;').replace('#include <begin_vertex>','vec3 transformed=vec3(position);transformed.x+=sin(uT*1.3+position.z*.7+aH*1.1)*.09*aH;transformed.z+=cos(uT*1.1+position.x*.6+aH)*.07*aH;'); };
  V.scene.add(new THREE.Mesh(kg,km));

  // ---- reef: corals, anemones, starfish, shells, rock outcrops (one merged mesh) + seagrass
  (function(){
    var P=[],NO=[],CO=[];
    function add(geo,mx,col){ var g=geo.index?geo.toNonIndexed():geo; g.applyMatrix4(mx); g.computeVertexNormals(); var a=g.attributes.position,n=g.attributes.normal; for(var q=0;q<a.count;q++){ P.push(a.getX(q),a.getY(q),a.getZ(q)); NO.push(n.getX(q),n.getY(q),n.getZ(q)); var sh=.88+.24*r(); CO.push(col[0]*sh,col[1]*sh,col[2]*sh); } }
    var M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),Vp=new THREE.Vector3(),Vs=new THREE.Vector3();
    function mx(x,y,z,rx,ry,rz,sx,sy,sz){ E.set(rx,ry,rz); Q.setFromEuler(E); Vp.set(x,y,z); Vs.set(sx,sy,sz); return M.clone().compose(Vp,Q,Vs); }
    var pal=[[1,.46,.34],[1,.64,.3],[.92,.38,.62],[.7,.46,1],[.98,.82,.36],[.95,.55,.45]];
    function branchCoral(x,z,s,col){ var y=terrain(x,z),n=5+Math.floor(r()*5); for(var k=0;k<n;k++){ var h=(.35+r()*.5)*s,tilt=(r()-.3)*.9,az=r()*6.28; var cg=new THREE.CylinderGeometry(.018*s,.05*s,h,6,1); cg.translate(0,h/2,0); add(cg,mx(x+(r()-.5)*.14*s,y-.02,z+(r()-.5)*.14*s,Math.sin(az)*tilt,0,Math.cos(az)*tilt,1,1,1),col);
        if(r()<.7){ var h2=h*.5,cg2=new THREE.CylinderGeometry(.012*s,.028*s,h2,5,1); cg2.translate(0,h2/2,0); var ax=Math.sin(az)*tilt,az2=Math.cos(az)*tilt; add(cg2,mx(x+Math.sin(az)*h*.5*tilt,y+h*.55,z+Math.cos(az)*h*.5*tilt,ax+(r()-.5)*1.1,0,az2+(r()-.5)*1.1,1,1,1),col); } } }
    function brainCoral(x,z,s,col){ var y=terrain(x,z); var g=new THREE.SphereGeometry(.3*s,12,7,0,Math.PI*2,0,Math.PI/2); add(g,mx(x,y-.02,z,0,r()*6,0,1,.7,1),col); var g2=new THREE.TorusGeometry(.2*s,.03*s,5,12); add(g2,mx(x,y+.15*s,z,Math.PI/2,0,0,1,1,1),[col[0]*.8,col[1]*.8,col[2]*.8]); }
    function tableCoral(x,z,s,col){ var y=terrain(x,z); var st=new THREE.CylinderGeometry(.06*s,.09*s,.4*s,7); st.translate(0,.2*s,0); add(st,mx(x,y,z,0,0,0,1,1,1),[.45,.4,.35]); var tp=new THREE.CylinderGeometry(.55*s,.5*s,.07*s,14); add(tp,mx(x,y+.42*s,z,(r()-.5)*.2,0,(r()-.5)*.2,1,1,1),col); }
    function anemone(x,z,s){ var y=terrain(x,z),base=[.85,.45,.7],tip=[1,.85,.95]; var b=new THREE.CylinderGeometry(.08*s,.1*s,.12*s,8); b.translate(0,.06*s,0); add(b,mx(x,y,z,0,0,0,1,1,1),[.55,.3,.45]); for(var k=0;k<14;k++){ var a=k/14*6.28,rr=.06*s; var tg=new THREE.ConeGeometry(.018*s,.34*s,5); tg.translate(0,.17*s,0); add(tg,mx(x+Math.cos(a)*rr,y+.1*s,z+Math.sin(a)*rr,Math.sin(a)*.55,0,-Math.cos(a)*.55,1,1,1),k%2?base:tip); } }
    function starfish(x,z,s){ var y=terrain(x,z),col=r()<.5?[1,.5,.25]:[.9,.3,.3],a0=r()*6.28; for(var k=0;k<5;k++){ var a=a0+k/5*6.28; var g=new THREE.ConeGeometry(.035*s,.2*s,5); g.rotateZ(-Math.PI/2); g.translate(.1*s,0,0); add(g,mx(x,y+.03*s,z,0,-a,0,1,.5,1),col); } }
    function shell(x,z,s){ var y=terrain(x,z); add(new THREE.SphereGeometry(.07*s,8,5,0,Math.PI*2,0,Math.PI/2),mx(x,y,z,0,r()*6,0,1.2,.6,1),[.92,.86,.78]); }
    function outcrop(x,z,s){ var y=terrain(x,z); for(var k=0;k<4;k++){ var g=new THREE.IcosahedronGeometry(1,1),pa=g.attributes.position; for(var q=0;q<pa.count;q++){ var f=1+.28*Math.sin(pa.getX(q)*2.7+k+x)*Math.cos(pa.getY(q)*3.1+z)+(r()-.5)*.1; pa.setXYZ(q,pa.getX(q)*f*1.2,pa.getY(q)*f*.85,pa.getZ(q)*f); } var sc=s*(.6+r()*.7),ox=(r()-.5)*s*1.3,oz=(r()-.5)*s*1.3; add(g,mx(x+ox,terrain(x+ox,z+oz)+sc*.25,z+oz,0,r()*6,0,sc,sc*.8,sc),[.36+.08*r(),.37+.06*r(),.39+.05*r()]);
        // moss / growth on top
        if(r()<.8) add(new THREE.SphereGeometry(sc*.55,8,5,0,Math.PI*2,0,Math.PI/2),mx(x+ox,terrain(x+ox,z+oz)+sc*.55,z+oz,0,0,0,1,.5,1),[.22,.42,.26]); } }
    function farFromRoute(x,z,m){ return Math.abs(z-route(x))>(m||2.4); }
    // clusters: reef patches
    var patches=[[-8,9],[10,-8],[-22,-9],[24,10],[-35,6],[36,-9],[2,13],[-14,-14],[18,-3],[-3,-12],[44,4],[-45,-6]];
    patches.forEach(function(pc){ var cx=pc[0],cz=pc[1]; if(!farFromRoute(cx,cz,4)) cz=route(cx)+(cz>0?6:-6); outcrop(cx,cz,1.1+r()*.9);
      var n=16+Math.floor(r()*10); for(var k=0;k<n;k++){ var a=r()*6.28,rr=1+r()*4.2,x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr; if(!farFromRoute(x,z)) continue; var c=pal[(r()*pal.length)|0],u=r();
        if(u<.42) branchCoral(x,z,.8+r()*1.1,c); else if(u<.62) brainCoral(x,z,.8+r()*1.1,[.8+.15*r(),.62,.5]); else if(u<.76) tableCoral(x,z,.7+r()*.8,[.85,.62+.2*r(),.4]); else if(u<.9) anemone(x,z,.8+r()*1.2); else starfish(x,z,1+r()); } });
    // scattered shells and starfish on the open sand
    for(i=0;i<60;i++){ var x=(r()-.5)*110,z=(r()-.5)*110; if(!farFromRoute(x,z,1.8)) continue; if(r()<.5) shell(x,z,.8+r()); else starfish(x,z,.8+r()*.8); }
    var rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); rg.setAttribute('normal',new THREE.Float32BufferAttribute(NO,3)); rg.setAttribute('color',new THREE.Float32BufferAttribute(CO,3));
    var reef=new THREE.Mesh(rg,new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x1a0f0a})); V.scene.add(reef); V.reef=reef;
  })();
  // fish
  var SP=[
    {n:24,H:.055,W:.032,L:.42,back:[.04,.17,.30],flank:[.62,.80,.90],belly:[.93,.97,.99],fin:[.5,.65,.78],eye:[.02,.02,.03],cx:-4,cy:1.4,cz:-1,rad:3.8,sp:.55,spread:.9},
    {n:16,H:.05,W:.028,L:.46,back:[.03,.26,.26],flank:[.52,.74,.76],belly:[.9,.95,.92],fin:[.35,.55,.55],eye:[.02,.02,.03],cx:6,cy:1.8,cz:3,rad:3.2,sp:-.7,spread:.8},
    {n:9,H:.085,W:.045,L:.40,back:[.35,.30,.34],flank:[.78,.72,.72],belly:[.95,.9,.88],fin:[.78,.42,.38],eye:[.02,.02,.03],cx:0,cy:1.2,cz:-5,rad:4.4,sp:.4,spread:1.4},
    {n:14,H:.042,W:.026,L:.24,back:[.95,.72,.08],flank:[1,.86,.2],belly:[1,.96,.62],fin:[.2,.45,.95],eye:[.02,.02,.03],cx:-8,cy:.95,cz:5,rad:2.7,sp:.85,spread:.7},
    {n:10,H:.06,W:.03,L:.3,back:[.08,.25,.85],flank:[.2,.5,1],belly:[.85,.92,1],fin:[1,.85,.15],eye:[.02,.02,.03],cx:9,cy:1.05,cz:-4,rad:3,sp:-.6,spread:.8}];
  V.fish=[];
  SP.forEach(function(s,si){ var geo=fishGeometry(s.H,s.W,s.L,s),mt=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    for(var f=0;f<s.n;f++){ var m=new THREE.Mesh(geo,mt); m.rotation.order='YZX'; V.scene.add(m); V.fish.push({m:m,s:s,ph:r()*6.28,o:[(r()-.5)*s.spread*2,(r()-.5)*s.spread*.8,(r()-.5)*s.spread*2],w:5+r()*3,sc:.8+r()*.5}); } });
  // ROV
  V.rov=new THREE.Group();
  var yel=new THREE.MeshLambertMaterial({color:0xe2b400}),dark=new THREE.MeshLambertMaterial({color:0x1b2026}),grey=new THREE.MeshLambertMaterial({color:0xb7bdc3}),glow=new THREE.MeshBasicMaterial({color:0xfff2c0});
  function box(w,h,d,m,x,y,z){ var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); V.rov.add(o); return o; }
  box(.9,.34,.62,yel,0,0,0); box(.86,.2,.58,grey,0,.28,0);
  [[-.3,-.1,.34],[.3,-.1,.34],[-.3,-.1,-.34],[.3,-.1,-.34]].forEach(function(p){ var c=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.18,10),dark); c.rotation.x=Math.PI/2; c.position.set(p[0],p[1],p[2]); V.rov.add(c); });
  box(.18,.18,.2,dark,.52,0,.12); box(.18,.18,.2,dark,.52,0,-.12); var l1=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),glow); l1.position.set(.6,.12,.2); V.rov.add(l1); var l2=l1.clone(); l2.position.z=-.2; V.rov.add(l2);
  var arm=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.5,6),dark); arm.rotation.z=Math.PI/2.6; arm.position.set(.6,-.22,0); V.rov.add(arm);
  var cone=new THREE.Mesh(new THREE.ConeGeometry(.9,3.2,16,1,true),new THREE.MeshBasicMaterial({color:0xcfeeff,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); cone.rotation.z=-Math.PI/2+.5; cone.position.set(2.1,-.9,0); V.rov.add(cone);
  V.rovLight=new THREE.PointLight(0xdff6ff,1.1,7,2); V.rovLight.position.set(1.2,-.3,0); V.rov.add(V.rovLight);
  V.scene.add(V.rov);
  var tg=new THREE.BufferGeometry(); tg.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(3*24),3)); V.tether=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0x14181d})); V.tether.frustumCulled=false; V.scene.add(V.tether);
  // jellyfish
  V.jelly=[]; var jc=[0x66e0ff,0xc78bff,0x7dffd0,0xff9fd8];
  for(i=0;i<0;i++){ var jg=new THREE.Group(),col2=jc[i%4]; var bell=new THREE.Mesh(new THREE.SphereGeometry(.34,18,10,0,Math.PI*2,0,Math.PI*.55),new THREE.MeshBasicMaterial({color:col2,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); jg.add(bell);
    var core=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:col2,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false})); core.position.y=.08; jg.add(core);
    for(var tn=0;tn<9;tn++){ var an=tn/9*6.28,pts=[]; for(var q2=0;q2<=6;q2++) pts.push(new THREE.Vector3(Math.cos(an)*.26*(1-q2*.05),-q2*.17,Math.sin(an)*.26*(1-q2*.05))); var tl=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col2,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false})); jg.add(tl); }
    jg.scale.setScalar(.8+r()*.9); V.scene.add(jg); V.jelly.push({g:jg,bell:bell,a:r()*6.28,rad:3+r()*5,h:.9+r()*2.4,sp:.05+r()*.07,ph:r()*6.28}); }
  // bubbles from the ROV thrusters
  var bp2=new Float32Array(60*3),bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.BufferAttribute(bp2,3)); V.bub={pos:bp2,age:new Float32Array(60).map(function(){return Math.random()*3;})};
  V.bubbles=new THREE.Points(bg,new THREE.PointsMaterial({color:0xe6fbff,size:.11,map:dotTex(),transparent:true,opacity:.8,depthWrite:false})); V.bubbles.frustumCulled=false; V.scene.add(V.bubbles);
  // marine snow
  var sn=[]; for(i=0;i<600;i++) sn.push((r()-.5)*40,r()*14,(r()-.5)*40);
  var sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(sn,3)); V.snow=new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfe9f3,size:.09,map:dotTex(),transparent:true,opacity:.6,depthWrite:false})); V.scene.add(V.snow);
  // light shafts
  var c=document.createElement('canvas'); c.width=8; c.height=128; var g2=c.getContext('2d'),gr=g2.createLinearGradient(0,0,0,128); gr.addColorStop(0,'rgba(190,240,255,.55)'); gr.addColorStop(1,'rgba(190,240,255,0)'); g2.fillStyle=gr; g2.fillRect(0,0,8,128);
  var st=new THREE.CanvasTexture(c); V.shafts=[]; for(i=0;i<9;i++){ var sm=new THREE.Mesh(new THREE.PlaneGeometry(1.6+r()*2,28),new THREE.MeshBasicMaterial({map:st,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); sm.userData={ox:(r()-.5)*40,oz:(r()-.5)*30,ph:r()*6}; V.scene.add(sm); V.shafts.push(sm); }
  V.t=0; V.yaw=.6; V.pitch=.22; V.dist=5.5; V.free=false; V.idle=0; V.power=false; V.progress=.3;
}
Earth.setDiveKind=function(k){ if(!V.scene) buildDive(); V.kind=k; for(var g in V.groups) V.groups[g].visible=(g===k); };
Earth.startDive=function(kind){
  if(!V.scene) buildDive(); Earth.setDiveKind(kind||V.kind||'under');
  Earth.mode='dive'; V.progress=.31; V.free=false; V.idle=0; V.yaw=.6; V.pitch=.22; V.dist=5.5; Earth.resize();
};
Earth.stopDive=function(){ Earth.mode='globe'; };
Earth.diveDrag=function(dx,dy){ V.yaw-=dx*.006; V.pitch=Math.max(-.2,Math.min(1.2,V.pitch+dy*.006)); V.free=true; V.idle=0; };
Earth.diveZoom=function(f){ V.dist=Math.max(1.6,Math.min(16,V.dist*f)); V.free=true; V.idle=0; };
Earth.diveFollow=function(){ V.free=false; V.idle=0; };
Earth.setPower=function(b){ V.power=!!b; };
Earth.diveInfo=function(){ if(!V.rov) return null; return {x:V.rov.position.x,depth:1180+Math.round(V.rov.position.y*-8+V.progress*60),free:V.free}; };

function tickDive(dt){
  V.t+=dt; V.kelpUni.value=V.t; V.tU.value=V.t;
  V.progress=(V.progress+dt*.0036)%1; var u=.1+V.progress*.8;
  var p=V.curve.getPointAt(u),tg=V.curve.getTangentAt(u);
  V.rov.position.set(p.x-tg.x*.2,p.y+.6+Math.sin(V.t*.9)*.05,p.z-tg.z*.2); V.rov.rotation.y=-Math.atan2(tg.z,tg.x); V.rov.rotation.z=Math.sin(V.t*.7)*.02;
  var tp=V.tether.geometry.attributes.position; for(var i=0;i<8;i++){ var q=i/7; tp.setXYZ(i,V.rov.position.x-q*4,V.rov.position.y+q*q*22,V.rov.position.z+Math.sin(q*3+V.t*.5)*.3*q); } for(i=8;i<24;i++) tp.setXYZ(i,tp.getX(7),tp.getY(7),tp.getZ(7)); tp.needsUpdate=true;
  // camera
  V.idle+=dt; if(V.free&&V.idle>25) V.free=false;
  var yaw=V.free?V.yaw:(.6+Math.sin(V.t*.07)*.9+.9),pitch=V.free?V.pitch:.2+Math.sin(V.t*.11)*.08,dist=V.free?V.dist:5.2+Math.sin(V.t*.09)*1.2;
  var tgt=V.rov.position; var cx=tgt.x+Math.cos(pitch)*Math.cos(yaw)*dist,cz=tgt.z+Math.cos(pitch)*Math.sin(yaw)*dist,cy=tgt.y+Math.sin(pitch)*dist; var floor=terrain(cx,cz)+.35; if(cy<floor) cy=floor;
  V.cam.position.set(cx,cy,cz); V.cam.lookAt(tgt.x,tgt.y-.15,tgt.z);
  V.jelly.forEach(function(j){ var an=j.a+V.t*j.sp; var jx=V.rov.position.x+Math.cos(an)*j.rad+Math.sin(V.t*.2+j.ph)*.8,jz=V.rov.position.z+Math.sin(an)*j.rad,pulse=Math.sin(V.t*1.6+j.ph); j.g.position.set(jx,Math.max(terrain(jx,jz)+.8,V.rov.position.y+j.h+pulse*.12),jz); j.bell.scale.set(1-pulse*.07,1+pulse*.16,1-pulse*.07); j.g.rotation.y=an; });
  var bb=V.bub,bpA=V.bubbles.geometry.attributes.position; for(var bi=0;bi<60;bi++){ bb.age[bi]+=dt*.6; if(bb.age[bi]>3){ bb.age[bi]=0; bpA.setXYZ(bi,V.rov.position.x-.1+(Math.random()-.5)*.3,V.rov.position.y-.1,V.rov.position.z+(Math.random()-.5)*.5); } else bpA.setXYZ(bi,bpA.getX(bi)+(Math.random()-.5)*.01,bpA.getY(bi)+dt*.55,bpA.getZ(bi)+(Math.random()-.5)*.01); } bpA.needsUpdate=true;
  // fish
  var bx=V.rov.position.x,by=V.rov.position.y,bz=V.rov.position.z;
  V.fish.forEach(function(f){ var s=f.s,a=V.t*s.sp+f.ph*.12; var x=bx+s.cx*.5+Math.cos(a)*s.rad+f.o[0]+Math.sin(V.t*.7+f.ph)*.25,y=by+(s.cy-1.3)+Math.sin(a*1.7)*.45+f.o[1],z=bz+s.cz*.5+Math.sin(a)*s.rad*.8+f.o[2];
    var a2=a+.02*Math.sign(s.sp),x2=bx+s.cx*.5+Math.cos(a2)*s.rad+f.o[0]+Math.sin(V.t*.7+f.ph)*.25,y2=by+(s.cy-1.3)+Math.sin(a2*1.7)*.45+f.o[1],z2=bz+s.cz*.5+Math.sin(a2)*s.rad*.8+f.o[2];
    var vx=x2-x,vy=y2-y,vz=z2-z,L=Math.hypot(vx,vy,vz)||1; var mx=f.m; mx.position.set(x,Math.max(y,terrain(x,z)+.6),z); mx.rotation.set(0,Math.atan2(-vz,vx)+Math.sin(V.t*f.w+f.ph)*.16,Math.asin(vy/L)+0,'YZX'); mx.scale.setScalar(f.sc); });
  V.snow.position.set(V.cam.position.x,0,V.cam.position.z); var sp=V.snow.geometry.attributes.position; // drift
  V.snow.rotation.y=V.t*.01; V.snow.position.y=Math.sin(V.t*.2)*.3-1;
  V.shafts.forEach(function(s){ s.position.set(V.cam.position.x+s.userData.ox,12,V.cam.position.z+s.userData.oz); s.rotation.set(.0,V.t*.02+s.userData.ph,.22+Math.sin(V.t*.15+s.userData.ph)*.05); s.material.opacity=.11+.06*Math.sin(V.t*.4+s.userData.ph); });
  V.flow.material.opacity=V.power?(.7+.2*Math.sin(V.t*3)):0; V.ptex.offset.x=-V.t*.35;
}

/* =================================================================== LOOP */
/* =================================================================== CABLE CUTAWAY (3D) */
var C={};
var CINFO={
 inter:{title:'HVDC INTERCONNECTOR CABLE',sub:'Single-core, ± 320 kV class (typical)',layers:[
  {n:'Outer serving',m:'Polypropylene yarn + bitumen',d:'Protects the armour from abrasion and corrosion, and gives the cable its grip during laying.'},
  {n:'Armour wires',m:'Galvanised steel, helically wound',d:'Carries the tension while the cable is laid and recovered, and protects it from anchors and fishing gear.'},
  {n:'Bedding',m:'Polypropylene',d:'Cushions the metallic sheath under the armour wires.'},
  {n:'Metallic sheath',m:'Lead alloy',d:'A radial water barrier. It keeps moisture away from the insulation for decades.'},
  {n:'Insulation',m:'XLPE or mass-impregnated paper',d:'The thick dielectric layer that keeps hundreds of kilovolts inside the conductor.'},
  {n:'Conductor',m:'Stranded copper or aluminium',d:'Carries the current. Stranded wires keep the cable flexible and reduce losses.'}]},
 wind:{title:'OFFSHORE WIND ARRAY CABLE',sub:'Three-core HVAC, 66 kV class (typical)',layers:[
  {n:'Outer serving',m:'Polypropylene yarn',d:'Abrasion protection and handling grip for installation.'},
  {n:'Armour wires',m:'Galvanised steel, helically wound',d:'Tension and impact protection for the whole three-core bundle.'},
  {n:'Bedding',m:'Polypropylene tape',d:'Holds the cores together and cushions them under the armour.'},
  {n:'Fillers',m:'Polypropylene profiles',d:'Make the bundle round and take the crush load.'},
  {n:'Insulated core ×3',m:'XLPE + lead / copper-wire screen',d:'One core per electrical phase. Each has its own insulation and screen.'},
  {n:'Conductor ×3',m:'Stranded copper or aluminium',d:'Carries one phase of the three-phase power from the turbines.'},
  {n:'Fibre-optic element',m:'Optical fibres in a steel tube',d:'Telecom and temperature sensing, used for turbine control and cable monitoring.'}]},
 under:{title:'SUBSEA TELECOM CABLE',sub:'Repeatered fibre system (typical)',layers:[
  {n:'Outer serving',m:'Tarred polypropylene yarn',d:'Protects the armour and makes the cable easier to handle.'},
  {n:'Armour wires',m:'Galvanised steel',d:'Used in shallow water where fishing and anchors are a risk. Deep-sea sections use light or no armour.'},
  {n:'Polyethylene sheath',m:'Black PE',d:'Seals the inner structure against seawater and insulates the power-feed tube.'},
  {n:'Power-feed tube',m:'Copper',d:'Carries the DC current that powers the repeaters along the route.'},
  {n:'Pressure vault',m:'Steel wires',d:'Take the tension and resist water pressure at depth.'},
  {n:'Fibre unit',m:'Optical fibres in gel-filled tube',d:'The part that carries the data. Each fibre pair carries terabits per second.'}]}
};
function mkMat(c,sp,sh,ex){ return new THREE.MeshPhongMaterial({color:c,specular:sp||0x333333,shininess:sh||30,emissive:0x000000,side:THREE.FrontSide}); }
var CM={
 serv:function(){return mkMat(0xb48616,0x332600,12);},
 steel:function(){return mkMat(0xb7c2ca,0xffffff,90);},
 pp:function(){return mkMat(0x2a2f35,0x222222,15);},
 lead:function(){return mkMat(0x8d959d,0xaaaaaa,50);},
 xlpe:function(){return mkMat(0xe3eaee,0x888888,35);},
 cu:function(){return mkMat(0xc87533,0xffcc99,70);},
 black:function(){return mkMat(0x15181c,0x333333,25);},
 fill:function(){return mkMat(0x3b4148,0x111111,10);}
};
function cyl(r,len,m,cap){ var g=new THREE.CylinderGeometry(r,r,len,40,1,!cap); var o=new THREE.Mesh(g,m); o.rotation.z=Math.PI/2; return o; }
function pipe(ri,ro,x0,x1,m,innerM){
  var g=new THREE.Group(),len=x1-x0,cx=(x0+x1)/2;
  var a=cyl(ro,len,m,false); a.position.x=cx; g.add(a);
  var b=cyl(ri,len,innerM||m,false); b.position.x=cx; b.material=(innerM||m).clone(); b.material.side=THREE.BackSide; g.add(b);
  [x1,x0].forEach(function(x,i){ var rg=new THREE.Mesh(new THREE.RingGeometry(ri,ro,48),m); rg.rotation.y=i?-Math.PI/2:Math.PI/2; rg.position.x=x+(i?-.001:.001); g.add(rg); });
  return g;
}
function helixWires(n,rm,rw,x0,x1,pitch,m,phase){
  var g=new THREE.Group();
  for(var k=0;k<n;k++){
    var ph0=(k/n)*Math.PI*2+(phase||0),pts=[],S=44;
    for(var i=0;i<=S;i++){ var x=x0+(x1-x0)*i/S,a=ph0+(x-x0)/pitch*Math.PI*2; pts.push(new THREE.Vector3(x,Math.cos(a)*rm,Math.sin(a)*rm)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),S,rw,6,false),m));
  }
  return g;
}
function strand(rc,x0,x1,m,pitch){ // 19-wire conductor
  var g=new THREE.Group(),rw=rc/5;
  var c=cyl(rw,x1-x0,m,true); c.position.x=(x0+x1)/2; g.add(c);
  g.add(helixWires(6,2*rw,rw*.98,x0,x1,pitch,m,0)); g.add(helixWires(12,4*rw,rw*.98,x0,x1,-pitch*1.4,m,.2));
  return g;
}
function armour(ri,ro,x0,x1,m,pitch){ var rm=(ri+ro)/2,rw=(ro-ri)/2*.97,n=Math.min(44,Math.floor(Math.PI*rm/(rw*1.06))); return helixWires(n,rm,rw,x0,x1,pitch||7,m,0); }
function buildCable(kind){
  if(C.root) C.scene.remove(C.root);
  var root=new THREE.Group(); C.root=root; C.scene.add(root); C.layers=[]; C.kind=kind;
  var X0=-3.4,info=CINFO[kind].layers;
  function add(i,grp,ro,x1,anchorX,off){ grp.userData.off=off; root.add(grp); C.layers.push({i:i,g:grp,ro:ro,ax:(i===0?(X0+x1)/2:x1-step/2),x1:x1,mats:[]}); grp.traverse(function(o){ if(o.material&&o.material.emissive) C.layers[C.layers.length-1].mats.push(o.material); }); }
  var N=info.length,step=1.2; C.step=step; C.cx=(X0+.5+(N-1)*step)/2;
  if(kind==='inter'){
    var R=[[1.0,.9],[.9,.74],[.74,.68],[.68,.6],[.6,.3]];
    var mm=[CM.serv,CM.steel,CM.pp,CM.lead,CM.xlpe];
    for(var i=0;i<5;i++){ var x1=.5+i*step; var g=(i===1)?armour(R[i][1],R[i][0],X0,x1,CM.steel(),7):pipe(R[i][1],R[i][0],X0,x1,mm[i]()); add(i,g,R[i][0],x1,(X0+x1)/2-.3,i); }
    var x5=.5+5*step; add(5,strand(.3,X0,x5,CM.cu(),4),.3,x5,x5-1.3,5);
  } else if(kind==='wind'){
    add(0,pipe(.9,1.0,X0,.5,CM.serv()),1.0,.5,-1.5,0);
    add(1,armour(.76,.9,X0,.5+step,CM.steel(),7),.9,.5+step,-3.3,1);
    add(2,pipe(.7,.76,X0,.5+2*step,CM.pp()),.76,.5+2*step,-.4,2);
    var f=new THREE.Group(); var fm=CM.fill(); var fc=cyl(.7,.5+3*step-X0,fm,true); fc.position.x=(X0+.5+3*step)/2; f.add(fc); add(3,f,.7,.5+3*step,-4.2,3);
    var cores=new THREE.Group(),cond=new THREE.Group(),cr=.33,rr=.37;
    for(var k=0;k<3;k++){ var a=k/3*Math.PI*2+Math.PI/2,y=Math.cos(a)*rr,z=Math.sin(a)*rr; var ci=cyl(cr,.5+4*step-X0,CM.xlpe(),true); ci.position.set((X0+.5+4*step)/2,y,z); cores.add(ci);
      var sc=strand(.16,X0,.5+5*step,CM.cu(),3); sc.position.set(0,y,z); cond.add(sc); }
    add(4,cores,.7,.5+4*step,.5+4*step-1.2,4); add(5,cond,.5,.5+5*step,.5+5*step-1.1,5);
    var fo=new THREE.Group(); var fb=cyl(.1,.5+6*step-X0,mkMat(0x6fd8ff,0xffffff,80),true); fb.position.set((X0+.5+6*step)/2,.0,0); fo.add(fb); add(6,fo,.1,.5+6*step,.5+6*step-.9,6);
  } else {
    var R2=[[1.0,.92],[.92,.78],[.78,.64],[.64,.5],[.5,.38]];
    var mk=[CM.serv,CM.steel,CM.black,CM.cu,CM.steel];
    for(var j=0;j<5;j++){ var xe=.5+j*step; var gg=(j===1)?armour(R2[j][1],R2[j][0],X0,xe,CM.steel(),7):(j===4?helixWires(14,.44,.06,X0,xe,5,CM.steel(),0):pipe(R2[j][1],R2[j][0],X0,xe,mk[j]())); add(j,gg,R2[j][0],xe,(X0+xe)/2-.3,j); }
    var xf=.5+5*step,fu=new THREE.Group(); fu.add(pipe(.3,.38,X0,xf,mkMat(0x2b6f87,0x99ddff,60)));
    var cols=[0xff6b3d,0x3dff8e,0x3da8ff,0xffe23d,0xd13dff,0xffffff,0xff3d6b,0x3dffd8];
    for(var q=0;q<8;q++){ var an=q/8*Math.PI*2,fc2=cyl(.045,xf-X0,mkMat(cols[q],0xffffff,40),true); fc2.position.set((X0+xf)/2,Math.cos(an)*.2,Math.sin(an)*.2); fu.add(fc2); }
    add(5,fu,.38,xf,xf-1.1,5);
  }
  C.t0=C.clock=0; C.sel=-1; C.explode=0; C.exTarget=0;
}
function buildCableScene(){
  C.scene=new THREE.Scene(); C.cam=new THREE.PerspectiveCamera(34,(Earth.w||16)/(Earth.h||9),.1,200); C.scene.add(C.cam);
  C.scene.add(new THREE.HemisphereLight(0xbfe6ff,0x08121c,.75));
  var k=new THREE.DirectionalLight(0xffffff,1.15); k.position.set(4,7,6); C.scene.add(k);
  var r=new THREE.DirectionalLight(0x58d0ff,.9); r.position.set(-6,2,-6); C.scene.add(r);
  var a=new THREE.PointLight(0xffb040,.7,40); a.position.set(6,-3,5); C.scene.add(a);
  var gl=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0x1b6a9a,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending})); gl.scale.set(24,13,1); gl.position.set(0,0,-8); C.scene.add(gl);
  var ring=new THREE.Mesh(new THREE.RingGeometry(3.15,3.2,96),new THREE.MeshBasicMaterial({color:0x2a8fb8,transparent:true,opacity:.35,side:THREE.DoubleSide})); ring.rotation.x=Math.PI/2; ring.position.y=-1.9; C.scene.add(ring); C.ring=ring;
  var ring2=ring.clone(); ring2.scale.setScalar(1.7); ring2.material=ring.material.clone(); ring2.material.opacity=.18; C.scene.add(ring2);
  C.yaw=-.5; C.pitch=.3; C.dist=15.5; C.free=false; C.idle=0;
}
Earth.startCable=function(kind){
  if(!C.scene) buildCableScene(); Earth.mode='cable'; Earth.resize(); C.cam.aspect=Earth.w/Earth.h; C.cam.updateProjectionMatrix();
  Earth.setCableKind(kind||'inter'); C.yaw=-.5; C.pitch=.3; C.dist=15.5; C.idle=0;
};
Earth.setCableKind=function(k){ buildCable(k); C.t0=0; };
Earth.cableInfo=function(){ return CINFO[C.kind]; };
Earth.cableDrag=function(dx,dy){ C.yaw-=dx*.007; C.pitch=Math.max(-.6,Math.min(1.2,C.pitch+dy*.006)); C.idle=0; };
Earth.cableZoom=function(f){ C.dist=Math.max(5,Math.min(24,C.dist*f)); C.idle=0; };
Earth.cableExplode=function(b){ C.exTarget=b?1:0; };
Earth.cableSelect=function(i){ C.sel=i; };
Earth.cableLabels=function(){ // screen positions of layer anchors
  if(!C.layers) return []; var out=[],w=Earth.w,h=Earth.h;
  C.layers.forEach(function(L){ var v=new THREE.Vector3(L.ax,L.ro*.98,0).add(L.g.position).applyMatrix4(C.root.matrixWorld).project(C.cam); out.push({i:L.i,x:(v.x*.5+.5)*w,y:(-v.y*.5+.5)*h}); });
  return out;
};
function tickCable(dt){
  C.t0+=dt; C.idle+=dt; C.explode+=(C.exTarget-C.explode)*Math.min(1,dt*3.2);
  if(C.idle>4) C.yaw+=Math.sin(clock*.25)*dt*.12;
  C.root.position.x=-C.cx-(C.explode*(C.layers.length-1)*.6);
  C.layers.forEach(function(L,n){ var e=Math.max(0,Math.min(1,(C.t0-.15*n)/1.1)); e=1-Math.pow(1-e,3); L.g.position.x=(1-e)*9+C.explode*(L.i*1.2); var on=(C.sel===L.i); var pu=.5+.5*Math.sin(clock*5); L.mats.forEach(function(m){ if(on) m.emissive.setRGB(0,.12+.14*pu,.2+.18*pu); else m.emissive.setRGB(0,0,0); }); L.g.visible=e>.001; });
  C.root.updateMatrixWorld(true);
  var d=C.dist*(1+C.explode*.55),cp=Math.cos(C.pitch);
  C.cam.position.set(Math.sin(C.yaw)*cp*d,Math.sin(C.pitch)*d,Math.cos(C.yaw)*cp*d); C.cam.lookAt(0,0,0);
  C.ring.rotation.z=clock*.1;
}

function loop(now){
  requestAnimationFrame(loop);
  var dt=Math.min(.05,(now-last)/1000); last=now; clock+=dt;
  if(!Earth.ready||Earth.mode==='off') return;
  if(Earth.mode==='globe'){
    G.idle+=dt;
    if(G.tLon!=null){ var dl=((G.tLon-G.lon+540)%360)-180; G.lon+=dl*Math.min(1,dt*3.2); G.lat+=(G.tLat-G.lat)*Math.min(1,dt*3.2); if(G.tDist) G.dist+=(G.tDist-G.dist)*Math.min(1,dt*3.2); }
    else if(G.auto){ G.lon+=dt*6; G.lat+=(20+Math.sin(clock*.12)*8-G.lat)*dt*.4; }
    else { G.lon+=G.vlon*dt; G.lat+=G.vlat*dt; G.lat=Math.max(-75,Math.min(75,G.lat)); G.vlon*=Math.pow(.04,dt); G.vlat*=Math.pow(.04,dt); }
    G.lon=((G.lon+540)%360)-180; if(G.goalDist) G.dist+=(G.goalDist-G.dist)*Math.min(1,dt*1.3);
    var p=ll(G.lon,G.lat,G.dist); G.cam.position.copy(p); G.cam.up.set(0,1,0); G.cam.lookAt(0,0,0);
    G.pinMat.uniforms.t.value=clock; G.mat.uniforms.t.value=clock; G.arcGroup.children.forEach(function(l){l.material.uniforms.t.value=clock;});
    if(((clock*4)|0)%240===0) Earth.updateSun();
    G.stars.rotation.y=clock*.002;
    R.render(G.scene,G.cam);
  } else if(Earth.mode==='dive'){
    tickDive(dt); R.render(V.scene,V.cam);
  } else if(Earth.mode==='cable'){
    tickCable(dt); R.render(C.scene,C.cam); if(Earth.onCable) Earth.onCable();
  }
  Earth.frames=(Earth.frames||0)+1; Earth.slow=(Earth.slow||0)*.97+dt*1000*.03; if(Earth.slow>55&&!Earth.liteFx){ Earth.liteFx=true; G.mat.uniforms.fx.value=0; if(V.caus) V.caus.value=0; }
}
})();
