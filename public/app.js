{
const $=i=>document.getElementById(i),FL="abcdefgh",V={p:1,n:3,b:3,r:5,q:9,k:0},NM={k:"king",q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"};
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const wp=c=>100/(1+Math.exp(-.00368208*Math.max(-2000,Math.min(2000,c))));
const uci=m=>m.from+m.to+(m.promotion||""),obj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});
// Move ratings: colour, symbol, name
const R={brilliant:["#c43fd6","!!","Brilliant"],great:["#3d7bff","!","Critical"],best:["#12a08a","\u2713","Best"],excellent:["#4aa5a0","+","Excellent"],good:["#6d8794","=","Good"],book:["#a5774d","B","Book"],forced:["#6d8794","1","Only move"],inaccuracy:["#c79a1e","?!","Inaccuracy"],miss:["#e07a2f","\u00D7","Missed chance"],mistake:["#e8652b","?","Mistake"],blunder:["#e23b4e","??","Blunder"]};
const BADS=["inaccuracy","mistake","blunder","miss"];
const badge=k=>`<span class="bg" style="background:${R[k][0]}" aria-hidden="true">${R[k][1]}</span>`;

// Openings: every position on Lichess's list of named opening lines (openings.json, CC0), stored as hashes
let OP=null;const opReady=fetch("openings.json").then(r=>r.json()).then(j=>{OP=j}).catch(()=>{});
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const opAt=f=>OP?OP.pos[hash(f.split(" ").slice(0,3).join(" "))]:undefined;
// How many half-moves from the start stay on the list, and the last name reached by half-move n
const known=T=>{let n=0;if(!OP||!T.F[0].startsWith("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq"))return 0;while(n<T.M.length&&opAt(T.F[n+1])!==undefined)n++;return n};
const opening=(T,n)=>{for(let i=Math.min(n,known(T));i>0;i--){const k=opAt(T.F[i]);if(k>=0)return OP.names[k]}return""};

// Engine: each one is a worker that runs one search at a time
function Engine(){let W=null,chain=Promise.resolve(),line=()=>{},fail=()=>{},ready=null,K=1;
function start(file){return new Promise((ok,no)=>{const w=new Worker(file),t=setTimeout(()=>{w.terminate();no(Error("engine"))},90000),bad=()=>{clearTimeout(t);w.terminate();no(Error("engine"))};w.onerror=bad;w.onmessage=e=>{if(String(e.data)==="uciok"){clearTimeout(t);W=w;if(K===1)w.postMessage("setoption name UCI_AnalyseMode value true");w.onmessage=e=>line(String(e.data));w.onerror=()=>{w.terminate();W=ready=null;fail(Error("engine"))};w.postMessage("setoption name Contempt value 0");w.postMessage("setoption name Hash value 32");ok()}};w.postMessage("uci")})}
// engine19.js loads engine19.wasm from beside itself; the older plain JavaScript build is the fallback
function boot(){return ready||(ready=start("engine19.js").catch(()=>{K=.72;return start("stockfish.js")}))}
function search(fen,{depth=12,ms=0,nodes=0,pv=1,fresh,on,alive}={}){const run=async()=>{await boot();if(alive&&!alive())return null;return new Promise((ok,no)=>{fail=no;const L=[],w=fen.split(" ")[1]==="w"?1:-1;
line=l=>{const m=/ multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (.+)/.exec(l);if(m&&!/bound/.test(l)){const v=+m[3];L[m[1]-1]={cp:w*(m[2]==="cp"?Math.round(v*K):(v>0?10000-v:-10000-v)),mate:m[2]==="mate"?w*v:null,pv:m[4].trim().split(" ")};if(on&&+m[1]===1)on(L.filter(Boolean).slice())}
const b=/^bestmove (\S+)/.exec(l);if(b){line=()=>{};ok({best:b[1],lines:L.filter(Boolean)})}};
W.postMessage("setoption name MultiPV value "+pv);if(fresh)W.postMessage("ucinewgame");W.postMessage("position fen "+fen);W.postMessage(`go depth ${K===1?depth:Math.min(depth,12)}`+(ms?` movetime ${ms}`:"")+(nodes?` nodes ${nodes}`:""))})};
const p=chain.then(run,run);chain=p.catch(()=>{});return p}
return{search,stop:()=>W&&W.postMessage("stop"),quit:()=>W&&W.terminate()}}
// One engine follows the board. A small team shares the game analysis and is let go when idle
const main=Engine(),search=main.search;
let team=[],jobs=0,idle=0;
const crew=()=>{if(!team.length){const n=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1));team=Array.from({length:n},Engine)}return team};
const hire=()=>{clearTimeout(idle);jobs++;return crew()},rest=()=>{if(!--jobs)idle=setTimeout(()=>{team.forEach(e=>e.quit());team=[]},20000)};

