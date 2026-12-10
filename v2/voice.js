/* Selam voice (v2 only, runs after /app.js).
   A mic in Selam's chat opens a call screen: you talk, the worker turns your voice into text
   (/stt, Whisper on Cloudflare), the question goes through Selam's normal chat, and the answer
   is read out loud with captions. Every answer in the chat also gets a "Listen" button.
   Answers are read in Selam's voice from the worker's /tts (Hasab); the phone's own voice is the fallback. Nothing is voice-only: all of it stays in the chat. */
(function(){
const API="https://balager-counter.felleke.workers.dev";
const $=id=>document.getElementById(id);
const sp=$("selam"),slog=$("slog"),form=$("sform"),inp=$("sin");
if(!sp||!slog||!form||!inp)return;
const canRec=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const ETH=/[ሀ-፿]/;
const T={en:{ready:"Tap Talk and ask your question",listen:"Listening… just talk",think:"Thinking…",speak:"Selam is speaking",again:"Your turn: just talk",none:"I didn’t hear anything. Tap Talk to try again.",nomic:"I can’t use the microphone. Allow it in your browser, or type instead.",err:"Sorry, that didn’t work. Tap Talk to try again, or type.",noaudio:"I can’t read this out loud on this device, so here it is as text.",talk:"Talk",stop:"Done talking",hush:"Stop",back:"Back to typing",you:"You",priv:"Your voice is turned into text and not stored."},
am:{ready:"“ተናገር”ን ይንኩና ጥያቄዎን ይጠይቁ",listen:"እያዳመጥኩ ነው… ይናገሩ",think:"እያሰብኩ ነው…",speak:"ሰላም እየተናገረች ነው",again:"የእርስዎ ተራ ነው፤ ይናገሩ",none:"ምንም አልሰማሁም። እንደገና “ተናገር”ን ይንኩ።",nomic:"ማይክሮፎኑን መጠቀም አልቻልኩም። በብራውዘርዎ ይፍቀዱ ወይም ይጻፉ።",err:"ይቅርታ፣ አልተሳካም። እንደገና ይሞክሩ ወይም ይጻፉ።",noaudio:"በዚህ መሣሪያ ድምፅ ማሰማት አልቻልኩም፤ መልሱ በጽሑፍ ይኸው።",talk:"ተናገር",stop:"ጨርሻለሁ",hush:"አቁም",back:"ወደ መጻፍ",you:"እርስዎ",priv:"ድምፅዎ ወደ ጽሑፍ ይቀየራል፤ አይቀመጥም።"}};
let lang="en";try{lang=localStorage.getItem("svlang")||"en"}catch(e){}
const tr=k=>T[lang][k];
const ev=n=>{try{window.bev&&bev(n)}catch(e){}};

/* ---- speaking ---- */
const player=new Audio();
let speaking=null; // {stop}
function silentWav(){const n=100,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
w(0,"RIFF");v.setUint32(4,36+n,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,"data");v.setUint32(40,n,true);for(let i=0;i<n;i++)v.setUint8(44+i,128);return URL.createObjectURL(new Blob([b],{type:"audio/wav"}))}
let unlocked=false;
function unlock(){ // phones only allow sound that starts from a tap: open both voices on the first tap
if(unlocked)return;unlocked=true;
try{player.src=silentWav();player.play().catch(()=>{})}catch(e){}
try{if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}}catch(e){}}
function deviceVoice(l){try{const vs=speechSynthesis.getVoices();const m=vs.filter(v=>(v.lang||"").toLowerCase().replace("_","-").startsWith(l));return m.find(v=>/natural|neural|premium|enhanced/i.test(v.name))||m.find(v=>v.localService===false)||m[0]}catch(e){return null}}
if(window.speechSynthesis&&speechSynthesis.addEventListener)speechSynthesis.addEventListener("voiceschanged",()=>{});
function clean(el){const c=el.cloneNode(true);c.querySelectorAll(".ssrc,.slisten,form,small.sjmsg").forEach(x=>x.remove());
return c.textContent.replace(/\[\d\]/g,"").replace(/[→←•]/g," ").replace(/\s+/g," ").trim()}
function hush(){if(speaking){const s=speaking;speaking=null;s.stop()}}
/* Selam's own voice comes from the worker (/tts: Hasab's "Selam" speaker). If the worker can't speak a
   language, the device's voice reads it instead, and we stop asking the worker for that language.
   Resolves true when done, false if nothing on this device can speak it. */
const noServer={};
function speak(text,l){hush();text=text.slice(0,1200);
return new Promise(async res=>{let done=false;const id=Math.random();const fin=ok=>{if(done)return;done=true;if(speaking&&speaking.id===id)speaking=null;res(ok)};
const device=()=>{const v=window.speechSynthesis&&deviceVoice(l);if(!v)return fin(false);
const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.onend=()=>fin(true);u.onerror=()=>fin(true);
speaking={id,stop:()=>{speechSynthesis.cancel();fin(true)}};speechSynthesis.cancel();speechSynthesis.speak(u)};
if(noServer[l])return device();
speaking={id,stop:()=>{player.pause();fin(true)}};
try{const r=await fetch(API+"/tts",{method:"POST",body:JSON.stringify({text,lang:l})});if(done)return;
if(!r.ok){if(r.status===503)noServer[l]=true;return device()}
const url=URL.createObjectURL(await r.blob());if(done)return;player.src=url;player.onended=()=>fin(true);player.onerror=()=>device();await player.play()}catch(e){if(!done)device()}})}

/* ---- "Listen" on every answer ---- */
function addListen(m){if(m.querySelector(".slisten")||m.classList.contains("typing"))return;
const b=document.createElement("button");b.type="button";b.className="slisten";b.textContent="▶ Listen";b.setAttribute("aria-label","Listen to this answer");m.appendChild(b)}
slog.querySelectorAll(".msg.bot").forEach(addListen);
let botCount=0;const waiters=[];
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType===1&&n.matches(".msg.bot")&&!n.classList.contains("typing")){addListen(n);waiters.splice(0).forEach(f=>f(n))}}}).observe(slog,{childList:true});
slog.addEventListener("click",async e=>{const b=e.target.closest(".slisten");if(!b)return;e.stopPropagation();unlock();
if(b.classList.contains("on")){hush();return}
slog.querySelectorAll(".slisten.on").forEach(x=>{x.classList.remove("on");x.textContent="▶ Listen"});
const m=b.closest(".msg");const text=clean(m);b.classList.add("on");b.textContent="■ Stop";ev("selam_listen");
const ok=await speak(text,ETH.test(text)?"am":"en");b.classList.remove("on");b.textContent=ok?"▶ Listen":"Can’t play here";});

