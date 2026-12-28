{
const $=i=>document.getElementById(i),FL="abcdefgh",V={p:1,n:3,b:3,r:5,q:9,k:0},NM={k:"king",q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"};
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const wp=c=>100/(1+Math.exp(-.00368208*Math.max(-2000,Math.min(2000,c))));
const uci=m=>m.from+m.to+(m.promotion||""),obj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});
// Move ratings: colour, symbol, name
const R={brilliant:["#c43fd6","!!","Brilliant"],great:["#3d7bff","!","Critical"],best:["#12a08a","\u2713","Best"],excellent:["#4aa5a0","+","Excellent"],good:["#6d8794","=","Good"],book:["#a5774d","B","Book"],forced:["#6d8794","1","Only move"],inaccuracy:["#c79a1e","?!","Inaccuracy"],miss:["#e07a2f","\u00D7","Missed chance"],mistake:["#e8652b","?","Mistake"],blunder:["#e23b4e","??","Blunder"]};
const BADS=["inaccuracy","mistake","blunder","miss"];
const badge=k=>`<span class="bg" style="background:${R[k][0]}" aria-hidden="true">${R[k][1]}</span>`;

// Opening lines used for the Book rating
const BOOK=[["King's Knight Opening","e4 e5 Nf3 Nc6"],["Italian Game","e4 e5 Nf3 Nc6 Bc4"],["Two Knights Defence","e4 e5 Nf3 Nc6 Bc4 Nf6"],["Two Knights Defence","e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O"],["Italian Game","e4 e5 Nf3 Nc6 Bc4 Nf6 O-O Bc5 d4 exd4"],["Queen's Pawn Game","d4 d5 Nf3 Nf6"],["Queen's Gambit","d4 d5 c4"],["Indian Defence","d4 Nf6 c4"],["Max Lange Attack","e4 e5 Nf3 Nc6 Bc4 Nf6 O-O Bc5 d4 exd4 e5 d5 exf6 dxc4 Re1+ Be6 Ng5"],["Max Lange Attack","e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O Bc5 e5"],["Traxler Counterattack","e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5"],["Two Knights Defence","e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6"],["Two Knights Defence","e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7"],["Italian Game","e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6"],["Italian Game","e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6"],["Evans Gambit","e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O"],["Ruy Lopez","e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6"],["Ruy Lopez, Berlin","e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4"],["Scotch Game","e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6"],["Four Knights Game","e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4"],["Philidor Defence","e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3"],["Petrov Defence","e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4"],["Bishop's Opening","e4 e5 Bc4 Nf6 d3 c6"],["Vienna Game","e4 e5 Nc3 Nf6 f4 d5"],["King's Gambit","e4 e5 f4 exf4 Nf3 g5"],["Scandinavian Defence","e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3"],["Scandinavian Defence","e4 d5 exd5 Nf6 d4 Nxd5"],["Sicilian Defence","e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6"],["Sicilian Defence","e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3"],["Sicilian Defence","e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6"],["Closed Sicilian","e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7"],["French Defence","e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7"],["French Defence","e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3"],["Caro-Kann Defence","e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5"],["Caro-Kann Defence","e4 c6 d4 d5 exd5 cxd5"],["Pirc Defence","e4 d6 d4 Nf6 Nc3 g6"],["Alekhine Defence","e4 Nf6 e5 Nd5 d4 d6"],["Queen's Gambit Declined","d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O"],["Queen's Gambit Accepted","d4 d5 c4 dxc4 Nf3 Nf6 e3 e6"],["Slav Defence","d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4"],["London System","d4 d5 Bf4 Nf6 e3 c5 c3 Nc6"],["London System","d4 d5 Nf3 Nf6 Bf4 e6 e3"],["King's Indian Defence","d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O"],["Nimzo-Indian Defence","d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O"],["English Opening","c4 e5 Nc3 Nf6 Nf3 Nc6"],["Reti Opening","Nf3 d5 c4 e6 g3 Nf6"]].map(([n,l])=>[n,l.split(" ")]);
const inBook=(S,i)=>BOOK.some(([,l])=>l.length>i&&S.slice(0,i+1).every((s,j)=>s===l[j]));
function opening(S){let n="",m=2;for(const[k,l]of BOOK){let j=0;while(j<l.length&&S[j]===l[j])j++;if(j>m){m=j;n=k}}return n}