// Sound: soft notes made in the browser, no audio files
let AC=null,out=null,pad=null;
const snd=()=>$("so").value;
function wake(){if(snd()==="0")return;try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2400;out=AC.createGain();out.gain.value=.5;out.connect(lp);lp.connect(AC.destination)}if(AC.state==="suspended")AC.resume();calm()}catch(e){}}
function note(f,at=0,len=.5,v=.3,type="sine"){const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.05)}
const tok=(f,at=0,v=.5)=>{note(f,at,.13,v,"triangle");note(f*2.76,at,.05,v*.22)};
const TUNE={move:()=>tok(196),capture:()=>{tok(165);tok(247,.06,.38)},castle:()=>{tok(196);tok(220,.11)},check:()=>{tok(196);note(587,.05,.7,.16);note(880,.12,.8,.09)},win:()=>[392,494,587,784].forEach((f,i)=>note(f,i*.13,1.1,.17)),brilliant:()=>[659,831,988,1319].forEach((f,i)=>note(f,i*.07,.9,.1)),great:()=>{note(523,.05,.6,.14);note(784,.13,.8,.12)},blunder:()=>{note(233,.05,.5,.18);note(185,.2,.8,.18)}};
function sound(k){if(!AC||snd()==="0"||!TUNE[k])return;try{TUNE[k]()}catch(e){}}
const kind=m=>/#/.test(m.san)?"win":/\+/.test(m.san)?"check":m.captured?"capture":/^O/.test(m.san)?"castle":"move";
function calm(){const want=AC&&snd()==="2";if(want&&!pad){const g=AC.createGain(),lp=AC.createBiquadFilter();lp.type="lowpass";lp.frequency.value=520;g.gain.value=0;g.gain.linearRampToValueAtTime(.09,AC.currentTime+4);const O=[[110,0],[164.8,3],[220,-4],[277.2,2]].map(([f,d],i)=>{const o=AC.createOscillator(),v=AC.createGain(),l=AC.createOscillator(),a=AC.createGain();o.frequency.value=f;o.detune.value=d;v.gain.value=.5;l.frequency.value=.05+i*.023;a.gain.value=.3;l.connect(a);a.connect(v.gain);o.connect(v);v.connect(lp);o.start();l.start();return[o,l]});lp.connect(g);g.connect(AC.destination);pad={g,O}}
else if(!want&&pad){const q=pad;pad=null;q.g.gain.cancelScheduledValues(AC.currentTime);q.g.gain.setTargetAtTime(0,AC.currentTime,.5);setTimeout(()=>q.O.flat().forEach(o=>o.stop()),2500)}}
// Voice: the browser's own speech, an American female voice where there is one
const TTS=window.speechSynthesis,FEM=/aria|jenny|ava\b|avamulti|emma|michelle|ana\b|zira|samantha|allison|susan|joanna|nicky|female|sonia|libby|maisie|hazel|natasha|clara|kate|serena|karen|moira|tessa|fiona|google us english/i,MALE=/guy|andrew|brian|christopher|eric|roger|steffan|david|mark\b|alex|fred|tom\b|aaron|arthur|daniel|ryan|george|william|liam|james|ravi|prabhat|rishi|(^|[^e])male/i;
let VO=null,spoken=Promise.resolve();
const rank=v=>{const n=v.name+" "+v.voiceURI,l=v.lang.replace("_","-");if(!/^en/i.test(l))return-1;return(FEM.test(n)?40:MALE.test(n)?0:10)+(/en-US/i.test(l)?20:/en-IN/i.test(l)?0:8)+(/natural|neural|enhanced|premium/i.test(n)?9:/google/i.test(n)?5:0)};
const pick=()=>{const L=TTS?TTS.getVoices().slice():[];VO=L.sort((a,b)=>rank(b)-rank(a))[0]||null;if(VO&&rank(VO)<0)VO=null};
if(TTS){pick();if(TTS.addEventListener)TTS.addEventListener("voiceschanged",pick)}else $("vo").hidden=true;
const PN={K:"king",Q:"queen",R:"rook",B:"bishop",N:"knight"};
const sayMove=(x,z,p,df,dr,cap,to,pr,ck)=>(p?PN[p]:"pawn")+(p&&(df||dr)?` from ${df||""}${dr||""}`:!p&&df?` on ${df}`:"")+(cap?" takes ":" to ")+to.toUpperCase()+(pr?", and becomes a "+PN[pr[1]]:"")+(ck==="#"?", checkmate":ck?", check":"");
const words=t=>t.replace(/\b\d+\.(\.\.)?\s*(?=O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8])/g,"").replace(/O-O-O([+#]?)/g,(_,c)=>"castles queenside"+(c==="#"?", checkmate":c?", check":"")).replace(/O-O([+#]?)/g,(_,c)=>"castles kingside"+(c==="#"?", checkmate":c?", check":"")).replace(/(?<![A-Za-z])(([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(=[QRBN])?([+#])?)(?![A-Za-z0-9])/g,sayMove);
const hush=()=>{if(TTS&&(TTS.speaking||TTS.pending))TTS.cancel();spoken=Promise.resolve()};
function speak(t,after){if(!TTS||$("vo").getAttribute("aria-pressed")!=="true"||!t)return;if(!after)hush();const u=new SpeechSynthesisUtterance(words(t));if(VO)u.voice=VO;u.lang=VO?VO.lang:"en-US";u.rate=1.02;spoken=new Promise(r=>{u.onend=u.onerror=()=>r();setTimeout(r,1200+t.length*95)});TTS.speak(u)}
// Reads the move just shown: its rating, and the reason when there is one
function aloud(T){const m=T.M[at-1],x=T.X[at-1],w=U&&U.why,end=last1(T);if(!m){hush();return}if(w&&at>w.from){speak(at===T.M.length?m.san+". "+w.text:m.san);return}const bad=x&&BADS.includes(x.k);speak(`${m.san}${x?` is ${NAMES[x.k]}`:""}. ${x&&(!bad||T.Y&&T.Y[at-1])?why(at-1):""}${end?" "+end:""}`)}
// The summary of a finished game, when its last move is on the board
const last1=T=>T===A&&T.done&&T.M.length&&at===T.M.length?gameSum(T):"";
const voice=on=>{$("vo").setAttribute("aria-pressed",on);$("vo").textContent=on?"Voice on":"Voice off";if(!on)hush()};voice(store("rl-vo")!==0);
$("vo").onclick=()=>{const on=$("vo").getAttribute("aria-pressed")!=="true";store("rl-vo",on?1:0);voice(on);if(on)speak("Voice on.")};
$("so").value=store("rl-so")||"1";$("so").onchange=()=>{store("rl-so",$("so").value);wake();if(AC)calm();sound("move")};
addEventListener("pointerdown",wake);addEventListener("keydown",wake);

// Board
let g=new Chess(),flip=false,sel=null,last=null,can=()=>false,onMove=()=>{},drag=null;
const SQN=[];for(const f of FL)for(let r=1;r<9;r++)SQN.push(f+r);
const SQ=[];for(let i=0;i<64;i++){const b=document.createElement("button");b.innerHTML='<svg aria-hidden="true"><use/></svg><small class="n"></small><small class="f"></small>';$("bd").append(b);SQ.push(b)}
// Material: what each side has more of. The numbers always show; the button colours the extra pieces on the board
let hot=store("rl-mat")===1;
const PCS=["q","r","b","n","p"],SGN=n=>n?(n>0?"+":"\u2212")+Math.abs(n):"0";
function material(){const N={w:{},b:{}},at0=[];for(const c of"wb")for(const t of PCS)N[c][t]=0;for(const q of SQN){const p=g.get(q);if(p){at0.push([q,p]);if(p.type!=="k")N[p.color][p.type]++}}
const more={w:{},b:{}};let d=0;for(const t of PCS){const n=N.w[t]-N.b[t];d+=n*V[t];if(n)more[n>0?"w":"b"][t]=Math.abs(n)}return{d,more,at0}}
// Which piece counts as the extra one: the one whose opposite number (same starting file) has gone
function extras(m){const T=cur(),from={};if(T)for(const z of T.M.slice(0,tryAt===null?at:tryAt)){const o=from[z.from]||z.from;delete from[z.from];from[z.to]=o;if(/[kq]/.test(z.flags)){const r=z.from[1],k=z.flags.includes("k");from[(k?"f":"d")+r]=(k?"h":"a")+r;delete from[(k?"h":"a")+r]}}
const twin=o=>o[0]+(9-o[1]),L=m.at0.map(([q,p])=>({q,p,o:from[q]||q})),out={w:[],b:[]};
for(const c of"wb")for(const t in m.more[c]){const foe=new Set(L.filter(x=>x.p.color!==c&&x.p.type===t).map(x=>x.o));out[c].push(...L.filter(x=>x.p.color===c&&x.p.type===t&&!foe.has(twin(x.o))).sort((a,b)=>a.o<b.o?-1:1).slice(0,m.more[c][t]).map(x=>x.q))}return out}
function weigh(){const on=!!A,m=on?material():null;for(const[j,c]of[["m1",flip?"w":"b"],["m2",flip?"b":"w"]]){const z=$(j);z.hidden=!on;if(!on)continue;const n=c==="w"?m.d:-m.d;
z.innerHTML=PCS.map(t=>`<i>${`<svg aria-hidden="true"><use href="#${t}"/></svg>`.repeat(m.more[c][t]||0)}</i>`).join("")+`<b class="${n>0?"up":n<0?"dn":""}">${SGN(n)}</b>`;z.setAttribute("aria-label",`Material ${n>0?"plus":n<0?"minus":""} ${Math.abs(n)}`)}
$("mt").setAttribute("aria-pressed",hot);const l=$("ml");l.hidden=!on||!hot;if(!on||!hot)return;const X=extras(m),me=isMe(A.b)&&!isMe(A.w)?"b":"w",foe=me==="w"?"b":"w";
SQ.forEach(b=>b.classList.add(...(X[me].includes(b.dataset.q)?["hu"]:X[foe].includes(b.dataset.q)?["ht"]:[])));
const own=c=>PCS.filter(t=>m.more[c][t]).map(t=>`${m.more[c][t]} ${NM[t]}${m.more[c][t]>1?"s":""}`),say=(c,k,w)=>own(c).length?[`<b class="${k}">${w}</b>: ${c==="w"?"White":"Black"} is ahead by ${join(own(c))}.`]:[];
l.innerHTML=[...say(me,"up","Green"),...say(foe,"dn","Pink")].join(" ")||"Both sides have the same pieces."}
function draw(){paintBoard();weigh()}
function paintBoard(){const tg=sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[],chk=g.in_check()?g.turn():null;
SQ.forEach((b,i)=>{const x=i%8,y=i>>3,f=flip?7-x:x,r=flip?y+1:8-y,q=FL[f]+r,p=g.get(q);b.dataset.q=q;
b.className=((f+r)%2?"l":"d")+(last&&(last.from===q||last.to===q)?" m":"")+(sel===q?" s":"")+(chk&&p&&p.type==="k"&&p.color===chk?" c":"")+(tg.includes(q)?" t":"");
const s=b.children[0];s.style.transform="";s.setAttribute("class",p?p.color:"");s.style.visibility=p?"":"hidden";s.firstChild.setAttribute("href","#"+(p?p.type:"p"));
b.children[1].textContent=x===0?r:"";b.children[2].textContent=y===7?FL[f]:"";b.setAttribute("aria-label",q+(p?` ${p.color==="w"?"white":"black"} ${NM[p.type]}`:""))})}
const xy=q=>{const f=FL.indexOf(q[0]),r=+q[1];return flip?[7-f,r-1]:[f,8-r]};
// list of {u,c,w}: width w is how much the move matters
function arrows(A){$("arr").innerHTML=A.map(({u,c,w})=>{const[a,b]=xy(u.slice(0,2)),[d,e]=xy(u.slice(2,4)),X=a*10+5,Y=b*10+5,Z=d*10+5,Q=e*10+5,n=Math.hypot(Z-X,Q-Y),ux=(Z-X)/n,uy=(Q-Y)/n,hd=1.6+w*1.5,ex=Z-ux*hd,ey=Q-uy*hd,q=.7+w*.95;
return `<g opacity="${(.62+w*.09).toFixed(2)}"><path d="M${X+ux*2.4} ${Y+uy*2.4}L${ex} ${ey}" stroke="${c}" stroke-width="${w.toFixed(2)}"/><path d="M${Z} ${Q}L${ex-uy*q} ${ey+ux*q}L${ex+uy*q} ${ey-ux*q}Z" fill="${c}"/></g>`}).join("")}
const arrow=(u,c="#3d9bff")=>arrows(u?[{u,c,w:2}]:[]);
function pin(q,k){$("pin").hidden=!k;if(!k)return;const[x,y]=xy(q);$("pin").style.cssText=`background:${R[k][0]};--c:${R[k][0]};left:${Math.min(98,(x+1)*12.5)}%;top:${Math.max(3,y*12.5)}%`;$("pin").textContent=R[k][1]}
const mine=q=>{const p=g.get(q);return !!p&&p.color===g.turn()};
function attempt(a,b){const M=g.moves({square:a,verbose:true}).filter(m=>m.to===b);if(!M.length)return false;sel=null;if(M.length>1){$("prom").hidden=false;$("prom").onclick=e=>{const p=e.target.dataset?.p;if(p){$("prom").hidden=true;onMove(M.find(m=>m.promotion===p))}};draw()}else onMove(M[0]);return true}
const drop=()=>{if(drag){drag.el.style.transform="";drag.b.style.zIndex="";drag=null}};
$("bd").addEventListener("pointerdown",e=>{const b=e.target.closest("[data-q]");if(!b||e.button>0)return;e.preventDefault();drop();if(!can())return;$("prom").hidden=true;const q=b.dataset.q;
if(mine(q)){const again=sel===q;sel=q;draw();drag={q,b,el:b.firstChild,x:e.clientX,y:e.clientY,id:e.pointerId,again};return}if(sel&&!attempt(sel,q)){sel=null;draw()}});
addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(!drag.mv&&Math.hypot(x,y)<5)return;drag.mv=true;drag.b.style.zIndex=5;drag.el.style.transform=`translate(${x}px,${y}px) scale(1.12)`});
addEventListener("pointerup",e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag,q=document.elementFromPoint(e.clientX,e.clientY)?.closest("#bd [data-q]")?.dataset.q;drop();if(d.mv){if(q&&q!==d.q)attempt(d.q,q)}else if(d.again){sel=null;draw()}});
addEventListener("pointercancel",drop);
$("bd").addEventListener("keydown",e=>{const q=e.target.dataset?.q;if(!q)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();if(can()&&!(sel&&sel!==q&&attempt(sel,q))){sel=mine(q)&&sel!==q?q:null;draw()}}
const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];if(d){e.preventDefault();e.stopPropagation();SQ[SQ.indexOf(e.target)+d]?.focus()}});