/* ---- the call screen ---- */
if(!canRec)return;
const mic=document.createElement("button");mic.type="button";mic.className="smic";mic.setAttribute("aria-label","Talk to Selam");
mic.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
form.insertBefore(mic,form.querySelector("button"));
const av=sp.querySelector(".sh .av");
const vo=document.createElement("div");vo.className="svoice";vo.hidden=true;vo.setAttribute("role","group");vo.setAttribute("aria-label","Talking with Selam");
vo.innerHTML=`<div class="svh"><b>Talking with Selam</b><div class="svlang"><button type="button" data-l="en">EN</button><button type="button" data-l="am" lang="am">አማ</button></div></div>
<div class="svbody"><div class="svav"></div><div class="svbars" aria-hidden="true">${"<i></i>".repeat(15)}</div><div class="svstate" aria-live="polite"></div><div class="svcap"><p class="svyou"></p><p class="svbot"></p></div></div>
<div class="svctl"><button type="button" class="svback"></button><button type="button" class="svgo"></button></div><div class="svpriv"></div>`;
if(av)vo.querySelector(".svav").appendChild(av.cloneNode(true));
sp.appendChild(vo);
const bars=[...vo.querySelectorAll(".svbars i")],st=vo.querySelector(".svstate"),you=vo.querySelector(".svyou"),bot=vo.querySelector(".svbot"),go=vo.querySelector(".svgo"),back=vo.querySelector(".svback");
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
let mode="idle",stream=null,rec=null,actx=null,raf=0,fake=0,turn=0;
function words(){vo.querySelectorAll(".svlang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.l===lang)));back.textContent=tr("back");vo.querySelector(".svpriv").textContent=tr("priv");setMode(mode)}
function setMode(m,msg){mode=m;vo.dataset.mode=m;go.textContent=m==="listen"?tr("stop"):m==="speak"?tr("hush"):tr("talk");go.disabled=m==="think";
st.textContent=msg||(m==="listen"?tr("listen"):m==="think"?tr("think"):m==="speak"?tr("speak"):tr("ready"));
vo.querySelector(".svbars").classList.toggle("you",m==="listen");
clearInterval(fake);if(m==="speak"&&!calm)fake=setInterval(()=>bars.forEach((b,i)=>{const c=1-Math.abs(i-7)/9;b.style.height=(8+Math.random()*48*c)+"px"}),120);
if(m!=="listen"&&m!=="speak")bars.forEach(b=>b.style.height="8px")}
function stopRec(send){cancelAnimationFrame(raf);if(rec&&rec.state!=="inactive"){rec._send=send;rec.stop()}else if(stream)endStream()}
function endStream(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null}
async function listen(){hush();const my=++turn;
try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){setMode("idle",tr("nomic"));return}
if(my!==turn||vo.hidden){endStream();return}
try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")await actx.resume()}catch(e){}
const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||"";
const chunks=[];rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
let heard=false;const t0=performance.now();let quiet=t0;
rec.onstop=()=>{const r=rec;endStream();if(my!==turn)return;if(!r._send)return;if(!heard)return setMode("idle",tr("none"));send(new Blob(chunks),r.mimeType||mime)};
rec.start();setMode("listen");
let an=null,buf=null;try{an=actx.createAnalyser();an.fftSize=512;actx.createMediaStreamSource(stream).connect(an);buf=new Uint8Array(an.fftSize)}catch(e){heard=true}
const loop=()=>{const now=performance.now();let lvl=0.05;
if(an){an.getByteTimeDomainData(buf);let s=0;for(const x of buf){const d=(x-128)/128;s+=d*d}lvl=Math.sqrt(s/buf.length);if(lvl>0.035){heard=true;quiet=now}}
if(!calm)bars.forEach((b,i)=>{const c=1-Math.abs(i-7)/9;b.style.height=(8+Math.min(1,lvl*6)*56*c*(0.6+Math.random()*0.4))+"px"});
if(an&&((heard&&now-quiet>1500)||(!heard&&now-t0>8000))||now-t0>30000)return stopRec(true);
raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)}
function nextAnswer(){return new Promise(res=>{const to=setTimeout(()=>{const i=waiters.indexOf(f);if(i>=0)waiters.splice(i,1);res(null)},35000);const f=n=>{clearTimeout(to);res(n)};waiters.push(f)})}
async function send(blob,mime){const my=turn;setMode("think");
let text="";try{const r=await fetch(API+"/stt?lang="+lang+"&m="+encodeURIComponent(mime||""),{method:"POST",body:blob});const j=await r.json().catch(()=>({}));text=(j&&j.ok&&j.text||"").trim()}catch(e){}
if(my!==turn)return;if(!text)return setMode("idle",tr("err"));
you.textContent=tr("you")+": "+text;bot.textContent="";ev("selam_voice");
const wait=nextAnswer();inp.value=text;form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event("submit",{cancelable:true}));
const m=await wait;if(my!==turn)return;if(!m)return setMode("idle",tr("err"));
const said=clean(m);bot.textContent=said;setMode("speak");
const ok=await speak(said,ETH.test(said)?"am":"en");if(my!==turn||vo.hidden)return;
if(!ok)return setMode("idle",tr("noaudio"));
setMode("idle",tr("again"));listen()}
function open(){unlock();vo.hidden=false;sp.classList.add("voicing");you.textContent="";bot.textContent="";words();ev("selam_voice_open");listen()}
function close(){turn++;stopRec(false);endStream();hush();vo.hidden=true;sp.classList.remove("voicing");setMode("idle");setTimeout(()=>inp.focus(),50)}
mic.addEventListener("click",open);
back.addEventListener("click",close);
go.addEventListener("click",()=>{unlock();if(mode==="listen")stopRec(true);else if(mode==="speak"){turn++;hush();listen()}else if(mode==="idle")listen()});
vo.querySelector(".svlang").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;lang=b.dataset.l;try{localStorage.setItem("svlang",lang)}catch(x){}
const was=mode;turn++;stopRec(false);endStream();hush();words();if(was==="listen"||was==="speak")listen();else setMode("idle")});
/* closing Selam ends the call */
new MutationObserver(()=>{if(!sp.classList.contains("open")&&!vo.hidden)close()}).observe(sp,{attributes:true,attributeFilter:["class"]});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!vo.hidden){e.stopImmediatePropagation();close()}},true);
words();
})();