// Engine: one worker, one search at a time
let W=null,chain=Promise.resolve(),line=()=>{},ready=null;
let K=1;
function start(file){return new Promise((ok,no)=>{const w=new Worker(file),t=setTimeout(()=>{w.terminate();no(Error("engine"))},90000),bad=()=>{clearTimeout(t);w.terminate();no(Error("engine"))};w.onerror=bad;w.onmessage=e=>{if(String(e.data)==="uciok"){clearTimeout(t);W=w;if(K===1)w.postMessage("setoption name UCI_AnalyseMode value true");w.onmessage=e=>line(String(e.data));w.onerror=()=>{};w.postMessage("setoption name Contempt value 0");w.postMessage("setoption name Hash value 32");ok()}};w.postMessage("uci")})}
// engine17.js loads engine17.wasm from beside itself; the older plain JavaScript build is the fallback
function boot(){return ready||(ready=start("engine17.js").catch(()=>{K=.72;return start("stockfish.js")}))}
function search(fen,{depth=12,ms=400,pv=1,skill=20,on,alive}={}){const run=async()=>{await boot();if(alive&&!alive())return null;return new Promise(ok=>{const L=[],w=fen.split(" ")[1]==="w"?1:-1;
line=l=>{const m=/ multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (.+)/.exec(l);if(m&&!/bound/.test(l)){const v=+m[3];L[m[1]-1]={cp:w*(m[2]==="cp"?Math.round(v*K):(v>0?10000-v:-10000-v)),mate:m[2]==="mate"?w*v:null,pv:m[4].trim().split(" ")};if(on&&+m[1]===1)on(L.filter(Boolean).slice())}
const b=/^bestmove (\S+)/.exec(l);if(b){line=()=>{};ok({best:b[1],lines:L.filter(Boolean)})}};
W.postMessage("setoption name MultiPV value "+pv);W.postMessage("setoption name Skill Level value "+skill);W.postMessage("position fen "+fen);W.postMessage(`go depth ${depth} movetime ${ms}`)})};
const p=chain.then(run,run);chain=p.catch(()=>{});return p}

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
$("so").value=store("rl-so")||"1";$("so").onchange=()=>{store("rl-so",$("so").value);wake();if(AC)calm();sound("move")};
addEventListener("pointerdown",wake);addEventListener("keydown",wake);

