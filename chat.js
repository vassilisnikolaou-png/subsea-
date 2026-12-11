/* Subsea Explorer – offline assistant (Greek / English / Greeklish).
   No internet, no AI service: it matches the visitor's question against the approved knowledge base (kb.js, kb_custom.js)
   and against the project / facility data of the app (data.js). Plain script, works from file://. */
(function(){
'use strict';
var SS=window.__SUBSEA,S=window.SUBSEA,KB=window.KB||[];
if(!SS||!S) return;
function $(i){return document.getElementById(i);}
var IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

/* ============================================================ text utilities */
var G2L={'α':'a','β':'v','γ':'g','δ':'d','ε':'e','ζ':'z','η':'i','θ':'th','ι':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x','ο':'o','π':'p','ρ':'r','σ':'s','τ':'t','υ':'i','φ':'f','χ':'ch','ψ':'ps','ω':'o'};
function strip(s){ return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ς/g,'σ'); }
function g2l(w){ return w.replace(/ου/g,'u').replace(/ει|οι|υι/g,'i').replace(/αι/g,'e').replace(/μπ/g,'b').replace(/ντ/g,'d').replace(/γκ|γγ/g,'g').replace(/[α-ω]/g,function(c){return G2L[c]||c;}); }
function fold(w){
  w=w.replace(/ou/g,'u').replace(/ei|oi|ui|yi/g,'i').replace(/ai/g,'e').replace(/ch/g,'x').replace(/ks/g,'x').replace(/th|8/g,'t').replace(/ph/g,'f').replace(/ps/g,'#').replace(/dh/g,'d').replace(/mp/g,'b').replace(/nt/g,'d').replace(/gk/g,'g').replace(/3/g,'x');
  w=w.replace(/w/g,'o').replace(/c/g,'k').replace(/q/g,'k').replace(/b/g,'v').replace(/([ae])[vf]/g,'$1f');
  if(w.length>2) w=w.replace(/[hy]/g,'i');
  return w.replace(/(.)\1+/g,'$1');
}
function stem(w){ if(w.length>3) w=w.replace(/s+$/,''); if(w.length>3) w=w.replace(/[aeiou]+$/,''); return w.slice(0,8); }
function rawTokens(s){ return strip(s).split(/[^a-zα-ω0-9]+/).filter(Boolean); }
function tok1(w){ if(/[α-ω]/.test(w)) w=g2l(w); return stem(fold(w)); }
function stems(s){ var o=[]; rawTokens(s).forEach(function(w){ var t=tok1(w); if(t.length>=2) o.push(t); else if(/^[a-d]$/.test(w)) o.push('_'+w); }); return o; }
var STOPRAW='the a an is are was were be been of in on at to for and or but what which who whom how do does did you your yours i me my we our it its this that these those can could would should will tell about please show give any some there here with from by as if so than then too very just have has had get let ' +
 'το τα την της του των τον τη ο η οι ενα μια ενας ειναι ειμαι ησουν για και να σε στο στη στην στα στον στους με απο που πως τι ποιος ποια ποιο ποιοι ποιες ποια μου μας σας σου θελω θα μπορω μπορεις μπορειτε πειτε πες ειπες δωσε ' +
 'ti pos pou ine einai gia kai na se sto sti stin ston sta me apo mou mas sas sou thelo tha mporo mporeis mporeite pes pite';
var STOP={}; STOPRAW.split(' ').forEach(function(w){ if(w) STOP[tok1(strip(w))]=1; });
function content(st){ return st.filter(function(t){ return !STOP[t]; }); }
function lev1(a,b){ if(a===b) return true; var la=a.length,lb=b.length; if(Math.abs(la-lb)>1) return false; var i=0; while(i<la&&i<lb&&a[i]===b[i]) i++; if(la===lb) return a.slice(i+1)===b.slice(i+1); if(la>lb) return a.slice(i+1)===b.slice(i); return a.slice(i)===b.slice(i+1); }
function has(set,t){ if(set[t]) return 1; if(t.length>=5){ for(var k in set){ if(k.length>=5&&lev1(k,t)) return .7; } } return 0; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmt(s){ return esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>'); }
function setOf(a){ var o={}; a.forEach(function(x){o[x]=1;}); return o; }

/* Greek text -> Greeklish (used for answers in Greeklish) */
var GL={'α':'a','β':'v','γ':'g','δ':'d','ε':'e','ζ':'z','η':'i','θ':'th','ι':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x','ο':'o','π':'p','ρ':'r','σ':'s','ς':'s','τ':'t','υ':'y','φ':'f','χ':'ch','ψ':'ps','ω':'o'};
function g2glish(s){
  return s.replace(/[Ͱ-Ͽἀ-῿]+/g,function(run){
    var low=run.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    low=low.replace(/γκ/g,'gk').replace(/μπ/g,'mp').replace(/ντ/g,'nt').replace(/ου/g,'ou').replace(/αυ/g,'av').replace(/ευ/g,'ev').replace(/[α-ως]/g,function(c){return GL[c]||c;});
    var up=run.charAt(0)!==run.charAt(0).toLowerCase();
    if(up&&run.length>1&&run===run.toUpperCase()) return low.toUpperCase();
    return up?low.charAt(0).toUpperCase()+low.slice(1):low;
  });
}

/* ============================================================ language detection */
var GRW=setOf(('ti pos poso posa pou pote einai ine ta tou tis ola gia kai mou pes mporeis mporeite thelo theleis ergo erga pelatis kalodio kalodia thalassa ypothalassia den apo sto stin ston sta tha boro mporo exete exeis edo ekei poios poia poio xrisi efarmogi xartis kanei kano deikse deixe anoixe parakalo efxaristo euxaristo kalimera kalispera geia yassou giati vathos mikos ergostasia etairia poses ligo xrisimopoio ti einai pos mporo').split(' '));
var ENW=setOf('the is are what how who where when which of in on for and you your do does can tell about show many much there this that with from have has it we my'.split(' '));
var ELSK={},ENSK={};
(function(){ KB.forEach(function(e){ e.kw.forEach(function(p){ rawTokens(p).forEach(function(w){ (/[α-ω]/.test(w)?ELSK:ENSK)[tok1(w)]=1; }); }); }); })();
var lastLang='en';
function detect(q){
  if(/[α-ωά-ώΑ-Ω]/.test(q)) return 'el';
  var ws=strip(q).split(/[^a-z0-9]+/).filter(Boolean),g=0,e=0;
  ws.forEach(function(w){ if(GRW[w]) g++; if(ENW[w]) e++; });
  if(g>0&&g>=e) return 'el';
  if(e>0) return 'en';
  var gk=0,ek=0; ws.forEach(function(w){ var t=tok1(w); if(ELSK[t]&&!ENSK[t]) gk++; else if(ENSK[t]) ek++; });
  if(gk>ek) return 'el';
  if(ek>0) return 'en';
  return lastLang;
}

/* ============================================================ knowledge-base index */
var DF={},N=0;
function addKB(e){ e.ph=e.kw.map(function(p){ return stems(p); }).filter(function(a){return a.length;}); var seen={}; e.ph.forEach(function(a){ a.forEach(function(t){ seen[t]=1; }); }); for(var t in seen) DF[t]=(DF[t]||0)+1; N++; }
var KBI={};
function indexAll(){ DF={}; N=0; KBI={}; KB.forEach(function(e){ addKB(e); KBI[e.id]=e; }); }
var LOWW={ielenik:.2,subsea:.3,explor:.3,subsei:.3};
function idf(t){ if(LOWW[t]!=null) return LOWW[t]; return Math.pow(Math.log(1+(N||1)/(DF[t]||1)),1.4); }
function scoreKB(e,qa,qc){
  var matched={},multi=0;
  e.ph.forEach(function(a){ var ok=true,w=0; for(var i=0;i<a.length;i++){ var h=has(qa,a[i]); if(!h){ok=false;break;} w=Math.min(w||1,h); } if(ok){ a.forEach(function(t){ matched[t]=Math.max(matched[t]||0,w||1); }); multi+=a.length>=3?1.5:(a.length===2?.4:0); } });
  var s=0,cov=0,cnt=0; for(var t in matched){ s+=idf(t)*matched[t]; if(qc[t]) cov++; }
  var ql=Object.keys(qc).length; if(!ql){ ql=Object.keys(qa).length||1; cov=0; for(var t2 in matched) if(qa[t2]) cov++; } var covr=cov/ql; s=(s+multi)*(0.5+0.5*covr);
  return {s:s*(e.pri?1.12:1),cov:covr};
}
function bestKB(qa,qc,n){ var r=[]; KB.forEach(function(e){ var o=scoreKB(e,qa,qc); if(o.s>0) r.push({e:e,s:o.s,cov:o.cov}); }); r.sort(function(a,b){return b.s-a.s;}); return r.slice(0,n||3); }

/* ============================================================ data entities (countries, facilities, projects) */
var CEL={'Belgium':'Βέλγιο','Croatia':'Κροατία','Cyprus':'Κύπρος','Denmark':'Δανία','Denmark-Sweden':'Δανία–Σουηδία','France':'Γαλλία','Germany':'Γερμανία','Greece':'Ελλάδα','Italy':'Ιταλία','Malta':'Μάλτα','Netherlands':'Ολλανδία','Norway':'Νορβηγία','Poland':'Πολωνία','Sweden':'Σουηδία','United Kingdom':'Ηνωμένο Βασίλειο','Canada':'Καναδάς','United States':'ΗΠΑ','Malaysia':'Μαλαισία','Taiwan':'Ταϊβάν','Vietnam':'Βιετνάμ','Egypt':'Αίγυπτος','Gabon':'Γκαμπόν','Unspecified country':'Μη προσδιορισμένη χώρα','Romania':'Ρουμανία','Bulgaria':'Βουλγαρία'};
var CALIAS={'United Kingdom':'uk britain england scotland wales αγγλια σκωτια βρετανια ηνωμενο βασιλειο μεγαλη βρετανια','United States':'usa america αμερικη ηπα ηνωμενες πολιτειες','Netherlands':'holland ολλανδια κατω χωρες','Greece':'greek ελλαδα ελληνικα','Denmark':'δανια danish','Germany':'γερμανια german','Cyprus':'κυπρος','Belgium':'βελγιο','Poland':'πολωνια','Norway':'νορβηγια','Sweden':'σουηδια','France':'γαλλια','Italy':'ιταλια','Croatia':'κροατια','Egypt':'αιγυπτος'};
var ALIAS={'crete':'κρητη','peloponnese':'πελοποννησος','cyclades':'κυκλαδες','skiathos':'σκιαθος','evia':'ευβοια','euboea':'ευβοια','paros':'παρος','naxos':'ναξος','mykonos':'μυκονος','syros':'συρος','andros':'ανδρος','tinos':'τηνος','corinth':'κορινθος','rio':'ριο','antirrio':'αντιρριο','lavrio':'λαυριο','kos':'κως','rhodes':'ροδος','lesvos':'λεσβος','chios':'χιος','samos':'σαμος','ikaria':'ικαρια','thessaloniki':'θεσσαλονικη','athens':'αθηνα','mainland':'ηπειρωτικη','dodecanese':'δωδεκανησα','attica':'αττικη','salamis':'σαλαμινα','aegina':'αιγινα','kefalonia':'κεφαλονια','corfu':'κερκυρα','zakynthos':'ζακυνθος','ionian':'ιονιο','adriatic':'αδριατικη','italy':'ιταλια','cyprus':'κυπρος','north sea':'βορεια θαλασσα'};
var KINDWORDS={wind:'wind offshore windfarm turbine αιολικο αιολικα ανεμογεννητρια ανεμογεννητριες υπεραξτιο υπεραχτιο υπεραχτια',inter:'interconnector interconnection interconnections interconnectors διασυνδεση διασυνδεσεις νησια island',under:'telecom telecommunication telecommunications τηλεπικοινωνιες τηλεπικοινωνιακα οπτικες fibre fiber optical onshore solar'};
var STATUS_EL={'Completed':'Ολοκληρώθηκε','Ongoing':'Σε εξέλιξη','Suspended':'Σε αναστολή','Cancelled':'Ακυρώθηκε','To be announced':'Θα ανακοινωθεί'};
var TYPE_EL={'Interconnector':'Διασύνδεση','Offshore Wind':'Υπεράκτιο αιολικό','Telecommunication':'Τηλεπικοινωνίες','Onshore Wind':'Χερσαίο αιολικό','Oil & Gas':'Πετρέλαιο και φυσικό αέριο','Other':'Άλλο','PV Solar':'Φωτοβολταϊκό','Tidal Energy':'Παλιρροϊκή ενέργεια'};
var FTYPE_EL={'Cable plant':'εργοστάσιο καλωδίων','Supporting facility':'βοηθητική μονάδα','Under development':'υπό ανάπτυξη'};
var FABOUT_EL={'corinth':'Παράγει υποθαλάσσια καλώδια ΜΤ, ΥΤ και ΥΥΤ, καθώς και υποθαλάσσια καλώδια οπτικών ινών, σύνθετα και ειδικά καλώδια. Διαθέτει χυτήρια χαλκού και αλουμινίου και λιμάνι για απευθείας φόρτωση καλωδίων.','thiva':'Παράγει χερσαία καλώδια ισχύος και τηλεπικοινωνιών.','eleonas':'Κέντρο παραγωγής καλωδίων ισχύος και οπτικών ινών.','bucharest':'Παράγει χερσαία καλώδια ισχύος, τηλεπικοινωνιών και ειδικών χρήσεων.','inofyta':'Παράγει μείγματα PVC και ελαστικού· διαθέτει ανάλυση πολυμερών και εξειδικευμένους χημικούς ελέγχους.','lesco':'Παράγει ξύλινα καρούλια, παλέτες και άλλα προϊόντα συσκευασίας καλωδίων. Ιδρύθηκε το 1998.','baltimore':'Νέο εργοστάσιο καλωδίων μέσης και υψηλής τάσης. Η ανακοίνωση του Απριλίου 2026 στοχεύει σε λειτουργία το δεύτερο εξάμηνο του 2027· δεν παρουσιάζεται ως ήδη λειτουργικό.'};
var FALIAS={corinth:'corinth korinthos κορινθος fulgor φουλγκορ soussaki σουσακι',thiva:'thiva thebes θηβα',eleonas:'eleonas ελαιωνας',bucharest:'bucharest romania icme ecab βουκουρεστι ρουμανια',inofyta:'inofyta oinofyta οινοφυτα ινοφυτα',lesco:'lesco blagoevgrad bulgaria βουλγαρια λεσκο',baltimore:'baltimore βαλτιμορη maryland'};
function aliasGroup(txt){ return txt.split(' ').filter(Boolean); }

var REG=[],PROJ=[],FAC=[],GEN=setOf(stems('offshore wind farm windfarm interconnection interconnector project cable cables system link power hvdc hvac export array inter supply land subsea submarine underground onshore park the of and phase').concat(['a','b','c','i','ii','iii']));
function buildEntities(){
  REG=S.regions.map(function(r,i){ var g=[stems(r.region)]; var al=(CALIAS[r.region]||'')+' '+(CEL[r.region]||''); stems(al).forEach(function(t){ g.push([t]); }); return {i:i,r:r,name:r.region,groups:g,main:stems(r.region),alts:stems(al)}; });
  S.regions.forEach(function(r,ri){ r.projects.forEach(function(p){
    var groups=[],opt=[],parts=p.title.split(/\n|\(/); function mk(txt,arr){ rawTokens(txt).forEach(function(w){ if(/^[a-d]$/.test(w)){ arr.push(['_'+w]); return; } var t=tok1(w); if(t.length<2||STOP[t]||GEN[t]) return; var alts=[t]; if(ALIAS[w]) stems(ALIAS[w]).forEach(function(x){alts.push(x);}); arr.push(alts); }); } mk(parts[0],groups); mk(parts.slice(1).join(' '),opt);
    var F={}; p.fields.forEach(function(f){F[f[0]]=f[1];});
    PROJ.push({p:p,ri:ri,groups:groups,F:F,opt:opt});
  }); });
  FAC=S.facilities.map(function(f,i){ return {f:f,i:i,alts:stems(FALIAS[f.id]||f.name)}; });
}
function matchProjects(qa,ign){
  ign=ign||{}; var out=[]; PROJ.forEach(function(e){ var n=e.groups.length; if(!n) return; var m=0,len=0; e.groups.forEach(function(g){ for(var i=0;i<g.length;i++){ if(qa[g[i]]&&!ign[g[i]]){ m++; len+=g[i].length; break; } } }); var bonus=0; (e.opt||[]).forEach(function(g){ for(var i=0;i<g.length;i++){ if(qa[g[i]]){ bonus+=.3; break; } } });
    if(!m) return; var ratio=m/n; if(!(ratio>=1||(m>=2&&ratio>=.66))&&ratio<.5) return; out.push({e:e,m:m,n:n,len:len,ratio:ratio,score:ratio*10+m+len/100+bonus}); });
  out.sort(function(a,b){return b.score-a.score;}); return out;
}
function matchRegion(qa){ var best=null; REG.forEach(function(g){ var ok=g.main.length&&g.main.every(function(t){return qa[t];}); var alt=g.alts.some(function(t){return qa[t]&&t.length>=3;}); if(ok||alt){ var sc=(ok?g.main.length:1)+(g.name==='Unspecified country'?-5:0); if(!best||sc>best.sc) best={g:g,sc:sc}; } }); return best&&best.g; }
function matchFac(qa){ var best=null; FAC.forEach(function(x){ var m=x.alts.filter(function(t){return qa[t]&&t.length>=3;}).length; if(m&&(!best||m>best.m)) best={x:x,m:m}; }); return best&&best.x; }
function matchKind(qa){ var best=null; for(var k in KINDWORDS){ var m=stems(KINDWORDS[k]).filter(function(t){return t.length>=4&&qa[t];}).length; if(m&&(!best||m>best.m)) best={k:k,m:m}; } return best&&best.k; }

/* ============================================================ answers built from data */
function L(lang,el,en){ return lang==='en'?en:el; }
function num(x){ var n=parseFloat(String(x).replace(/,/g,'')); return isNaN(n)?0:n; }
function nf(n,lang){ var s=String(Math.round(n)); return lang==='en'?s.replace(/\B(?=(\d{3})+(?!\d))/g,','):s.replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function cname(c,lang){ return lang==='en'?c:(CEL[c]||c); }
function kindLabel(k,lang){ return lang==='en'?({wind:'offshore wind',inter:'interconnection',under:'other subsea / telecom'})[k]:({wind:'υπεράκτιο αιολικό',inter:'διασύνδεση',under:'άλλο υποθαλάσσιο / τηλεπικοινωνιακό'})[k]; }
function tt(p){ return p.title.replace(/\s*\n\s*/g,' '); }
function fld(e,k){ var v=e.F[k]; return (v&&v!=='NA'&&v!=='—')?v:null; }
function projLen(e,lang){ var a=fld(e,'SUBMARINE CABLE / KM'),b=fld(e,'LAND CABLE / KM'),o=[]; if(a) o.push(L(lang,'υποθαλάσσιο ','subsea ')+a+' km'); if(b) o.push(L(lang,'χερσαίο ','land ')+b+' km'); if(o.length) return o.join(', '); var l=e.p.length; if(!l||l==='—') return null; return lang==='en'?l:l.replace(/Subsea/g,'υποθαλάσσιο').replace(/Land/g,'χερσαίο').replace(/Underground/g,'υπόγειο'); }
function projVolt(e){ return fld(e,'VOLTAGE')||fld(e,'VOLTAGE SUMMARY (KV)'); }
function projTech(e){ return fld(e,'SUBMARINE CABLE / TECHNOLOGY')||fld(e,'LAND CABLE / TECHNOLOGY'); }
function projAnswer(e,qa,lang){
  var p=e.p,F=e.F,st=p.status&&p.status!=='—'?p.status:null,line=[],one=null;
  var W={len:'length long km kilometers μηκος μακρυ χιλιομετρα χιλιομετρων μηκη',volt:'voltage kv volt τασ τασι βολτ',cli:'client customer owner πελατης πελατες ιδιοκτητης αναθεση ανεθεσε who ordered',stt:'status completed complete ongoing finished done κατασταση ολοκληρωθηκε εξελιξη τελειωσε ετοιμο',whn:'when year date awarded πότε ποτε ετος χρονια χρονιά ημερομηνια ανατεθηκε',scp:'scope description details αντικειμενο περιγραφη λεπτομερειες',cab:'cable conductor type technology hvac hvdc καλωδιο καλωδια αγωγος τυπος τεχνολογια διατομη mm2',dep:'depth deep βαθος βαθια',whr:'where location country χωρα πού που βρισκεται'};
  function f(k){ return stems(W[k]).some(function(t){return !STOP[t]&&qa[t];}); }
  var aw=fld(e,'AWARDED'),co=fld(e,'COMPLETED'),end=fld(e,'END CLIENT / OWNER'),cust=p.customer&&p.customer!=='—'?p.customer:fld(e,'CLIENT'),vo=projVolt(e),te=projTech(e),cd=fld(e,'SUBMARINE CABLE / CONDUCTORS')||fld(e,'LAND CABLE / CONDUCTORS'),ln=projLen(e,lang),dp=fld(e,'MAX DEPTH'),scp=fld(e,'SCOPE'),title=tt(p);
  var T=lang==='en'?title:title;
  if(f('len')&&ln) one=L(lang,'Το μήκος του έργου **'+T+'**: '+ln+'.','The length of **'+T+'**: '+ln+'.');
  else if(f('volt')&&vo) one=L(lang,'Η τάση του έργου **'+T+'**: **'+vo+'**'+(te?' ('+te+')':'')+'.','The voltage of **'+T+'**: **'+vo+'**'+(te?' ('+te+')':'')+'.');
  else if(f('cli')&&(cust||end)) one=L(lang,'Πελάτης του **'+T+'**: **'+(cust||end)+'**'+(end&&cust&&end!==cust?' (τελικός πελάτης / ιδιοκτήτης: '+end+')':'')+'.','Client of **'+T+'**: **'+(cust||end)+'**'+(end&&cust&&end!==cust?' (end client / owner: '+end+')':'')+'.');
  else if(f('stt')&&st) one=L(lang,'Κατάσταση του **'+T+'**: **'+(STATUS_EL[st]||st)+'**'+(co?' (ολοκληρώθηκε το '+co+')':'')+'.','Status of **'+T+'**: **'+st+'**'+(co?' (completed '+co+')':'')+'.');
  else if(f('whn')&&(aw||co)) one=L(lang,'**'+T+'**: '+(aw?'ανατέθηκε το '+aw:'')+(aw&&co?', ':'')+(co?'ολοκληρώθηκε το '+co:'')+'.','**'+T+'**: '+(aw?'awarded in '+aw:'')+(aw&&co?', ':'')+(co?'completed in '+co:'')+'.');
  else if(f('dep')&&dp) one=L(lang,'Μέγιστο βάθος στο **'+T+'**: '+dp+'.','Maximum depth on **'+T+'**: '+dp+'.');
  else if(f('cab')&&(te||cd||vo)) one=L(lang,'Καλώδιο του **'+T+'**: '+[te,vo,cd].filter(Boolean).join(', ')+'.','Cable of **'+T+'**: '+[te,vo,cd].filter(Boolean).join(', ')+'.');
  else if(f('whr')) one=L(lang,'Το **'+T+'** βρίσκεται στη χώρα: **'+cname(p.country,lang)+'**.','**'+T+'** is located in: **'+cname(p.country,lang)+'**.');
  else if(f('scp')&&scp) one=(lang==='en'?'Scope of **'+T+'**: ':'Αντικείμενο του **'+T+'** (κείμενο στα αγγλικά από τα επίσημα στοιχεία): ')+scp;
  if(one) return one;
  var ty=TYPE_EL[p.type]||p.type;
  if(lang==='en'){ line.push('**'+title+'** — '+p.country+'.'); line.push((p.type&&p.type!=='—'?p.type:'Project')+(st?' · '+st:'')+'.'); if(cust||end) line.push('Client: '+(cust||end)+(end&&cust&&end!==cust?' (end client / owner: '+end+')':'')+'.'); if(te||vo||cd) line.push('Cable: '+[te,vo,cd].filter(Boolean).join(', ')+'.'); if(ln) line.push('Length: '+ln+'.'); if(aw||co) line.push((aw?'Awarded '+aw:'')+(aw&&co?', ':'')+(co?'completed '+co:'')+'.'); }
  else { line.push('**'+title+'** — '+cname(p.country,lang)+'.'); line.push((p.type&&p.type!=='—'?ty:'Έργο')+(st?' · '+(STATUS_EL[st]||st):'')+'.'); if(cust||end) line.push('Πελάτης: '+(cust||end)+(end&&cust&&end!==cust?' (τελικός πελάτης / ιδιοκτήτης: '+end+')':'')+'.'); if(te||vo||cd) line.push('Καλώδιο: '+[te,vo,cd].filter(Boolean).join(', ')+'.'); if(ln) line.push('Μήκος: '+ln+'.'); if(aw||co) line.push((aw?'Ανατέθηκε το '+aw:'')+(aw&&co?', ':'')+(co?'ολοκληρώθηκε το '+co:'')+'.'); }
  return line.join('\n');
}
function projList(arr,lang){ return arr.map(function(e){return tt(e.p);}); }
function sortByLen(arr){ return arr.slice().sort(function(a,b){ return num(b.F['SUBMARINE CABLE / KM'])-num(a.F['SUBMARINE CABLE / KM']); }); }
function countsOf(arr){ var c={wind:0,inter:0,under:0}; arr.forEach(function(e){c[e.p.kind]++;}); return c; }
function regionAnswer(g,lang,kind){
  var arr=PROJ.filter(function(e){return e.ri===g.i&&(!kind||e.p.kind===kind);}),c=countsOf(arr),top=sortByLen(arr).slice(0,5);
  var an=cname(g.name,lang);
  if(kind){ var kl={wind:['υπεράκτια αιολικά έργα','offshore wind projects'],inter:['έργα διασύνδεσης','interconnection projects'],under:['άλλα υποθαλάσσια και τηλεπικοινωνιακά έργα','other subsea and telecom projects']}[kind];
    return {el:arr.length?'Στη χώρα **'+an+'** η εφαρμογή καταγράφει **'+arr.length+' '+kl[0]+'**. Ενδεικτικά, με βάση το υποθαλάσσιο μήκος: '+top.map(function(e){return tt(e.p);}).join(', ')+'.':'Στη χώρα **'+an+'** δεν καταγράφονται '+kl[0]+' στην εφαρμογή.',en:arr.length?'In **'+an+'** the app lists **'+arr.length+' '+kl[1]+'**. By subsea length, examples include: '+top.map(function(e){return tt(e.p);}).join(', ')+'.':'No '+kl[1]+' are listed in **'+an+'** in the app.',chips:top.slice(0,4).map(function(e){return {q:tt(e.p),label:tt(e.p)};}),act:{region:g.i}}; }
  var el='Στη χώρα **'+an+'** η εφαρμογή καταγράφει **'+arr.length+' '+(arr.length===1?'έργο':'έργα')+'**: '+c.wind+' υπεράκτια αιολικά, '+c.inter+' διασυνδέσεις και '+c.under+' άλλα. Ενδεικτικά, με βάση το υποθαλάσσιο μήκος: '+top.map(function(e){return tt(e.p);}).join(', ')+'.';
  var en='In **'+an+'** the app lists **'+arr.length+' project'+(arr.length===1?'':'s')+'**: '+c.wind+' offshore wind, '+c.inter+' interconnections and '+c.under+' other. By subsea length, examples include: '+top.map(function(e){return tt(e.p);}).join(', ')+'.';
  return {el:el,en:en,chips:top.slice(0,4).map(function(e){return {q:tt(e.p),label:tt(e.p)};}),act:{region:g.i}};
}
function kindAnswer(k,lang){
  var arr=PROJ.filter(function(e){return e.p.kind===k;}),top=sortByLen(arr).slice(0,5),done=arr.filter(function(e){return e.p.status==='Completed';}).length;
  var kl={wind:['υπεράκτια αιολικά έργα','offshore wind projects'],inter:['έργα διασύνδεσης','interconnection projects'],under:['άλλα υποθαλάσσια και τηλεπικοινωνιακά έργα','other subsea and telecom projects']}[k];
  return {el:'Η εφαρμογή περιλαμβάνει **'+arr.length+' '+kl[0]+'** (ολοκληρωμένα: '+done+'). Τα μεγαλύτερα με βάση το υποθαλάσσιο μήκος: '+top.map(function(e){return tt(e.p);}).join(', ')+'.',
          en:'The app includes **'+arr.length+' '+kl[1]+'** (completed: '+done+'). Largest by subsea length: '+top.map(function(e){return tt(e.p);}).join(', ')+'.',
          chips:top.slice(0,4).map(function(e){return {q:tt(e.p),label:tt(e.p)};}),act:{go:'map'}};
}
function facAnswer(x,qa,lang){
  var f=x.f;
  function W(s){ return stems(s).some(function(t){return qa[t];}); }
  function ok(v){ return v&&!/^Not /.test(v); }
  function fe(v){ return v.replace(/tonnes of cables\/year/,'τόνοι καλωδίων ετησίως').replace(/tonnes of wooden packaging\/year/,'τόνοι ξύλινης συσκευασίας ετησίως').replace(/tonnes\/year/,'τόνοι ετησίως').replace(/(\d),(\d{3})/g,'$1.$2'); }
  var nm=f.name;
  if(W('phone telephone call τηλεφωνο τηλεφωνα contact επικοινωνια email')&&f.phone) return L(lang,'Τηλέφωνο για **'+nm+'**: '+f.phone+'.','Phone for **'+nm+'**: '+f.phone+'.');
  if(W('address where located διευθυνση διευθυνσεις πού βρισκεται που βρισκεται location')&&f.address) return L(lang,'Διεύθυνση του **'+nm+'**: '+f.address+'.','Address of **'+nm+'**: '+f.address+'.');
  if(W('output capacity production tonnes tons παραγωγη τονοι δυναμικοτητα')&&ok(f.output)) return L(lang,'Παραγωγή του **'+nm+'**: '+fe(f.output)+'.','Output of **'+nm+'**: '+f.output+'.');
  var o=[];
  if(lang==='en'){ o.push('**'+nm+'** ('+f.country+') — '+f.type.toLowerCase()+'.'); o.push(f.about); if(ok(f.output)) o.push('Output: '+f.output+'.'); if(ok(f.site)) o.push('Site area: '+f.site+(ok(f.covered)?', covered area '+f.covered:'')+'.'); o.push('Address: '+f.address+'.'); }
  else { o.push('**'+nm+'** ('+cname(f.country,lang)+') — '+(FTYPE_EL[f.type]||f.type)+'.'); o.push(FABOUT_EL[f.id]||f.about); if(ok(f.output)) o.push('Παραγωγή: '+fe(f.output)+'.'); if(ok(f.site)) o.push('Έκταση: '+fe(f.site)+(ok(f.covered)?', στεγασμένος χώρος '+fe(f.covered):'')+'.'); o.push('Διεύθυνση: '+f.address+'.'); }
  return o.join('\n');
}
function statsAnswer(){
  var c=countsOf(PROJ),done=0,ong=0; PROJ.forEach(function(e){ if(e.p.status==='Completed') done++; else if(e.p.status==='Ongoing') ong++; });
  var nc=S.regions.filter(function(r){return r.region!=='Unspecified country';}).length;
  return {el:'Η εφαρμογή περιλαμβάνει **'+PROJ.length+' έργα** σε **'+nc+' χώρες**: '+c.wind+' υπεράκτια αιολικά, '+c.inter+' διασυνδέσεις και '+c.under+' άλλα υποθαλάσσια ή τηλεπικοινωνιακά. Από αυτά, '+done+' έχουν ολοκληρωθεί και '+ong+' είναι σε εξέλιξη.',
          en:'The app includes **'+PROJ.length+' projects** in **'+nc+' countries**: '+c.wind+' offshore wind, '+c.inter+' interconnections and '+c.under+' other subsea or telecom. Of these, '+done+' are completed and '+ong+' are ongoing.',
          act:{go:'map'}};
}
function entityByRegion(){ return null; }

/* ============================================================ chip labels */
var CHIP={
 'app-what':['Τι είναι αυτή η εφαρμογή;','What is this app?'],'app-howto':['Πώς τη χρησιμοποιώ;','How do I use it?'],'app-map':['Ο χάρτης έργων','The project map'],'app-dive':['Τι είναι το Dive Below;','What is Dive Below?'],'app-rov':['Τι είναι ο ROV;','What is an ROV?'],'app-cable':['Η τομή του καλωδίου','The cable cut-away'],'app-earth':['Η ζωντανή Γη','The live Earth'],'app-films':['Οι ταινίες','The films'],'app-facilities':['Η οθόνη Facilities','The Facilities screen'],'app-offline':['Λειτουργεί χωρίς internet;','Does it work offline?'],'app-data':['Από πού είναι τα στοιχεία;','Where does the data come from?'],'app-illustration':['Είναι πραγματικό υλικό;','Is it real footage?'],'app-home':['Πώς επιστρέφω στην αρχή;','How do I go back to start?'],'c-values':['Οι αξίες της εταιρείας','Company values'],
 'c-about':['Τι είναι η Hellenic Cables;','What is Hellenic Cables?'],'c-numbers':['Η εταιρεία σε αριθμούς','The company in numbers'],'c-plants':['Πού είναι τα εργοστάσια;','Where are the factories?'],'c-owner':['Ποιος είναι ο ιδιοκτήτης;','Who owns the company?'],'c-history':['Ιστορία της εταιρείας','Company history'],'c-400kv':['Το πρώτο καλώδιο 400 kV','The first 400 kV cable'],'c-offshore':['Υποθαλάσσια καλώδια','Subsea cables'],'c-hvdc':['Τι είναι το HVDC XLPE;','What is HVDC XLPE?'],'c-turnkey':['Έργα «με το κλειδί στο χέρι»','Turnkey projects'],'c-highlights':['Βασικά έργα αναφοράς','Key reference projects'],'c-us':['Η Hellenic Cables στις ΗΠΑ','Hellenic Cables in the USA'],'c-sust':['Βιωσιμότητα και στόχοι','Sustainability and targets'],'c-circular':['Κυκλική οικονομία','Circular economy'],'c-careers':['Θέσεις εργασίας','Careers'],'c-contact':['Στοιχεία επικοινωνίας','Contact details'],'c-products':['Τι προϊόντα παράγει;','What products does it make?'],'c-datacenters':['Λύσεις για data centers','Data center solutions'],'c-bcwind':['Το έργο BC-Wind','The BC-Wind project'],'c-elia':['Princess Elisabeth Island','Princess Elisabeth Island'],
 't-layers':['Από τι αποτελείται ένα καλώδιο;','What is a cable made of?'],'t-armour':['Τι είναι η θωράκιση;','What is armour?'],'t-xlpe':['Τι είναι η μόνωση XLPE;','What is XLPE insulation?'],'t-hvac-hvdc':['HVAC ή HVDC;','HVAC or HVDC?'],'t-export-array':['Export και inter-array','Export vs inter-array'],'t-inter':['Τι είναι διασύνδεση;','What is an interconnector?'],'t-depth':['Πόσο βαθιά φτάνουν;','How deep do they go?'],'t-longest':['Ποιο είναι το μεγαλύτερο έργο;','Which is the biggest project?'],'stats-total':['Πόσα έργα υπάρχουν;','How many projects are there?'],'help':['Τι μπορώ να ρωτήσω;','What can I ask?']
};
function chipLabel(id,lang){ var c=CHIP[id]; return c?(lang==='en'?c[1]:(lang==='gr'?g2glish(c[0]):c[0])):id; }
var UI={
 title:['SUBSEA ASSISTANT','SUBSEA ASSISTANT'],
 hint:{el:'Ρωτήστε με οτιδήποτε…',en:'Ask me anything…',gr:'Rwtiste me otidipote…'},
 welcome:{el:'Γεια σας! Είμαι ο βοηθός του Subsea Explorer. Ρωτήστε με για τα έργα, τις εγκαταστάσεις και την Hellenic Cables — στα ελληνικά ή στα αγγλικά. Μπορείτε και να πατήσετε μία από τις προτάσεις.',en:'Hello! I am the Subsea Explorer assistant. Ask me about the projects, the facilities and Hellenic Cables — in Greek or English. You can also tap one of the suggestions.'},
 fallback:{el:'Δεν έχω εγκεκριμένη απάντηση για αυτή την ερώτηση. Δοκιμάστε να τη διατυπώσετε διαφορετικά ή επιλέξτε ένα θέμα παρακάτω. Για ό,τι δεν καλύπτω, επικοινωνήστε στο info@hellenic-cables.com.',en:'I do not have an approved answer to that question. Try rephrasing it or pick one of the topics below. For anything I do not cover, please contact info@hellenic-cables.com.'},
 act:{map:['Άνοιγμα χάρτη','Open map'],fac:['Άνοιγμα Facilities','Open Facilities'],films:['Άνοιγμα ταινιών','Open films'],earth:['Άνοιγμα Live Earth','Open Live Earth'],dive:['Άνοιγμα Dive Below','Open Dive Below'],cable:['Άνοιγμα τομής καλωδίου','Open cable cut-away'],region:['Δείξε στον χάρτη','Show on map'],project:['Δείξε στον χάρτη','Show on map'],diveproj:['Βουτιά στο έργο','Dive into this project'],film:['Δες την ταινία','Watch the film']},
 src:['Πηγή','Source']
};
function T(o,lang){ return lang==='en'?o[1]:(lang==='gr'?g2glish(o[0]):o[0]); }

/* ============================================================ the brain */
var CTX={type:null,ref:null};
function textFor(e,lang){ var v=lang==='en'?e.en:(lang==='gr'&&e.gr?e.gr:e.el); if(typeof v==='function') v=v(lang); return lang==='gr'&&!e.gr?g2glish(v):v; }
function kbReply(e,lang){ var chips=(e.chips||[]).concat((e.more||[]).filter(function(id){return KBI[id]||id==='stats-total';}).map(function(id){return {id:id,label:chipLabel(id,lang)};})); return {text:textFor(e,lang),src:e.src,act:e.act,actLabel:e.actLabel,chips:chips,id:e.id}; }
function dynReply(r,lang){ var v=(lang==='en'?r.en:r.el); if(typeof v==='function') v=v(lang); return {text:lang==='gr'?g2glish(v):v,act:r.act,chips:r.chips||[],id:'dyn'}; }
function answer(q,forced){
  var lang=forced||detect(q); if(!forced) lastLang=lang;
  var qs=stems(q),qa=setOf(qs),qc=setOf(content(qs));
  var reg=matchRegion(qa),ign=reg?setOf(reg.main.concat(reg.alts)):null,projs=matchProjects(qa,ign),fac=matchFac(qa),kind=matchKind(qa),kb=bestKB(qa,qc,3),top=kb[0];
  var kbOK=top&&(top.s>=2.6||(top.cov>=1&&top.s>=1.0)),strongKB=top&&top.s>=5;
  var res=null;
  function projectReply(e){ CTX={type:'project',ref:e}; var t=projAnswer(e,qa,lang); return {text:lang==='gr'?g2glish(t):t,act:{project:e},chips:[],id:'project',actExtra:{diveproj:e}}; }
  // 1) a specific project
  var docQ=top&&top.e.pri&&top.s>=6&&stems('announced announcement ανακοινωθηκε ανακοινωση signed contract συμβαση υπογραφη value αξια worth').some(function(x){return qa[x];});
  if(!docQ&&projs.length&&projs[0].ratio>=.5&&(projs[0].ratio>=1||(!fac&&(!kbOK||projs[0].ratio>=.66)))){
    var b=projs[0],tie=projs.filter(function(x){return x.score>=b.score-0.01;}),uniq=projs.length===1||projs[1].score<b.score-1;
    if(tie.length===1&&(b.ratio>=1||b.m>=2||(uniq&&!fac))) res=projectReply(b.e);
    else if(tie.length>1&&b.m>=2&&tie[1].score<b.score-0.5) res=projectReply(b.e);
    else if(!strongKB){ var l=tie.slice(0,6); CTX={type:null,ref:null}; res={text:L(lang==='en'?'en':'el','Βρήκα περισσότερα από ένα έργα που ταιριάζουν. Ποιο εννοείτε;','I found more than one matching project. Which one do you mean?'),chips:l.map(function(x){return {q:tt(x.e.p),label:tt(x.e.p)};}),id:'multi'}; if(lang==='gr') res.text=g2glish(res.text); }
  }
  // 2) facility
  if(!res&&fac&&!(strongKB&&top.s>8)){ CTX={type:'facility',ref:fac}; var ft=facAnswer(fac,qa,lang); res={text:lang==='gr'?g2glish(ft):ft,act:{fac:fac.i},chips:[],id:'facility'}; }
  var projectWords=stems('project projects erga ergo έργα έργο έργων list λίστα').some(function(t){return qa[t];});
  var regStems=reg?reg.main.concat(reg.alts):[];
  var restC=content(qs).filter(function(x){return regStems.indexOf(x)<0;});
  var regIntent=reg&&(projectWords||!!kind||!restC.length||stems('have operate present active work exist activity activities δραστηριοτητα δραστηριοποιεισθε εχετε εχουμε').some(function(x){return qa[x];}));
  var restK=kind?content(qs).filter(function(x){return stems(KINDWORDS[kind]).indexOf(x)<0;}):[];
  // 3) country / kind lists asked explicitly
  if(!res&&reg&&regIntent&&(kind||projectWords)&&!(top&&top.s>9)){ CTX={type:'region',ref:reg}; res=dynReply(regionAnswer(reg,lang,kind),lang); }
  var defQ=/(^|\s)(what is|τι ειναι|τι είναι|ti einai|ti ine|define|explain|εξηγησε|εξήγησε)(\s|$)/.test(strip(q).replace(/[?;.!]/g,' ').replace(/\s+/g,' ')+' ')||/ti (einai|ine) /.test(strip(q));
  if(!res&&kind&&!reg&&(projectWords||!restK.length)&&!(top&&top.s>9)&&!(defQ&&kbOK)) res=dynReply(kindAnswer(kind,lang),lang);
  // 4) knowledge base
  if(!res&&kbOK&&!(reg&&projectWords)){ CTX={type:'kb',ref:top.e}; res=kbReply(top.e,lang); }
  // 4b) a country on its own
  if(!res&&reg&&regIntent){ CTX={type:'region',ref:reg}; res=dynReply(regionAnswer(reg,lang,kind),lang); }
  // 5) follow-up about the last project / facility
  if(!res&&CTX.type==='project'&&content(qs).length&&stems('length km voltage kv client customer status year when scope cable depth μηκος τασι πελατης κατασταση ποτε ετος αντικειμενο καλωδιο βαθος').some(function(t){return qa[t];})) res=projectReply(CTX.ref);
  if(!res&&CTX.type==='facility'&&stems('phone address output capacity τηλεφωνο διευθυνση παραγωγη').some(function(t){return qa[t];})){ var ft2=facAnswer(CTX.ref,qa,lang); res={text:lang==='gr'?g2glish(ft2):ft2,act:{fac:CTX.ref.i},chips:[],id:'facility'}; }
  // 6) stats via keywords
  if(!res&&projectWords&&stems('how many total statistics number αριθμος ποσα συνολο στατιστικα').some(function(x){return qa[x];})) res=dynReply(statsAnswer(),lang);
  if(!res&&kb[0]&&(kb[0].s>=2||(kb[0].cov>=1&&kb[0].s>=1.0))){ CTX={type:'kb',ref:kb[0].e}; res=kbReply(kb[0].e,lang); }
  if(!res){
    var fb=UI.fallback; res={text:lang==='en'?fb.en:(lang==='gr'?g2glish(fb.el):fb.el),chips:['app-what','c-about','c-plants','app-dive'].map(function(id){return {id:id,label:chipLabel(id,lang)};}),id:'fallback',miss:true};
  }
  res.lang=lang; return res;
}
function byId(id,lang){ if(id==='stats-total') return dynReply(statsAnswer(),lang); var e=KBI[id]; if(!e) return null; CTX={type:'kb',ref:e}; var r=kbReply(e,lang); r.lang=lang; return r; }

/* ============================================================ UI */
var forced=null,vkbOn=false,vkLang='en',open=false,busy=false;
var KIOSK=/kiosk/.test(location.search)&&!IOS,COARSE=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
var fab=document.createElement('button'); fab.id='chatfab'; fab.setAttribute('aria-label','Ask the assistant');
fab.innerHTML='<svg viewBox="0 0 48 48" width="30" height="30"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="24" r="7" fill="currentColor" opacity=".9"/><circle cx="24" cy="24" r="3" fill="#04121c"/><path d="M5 24h5M38 24h5M24 5v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>ASK</span>';
document.body.appendChild(fab);
var box=document.createElement('div'); box.id='chat';
box.innerHTML='<div class="chh"><div class="chav"><svg viewBox="0 0 48 48" width="26" height="26"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="24" cy="24" r="7" fill="currentColor"/><circle cx="24" cy="24" r="3" fill="#04121c"/></svg></div><div class="cht"><b>SUBSEA ASSISTANT</b><span id="chsub">AUTO · EL / EN / GR</span></div><div class="chl"><button data-l="el">EL</button><button data-l="en">EN</button></div><button id="chx" aria-label="Close">✕</button></div><div id="chmsgs"></div><div id="chchips"></div><div class="chin"><input id="chinp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"><button id="chkb" aria-label="Keyboard">⌨</button><button id="chsend" aria-label="Send">➤</button></div><div id="chkeys"></div>';
document.body.appendChild(box);
var msgs=$('chmsgs'),inp=$('chinp'),chips=$('chchips');
function curLang(){ return forced||lastLang||'en'; }
function setPlaceholder(){ inp.placeholder=UI.hint[curLang()]||UI.hint.en; }
function scroll(){ msgs.scrollTop=msgs.scrollHeight; }
function addUser(t){ var d=document.createElement('div'); d.className='m u'; d.textContent=t; msgs.appendChild(d); scroll(); }
function addBot(r){
  var d=document.createElement('div'); d.className='m b'; var lang=r.lang||curLang();
  var h='<div class="tx">'+fmt(r.text)+'</div>';
  if(r.src) h+='<div class="sr">'+esc(T(UI.src,lang))+': '+esc(r.src)+'</div>';
  var acts=[]; if(r.act) acts.push(r.act); if(r.actExtra&&r.actExtra.diveproj) acts.push({diveproj:r.actExtra.diveproj});
  if(acts.length){ h+='<div class="ac">'; acts.forEach(function(a,i){ var key=a.project?'project':a.diveproj?'diveproj':a.region!=null?'region':a.fac!=null?'fac':a.go; var lb=(r.actLabel&&i===0)?(lang==='en'?r.actLabel.en:(lang==='gr'?g2glish(r.actLabel.el):r.actLabel.el)):T(UI.act[key]||UI.act.map,lang); h+='<button class="ab" data-i="'+i+'">▶ '+esc(lb)+'</button>'; }); h+='</div>'; }
  d.innerHTML=h; msgs.appendChild(d); lastBotText=r.text||'';
  if(r.act&&(r.act.project||r.act.region!=null||r.act.fac!=null)&&SS.guide&&r.id!=='multi'){ var ga=r.act; setTimeout(function(){ if(open) doAct(ga); },1400); }
  Array.prototype.forEach.call(d.querySelectorAll('.ab'),function(b){ b.onclick=function(){ doAct(acts[+b.getAttribute('data-i')]); }; });
  scroll();
  showChips(r.chips&&r.chips.length?r.chips:null,lang);
}
function showChips(list,lang){
  if(!list) list=['app-what','c-about','c-plants','c-sust','c-datacenters','app-dive'].map(function(id){return {id:id,label:chipLabel(id,lang)};});
  chips.innerHTML=''; list.forEach(function(c){ var b=document.createElement('button'); b.textContent=c.label; b.onclick=function(){ ask(c.label,c); }; chips.appendChild(b); });
}
function typing(cb){ var d=document.createElement('div'); d.className='m b ty'; d.innerHTML='<i></i><i></i><i></i>'; msgs.appendChild(d); scroll(); busy=true; setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); busy=false; cb(); },320+Math.random()*220); }
function ask(text,chip){
  text=(text||'').trim(); if(!text||busy) return; addUser(text); inp.value='';
  var lang=forced||(chip&&chip.id?lastLang:null);
  typing(function(){ var r=null; if(chip&&chip.id) r=byId(chip.id,forced||lastLang); if(!r) r=answer(chip&&chip.q?chip.q:text,forced); if(r.miss) logMiss(text); if(!forced&&!(chip&&chip.id)) lastLang=r.lang; refreshLang(); addBot(r); });
}
function logMiss(q){ try{ var a=JSON.parse(localStorage.getItem('subsea_unanswered')||'[]'); a.push({t:new Date().toISOString(),q:q}); localStorage.setItem('subsea_unanswered',JSON.stringify(a.slice(-300))); }catch(e){} }
var lastBotText='';
function guideInfo(a){ return {text:lastBotText,askLabel:curLang()==='el'?'ΡΩΤΑ':(curLang()==='gr'?'RWTA':'ASK'),onChat:function(){ setOpen(true); }}; }
function doAct(a){
  if(!a) return; setOpen(false);
  try{
    if(a.project&&SS.guide){ SS.guide(a,guideInfo(a)); }
    else if(a.project){ var e=a.project; SS.go('map'); setTimeout(function(){ SS.selectRegion(e.ri); SS.selectProject(e.p.id); },80); }
    else if(a.diveproj){ var d=a.diveproj; SS.go('dive',{kind:d.p.kind,proj:d.p}); }
    else if(a.region!=null&&SS.guide){ SS.guide(a,guideInfo(a)); }
    else if(a.region!=null){ SS.go('map'); setTimeout(function(){ SS.selectRegion(a.region); },80); }
    else if(a.fac!=null&&SS.guide){ SS.guide(a,guideInfo(a)); }
    else if(a.fac!=null){ SS.go('fac',{fac:a.fac}); }
    else if(a.go==='dive') SS.go('dive',{kind:a.kind});
    else if(a.go==='cable') SS.go('cable',{kind:a.kind});
    else SS.go(a.go);
  }catch(err){}
}
function refreshLang(){
  Array.prototype.forEach.call(box.querySelectorAll('.chl button'),function(b){ b.classList.toggle('on',b.getAttribute('data-l')===forced); });
  $('chsub').textContent=forced?('LANGUAGE · '+forced.toUpperCase()):('AUTO · '+(lastLang||'en').toUpperCase());
  setPlaceholder();
  if(vkbOn){ var want=(forced==='en'||(!forced&&lastLang==='en'))?'en':'el'; if(want!==vkLang){ vkLang=want; drawKeys(); } }
}
Array.prototype.forEach.call(box.querySelectorAll('.chl button'),function(b){ b.onclick=function(){ var l=b.getAttribute('data-l'); forced=(forced===l)?null:l; if(forced) lastLang=forced; refreshLang(); if(msgs.children.length<=1) startMsg(); }; });
function startMsg(){ msgs.innerHTML=''; var lang=curLang(),w=UI.welcome; addBot({text:lang==='en'?w.en:(lang==='gr'?g2glish(w.el):w.el),lang:lang}); }
function setOpen(v){ open=v; box.classList.toggle('on',v); fab.classList.toggle('hide',v); if(v){ if(!msgs.children.length){ lastLang=(navigator.language||'en').slice(0,2)==='el'?'el':'en'; startMsg(); } refreshLang(); setTimeout(scroll,50); if(!vkbOn&&!IOS&&!KIOSK) {} } }
fab.onclick=function(){ setOpen(true); if(KIOSK&&COARSE&&!vkbOn) setVkb(true); };
$('chx').onclick=function(){ setOpen(false); };
$('chsend').onclick=function(){ ask(inp.value); };
inp.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key==='Enter'){ e.preventDefault(); ask(inp.value); } });
inp.addEventListener('keyup',function(e){ e.stopPropagation(); });
$('chkb').onclick=function(){ setVkb(!vkbOn); };

/* on-screen keyboard (for kiosk touch screens that have no system keyboard) */
var ROWS={en:['1234567890','qwertyuiop','asdfghjkl','zxcvbnm,.?'],el:['1234567890',';ςερτυθιοπ','ασδφγηξκλ','ζχψωβνμ,.?']};
function setVkb(on){ vkbOn=on; box.classList.toggle('kb',on); if(on){ inp.setAttribute('inputmode','none'); var want=(forced==='en'||(!forced&&lastLang==='en'))?'en':'el'; vkLang=want; drawKeys(); } else inp.removeAttribute('inputmode'); setTimeout(scroll,50); }
function drawKeys(){
  var k=$('chkeys'); k.innerHTML=''; ROWS[vkLang].forEach(function(r){ var row=document.createElement('div'); row.className='kr'; r.split('').forEach(function(c){ var b=document.createElement('button'); b.textContent=c; b.onclick=function(){ inp.value+=c; }; row.appendChild(b); }); k.appendChild(row); });
  var last=document.createElement('div'); last.className='kr';
  function key(t,cls,fn){ var b=document.createElement('button'); b.textContent=t; b.className=cls||''; b.onclick=fn; last.appendChild(b); }
  key(vkLang==='en'?'EN → ΕΛ':'ΕΛ → EN','w',function(){ vkLang=vkLang==='en'?'el':'en'; drawKeys(); });
  key('space','sp',function(){ inp.value+=' '; });
  key('⌫','w',function(){ inp.value=inp.value.slice(0,-1); });
  key('↵','w go',function(){ ask(inp.value); });
  k.appendChild(last);
}

/* a new visitor starts with a clean conversation */
new MutationObserver(function(){ if($('intro').classList.contains('on')){ setOpen(false); msgs.innerHTML=''; CTX={type:null,ref:null}; forced=null; inp.value=''; } }).observe($('intro'),{attributes:true,attributeFilter:['class']});
/* staff: Ctrl+Shift+U downloads the questions that had no answer */
document.addEventListener('keydown',function(e){ if(e.ctrlKey&&e.shiftKey&&(e.key==='U'||e.key==='u')){ try{ var a=JSON.parse(localStorage.getItem('subsea_unanswered')||'[]'); var t=a.map(function(x){return x.t+'\t'+x.q;}).join('\n')||'(no unanswered questions yet)'; var u=URL.createObjectURL(new Blob([t],{type:'text/plain'})),l=document.createElement('a'); l.href=u; l.download='subsea_unanswered_questions.txt'; l.click(); }catch(err){} } });

/* ============================================================ start */
buildEntities();
(function(){
  var e=KB.filter(function(x){return x.id==='t-longest';})[0];
  if(e){ var arr=sortByLen(PROJ).slice(0,3);
    e.el=function(){ return 'Με βάση το υποθαλάσσιο μήκος στα στοιχεία της εφαρμογής, τα μεγαλύτερα έργα είναι: '+arr.map(function(x){return '**'+tt(x.p)+'** ('+x.F['SUBMARINE CABLE / KM']+' km)';}).join(', ')+'. Το μήκος κάθε έργου φαίνεται στον World map.'; };
    e.en=function(){ return 'By subsea length in the app data, the largest projects are: '+arr.map(function(x){return '**'+tt(x.p)+'** ('+x.F['SUBMARINE CABLE / KM']+' km)';}).join(', ')+'. Each project\'s length is shown on the World map.'; };
    e.chips=arr.map(function(x){return {q:tt(x.p),label:tt(x.p)};}); }
  indexAll();
})();
window.__SUBSEA_CHAT={lang:function(){return curLang();},dbg:function(q){ var qs=stems(q),qa=setOf(qs),qc=setOf(content(qs)); return {kind:matchKind(qa),fac:(matchFac(qa)||{}).i,st:qs,top:bestKB(qa,qc,4).map(function(x){return x.e.id+':'+x.s.toFixed(2);}),proj:matchProjects(qa).slice(0,3).map(function(x){return tt(x.e.p)+':'+x.m+'/'+x.n;}),reg:(matchRegion(qa)||{}).name}; },answer:answer,detect:detect,stems:stems,reindex:function(){ KB=window.KB; indexAll(); },proj:function(){return PROJ.length;}};
})();