// Review
let A=null,U=null,at=0,tryAt=null,live=0,busy=false;
const cur=()=>U||A; // U is your own line, branching off the game A
let MY=[],run=0;
const AN="rl-d15n"; // saved analyses: a new name whenever the search changes
const FULL=t=>{t=t.trim();if(t.startsWith("{")||t.startsWith("[{")){const j=JSON.parse(t),a=(j.games||j).filter(x=>x.pgn&&(!x.rules||x.rules==="chess")).sort((a,b)=>b.end_time-a.end_time);return a.map(x=>x.pgn)}return t.split(/\r?\n(?=\[Event )/).filter(x=>/\d\.\s*\S/.test(x))};
function add(P,sort){const N=P.map(p=>{const T=parse({p});return T&&{w:T.w,b:T.b,we:T.we,be:T.be,r:T.r,d:T.d,t:(/\[EndTime "([^"]+)/.exec(p)||[,""])[1].split(" ")[0].padStart(8,"0"),m:T.S.join(" ")}}).filter(Boolean);if(!N.length)return 0;if(sort)N.sort((a,b)=>(b.d+b.t).localeCompare(a.d+a.t));MY=N.slice(0,5);store("rl-my",MY);games();return MY.length}
function games(){const C=store(AN)||{},mk=x=>{const b=document.createElement("button"),t=document.createElement("span"),z=document.createElement("small"),me=isMe(x.w)?"w":isMe(x.b)?"b":"",won=x.r==="1/2-1/2"?"Draw":me&&(x.r==="1-0")===(me==="w")?"Won":me?"Lost":x.r;
t.textContent=me?`${won} against ${me==="w"?x.b:x.w}`:`${x.w} v ${x.b}, ${x.r}`;let i=x.d+(me?", "+(me==="w"?"White":"Black"):"");if(C[x.m]){const T=parse(x);if(T){T.E=C[x.m];T.M.forEach((_,k)=>rate(T,k));const c=me||"w",n=T.X.filter((q,k)=>T.M[k].color===c&&q.k==="blunder").length;i+=`. Accuracy ${acc(c,T)}%, ${n} ${n===1?"blunder":"blunders"}`}}z.textContent=i;b.append(t,z);b.onclick=()=>analyse(x);return b};
$("gl").replaceChildren(...MY.map(mk));$("all").hidden=!MY.length;$("sm").hidden=!Object.keys(C).length;$("all").textContent=run?"Stop":"Analyse all "+MY.length}
$("all").onclick=async()=>{if(run){run=0;games();$("ist").textContent="Stopped.";return}const j=run=Date.now();games();try{for(let i=0;i<MY.length;i++){const T=parse(MY[i]),n=T.F.length;if(!await evaluate(T,k=>{if(run===j)$("ist").textContent=`Analysing game ${i+1} of ${MY.length}, ${Math.round(100*k/n)}%`},()=>run===j))return;games()}$("ist").textContent="All done. Open a game to see its moves.";tellAll()}catch(e){$("ist").textContent="The engine stopped. Reload the page to try again."}if(run===j)run=0;games()};
// Import from Chess.com's public data API, straight from the visitor's browser
const API="https://api.chess.com/pub/player/",who=()=>$("un").value.trim().toLowerCase(),say=t=>{$("ist").textContent=t};
const getJSON=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status===404?"missing":r.status===429?"busy":"failed");return r.json()};
async function latest(u){const base=API+encodeURIComponent(u)+"/games/",A=(await getJSON(base+"archives")).archives||[];let all=[];
for(const a of A.slice(-12).reverse()){const m=/\/(\d{4}\/\d{2})$/.exec(a);if(!m)continue;all=all.concat(((await getJSON(base+m[1])).games||[]).filter(x=>x.pgn&&x.rules==="chess"));if(all.length>=5)break}
return all.sort((a,b)=>b.end_time-a.end_time).slice(0,5).map(x=>x.pgn)}
$("imp").onclick=async()=>{const u=who();if(!u){say("Enter your Chess.com username first.");$("un").focus();return}store("rl-un",$("un").value.trim());man();say("Getting your latest games.");$("imp").disabled=true;
try{const n=add(await latest(u));say(n?`Imported the latest ${n===1?"game":n+" games"}. Tap one to review it.`:"No standard chess games found for that username in the last 12 months played.")}
catch(e){if(e.message==="missing")say("Chess.com has no player with that username. Check the spelling.");else if(e.message==="busy")say("Chess.com is busy. Wait a minute and try again.");else{say("Automatic import did not work. Use the steps below instead.");$("alt").open=true}}$("imp").disabled=false};
function man(){const d=new Date();$("man").href=who()?`${API}${encodeURIComponent(who())}/games/${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}`:"#"}
$("man").onclick=e=>{if(!who()){e.preventDefault();say("Enter your Chess.com username first.");$("un").focus()}};
$("un").value=store("rl-un")||"";$("un").oninput=man;$("un").onkeydown=e=>{if(e.key==="Enter")$("imp").click()};man();
$("fl").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("pg").value="";read(await f.text());e.target.value=""};
function read(t){const q=t.trim();if(/^([1-8pnbrqkPNBRQK]+\/){7}\S+ [wb] /.test(q)){const c=new Chess();if(c.load(q)){$("pg").value="";open(blank(c.fen()));return}}try{const P=FULL(t);if(P.length>1||/^\s*[{\[]\s*["{]/.test(t)&&P.length){const n=add(P,!t.trim().startsWith("{"));if(!n)throw 0;$("er").textContent=`Imported the latest ${n} games.`;$("pg").value=""}else analyse({p:t})}catch(e){$("er").textContent="That could not be read. Copy everything on the page and try again."}}
const old=store("rl-my");if(old&&old.length)MY=old.slice(0,5);say(MY.length?"Your latest games are below. Tap one to review it.":"Enter a username to bring in the latest five games.");
// Exchange value of capturing on one square, and whether a move really gives up a piece
function swap(h,sq){let b=0,c=null;for(const m of h.moves({verbose:true}))if(m.captured&&m.to===sq&&(!c||V[m.piece]<V[c.piece]))c=m;if(c){h.move(c);b=Math.max(0,V[c.captured]-swap(h,sq));h.undo()}return b}
// Is a move a real sacrifice? Either the piece that moved can itself be taken for a profit, or the move leaves another
// piece to be taken: more than was hanging before it, and still a profit once every capture by both sides is played out
const prize=m=>(m.captured?V[m.captured]:0)+(m.promotion?V[m.promotion]-1:0);
function playOut(h,d,lo=0,hi=99){let best=0;if(!d||hi<=0)return 0;for(const m of h.moves({verbose:true}).filter(m=>m.captured||m.promotion==="q").sort((x,y)=>prize(y)-prize(x)||V[x.piece]-V[y.piece])){h.move(m);const v=prize(m)-playOut(h,d-1,prize(m)-hi,prize(m)-Math.max(lo,best));h.undo();if(v>best)best=v;if(best>=hi)break}return best}
function loose(h){let x=0;for(const m of h.moves({verbose:true}))if(m.captured&&V[m.captured]>=3){h.move(m);const n=V[m.captured]-swap(h,m.to),r=n<=x?0:prize(m)-playOut(h,4);h.undo();x=Math.max(x,Math.min(n,r))}return x}
function gives(before,m,after){const h=new Chess(after),got=prize(m);if(h.game_over())return false;
for(const z of h.moves({verbose:true}))if(z.captured&&z.to===m.to&&V[z.captured]>=3){h.move(z);const n=V[z.captured]-swap(h,z.to);h.undo();if(n-got>=1)return true}
const now=loose(h);if(now-got<1)return false;if(new Chess(before).in_check())return true;const p=before.split(" ");p[1]=p[1]==="w"?"b":"w";p[3]="-";return loose(new Chess(p.join(" ")))<now}
// The same question for strong players (STRONG and up), tuned on brilliant moves that Chess.com gave top players. It finds more
// of theirs, but praises too much in beginner and club games, so everyone else, and anyone with no rating, keeps gives()
const STRONG=2000;
// Best material the side to move can win by captures anywhere, up to d half-moves; stops early once hi is reached
function winnings(h,d,hi=99){let b=0;if(!d||hi<=0)return 0;for(const m of h.moves({verbose:true}).filter(m=>m.captured).sort((x,y)=>V[y.captured]-V[x.captured]||V[x.piece]-V[y.piece])){const g=V[m.captured];if(g<=b)break;h.move(m);const v=g-winnings(h,d-1,g-b);h.undo();if(v>b)b=v;if(b>=hi)break}return b}
// Pieces the side to move can take for a profit of 2 or more on that square, and for more than got, what the move before won
const offers=(h,got=0)=>h.moves({verbose:true}).filter(m=>m.captured&&V[m.captured]>=3).filter(m=>{h.move(m);const n=V[m.captured]-swap(h,m.to);h.undo();return n>=2&&n>got});
// o: hit = the engine's first choice, loss and q = winning chances lost and left, n = legal moves, bm and am = moves to mate before and after (0 = none), won = checkmate
function strongBrilliant(before,m,after,o){if(o.won||m.piece==="k"||o.n<2||o.q<45||!(o.hit||o.loss<8)||(o.bm>0&&!(o.am>0&&o.am<=o.bm)))return false;
const h=new Chess(after);if(h.game_over())return false;const L=offers(h,prize(m));if(!L.length)return false;
const keeps=(c,min)=>{h.move(c);const v=V[c.captured]-winnings(h,4,V[c.captured]-min+1);h.undo();return v>=min};
// The piece that moved can be taken, and taking it doesn't simply lose material back
if(L.some(c=>c.to===m.to&&keeps(c,0)))return true;
// Or another piece is left to be taken at a real profit, by the best move, when some other move would have kept everything
if(!o.hit||!L.some(c=>c.to!==m.to&&keeps(c,2)))return false;
const b=new Chess(before);return b.moves({verbose:true}).some(z=>{b.move(z);const ok=b.in_checkmate()||!offers(b).length;b.undo();return ok})}
// Move ratings, tuned to sit close to Chess.com's Game Review. They use both players' ratings where the game gives them (0 = unknown, treated as 1300)
const RATE={"base":0.6,"per":1800,"cap":2000,"briLoss":1,"briAfter":50,"briOther":500,"briRecap":0,"greatNoCapture":1,"greatMaxTake":0,"greatGap":10,"greatOther":80,"greatAfter":40,"mateSlow":1,"mateMiss":3,"tie":0.4,"missSlip":10,"missLoss":10,"missBefore":0,"missAfter":20,"excellent":3,"good":5,"inaccuracy":10,"blunder":25,"blunderLow":20,"blunderMaterial":3,"mateWithin":10,"mateFarBehind":20};
// Winning chance for a player of this rating: the same slip costs a stronger player more
const ratedChance=r=>{const k=.00368208*Math.max(.6,Math.min(2.4,RATE.base+(r||1300)/RATE.per));return c=>100/(1+Math.exp(-k*Math.max(-RATE.cap,Math.min(RATE.cap,c))))};
const rateMaterial=(fen,c)=>{let s=0;for(const x of fen.split(" ")[0]){const p=x.toLowerCase();if(V[p])s+=(x===p?-1:1)*V[p]}return c==="w"?s:-s};
const rateLineEnd=(fen,pv)=>{const h=new Chess(fen);for(const u of(pv||[]).slice(0,5))if(!h.move(obj(u)))break;return h.fen()};
function rate(A,i){const m=A.M[i],a=A.E[i],b=A.E[i+1],s=m.color==="w"?1:-1;if(!a||!b)return;
const w=ratedChance(m.color==="w"?A.we:A.be),p=w(s*a.cp),q=w(s*b.cp),t=a.two===null?null:w(s*a.two),hit=uci(m)===a.best,loss=hit?0:Math.max(0,p-q),set=k=>{A.X[i]={k,loss}};
const bm=a.mate==null?0:s*a.mate,am=b.mate==null?0:s*b.mate,won=b.end==="Checkmate",prev=A.M[i-1],recap=!!(prev&&prev.captured&&prev.to===m.to),took=m.captured?V[m.captured]:0;
if(i<known(A)&&loss<12)return set("book");
if(a.n===1)return set("forced");
if((m.color==="w"?A.we:A.be)>=STRONG?strongBrilliant(A.F[i],m,A.F[i+1],{hit,loss,q,n:a.n,bm,am,won}):!won&&(RATE.briRecap||!recap)&&(hit||loss<RATE.briLoss)&&q>=RATE.briAfter&&(t===null||(hit?s*a.two:s*a.cp)<RATE.briOther)&&!(bm>0&&!(am>0&&am<=bm))&&m.piece!=="k"&&gives(A.F[i],m,A.F[i+1]))return set("brilliant");
if(hit)return set(!won&&t!==null&&!recap&&(!RATE.greatNoCapture||took<=RATE.greatMaxTake)&&p-t>=RATE.greatGap&&t<RATE.greatOther&&q>=RATE.greatAfter?"great":"best");
if(won)return set("best");
if(bm>0){if(am>0){const slower=am-(bm-1);return set(slower<=0?"best":slower<=RATE.mateSlow?"excellent":"good")}if(bm<=RATE.mateMiss)return set("miss")}
if(bm<0&&am<0)return set(am>bm?"excellent":"best");
// Newly lets the other side force checkmate within mateWithin moves: a blunder, or a mistake when already mateFarBehind or more points behind
if(am<0&&-am<=RATE.mateWithin)return set(-s*a.cp/100<RATE.mateFarBehind?"blunder":"mistake");
if(loss<RATE.tie)return set("best");
const slip=A.X[i-1]?A.X[i-1].loss:0;
if(slip>=RATE.missSlip&&loss>=RATE.missLoss&&p>=RATE.missBefore&&q>=RATE.missAfter)return set("miss");
if(loss<RATE.excellent)return set("excellent");if(loss<RATE.good)return set("good");if(loss<RATE.inaccuracy)return set("inaccuracy");
const drop=rateMaterial(rateLineEnd(A.F[i+1],b.pv),m.color)-rateMaterial(rateLineEnd(A.F[i],a.pv),m.color);
set(loss>=RATE.blunder||(loss>=RATE.blunderLow&&(drop<=-RATE.blunderMaterial||(am<0&&!(bm<0))))?"blunder":"mistake")}
const sanLine=(fen,L,n=5)=>{const h=new Chess(fen),o=[];for(const u of(L||[]).slice(0,n)){const m=h.move(obj(u));if(!m)break;o.push(m.san)}return o};
const score=e=>e.end?e.end:e.mate!==null?"Mate in "+Math.abs(e.mate)+" for "+(e.mate>0?"White":"Black"):Math.abs(e.cp)<30?"About equal":(e.cp>0?"White":"Black")+" is better by "+(Math.abs(e.cp)/100).toFixed(1);
function parse(o){const h=new Chess(),ok=o.m?o.m.split(" ").every(s=>h.move(s,{sloppy:true})):h.load_pgn(o.p.trim(),{sloppy:true});if(!ok||!h.history().length)return null;
const H=h.header(),M=h.history({verbose:true}),x=new Chess(H.SetUp==="1"&&H.FEN?H.FEN:undefined),F=[x.fen()];for(const m of M){x.move(m);F.push(x.fen())}
return{M,S:M.map(m=>m.san),F,E:[],X:[],w:o.w||H.White||"White",b:o.b||H.Black||"Black",we:+(o.we||H.WhiteElo)||0,be:+(o.be||H.BlackElo)||0,r:o.r||H.Result||"*",d:o.d||(H.Date||"").replace(/\./g,"-"),done:false}}
const kid=T=>T.S.join(" ");
async function evaluate(T,step,alive){await opReady;const C=store(AN)||{},id=kid(T);if(C[id]){T.E=C[id];T.M.forEach((_,i)=>rate(T,i));T.done=true;return true}
// Fixed depth, a node limit for rare runaway searches and a clean start: a game always gets the same ratings
const done=[];let nx=0,dn=0;const one=async(e,i)=>{const f=T.F[i],c=new Chess(f),n=c.moves().length;if(c.game_over()&&(!n||c.in_draw()))return{cp:c.in_checkmate()?(c.turn()==="w"?-10000:10000):0,mate:null,two:null,n,best:null,pv:[],end:c.in_checkmate()?"Checkmate":"Draw"};
const r=await e.search(f,{depth:15,nodes:1e6,pv:2,fresh:true,alive});if(!r)return null;const l=r.lines[0]||{cp:0,mate:null,pv:[]};return{cp:l.cp,mate:l.mate,two:r.lines[1]?r.lines[1].cp:null,n,best:l.pv[0]||r.best,pv:l.pv.slice(0,12)}};
try{await Promise.all(hire().map(async e=>{while(nx<T.F.length&&alive()){const i=nx++;done[i]=await one(e,i);while(alive()&&done[dn]){T.E[dn]=done[dn];if(dn)rate(T,dn-1);step(dn);dn++}}}))}finally{rest()}if(!alive()||dn<T.F.length)return false;
T.done=true;const D=store(AN)||{},I=store(AN+"-who")||{};D[id]=T.E;I[id]=[T.w,T.b,T.r,T.d,T.we,T.be];const k=Object.keys(D);while(k.length>60){const z=k.shift();delete D[z];delete I[z]}store(AN,D);store(AN+"-who",I);return true}
const isMe=n=>n.toLowerCase()===($("un").value||"").trim().toLowerCase();
async function analyse(o){const T=parse(o);if(!T){$("er").textContent="That game could not be read. Copy the whole PGN and try again.";return}$("er").textContent="";open(T);
try{if(!await evaluate(T,i=>{if(A!==T)return;$("pb").value=i+1;list();graph();if(!U&&tryAt===null&&(at===i||at===i-1))tell()},()=>A===T)||A!==T)return;$("pr").hidden=true;list();summary();names();graph();if(!U&&tryAt===null){tell();const z=last1(T);if(z)speak(z);look()}}catch(e){if(A===T)$("say").textContent="The engine could not start. Reload the page to try again."}}
function open(T){A=T;U=null;flip=isMe(T.b);at=0;tryAt=null;$("load").hidden=true;$("rep").hidden=false;$("eval").hidden=false;$("pr").hidden=!T.M.length;$("pb").max=T.F.length;$("pb").value=0;$("sum").innerHTML="";$("game").hidden=!T.M.length;list();names();go(0)}
$("free").onclick=()=>{open(blank(new Chess().fen()))};
const blank=f=>({M:[],S:[],F:[f],E:[],X:[],w:"White",b:"Black",done:false});
const whose=(T,c)=>isMe(c==="w"?T.w:T.b)?"You":c==="w"?"White":"Black";
const reason=(T,i,best,reply)=>Explain.why({f0:T.F[i],f1:T.F[i+1],m:T.M[i],e0:T.E[i],e1:T.E[i+1],best:best||T.E[i].pv,reply:reply||T.E[i+1].pv,who:whose(T,T.M[i].color)});
// The first text comes from the quick analysis and names a reason only for a checkmate. A longer search then finds the rest
const quick=(T,i)=>{const r=reason(T,i);if(/mate/.test(r.kind))return r.text;const b=sanLine(T.F[i],T.E[i].pv,1)[0];return b?`Best was ${b}.`:""};
async function settleWhy(T,i,ok){T.Y=T.Y||[];if(T.Y[i])return T.Y[i];if(!T.E[i]||!T.E[i+1])return null;const C=hire(),go=(e,f)=>e.search(f,{depth:17,nodes:15e5,fresh:true,alive:ok});let a,b;try{[a,b]=await Promise.all([go(C[0],T.F[i+1]),go(C[1]||C[0],T.F[i])])}finally{rest()}if(!a||!b)return null;
const pv=(r,e)=>r.lines[0]&&r.lines[0].pv.length>=e.pv.length?r.lines[0].pv:e.pv;return T.Y[i]=reason(T,i,pv(b,T.E[i]),pv(a,T.E[i+1]))}
function why(i){const T=cur(),m=T.M[i],b=T.E[i],k=T.X[i].k,L=sanLine(T.F[i],b.pv,1);let t="";
if(BADS.includes(k))t=T.Y&&T.Y[i]?T.Y[i].text:quick(T,i);else if(k==="brilliant"){const r=sanLine(T.F[i+1],T.E[i+1].pv);t="It gives up material, and it works. "+(r.length?"Main line: "+r.join(" "):"")}else if(k==="great")t="The only move that keeps this result. Everything else is clearly worse.";else if(k==="book")t=opening(T,i+1)||"A known opening move.";else if(k==="forced")t="The only legal move.";else if(L.length&&k!=="best"&&uci(m)!==b.best)t=`The engine slightly prefers ${L[0]}.`;
if(k!=="book"&&i===known(T)&&i>0&&!U)t+=(t?" ":"")+"First move outside the known openings.";return t}
// Spoken and written summaries, built only from finished analyses
const plural=(n,w)=>`${n||"no"} ${w}${n===1?"":"s"}`,join=a=>a.length>1?a.slice(0,-1).join(", ")+" and "+a.at(-1):a[0];
const side=T=>isMe(T.w)?"w":isMe(T.b)?"b":"",ended=(T,c)=>T.r==="1/2-1/2"?"drew":T.r==="1-0"||T.r==="0-1"?((T.r==="1-0")===(c==="w")?"won":"lost"):"";
const chance=(T,i,c)=>{const v=wp(T.E[i].cp);return c==="w"?v:100-v};
const count=(T,c,k)=>T.X.filter((x,i)=>x&&x.k===k&&T.M[i].color===c).length;
function gameSum(T){const me=side(T),r=ended(T,me||"w"),N=T.M.length,o=[],col=c=>c==="w"?"White":"Black";
if(r)o.push(me?`You ${r} this game with ${col(me)}.`:r==="drew"?"The game was a draw.":`${r==="won"?"White":"Black"} won.`);
o.push(me?`Your accuracy was ${acc(me,T)}%, and your opponent's was ${acc(me==="w"?"b":"w",T)}%.`:`Accuracy was ${acc("w",T)}% for White and ${acc("b",T)}% for Black.`);
if(me){const c=[["blunder","blunder"],["mistake","mistake"],["miss","missed chance"]].map(([k,w])=>[count(T,me,k),w]).filter(x=>x[0]);o.push(c.length?`You made ${join(c.map(x=>plural(...x))).replace(/^(\d+ missed chances?)$/,"no mistakes, with $1")}.`:"You made no mistakes or blunders.")}
if(r&&r!=="drew"){const W=T.r==="1-0"?"w":"b",L=W==="w"?"b":"w";if(chance(T,N,W)<=35)o.push(`${me===L?"You were":me?"Your opponent was":col(L)+" was"} still ahead on the board at the end.`);
else{let t=N;while(t>0&&chance(T,t-1,W)>=62)t--;const x=t&&T.X[t-1];if(x&&T.M[t-1].color===L&&x.loss>=10&&BADS.includes(x.k)&&chance(T,N,W)>=62)o.push(`The game turned on ${num(t-1,T.M[t-1])}, ${NAMES[x.k]}${me===W?" by your opponent":""}.`)}}
return o.join(" ")}
// Opening: the first ten moves. Endgame: six or fewer pieces left, not counting kings and pawns
const phase=(T,i)=>(T.F[i].split(" ")[0].match(/[qrbn]/gi)||[]).length<=6?"endgame":i<20?"opening":"middlegame";
async function allSum(){await opReady;const D=store(AN)||{},I=store(AN+"-who")||{},G=[];
for(const id of Object.keys(D)){const[w,b,r,d,we,be]=I[id]||[];if(!w||!isMe(w)&&!isMe(b))continue;const T=parse({m:id,w,b,r,d,we,be});if(!T)continue;T.E=D[id];T.M.forEach((_,i)=>rate(T,i));G.push(T);await new Promise(z=>setTimeout(z))}
const n=G.length;if(!n)return"No analysed games of yours yet. Enter your username, import your games and tap Analyse all.";
const P={opening:[0,0,0],middlegame:[0,0,0],endgame:[0,0,0]},R={won:0,lost:0,drew:0},Q={w:[],b:[]};let up=0,upWon=0,end=0,endWon=0,miss=0;
for(const T of G){const c=side(T),r=ended(T,c);if(r)R[r]++;Q[c].push(acc(c,T));let run=0,best=0,e=-1;
T.X.forEach((x,i)=>{if(!x||T.M[i].color!==c)return;const p=P[phase(T,i)];p[0]++;if(x.k==="blunder")p[1]++;if(x.k==="blunder"||x.k==="mistake")p[2]++;if(x.k==="miss")miss++});
T.E.forEach((_,i)=>{run=chance(T,i,c)>=80?run+1:0;best=Math.max(best,run);if(e<0&&phase(T,i)==="endgame")e=i});
if(r&&best>=4){up++;if(r==="won")upWon++}if(r&&e>=0&&chance(T,e,c)>=75){end++;if(r==="won")endWon++}}
const avg=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length),o=[`${n===1?"One analysed game":n+" analysed games"}: ${join(["won","lost","drew"].filter(k=>R[k]).map(k=>`${k} ${R[k]}`))||"no results"}. Your average accuracy is ${avg([...Q.w,...Q.b])}%.`];
if(n<3){o.push("That is too few to show a pattern. Analyse at least three.");return o.join(" ")}
const B=P.opening[1]+P.middlegame[1]+P.endgame[1],j=B>=5?1:2,word=j===1?"blunder":"mistake",many=j===1?"blunders":"mistakes and blunders",tot=P.opening[j]+P.middlegame[j]+P.endgame[j],K=Object.keys(P).filter(k=>P[k][0]>=15).sort((a,b)=>P[b][j]/P[b][0]-P[a][j]/P[a][0]),rate1=k=>P[k][j]/P[k][0];
if(tot>=5&&K.length>1){const k=K[0];o.push(P[k][j]>=3&&rate1(k)>=1.25*rate1(K[1])?`You ${j===1?"blunder":"go wrong"} most often in the ${k}: ${P[k][j]} of your ${tot} ${many} came there, about one every ${Math.round(1/rate1(k))} moves.`:`Your ${many} are spread through the game, with no one phase clearly worst.`)}else if(tot<5)o.push(`You made only ${tot} ${tot===1?word:many} in all of them.`);
if(end>=2&&endWon<end)o.push(`You reached the endgame ahead in ${end} games and won ${endWon||"none"} of them.`);else if(up>=2)o.push(upWon<up?`You were clearly winning in ${up} games and won ${upWon||"none"} of them.`:`You were clearly winning in ${up} games and won them all.`);
if(miss>=n)o.push(`You also missed ${miss} good chances.`);
if(Q.w.length>2&&Q.b.length>2&&Math.abs(avg(Q.w)-avg(Q.b))>=5){const a=avg(Q.w),b=avg(Q.b);o.push(`You play more accurately with ${a>b?"White":"Black"}, ${Math.max(a,b)}% against ${Math.min(a,b)}%.`)}
return o.join(" ")}
async function tellAll(){$("sm").disabled=true;try{const t=await allSum();if(A)return;$("sg").hidden=false;$("sg").textContent=t;speak(t)}finally{$("sm").disabled=false}}
$("sm").onclick=tellAll;
// Plays the moves that show why a move was bad, one at a time. Any other step stops it
let film=0,auto=false;
async function showWhy(){const T=cur(),i=at-1,m=T.M[i],id=(quiet(),live),ok=()=>id===live&&cur()===T&&at===i+1;$("wy").disabled=true;$("wy").textContent="Looking";
try{const R=await settleWhy(T,i,ok);if(!R||!ok()||!R.line.length)return;const from=i+R.from;
const F=T.F.slice(0,from+1),h=new Chess(F[from]);for(const z of R.line){h.move(z);F.push(h.fen())}
U={base:U?Math.min(U.base,from):from,M:[...T.M.slice(0,from),...R.line],F,E:T.E.slice(0,from+1),X:T.X.slice(0,from),w:A.w,b:A.b,why:{i,from,by:m.color,head:`Why ${num(i,m)} is ${NAMES[T.X[i].k]}`,text:R.text,miss:R.from===0}};U.S=U.M.map(z=>z.san);
const run=++film,next=()=>{if(run!==film||!U||!U.why)return;auto=true;go(at+1,false);auto=false;if(at<U.M.length)Promise.all([new Promise(r=>setTimeout(r,1400)),spoken]).then(next)};
if(R.from===0){at=from;g=new Chess(F[from]);last=T.M[from-1]||null;sel=null;draw();pin("",null)}next()}finally{$("wy").disabled=false;$("wy").textContent="Show why"}}
$("wy").onclick=showWhy;
const NAMES={brilliant:"brilliant",great:"a critical move",best:"the best move",excellent:"excellent",good:"good",book:"a book move",forced:"the only move",inaccuracy:"an inaccuracy",miss:"a missed chance",mistake:"a mistake",blunder:"a blunder"};
function go(i,quiet=true){if(!auto)film++;let T=cur();i=Math.max(0,Math.min(T.M.length,i));if(U&&i<=U.base){U=null;T=A}const fwd=i===at+1;at=i;tryAt=null;g=new Chess(T.F[at]);last=T.M[at-1]||null;sel=null;draw();$("rep").classList.remove("quiz");
if(!quiet&&last){const x=T.X[at-1];sound(kind(last));if(fwd&&x&&["brilliant","great","blunder"].includes(x.k))setTimeout(()=>sound(x.k),130)}
tell();mark();graph();const w=U&&U.why;if(!quiet)aloud(T);else hush();$("rep").classList.toggle("why",!!w&&at<U.M.length);if(w&&at<U.M.length){live++;if(busy)main.stop();arrows(last?[{u:uci(last),c:last.color===w.by?(w.miss?"#3ddc97":"#8fb3bd"):w.miss?"#8fb3bd":"#ff6b6b",w:2}]:[])}else look()}
const num=(i,m)=>`${Math.floor(i/2)+1}${m.color==="w"?".":"..."} ${m.san}`;
function bar(e){$("eval").className=flip?"flip":"";if(!e)return;$("eval").style.setProperty("--e",wp(e.cp)+"%");$("ev").textContent=e.end?(e.cp?"#":"\u00BD"):short(e)}
const short=e=>e.mate!==null?"M"+Math.abs(e.mate):(e.cp>0?"+":"")+(e.cp/100).toFixed(1);
// Rating and explanation for the move just shown
function tell(){const T=cur(),m=T.M[at-1],x=T.X[at-1],e=T.E[at],bad=!!x&&BADS.includes(x.k);bar(e);pin(m?m.to:"",x?x.k:null);$("ry").hidden=!bad||!!U;$("sb").hidden=!bad;
const s=$("say"),d=document.createElement("div"),b=document.createElement("b"),p=document.createElement("p"),q=document.createElement("p");s.replaceChildren();s.style.setProperty("--c",x?R[x.k][0]:"transparent");if(x)s.insertAdjacentHTML("afterbegin",badge(x.k));q.className="dim";
const w=U&&U.why&&at>U.why.from?U.why:null;$("wy").hidden=!bad||!!w;
b.textContent=w?w.head:m?(x?`${num(at-1,m)} is ${NAMES[x.k]}`:num(at-1,m)):T.M.length?"Start of the game":"Free analysis";
if(w){const n=at-w.from,N=U.M.length-w.from,y=isMe(m.color==="w"?A.w:A.b);p.textContent=at===U.M.length?w.text:`${n} of ${N}: ${num(at-1,m)}${m.captured?` takes ${m.captured==="q"?"the queen":"a "+NM[m.captured]}`:""}${/\+/.test(m.san)?(m.captured?" with check":" is check"):""}${/#/.test(m.san)?" is checkmate":""}.`;d.append(b,p);s.append(d);line2();return}
p.textContent=x?why(at-1):m?"Checking this move.":T.M.length?"Step through the game, or move any piece to try your own idea.":"Move the pieces for both sides. The engine follows along.";q.textContent=e?score(e):"";d.append(b,p,q);const z=last1(T);if(z){const e=document.createElement("p");e.className="gs";e.textContent=z;d.append(e)}s.append(d);line2()}
function theory(){const p=$("opn"),n=A?known(A):0;p.hidden=!n;if(!n)return;const m=A.M[n],o=opening(A,n);p.textContent=(o?o+". ":"")+(m?`${whose(A,m.color)} left known openings at `:"Every move is a known opening move.");if(m){const b=document.createElement("button");b.textContent=num(n,m);b.onclick=()=>{U=null;go(n+1,false)};p.append(b)}}
function names(){theory();$("n1").textContent=flip?A.w:A.b;$("n2").textContent=flip?A.b:A.w;$("c1").hidden=$("c2").hidden=!A.done||!A.M.length;if(A.done)for(const[j,c]of[["c1",flip?"w":"b"],["c2",flip?"b":"w"]]){$(j).className="";$(j).textContent=acc(c)+"%"}}
function mark(){const n=U?U.base:at;for(const z of $("mv").querySelectorAll("button")){const on=+z.dataset.i===n;z.className=on?"on":"";if(on){const M=$("mv");if(z.offsetTop-M.offsetTop<M.scrollTop||z.offsetTop-M.offsetTop>M.scrollTop+115)M.scrollTop=z.offsetTop-M.offsetTop-55}}}
function line2(){const v=$("var");v.hidden=!U;if(!U)return;v.firstElementChild.textContent=U.why?(U.why.miss?"What was possible":"What happens next"):"Your line";$("vl").replaceChildren(...U.M.slice(U.base).map((m,k)=>{const i=U.base+k,b=document.createElement("button");b.className=at===i+1?"on":"";if(U.X[i])b.insertAdjacentHTML("afterbegin",badge(U.X[i].k));b.append(m.color==="w"||!k?num(i,m):m.san);b.onclick=()=>go(i+1,false);return b}))}
// Your own move on the analysis board
function branch(m){if(!U&&A.M[at]&&uci(A.M[at])===uci(m)){go(at+1,false);return}
const T=cur(),h=new Chess(T.F[at]),k=h.move(m);U={base:U?U.base:at,M:[...T.M.slice(0,at),k],F:[...T.F.slice(0,at+1),h.fen()],E:T.E.slice(0,at+1),X:T.X.slice(0,at)};U.S=U.M.map(z=>z.san);U.w=A.w;U.b=A.b;U.we=A.we;U.be=A.be;go(at+1,false)}
// Live engine: top three moves for the position on the board
const COL=["#3d9bff","#ffab2e","#b57bff"];
const quiet=()=>{live++;if(busy)main.stop()};
function settle(T,i,L,n){const l=L[0];T.E[i]={cp:l.cp,mate:l.mate,two:L[1]?L[1].cp:null,n,best:l.pv[0],pv:l.pv.slice(0,12)}}
async function look(){quiet();const id=live,T=cur(),i=at,f=T.F[i],c=new Chess(f),n=c.moves().length,ok=()=>id===live;paint([],f);
if(!n||c.in_draw()){if(!T.E[i])T.E[i]={cp:c.in_checkmate()?(c.turn()==="w"?-10000:10000):0,mate:null,two:null,n,best:null,pv:[],end:c.in_checkmate()?"Checkmate":"Draw"};if(i&&!T.X[i-1]&&T.E[i-1]&&!(U&&U.why))rate(T,i-1);if(ok())tell();return}
const because=async()=>{const mv=i&&T.X[i-1];if(!mv||!BADS.includes(mv.k)||U&&U.why||T.Y&&T.Y[i-1])return;if(await settleWhy(T,i-1,ok)&&ok()){tell();if(!last1(T))speak(T.Y[i-1].text,true)}};
try{const early=because().catch(()=>{});if(U&&!U.why&&i&&!T.E[i-1]){const r=await search(T.F[i-1],{depth:14,ms:350,pv:2,alive:ok});if(!r)return;settle(T,i-1,r.lines,new Chess(T.F[i-1]).moves().length)}
let t=0;const r=await search(f,{depth:20,ms:2200,pv:3,alive:()=>ok()&&(busy=true),on:L=>{if(ok()&&Date.now()-t>160){t=Date.now();paint(L,f)}}});busy=false;if(!r||!ok())return;paint(r.lines,f);
if(!T.E[i]&&r.lines.length&&(U||!A.M.length))settle(T,i,r.lines,n);if(U&&!U.why&&i>U.base&&!T.X[i-1])rate(T,i-1);tell();await early;if(ok())await because()}catch(e){busy=false;if(ok())$("lines").textContent="The engine could not start. Reload the page to try again."}}
function paint(L,f){const s=f.split(" ")[1]==="w"?1:-1,top=L[0]?wp(s*L[0].cp):0,D=L.map(l=>Math.max(0,top-wp(s*l.cp))),only=L.length>1&&D[1]>=20;
// Big gap to the second move: large first arrow. Moves that throw away 20% or more stay tiny.
const wd=D.map((d,k)=>k===0?(only?2.8:D[1]>=8?2.4:2):d>=20?.45:Math.max(.7,1.8-d*.07));
arrows($("ar").value==="1"&&tryAt===null?L.map((l,k)=>({u:l.pv[0],c:COL[k],w:wd[k]})).reverse():[]);
if(!L.length){$("lines").replaceChildren(...[0,1,2].map(()=>{const d=document.createElement("div");d.className="ln wait";return d}));$("tip").textContent="Finding the best moves.";return}
$("lines").replaceChildren(...L.map((l,k)=>{const b=document.createElement("button"),i=document.createElement("i"),e=document.createElement("b"),m=document.createElement("strong"),r=document.createElement("span"),S=sanLine(f,l.pv,6);b.className="ln";i.style.background=COL[k];i.textContent=k+1;e.textContent=short(l);m.textContent=S[0];r.textContent=S.slice(1).join(" ");b.append(i,m,r,e);b.title="Play this move";b.onclick=()=>{const h=new Chess(f),v=h.move(obj(l.pv[0]));if(v)branch(v)};return b}));
$("tip").textContent=only?"Only one good move here. The others lose a lot.":D[1]>=8?"The first move is clearly best.":D[2]!==undefined&&D[2]<3?"All three moves are fine.":""}
// Accuracy fitted to 62 real games that carry a published accuracy score, analysed with Stockfish 19
const acc=(c,T=A)=>{const w=v=>100/(1+Math.exp(-0.00266*Math.max(-2000,Math.min(2000,v)))),q=c==="w"?1:-1,a=[];T.M.forEach((m,i)=>{const x=T.E[i],y=T.E[i+1];if(m.color!==c||!x||!y)return;const l=uci(m)===x.best?0:Math.max(0,w(q*x.cp)-w(q*y.cp));a.push(Math.max(0,Math.min(100,100.39011*Math.exp(-0.12071*l)-0.39011)))});if(!a.length)return 0;const n=a.length,av=a.reduce((x,y)=>x+y,0)/n,h=n/a.reduce((x,y)=>x+1/Math.max(10,y),0);return Math.round(Math.min(100,0.60901*av+0.44494*h))};
function list(){let h="";A.M.forEach((m,i)=>{if(i%2===0)h+=`<span>${i/2+1}.</span>`;h+=`<button data-i="${i+1}" class="${(U?U.base:at)===i+1?"on":""}">${A.X[i]?badge(A.X[i].k):""}${m.san}</button>`});const t=$("mv").scrollTop;$("mv").innerHTML=h;$("mv").scrollTop=t}
$("mv").onclick=e=>{const b=e.target.closest("button");if(b){U=null;go(+b.dataset.i,false)}};
function graph(){if(!A)return;const s=$("graph"),w=s.clientWidth||300,h=46,n=Math.max(1,A.M.length),X=i=>i/n*w,Y=e=>h-wp(e.cp)/100*h;s.setAttribute("viewBox",`0 0 ${w} ${h}`);let p=`M0 ${h}`,k=0;A.E.forEach((e,i)=>{p+=`L${X(i).toFixed(1)} ${Y(e).toFixed(1)}`;k=i});p+=`L${X(k).toFixed(1)} ${h}Z`;
s.innerHTML=`<path d="${p}" fill="#e9f1f1"/><path d="M0 ${h/2}H${w}" stroke="#7f9aa3" stroke-dasharray="4 4"/>`+A.X.map((x,i)=>x&&["brilliant","great","miss","mistake","blunder"].includes(x.k)&&A.E[i+1]?`<circle cx="${X(i+1)}" cy="${Math.max(5,Math.min(h-5,Y(A.E[i+1])))}" r="3.500" fill="${R[x.k][0]}" stroke="#fff"/>`:"").join("")+`<path d="M${X(U?U.base:at)} 0V${h}" stroke="#ff9d7a" stroke-width="2"/>`}
$("graph").onclick=e=>{const r=$("graph").getBoundingClientRect();U=null;go(Math.round((e.clientX-r.left)/r.width*A.M.length),false)};
const ro=new ResizeObserver(()=>A&&!$("rep").hidden&&graph());ro.observe($("graph"));
function summary(){const c=(k,s)=>A.X.filter((x,i)=>x.k===k&&A.M[i].color===s).length,esc=t=>String(t).replace(/[&<>"']/g,z=>"&#"+z.charCodeAt()+";");
$("sum").innerHTML=`<tr><td></td><td>${esc(A.w)}</td><td>${esc(A.b)}</td></tr><tr class="big"><td>Accuracy</td><td>${acc("w")}%</td><td>${acc("b")}%</td></tr>`+Object.keys(R).filter(k=>c(k,"w")+c(k,"b")||["brilliant","great","best","mistake","blunder"].includes(k)).map(k=>`<tr><td>${badge(k)}${R[k][2]}</td><td>${c(k,"w")}</td><td>${c(k,"b")}</td></tr>`).join("")}
$("b0").onclick=()=>{U=null;go(0,false)};$("b1").onclick=()=>go(at-1,false);$("b2").onclick=()=>go(at+1,false);$("b3").onclick=()=>go(cur().M.length,false);$("bk").onclick=()=>{const b=U.why&&U.why.i<A.M.length?U.why.i+1:U.base;U=null;go(b)};$("fp").onclick=()=>{flip=!flip;names();go(at)};
$("mt").onclick=()=>{hot=!hot;store("rl-mat",hot?1:0);draw()};
$("sb").onclick=()=>{const T=cur(),b=T.E[at-1].best;go(at-1);const h=new Chess(cur().F[at]),m=h.move(obj(b));if(m)branch(m)};
$("ar").value=store("rl-ar")||"1";$("ar").onchange=()=>{store("rl-ar",$("ar").value);if(A)look()};
$("bm").onclick=()=>{U=null;const me=isMe(A.b)?"b":"w";for(let j=1;j<=A.M.length;j++){const i=(at-1+j+A.M.length)%A.M.length,x=A.X[i];if(x&&A.M[i].color===me&&["mistake","blunder","miss"].includes(x.k)){go(i+1,false);return}}};
$("ry").onclick=()=>{quiet();film++;hush();const i=at-1;tryAt=i;$("rep").classList.add("quiz");bar(A.E[i]);$("sb").hidden=true;g=new Chess(A.F[i]);last=A.M[i-1]||null;sel=null;arrow();pin("",null);draw();$("ry").hidden=true;$("say").textContent=`You are ${g.turn()==="w"?"White":"Black"}. Find a better move than ${A.M[i].san}.`};
async function tryMove(m){const i=tryAt,s=m.color==="w"?1:-1,h=new Chess(A.F[i]);h.move(m);g=h;last=m;draw();sound(kind(m));let good=uci(m)===A.E[i].best||h.in_checkmate(),e=null;if(!good){$("say").textContent="Checking "+m.san+".";e=await search(h.fen(),{depth:13,ms:500});if(g!==h||tryAt!==i)return;good=wp(s*A.E[i].cp)-wp(s*(e.lines[0]?.cp??0))<5}
$("say").textContent=good?`Yes, ${m.san} is a strong move. Open the engine moves to see why.`:`${m.san} is not good enough. The best move was ${sanLine(A.F[i],A.E[i].pv,1)[0]}.`;at=i;tryAt=null;$("rep").classList.remove("quiz");const say=$("say").textContent;branch(m);sound(good?"great":"blunder");$("say").textContent=say}
$("ot").onclick=()=>{quiet();film++;hush();A=U=null;tryAt=null;flip=false;$("n1").textContent="Black";$("n2").textContent="White";$("c1").hidden=$("c2").hidden=true;$("rep").hidden=true;$("load").hidden=false;$("eval").hidden=true;pin("",null);arrow();g=new Chess();last=null;draw();games()};
$("an").onclick=()=>{const t=$("pg").value;if(!t.trim()){$("er").textContent="Paste a game first.";return}read(t)};
$("pg").oninput=()=>{$("er").textContent=""};
addEventListener("keydown",e=>{if(!A||/TEXTAREA|SELECT|INPUT/.test(e.target.tagName))return;if(e.key==="ArrowLeft"){e.preventDefault();go(at-1,false)}if(e.key==="ArrowRight"){e.preventDefault();go(at+1,false)}});

// Moving a piece before opening a game starts a free analysis board
can=()=>true;
onMove=m=>{if(!A)open(blank(new Chess().fen()));if(tryAt!==null)tryMove(m);else branch(m)};
$("n1").textContent="Black";$("n2").textContent="White";$("c1").hidden=$("c2").hidden=true;
games();draw();opReady.then(()=>{games();if(A)theory()});
try{["rl-an17","rl-an19","rl-d15","rl-d15-who"].forEach(k=>localStorage.removeItem(k))}catch(e){}
}