// Board
let g=new Chess(),flip=false,sel=null,last=null,can=()=>false,onMove=()=>{},drag=null;
const SQ=[];for(let i=0;i<64;i++){const b=document.createElement("button");b.innerHTML='<svg aria-hidden="true"><use/></svg><small class="n"></small><small class="f"></small>';$("bd").append(b);SQ.push(b)}
function draw(){const tg=sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[],chk=g.in_check()?g.turn():null;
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
const FULL=t=>{t=t.trim();if(t.startsWith("{")||t.startsWith("[{")){const j=JSON.parse(t),a=(j.games||j).filter(x=>x.pgn&&(!x.rules||x.rules==="chess")).sort((a,b)=>b.end_time-a.end_time);return a.map(x=>x.pgn)}return t.split(/\r?\n(?=\[Event )/).filter(x=>/\d\.\s*\S/.test(x))};
function add(P,sort){const N=P.map(p=>{const T=parse({p});return T&&{w:T.w,b:T.b,r:T.r,d:T.d,t:(/\[EndTime "([^"]+)/.exec(p)||[,""])[1].split(" ")[0].padStart(8,"0"),m:T.S.join(" ")}}).filter(Boolean);if(!N.length)return 0;if(sort)N.sort((a,b)=>(b.d+b.t).localeCompare(a.d+a.t));MY=N.slice(0,5);store("rl-my",MY);games();return MY.length}
function games(){const C=store("rl-an17")||{},mk=x=>{const b=document.createElement("button"),t=document.createElement("span"),z=document.createElement("small"),me=isMe(x.w)?"w":isMe(x.b)?"b":"",won=x.r==="1/2-1/2"?"Draw":me&&(x.r==="1-0")===(me==="w")?"Won":me?"Lost":x.r;
t.textContent=me?`${won} against ${me==="w"?x.b:x.w}`:`${x.w} v ${x.b}, ${x.r}`;let i=x.d+(me?", "+(me==="w"?"White":"Black"):"");if(C[x.m]){const T=parse(x);if(T){T.E=C[x.m];T.M.forEach((_,k)=>rate(T,k));const c=me||"w",n=T.X.filter((q,k)=>T.M[k].color===c&&q.k==="blunder").length;i+=`. Accuracy ${acc(c,T)}%, ${n} ${n===1?"blunder":"blunders"}`}}z.textContent=i;b.append(t,z);b.onclick=()=>analyse(x);return b};
$("gl").replaceChildren(...MY.map(mk));$("all").hidden=!MY.length;$("all").textContent=run?"Stop":"Analyse all "+MY.length}
$("all").onclick=async()=>{if(run){run=0;games();$("ist").textContent="Stopped.";return}const j=run=Date.now();games();try{for(let i=0;i<MY.length;i++){const T=parse(MY[i]),n=T.F.length;if(!await evaluate(T,k=>{if(run===j)$("ist").textContent=`Analysing game ${i+1} of ${MY.length}, ${Math.round(100*k/n)}%`},()=>run===j))return;games()}$("ist").textContent="All done. Open a game to see its moves."}catch(e){$("ist").textContent="The engine stopped. Reload the page to try again."}if(run===j)run=0;games()};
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
function gives(h,got){for(const m of h.moves({verbose:true}))if(m.captured&&V[m.captured]>=3){h.move(m);const n=V[m.captured]-swap(h,m.to);h.undo();if(n-got>=1)return true}return false}
function rate(A,i){const m=A.M[i],a=A.E[i],b=A.E[i+1],s=m.color==="w"?1:-1,S=A.S;if(!a||!b)return;const p=wp(s*a.cp),q=wp(s*b.cp),hit=uci(m)===a.best,loss=hit?0:Math.max(0,p-q);let k;
if(inBook(S,i)&&loss<12)k="book";else if(a.n===1)k="forced";else{const h=new Chess(A.F[i+1]),prev=A.M[i-1],recap=prev&&prev.captured&&prev.to===m.to;
if(loss<2){const sac=q>=50&&(a.two===null||wp(s*a.two)<97)&&!h.game_over()&&!recap&&m.piece!=="k"&&gives(h,m.captured?V[m.captured]:0);
if(sac&&(hit||loss<1))k="brilliant";else if(hit&&a.two!==null&&p-wp(s*a.two)>=12&&!recap&&p<99)k="great";else k=hit?"best":"excellent"}
else if(loss<5)k="good";else{const pr=A.X[i-1];if(loss>=10&&pr&&pr.loss>=10&&q>=38)k="miss";else k=loss<10?"inaccuracy":loss<20?"mistake":"blunder"}}
A.X[i]={k,loss}}
const sanLine=(fen,L,n=5)=>{const h=new Chess(fen),o=[];for(const u of(L||[]).slice(0,n)){const m=h.move(obj(u));if(!m)break;o.push(m.san)}return o};
const score=e=>e.end?e.end:e.mate!==null?"Mate in "+Math.abs(e.mate)+" for "+(e.mate>0?"White":"Black"):Math.abs(e.cp)<30?"About equal":(e.cp>0?"White":"Black")+" is better by "+(Math.abs(e.cp)/100).toFixed(1);
function parse(o){const h=new Chess(),ok=o.m?o.m.split(" ").every(s=>h.move(s,{sloppy:true})):h.load_pgn(o.p.trim(),{sloppy:true});if(!ok||!h.history().length)return null;
const H=h.header(),M=h.history({verbose:true}),x=new Chess(H.SetUp==="1"&&H.FEN?H.FEN:undefined),F=[x.fen()];for(const m of M){x.move(m);F.push(x.fen())}
return{M,S:M.map(m=>m.san),F,E:[],X:[],w:o.w||H.White||"White",b:o.b||H.Black||"Black",r:o.r||H.Result||"*",d:o.d||(H.Date||"").replace(/\./g,"-"),done:false}}
const kid=T=>T.S.join(" ");
async function evaluate(T,step,alive){const C=store("rl-an17")||{},id=kid(T);if(C[id]){T.E=C[id];T.M.forEach((_,i)=>rate(T,i));T.done=true;return true}
for(let i=0;i<T.F.length;i++){const f=T.F[i],c=new Chess(f),n=c.moves().length;if(c.game_over()&&(!n||c.in_draw()))T.E[i]={cp:c.in_checkmate()?(c.turn()==="w"?-10000:10000):0,mate:null,two:null,n,best:null,pv:[],end:c.in_checkmate()?"Checkmate":"Draw"};
else{const r=await search(f,{depth:15,ms:500,pv:2});if(!alive())return false;const l=r.lines[0]||{cp:0,mate:null,pv:[]};T.E[i]={cp:l.cp,mate:l.mate,two:r.lines[1]?r.lines[1].cp:null,n,best:l.pv[0]||r.best,pv:l.pv.slice(0,5)}}
if(i)rate(T,i-1);step(i)}T.done=true;const D=store("rl-an17")||{};D[id]=T.E;const k=Object.keys(D);while(k.length>40)delete D[k.shift()];store("rl-an17",D);return true}
const isMe=n=>n.toLowerCase()===($("un").value||"").trim().toLowerCase();
async function analyse(o){const T=parse(o);if(!T){$("er").textContent="That game could not be read. Copy the whole PGN and try again.";return}$("er").textContent="";open(T);
try{if(!await evaluate(T,i=>{if(A!==T)return;$("pb").value=i+1;list();graph();if(!U&&tryAt===null&&(at===i||at===i-1))tell()},()=>A===T)||A!==T)return;$("pr").hidden=true;list();summary();names();graph();if(!U&&tryAt===null){tell();look()}}catch(e){if(A===T)$("say").textContent="The engine could not start. Reload the page to try again."}}
function open(T){A=T;U=null;flip=isMe(T.b);at=0;tryAt=null;$("load").hidden=true;$("rep").hidden=false;$("eval").hidden=false;$("pr").hidden=!T.M.length;$("pb").max=T.F.length;$("pb").value=0;$("sum").innerHTML="";$("game").hidden=!T.M.length;list();names();go(0)}
$("free").onclick=()=>{open(blank(new Chess().fen()))};
const blank=f=>({M:[],S:[],F:[f],E:[],X:[],w:"White",b:"Black",done:false});
function why(i){const A=cur(),m=A.M[i],e=A.E[i+1],b=A.E[i],x=A.X[i],L=sanLine(A.F[i],b.pv),Rr=sanLine(A.F[i+1],e.pv);let t="";const h=new Chess(A.F[i+1]);
if(BADS.includes(x.k)){const r=e.pv[0]&&h.move(obj(e.pv[0]));if(r){t=h.in_checkmate()?`It allows ${r.san}, checkmate. `:r.captured?`The reply ${r.san} takes the ${NM[r.captured]}. `:`The strong reply is ${r.san}. `;const p=h.get(r.to),me=m.color,z=h.in_check()&&p&&takesQ(h,r.to,me);if(z)t=`${r.san} attacks the king and queen together. `}
if(x.k==="miss")t="The other side had just made a mistake, and this lets them off. "+t;if(L.length)t+=`Best was ${L[0]}: ${L.join(" ")}`}
else if(x.k==="brilliant")t="It gives up material, and it works. "+(Rr.length?"Main line: "+Rr.join(" "):"");else if(x.k==="great")t="The only move that keeps this result. Everything else is clearly worse.";else if(x.k==="book")t=opening(A.S.slice(0,i+1))||"A known opening move.";else if(x.k==="forced")t="The only legal move.";else if(L.length&&uci(m)!==b.best)t=`The engine slightly prefers ${L[0]}.`;return t}
function takesQ(h,sq,me){const f=h.fen().split(" ");f[1]=me==="w"?"b":"w";f[3]="-";const k=new Chess();if(!k.load(f.join(" ")))return false;return k.moves({verbose:true,legal:false}).some(m=>m.from===sq&&m.captured==="q")}
function go(i,quiet=true){let T=cur();i=Math.max(0,Math.min(T.M.length,i));if(U&&i<=U.base){U=null;T=A}const fwd=i===at+1;at=i;tryAt=null;g=new Chess(T.F[at]);last=T.M[at-1]||null;sel=null;draw();$("rep").classList.remove("quiz");
if(!quiet&&last){const x=T.X[at-1];sound(kind(last));if(fwd&&x&&["brilliant","great","blunder"].includes(x.k))setTimeout(()=>sound(x.k),130)}
tell();mark();graph();look()}
const num=(i,m)=>`${Math.floor(i/2)+1}${m.color==="w"?".":"..."} ${m.san}`;
function bar(e){$("eval").className=flip?"flip":"";if(!e)return;$("eval").style.setProperty("--e",wp(e.cp)+"%");$("ev").textContent=e.end?(e.cp?"#":"\u00BD"):short(e)}
const short=e=>e.mate!==null?"M"+Math.abs(e.mate):(e.cp>0?"+":"")+(e.cp/100).toFixed(1);
// Rating and explanation for the move just shown
function tell(){const T=cur(),m=T.M[at-1],x=T.X[at-1],e=T.E[at],bad=!!x&&BADS.includes(x.k);bar(e);pin(m?m.to:"",x?x.k:null);$("ry").hidden=!bad||!!U;$("sb").hidden=!bad;
const s=$("say"),d=document.createElement("div"),b=document.createElement("b"),p=document.createElement("p"),q=document.createElement("p");s.replaceChildren();s.style.setProperty("--c",x?R[x.k][0]:"transparent");if(x)s.insertAdjacentHTML("afterbegin",badge(x.k));q.className="dim";
b.textContent=m?(x?`${num(at-1,m)} is ${{brilliant:"brilliant",great:"a critical move",best:"the best move",excellent:"excellent",good:"good",book:"a book move",forced:"the only move",inaccuracy:"an inaccuracy",miss:"a missed chance",mistake:"a mistake",blunder:"a blunder"}[x.k]}`:num(at-1,m)):T.M.length?"Start of the game":"Free analysis";
p.textContent=x?why(at-1):m?"Checking this move.":T.M.length?"Step through the game, or move any piece to try your own idea.":"Move the pieces for both sides. The engine follows along.";q.textContent=e?score(e):"";d.append(b,p,q);s.append(d);line2()}
function names(){$("n1").textContent=flip?A.w:A.b;$("n2").textContent=flip?A.b:A.w;$("c1").hidden=$("c2").hidden=!A.done||!A.M.length;if(A.done)for(const[j,c]of[["c1",flip?"w":"b"],["c2",flip?"b":"w"]]){$(j).className="";$(j).textContent=acc(c)+"%"}}
function mark(){const n=U?U.base:at;for(const z of $("mv").querySelectorAll("button")){const on=+z.dataset.i===n;z.className=on?"on":"";if(on){const M=$("mv");if(z.offsetTop-M.offsetTop<M.scrollTop||z.offsetTop-M.offsetTop>M.scrollTop+115)M.scrollTop=z.offsetTop-M.offsetTop-55}}}
function line2(){const v=$("var");v.hidden=!U;if(!U)return;$("vl").replaceChildren(...U.M.slice(U.base).map((m,k)=>{const i=U.base+k,b=document.createElement("button");b.className=at===i+1?"on":"";if(U.X[i])b.insertAdjacentHTML("afterbegin",badge(U.X[i].k));b.append(m.color==="w"||!k?num(i,m):m.san);b.onclick=()=>go(i+1,false);return b}))}
// Your own move on the analysis board
function branch(m){if(!U&&A.M[at]&&uci(A.M[at])===uci(m)){go(at+1,false);return}
const T=cur(),h=new Chess(T.F[at]),k=h.move(m);U={base:U?U.base:at,M:[...T.M.slice(0,at),k],F:[...T.F.slice(0,at+1),h.fen()],E:T.E.slice(0,at+1),X:T.X.slice(0,at)};U.S=U.M.map(z=>z.san);U.w=A.w;U.b=A.b;go(at+1,false)}
// Live engine: top three moves for the position on the board
const COL=["#3d9bff","#ffab2e","#b57bff"];
const quiet=()=>{live++;if(busy&&W)W.postMessage("stop")};
function settle(T,i,L,n){const l=L[0];T.E[i]={cp:l.cp,mate:l.mate,two:L[1]?L[1].cp:null,n,best:l.pv[0],pv:l.pv.slice(0,5)}}
async function look(){quiet();const id=live,T=cur(),i=at,f=T.F[i],c=new Chess(f),n=c.moves().length,ok=()=>id===live;paint([],f);
if(!n||c.in_draw()){if(!T.E[i])T.E[i]={cp:c.in_checkmate()?(c.turn()==="w"?-10000:10000):0,mate:null,two:null,n,best:null,pv:[],end:c.in_checkmate()?"Checkmate":"Draw"};if(i&&!T.X[i-1]&&T.E[i-1])rate(T,i-1);if(ok())tell();return}
try{if(U&&i&&!T.E[i-1]){const r=await search(T.F[i-1],{depth:14,ms:350,pv:2,alive:ok});if(!r)return;settle(T,i-1,r.lines,new Chess(T.F[i-1]).moves().length)}
let t=0;const r=await search(f,{depth:20,ms:2200,pv:3,alive:()=>ok()&&(busy=true),on:L=>{if(ok()&&Date.now()-t>160){t=Date.now();paint(L,f)}}});busy=false;if(!r||!ok())return;paint(r.lines,f);
if(!T.E[i]&&r.lines.length&&(U||!A.M.length))settle(T,i,r.lines,n);if(U&&i>U.base&&!T.X[i-1])rate(T,i-1);tell()}catch(e){busy=false;if(ok())$("lines").textContent="The engine could not start. Reload the page to try again."}}
function paint(L,f){const s=f.split(" ")[1]==="w"?1:-1,top=L[0]?wp(s*L[0].cp):0,D=L.map(l=>Math.max(0,top-wp(s*l.cp))),only=L.length>1&&D[1]>=20;
// Big gap to the second move: large first arrow. Moves that throw away 20% or more stay tiny.
const wd=D.map((d,k)=>k===0?(only?2.8:D[1]>=8?2.4:2):d>=20?.45:Math.max(.7,1.8-d*.07));
arrows($("ar").value==="1"&&tryAt===null?L.map((l,k)=>({u:l.pv[0],c:COL[k],w:wd[k]})).reverse():[]);
if(!L.length){$("lines").replaceChildren(...[0,1,2].map(()=>{const d=document.createElement("div");d.className="ln wait";return d}));$("tip").textContent="Finding the best moves.";return}
$("lines").replaceChildren(...L.map((l,k)=>{const b=document.createElement("button"),i=document.createElement("i"),e=document.createElement("b"),m=document.createElement("strong"),r=document.createElement("span"),S=sanLine(f,l.pv,6);b.className="ln";i.style.background=COL[k];i.textContent=k+1;e.textContent=short(l);m.textContent=S[0];r.textContent=S.slice(1).join(" ");b.append(i,m,r,e);b.title="Play this move";b.onclick=()=>{const h=new Chess(f),v=h.move(obj(l.pv[0]));if(v)branch(v)};return b}));
$("tip").textContent=only?"Only one good move here. The others lose a lot.":D[1]>=8?"The first move is clearly best.":D[2]!==undefined&&D[2]<3?"All three moves are fine.":""}
// Accuracy fitted to 222 real games that carry a published accuracy score
const acc=(c,T=A)=>{const w=v=>100/(1+Math.exp(-0.002273*Math.max(-2000,Math.min(2000,v)))),q=c==="w"?1:-1,a=[];T.M.forEach((m,i)=>{const x=T.E[i],y=T.E[i+1];if(m.color!==c||!x||!y)return;const l=uci(m)===x.best?0:Math.max(0,w(q*x.cp)-w(q*y.cp));a.push(Math.max(0,Math.min(100,100.531*Math.exp(-0.11801*l)-0.531)))});if(!a.length)return 0;const n=a.length,av=a.reduce((x,y)=>x+y,0)/n,h=n/a.reduce((x,y)=>x+1/Math.max(10,y),0);return Math.round(0.5659*av+0.4341*h)};
function list(){let h="";A.M.forEach((m,i)=>{if(i%2===0)h+=`<span>${i/2+1}.</span>`;h+=`<button data-i="${i+1}" class="${(U?U.base:at)===i+1?"on":""}">${A.X[i]?badge(A.X[i].k):""}${m.san}</button>`});const t=$("mv").scrollTop;$("mv").innerHTML=h;$("mv").scrollTop=t}
$("mv").onclick=e=>{const b=e.target.closest("button");if(b){U=null;go(+b.dataset.i,false)}};
function graph(){if(!A)return;const s=$("graph"),w=s.clientWidth||300,h=46,n=Math.max(1,A.M.length),X=i=>i/n*w,Y=e=>h-wp(e.cp)/100*h;s.setAttribute("viewBox",`0 0 ${w} ${h}`);let p=`M0 ${h}`,k=0;A.E.forEach((e,i)=>{p+=`L${X(i).toFixed(1)} ${Y(e).toFixed(1)}`;k=i});p+=`L${X(k).toFixed(1)} ${h}Z`;
s.innerHTML=`<path d="${p}" fill="#e9f1f1"/><path d="M0 ${h/2}H${w}" stroke="#7f9aa3" stroke-dasharray="4 4"/>`+A.X.map((x,i)=>x&&["brilliant","great","miss","mistake","blunder"].includes(x.k)&&A.E[i+1]?`<circle cx="${X(i+1)}" cy="${Math.max(5,Math.min(h-5,Y(A.E[i+1])))}" r="3.500" fill="${R[x.k][0]}" stroke="#fff"/>`:"").join("")+`<path d="M${X(U?U.base:at)} 0V${h}" stroke="#ff9d7a" stroke-width="2"/>`}
$("graph").onclick=e=>{const r=$("graph").getBoundingClientRect();U=null;go(Math.round((e.clientX-r.left)/r.width*A.M.length),false)};
const ro=new ResizeObserver(()=>A&&!$("rep").hidden&&graph());ro.observe($("graph"));
function summary(){const c=(k,s)=>A.X.filter((x,i)=>x.k===k&&A.M[i].color===s).length,esc=t=>String(t).replace(/[&<>"']/g,z=>"&#"+z.charCodeAt()+";");
$("sum").innerHTML=`<tr><td></td><td>${esc(A.w)}</td><td>${esc(A.b)}</td></tr><tr class="big"><td>Accuracy</td><td>${acc("w")}%</td><td>${acc("b")}%</td></tr>`+Object.keys(R).filter(k=>c(k,"w")+c(k,"b")||["brilliant","great","best","mistake","blunder"].includes(k)).map(k=>`<tr><td>${badge(k)}${R[k][2]}</td><td>${c(k,"w")}</td><td>${c(k,"b")}</td></tr>`).join("")}
$("b0").onclick=()=>{U=null;go(0,false)};$("b1").onclick=()=>go(at-1,false);$("b2").onclick=()=>go(at+1,false);$("b3").onclick=()=>go(cur().M.length,false);$("bk").onclick=()=>{const b=U.base;U=null;go(b)};$("fp").onclick=()=>{flip=!flip;names();go(at)};
$("sb").onclick=()=>{const T=cur(),b=T.E[at-1].best;go(at-1);const h=new Chess(cur().F[at]),m=h.move(obj(b));if(m)branch(m)};
$("ar").value=store("rl-ar")||"1";$("ar").onchange=()=>{store("rl-ar",$("ar").value);if(A)look()};
$("bm").onclick=()=>{U=null;const me=isMe(A.b)?"b":"w";for(let j=1;j<=A.M.length;j++){const i=(at-1+j+A.M.length)%A.M.length,x=A.X[i];if(x&&A.M[i].color===me&&["mistake","blunder","miss"].includes(x.k)){go(i+1,false);return}}};
$("ry").onclick=()=>{quiet();const i=at-1;tryAt=i;$("rep").classList.add("quiz");bar(A.E[i]);$("sb").hidden=true;g=new Chess(A.F[i]);last=A.M[i-1]||null;sel=null;arrow();pin("",null);draw();$("ry").hidden=true;$("say").textContent=`You are ${g.turn()==="w"?"White":"Black"}. Find a better move than ${A.M[i].san}.`};
async function tryMove(m){const i=tryAt,s=m.color==="w"?1:-1,h=new Chess(A.F[i]);h.move(m);g=h;last=m;draw();sound(kind(m));let good=uci(m)===A.E[i].best||h.in_checkmate(),e=null;if(!good){$("say").textContent="Checking "+m.san+".";e=await search(h.fen(),{depth:13,ms:500});if(g!==h||tryAt!==i)return;good=wp(s*A.E[i].cp)-wp(s*(e.lines[0]?.cp??0))<5}
$("say").textContent=good?`Yes, ${m.san} is a strong move. Open the engine moves to see why.`:`${m.san} is not good enough. The best move was ${sanLine(A.F[i],A.E[i].pv,1)[0]}.`;at=i;tryAt=null;$("rep").classList.remove("quiz");const say=$("say").textContent;branch(m);sound(good?"great":"blunder");$("say").textContent=say}
$("ot").onclick=()=>{quiet();A=U=null;tryAt=null;flip=false;$("n1").textContent="Black";$("n2").textContent="White";$("c1").hidden=$("c2").hidden=true;$("rep").hidden=true;$("load").hidden=false;$("eval").hidden=true;pin("",null);arrow();g=new Chess();last=null;draw();games()};
$("an").onclick=()=>{const t=$("pg").value;if(!t.trim()){$("er").textContent="Paste a game first.";return}read(t)};
$("pg").oninput=()=>{$("er").textContent=""};
addEventListener("keydown",e=>{if(!A||/TEXTAREA|SELECT|INPUT/.test(e.target.tagName))return;if(e.key==="ArrowLeft"){e.preventDefault();go(at-1,false)}if(e.key==="ArrowRight"){e.preventDefault();go(at+1,false)}});

// Moving a piece before opening a game starts a free analysis board
can=()=>true;
onMove=m=>{if(!A)open(blank(new Chess().fen()));if(tryAt!==null)tryMove(m);else branch(m)};
$("n1").textContent="Black";$("n2").textContent="White";$("c1").hidden=$("c2").hidden=true;
games();draw();
}
