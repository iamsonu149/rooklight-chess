// Works out why a move was bad, by counting what the engine's own line really wins or loses.
// It claims a lost piece only when the line reaches a settled position with that piece gone
// and the engine's score fell by enough to match.
const Explain=(()=>{
const V={p:1,n:3,b:3,r:5,q:9,k:0},NAME={q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"},ORDER="qrbnp";
const obj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});
const count=(h,c)=>{const o={p:0,n:0,b:0,r:0,q:0};for(const r of h.board())for(const p of r)if(p&&p.color===c&&p.type!=="k")o[p.type]++;return o};
// Value won by the side to move if both sides keep capturing on one square
function swap(h,sq){let b=0,c=null;for(const m of h.moves({verbose:true}))if(m.captured&&m.to===sq&&(!c||V[m.piece]<V[c.piece]))c=m;if(c){h.move(c);b=Math.max(0,V[c.captured]-swap(h,sq));h.undo()}return b}
// Settled: no check, no winning capture and no promotion for the side to move
function settled(h){if(h.in_check())return false;for(const m of h.moves({verbose:true})){if(m.promotion)return false;if(m.captured){h.move(m);const n=V[m.captured]-swap(h,m.to);h.undo();if(n>0)return false}}return true}
const list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
const pieces=o=>list([...ORDER].filter(t=>o[t]>0).map(t=>o[t]===1?(t==="q"?"the queen":"a "+NAME[t]):o[t]+" "+NAME[t]+"s"));
// Plays pv from fen and compares material with the position f0. me: the side that moved
function outcome(f0,fen,pv,me){const op=me==="w"?"b":"w",a=new Chess(f0),M0=count(a,me),O0=count(a,op),h=new Chess(fen),moves=[],Q=[];let pm=0,po=0,mate=0;
const look=k=>{if(!settled(h))return;const M=count(h,me),O=count(h,op),lost={},won={};let net=0;for(const t of ORDER){let l=M0[t]-M[t],w=O0[t]-O[t];if(t==="p"){l-=pm;w-=po}if(t==="q"){l+=pm;w+=po}const d=l-w;if(d>0)lost[t]=d;if(d<0)won[t]=-d;net+=V[t]*d}
Q.push({k,lost,won,net:net+8*po-8*pm,po,pm})};
look(0);for(const u of pv){const m=h.move(obj(u));if(!m)break;moves.push(m);if(m.promotion){if(m.color===me)pm++;else po++}if(h.in_checkmate()){mate=m.color===me?1:-1;break}look(moves.length)}
// The point where the final balance is reached and holds, give or take a pawn
let end=null;const last=Q[Q.length-1];if(last)for(const q of Q)if(Math.sign(q.net)===Math.sign(last.net)&&Q.every(z=>z.k<q.k||Math.abs(z.net-q.net)<=1)){end=q;break}
let calm=0;for(const q of Q)if(q.k<=8)calm=q.k;return{moves,end,mate,calm}}
const words=(q,win)=>{const L=win?q.won:q.lost,W=win?q.lost:q.won,l=pieces(L),w=pieces(W),pr=win?q.pm:q.po;return{l,w,pr}};
// o: f0 before, f1 after the move, m the move (verbose), e0/e1 {cp,mate} from White's side, best/reply: pv as uci lists
function why(o){const me=o.m.color,s=me==="w"?1:-1,drop=s*(o.e0.cp-o.e1.cp),A=outcome(o.f0,o.f0,o.best,me),B=outcome(o.f0,o.f1,o.reply,me),first=B.moves[0],bm=A.moves[0];
const m0=o.e0.mate==null?0:s*o.e0.mate,m1=o.e1.mate==null?0:s*o.e1.mate,you=o.who==="You",S=o.who,v=(a,b)=>you?a:b;
const best=bm?`Best was ${bm.san}.`:"",cut=(l,k)=>l.slice(0,k);
if(m1<0||B.mate<0){const n=m1<0?-m1:Math.ceil(B.moves.length/2);return{kind:"mated",text:`${S} ${v("get","gets")} checkmated in ${n}${first?`, starting with ${first.san}`:""}. ${best}`,line:B.moves,from:1,full:B.mate<0}}
if(m0>0&&!(m1>0))return{kind:"missmate",text:`This misses checkmate in ${m0}, starting with ${bm?bm.san:"another move"}.`,line:A.moves,from:0,full:A.mate>0};
// Long lines guess too far ahead: 16 half-moves for a piece, 10 for pawns
const far=q=>q&&q.k>(Math.abs(q.net)>=3?16:10);if(far(A.end))A.end=null;if(far(B.end))B.end=null;
const nb=B.end?B.end.net:0,na=A.end?A.end.net:0,need=n=>drop>=50*Math.min(4,n);
if(B.end&&nb>=1&&nb-na>=1&&need(nb-na)){const{l,w,pr}=words(B.end);if(l||pr){let t=l?`${S} ${v("lose","loses")} ${l}${w?" for "+w:""}`:`The other side gets a new queen`;if(l&&pr)t+=", and the other side gets a new queen";return{kind:"loses",text:`${first?`After ${first.san}, ${t[0]==="T"||you?t[0].toLowerCase()+t.slice(1):t}`:t}. ${best}`,line:cut(B.moves,B.end.k),from:1,full:true,end:B.end}}}
if(A.end&&na<=-1&&nb-na>=1&&need(nb-na)){const{l,w,pr}=words(A.end,true);if(l||pr){const t=l?`${l}${w?" for "+w:""}${pr?" and getting a new queen":""}`:"";return{kind:"misses",text:`${bm.san} ${l?"was winning "+t:"was getting a new queen"}. This move lets that go.`,line:cut(A.moves,A.end.k),from:0,full:true,end:A.end}}}
const T=B.end?words(B.end):{};
if(T.l&&T.w&&Math.max(...[...ORDER].map(t=>B.end.lost[t]?V[t]:0))>=3)return{kind:"trade",text:`${S} ${v("give","gives")} up ${T.l} for ${T.w}, and that trade is not good enough. ${best}`,line:cut(B.moves,B.end.k),from:1,full:true};
return{kind:"position",text:`No piece is lost right away. The position just gets worse${first?" after "+first.san:""}. ${best}`,line:cut(B.moves,B.calm>1?B.calm:6),from:1,full:true}}
return{why,outcome,settled}})();
if(typeof module!=="undefined")module.exports=Explain;
