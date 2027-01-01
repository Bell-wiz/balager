/* Version 9: the two-way rate calculator, the rate graph, and small things the new design needs. Runs after app.js. */
(function(){
const $=id=>document.getElementById(id),B=window.BH,n0=v=>Math.round(v).toLocaleString("en-US");
const CUR={USD:["US dollars","US dollar"],GBP:["pounds","British pound"],EUR:["euros","euro"],CAD:["Canadian dollars","Canadian dollar"],AED:["dirhams","UAE dirham"],SAR:["riyals","Saudi riyal"]};
/* ---------- calculator ---------- */
const box=$("calc"),amt=$("camt"),sel=$("cfrom");
if(box&&B){
let dir="send";const keep={send:200,birr:6000000};
const num=()=>{const v=parseFloat(amt.value.replace(/[^0-9.]/g,""));return v>0?v:0};
const pretty=v=>v?v.toLocaleString("en-US",{maximumFractionDigits:2}):"";
/* what an app gives for an amount sent, and what must be sent for an amount of birr */
const gives=(a,v)=>Math.max(0,(v*(1-a.pct/100)-a.fee)*a.rate),needs=(a,b)=>(b/a.rate+a.fee)/(1-a.pct/100);
sel.innerHTML=Object.entries(B.FROM).map(([k,f])=>`<option value="${k}">${f.l} · ${f.c}</option>`).join("");
const draw=()=>{const v=num(),f=B.F,h=B.hl(),full=B.full,live=full?B.live():[],send=dir==="send";sel.value=B.k;box.dataset.dir=dir;
$("cl1").textContent=send?"You send":"Amount in birr";$("cl2").textContent=send?"Sending from":"Your currency";
$("ct").textContent=send?"Your family gets":"That is about";$("cu").textContent=send?"birr":CUR[f.c][0];
let best=null,who="",low="";
if(full&&live.length){const l=live.map(a=>({n:a.n,v:send?gives(a,v):needs(a,v)})).sort((x,y)=>send?y.v-x.v:x.v-y.v);best=l[0].v;who=`with ${l[0].n}, ${send?"after fees":"fees included"}`}
else if(h.high){best=send?v*h.high:v/h.high;who=send?"with the highest rate today, after fees":"at the highest rate today, fees included";
if(h.low&&v){const o=send?v*h.low:v/h.low;low=send?`The lowest rate today gives ${n0(o)}, which is ${n0(best-o)} birr less.`:`At the lowest rate it is about ${n0(o)}, which is ${n0(o-best)} more.`}}
$("cv").textContent=best==null?(B.tried?"–":"…"):v?n0(best):"0";
$("cv").parentNode.classList.toggle("long",$("cv").textContent.length>9);$("cw").textContent=best!=null?who:B.tried?`We have no ${f.c} rate to show right now. Please try again later.`:"Loading today’s rates";
$("clow").textContent=low;
const btn=$("cbtn"),WHO=[window.bhOpen?"See who gives the highest rate":"Join the list to see who gives it","/#membership"];if(document.body.classList.contains("v-rates")){btn.textContent=full?"See the full table":WHO[0];btn.href=full?"#money":WHO[1]}
else{btn.textContent=full?"See all banks and apps":WHO[0];btn.href=full?"/rates":WHO[1]}
const at=B.at?new Date(B.at):null;$("cat").textContent=at&&best!=null?"Updated "+at.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";
const c=B.pcash(),notes=[];
if(best!=null&&!full)notes.push(send?`Worked out on a transfer of about ${B.cash({US:500,GB:400,CA:700,EU:500,AE:2000,SA:2000}[B.k])}, so other amounts are close, not exact.`:"Close, not exact.");
if(best!=null&&(send?v:best)>5000)notes.push("Apps limit how much you can send at once. Check the limit with the provider.");
if(c.high&&!$("money"))notes.push(`In Ethiopia with cash? The best bureau rate today is ${c.high.toFixed(2)} birr for 1 ${f.c}.`);
$("cnote").textContent=notes.join(" ");
/* what you lose with the others */
const L=$("loserows");if(L){let r=[];const v2=send?v:best||0;
if(full&&live.length)r=live.map(a=>({n:a.n,v:gives(a,v2)})).sort((x,y)=>y.v-x.v);
else if(h.high)r=[{n:"Highest rate today",v:v2*h.high}].concat(h.low?[{n:"Lowest rate today",v:v2*h.low}]:[]);
const m=r.length?r[0].v-r[r.length-1].v:0;
L.innerHTML=r.length?r.map((x,i)=>{const d=r[0].v-x.v;return i===0?`<div class="n-lrow"><div><span>${x.n}</span><em>Best today</em></div></div>`:`<div class="n-lrow"><div><span>${x.n}</span><span>${n0(d)} birr less</span></div><i style="width:${m?Math.max(1,(full?d/m*100:d/r[0].v*100)):0}%"></i></div>`}).join("")+(full?"":`<p class="n-small">${m?`The bar is the share of the best amount that is lost: ${(m/r[0].v*100).toFixed(1)}%. `:""}${window.bhOpen?"Members see":"When membership opens, members will see"} every app and bank by name.</p>`):`<p class="n-small">${B.tried?"We have no rate to show right now. Please try again later.":"Loading today’s rates…"}</p>`}
if($("money"))B.setAmt(Math.round(send?v:best||0))};
box.querySelectorAll(".n-seg button").forEach(b=>b.addEventListener("click",()=>{keep[dir]=num()||keep[dir];dir=b.dataset.dir;box.querySelectorAll(".n-seg button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));amt.value=pretty(keep[dir]);draw()}));
/* commas while typing, keeping the cursor where it was */
amt.addEventListener("input",()=>{const right=amt.value.length-amt.selectionStart,raw=amt.value.replace(/[^0-9.]/g,"").slice(0,13),p=raw.split(".");
amt.value=(p[0]?(+p[0]).toLocaleString("en-US"):"")+(p.length>1?"."+p[1].slice(0,2):"");const at=Math.max(0,amt.value.length-right);amt.setSelectionRange(at,at);draw()});
sel.addEventListener("change",()=>B.setFrom(sel.value));
document.addEventListener("bh:rates",draw);document.addEventListener("bh:from",()=>{draw();window.bhGraph&&bhGraph()});draw();
}
/* ---------- the National Bank rate, last 7 or 30 days ---------- */
const plot=$("gplot");
if(plot&&B){let days=30,data=null;const D=86400000,t=s=>Date.parse(s+"T00:00:00Z"),nice=s=>new Date(s+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
window.bhGraph=()=>{const c=B.F.c;$("gname").textContent="1 "+CUR[c][1];if(!data)return;
const all=data.filter(d=>d.nbe&&d.nbe[c]>0).map(d=>({d:d.date,v:d.nbe[c]})).sort((a,b)=>a.d<b.d?-1:1);if(all.length<2){plot.innerHTML='<p class="n-small">Not enough days to draw yet.</p>';return}
const end=t(all[all.length-1].d),p=all.filter(x=>t(x.d)>=end-days*D),W=Math.max(300,plot.clientWidth),H=230,r=58,top=16,bot=30,v=p.map(x=>x.v);
let lo=Math.min(...v),hi=Math.max(...v);const pad=Math.max((hi-lo)*.25,hi*.0012);const y0=lo-pad,y1=hi+pad,x=s=>8+(t(s)-t(p[0].d))/(end-t(p[0].d)||1)*(W-r-16),y=q=>top+(y1-q)/(y1-y0)*(H-top-bot);
const line=p.map((q,i)=>(i?"L":"M")+x(q.d).toFixed(1)+" "+y(q.v).toFixed(1)).join(" "),last=p[p.length-1],ticks=[hi,(hi+lo)/2,lo].filter((q,i,a)=>i===0||a[i-1].toFixed(2)!==q.toFixed(2)&&Math.abs(y(a[0])-y(q))>16);
plot.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="National Bank rate for 1 ${CUR[c][1]}, ${nice(p[0].d)} to ${nice(last.d)}: from ${p[0].v.toFixed(2)} to ${last.v.toFixed(2)} birr"><defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b04a" stop-opacity=".5"/><stop offset="1" stop-color="#e8b04a" stop-opacity="0"/></linearGradient></defs>
${ticks.map(q=>`<path d="M8 ${y(q)}H${W-r}" stroke="rgba(255,255,255,.14)"/><text x="${W-r+10}" y="${y(q)+5}">${q.toFixed(2)}</text>`).join("")}
<path d="${line} L${x(last.d)} ${H-bot} L${x(p[0].d)} ${H-bot}Z" fill="url(#gf)"/><path d="${line}" fill="none" stroke="#f0c26b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
<path id="gx" d="" stroke="rgba(255,255,255,.6)"/><circle id="gd" cx="${x(last.d)}" cy="${y(last.v)}" r="5" fill="#fff" stroke="#1a2329" stroke-width="2"/>
<text x="8" y="${H-6}">${nice(p[0].d)}</text><text x="${W-r-8}" y="${H-6}" text-anchor="end">${nice(last.d)}</text></svg><div class="n-tip" id="gtip" hidden></div>`;
const svg=plot.querySelector("svg"),tip=$("gtip"),dot=$("gd"),cr=$("gx");
const at=e=>{const b=svg.getBoundingClientRect(),mx=(e.clientX-b.left)/b.width*W,q=p.reduce((a,z)=>Math.abs(x(z.d)-mx)<Math.abs(x(a.d)-mx)?z:a);dot.setAttribute("cx",x(q.d));dot.setAttribute("cy",y(q.v));cr.setAttribute("d",`M${x(q.d)} ${top}V${H-bot}`);tip.hidden=false;tip.innerHTML=`<b>${q.v.toFixed(2)}</b> birr · ${nice(q.d)}`;tip.style.left=Math.min(W-80,Math.max(75,x(q.d)))/W*100+"%"},off=()=>{dot.setAttribute("cx",x(last.d));dot.setAttribute("cy",y(last.v));cr.setAttribute("d","");tip.hidden=true};
svg.addEventListener("pointermove",at);svg.addEventListener("pointerdown",at);svg.addEventListener("pointerleave",off);
const ch=(last.v/p[0].v-1)*100;$("gtl").textContent=end>=t(new Date().toISOString().slice(0,10))?"Today":nice(last.d);$("gt").textContent=last.v.toFixed(2);$("gh").textContent=hi.toFixed(2);$("gl").textContent=lo.toFixed(2);$("gc").textContent=(ch>0?"+":ch<0?"−":"")+Math.abs(ch).toFixed(1)+"%";
$("gtab").innerHTML=`<table><thead><tr><th>Date</th><th>Birr for 1 ${c}</th></tr></thead><tbody>${p.slice().reverse().map(q=>`<tr><td>${nice(q.d)}</td><td>${q.v.toFixed(2)}</td></tr>`).join("")}</tbody></table>`};
fetch("https://forex.mabellesystems.com/rates.json").then(r=>r.json()).then(j=>{data=j.days||[];bhGraph()}).catch(()=>{plot.innerHTML='<p class="n-small">The graph couldn’t load right now. Please try again later.</p>'});
document.querySelectorAll(".n-graph-h button").forEach(b=>b.addEventListener("click",()=>{days=+b.dataset.days;document.querySelectorAll(".n-graph-h button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));bhGraph()}));
$("gtabbtn").addEventListener("click",e=>{const o=$("gtab").hidden;$("gtab").hidden=!o;e.target.setAttribute("aria-expanded",String(o));e.target.textContent=o?"Hide the numbers":"Show the numbers"});
let w=0;addEventListener("resize",()=>{clearTimeout(w);w=setTimeout(bhGraph,150)});bhGraph()}
/* ---------- the three highest scored developers on the homepage ---------- */
const nd=$("ndevs"),dv=$("devs");
if(nd&&dv){nd.innerHTML=[...dv.querySelectorAll("button")].filter(b=>!/Not enough/.test(b.textContent)).slice(0,3).map(b=>`<a href="/developers#ratings"><span>${b.querySelector("b").innerHTML}</span><b>${b.querySelector(".gr>span").textContent} / 100</b></a>`).join("")}
/* ---------- news: say when an item is old, drop expired ones, add the news watch, filter by topic ---------- */
const today=new Date().toISOString().slice(0,10),age=d=>(Date.parse(today)-Date.parse(d))/864e5;
const mark=e=>{if(e.dataset.x&&e.dataset.x<today){if(!e.classList.contains("n-read")){e.remove();return}}if(age(e.dataset.d)>90&&!e.querySelector(".n-old")){const s=document.createElement("span");s.className="n-old";s.textContent="May be out of date";const h=e.querySelector("h2,h3");h?h.after(s):e.prepend(s)}};
document.querySelectorAll(".n-item[data-d]").forEach(mark);
const nl=$("newsl"),nf=$("nfilter");
if(nl){const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));let tag="All";
/* a YouTube or Facebook item shows in the official player; everything else is a clean card (tools/build_kb.py does the same for our own news) */
const player=u=>{const y=/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u);if(y)return"https://www.youtube-nocookie.com/embed/"+y[1];
if(!/^https:\/\/(www\.|m\.)?facebook\.com\//.test(u))return"";const v=/\/(videos|watch|reel)/.test(u);return`https://www.facebook.com/plugins/${v?"video":"post"}.php?show_text=${!v}&href=${encodeURIComponent(u)}`};
let max=10;const more=document.createElement("button");more.type="button";more.className="n-btn line";more.textContent="Show more news";nl.after(more);more.addEventListener("click",()=>{max+=10;show()});
const show=()=>{let n=0;nl.querySelectorAll(".n-item").forEach(e=>{e.hidden=(tag!=="All"&&e.dataset.t!==tag)||++n>max});more.hidden=n<=max};
nf.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;tag=b.dataset.t;max=10;nf.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));show()});
show();
fetch("https://balager-counter.felleke.workers.dev/news").then(r=>r.json()).then(j=>{const have=new Set([...nl.querySelectorAll(".n-src a")].map(a=>a.getAttribute("href")));
(j.items||[]).filter(x=>/^https:\/\//.test(x.u)&&!have.has(x.u)&&!(x.x&&x.x<today)).forEach(x=>{const a=document.createElement("article");a.className="n-item";a.dataset.d=x.d;a.dataset.t=x.tag;a.dataset.x=x.x||"";
a.innerHTML=`<p class="n-meta"><span>${esc(x.tag)}</span><time datetime="${esc(x.d)}">${new Date(x.d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</time></p><h2><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a></h2><p class="n-txt">${esc(x.b)}</p><p class="n-src">Source: <a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.src||"source")}</a></p>`;
const pl=player(x.u);if(pl){a.classList.add("n-haspic");a.querySelector(".n-meta").insertAdjacentHTML("afterend",`<div class="n-vid"><iframe src="${esc(pl)}" title="${esc(x.t)}" loading="lazy" allowfullscreen allow="encrypted-media; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`)}
const next=[...nl.children].find(e=>e.dataset.d<x.d);nl.insertBefore(a,next||null);mark(a);
if(![...nf.children].some(b=>b.dataset.t===x.tag)){const b=document.createElement("button");b.type="button";b.dataset.t=x.tag;b.textContent=x.tag;b.setAttribute("aria-pressed","false");nf.appendChild(b)}});show()}).catch(()=>{})}
/* ---------- guides: mark the guide being read in the list on the left ---------- */
const side=document.querySelector(".n-aside");
if(side&&window.IntersectionObserver){const L=[...side.querySelectorAll('a[href^="#"]')],io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)L.forEach(a=>a.classList.toggle("on",a.hash==="#"+e.target.id))}),{rootMargin:"-15% 0px -75% 0px"});L.forEach(a=>{const t=document.querySelector(a.hash);t&&io.observe(t)})}
/* ---------- languages in the footer open the steps in that language ---------- */
document.querySelectorAll("[data-simple]").forEach(b=>b.addEventListener("click",()=>{const l=document.querySelector(`#langs [data-lang="${b.dataset.simple}"]`);l&&l.click()}));
/* the video shows its own controls once it plays */
const cv=document.querySelector(".n-cover"),vd=document.querySelector("#vvideo video");if(cv&&vd)cv.addEventListener("click",()=>{vd.hidden=false});
/* ---------- Community page: one place to share a story. Two cards open two forms, with one live preview.
   Both forms go to the same private inbox, where the team checks every story. The worker has one box for all of them, so its "dev" field carries the topic and the name ---------- */
const WISH="What I wish I had known before:",sf=$("stforms");
/* "Join our WhatsApp group": the link is the one already in the footer */
const joinLine=(p,end)=>{const g=document.querySelector('.n-foot a[href*="chat.whatsapp.com"]'),a=document.createElement("a"),b=document.createElement("a");
a.textContent="Join our WhatsApp group";a.href=g?g.href:"#";a.target="_blank";a.rel="noopener";b.textContent="share your best spot";b.href="#trip";p.append(a," and ",b,end);return p};
if(sf){
const kids=id=>[...$(id).children],idx=id=>kids(id).findIndex(b=>b.getAttribute("aria-pressed")==="true"),lab=id=>(kids(id)[idx(id)]||{}).textContent||"",set=(id,b)=>kids(id).forEach(x=>x.setAttribute("aria-pressed",String(x===b))),val=id=>$(id).value.trim();
const ef=$("eform"),tf=$("tform"),SORRY="Sorry, it didn’t go through. Please try again, or email hello@balagerhub.com.";
let k="",url="";/* k: "e" an experience, "t" time back home */
const named=()=>idx(k+"mode")===0,secret=()=>k==="e"&&idx("emode")===2,circle=()=>kids(k+"circ")[idx(k+"circ")];
const show=()=>{if(!k)return;const trip=k==="t",me=named(),nm=val(k+"name"),ini=nm?nm.split(/\s+/).map(w=>[...w][0]).join("").slice(0,2).toUpperCase():"ባ",c=circle(),av=$("pav");
$(k+"named").hidden=!me;$(k+"anon").hidden=idx(k+"mode")!==1;kids(k+"circ").forEach(b=>b.textContent=ini);
if(!trip){$("epriv").hidden=!secret();$("eoktext").textContent=secret()?"The Balagerhub team may read and keep my story. It is not published. I can ask to delete it at any time.":"You may publish my story on Balagerhub in the way I chose. I can ask to remove it at any time."}
document.querySelector(".tripside .tcard").hidden=secret();$("ppriv").hidden=!secret();
av.className=me?"tav":"tav plain";av.style.cssText=me?`background:${c.style.background};color:${c.style.color};border-color:${c.style.borderColor}`:"";av.textContent=me?ini:"";
$("pname").textContent=me?nm||"Your name":"Anonymous";$("pmeta").textContent=[me&&val(k+"city")?"Lives in "+val(k+"city"):"",trip&&val("tplace")?"Visited "+val("tplace"):"","Just now"].filter(Boolean).join(" · ");
$("pkind").textContent=trip?lab("tkind"):lab("etopic")||"Topic";$("prec").hidden=!trip;$("prec").textContent="Recommends: "+lab("trec");$("pph").hidden=!trip;
$("ptitle").textContent=trip?val("ttitle")||"Your title appears here":"The team adds a short title";
const t=val(k==="t"?"tstory":"etext"),w=trip?"":val("ewish");$("pstory").textContent=t||"Start typing your story and it appears here…";$("pstory").classList.toggle("tempty",!t);
$("pwish").hidden=!w;$("pwish").replaceChildren(Object.assign(document.createElement("b"),{textContent:WISH}),w)};
const pic=()=>{if(url)URL.revokeObjectURL(url);const f=$("tfiles").files[0],n=$("tfiles").files.length;url=f?URL.createObjectURL(f):"";$("pph").style.backgroundImage=url?`url("${url}")`:"";$("pph").textContent=url?"":"Your first photo";$("tfnote").textContent=n>5?"Please choose up to 5 photos.":"Places, food, family moments"};
const open=(id,by)=>{const pick=by||$("stpick").querySelector(`[data-open="${id}"]`);k=id==="trip"?"t":"e";sf.hidden=false;["trip","experience"].forEach(x=>{$(x).hidden=x!==id});$("nextt").hidden=k!=="t";$("nexte").hidden=k!=="e";[...$("stpick").children].forEach(b=>b.setAttribute("aria-pressed",String(b===pick)));show()};
$("stpick").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;open(b.dataset.open,b);if(innerWidth<900)sf.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"start"})});
/* links to #trip and #experience, here and on other pages, open the right form; #speakup shows its card, with the experience form open below */
const go=h=>{const id=h.slice(1);if(id==="speakup"){open("experience",$(id));$(id).scrollIntoView({block:"center"});return}if(id!=="trip"&&id!=="experience")return;open(id);$(id).scrollIntoView()};
go(location.hash);addEventListener("hashchange",()=>go(location.hash));
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href="#trip"],a[href="#experience"],a[href="#speakup"]');if(a&&a.hash===location.hash){e.preventDefault();go(a.hash)}});
["tkind","trec","tmode","tcirc","etopic","ehow","emode","ecirc"].forEach(id=>$(id).addEventListener("click",e=>{const b=e.target.closest("button");if(b){set(id,b);show()}}));
[ef,tf].forEach(f=>f.addEventListener("input",show));$("tfiles").addEventListener("change",pic);
const thanks=(msg,priv,extra)=>{const s=document.createElement("span");s.className="tthanks";const b=document.createElement("b");b.textContent="Thank you for sharing your story.";
s.append(b," ",priv?"It stays private: only the Balagerhub team will read it. ":"The Balagerhub team will read it first. If it doesn’t harm anyone, we’ll publish it and let you know when it’s live. ");if(extra)s.append(extra+" ");joinLine(s," in Addis.");msg.replaceChildren(s)};
const post=async fd=>{const r=await bhPost("submit",fd),j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Object.assign(new Error,{said:j.error||SORRY});return j};
const failed=x=>x.said||"Sorry, it didn’t go through (no connection?). Please try again, or email hello@balagerhub.com.";
const mark=()=>named()?"\n\n(Profile circle: "+circle().getAttribute("aria-label")+")":"";
/* an experience */
ef.addEventListener("submit",async e=>{e.preventDefault();const msg=$("emsg"),btn=ef.querySelector("button[type=submit]"),files=[...$("efiles").files],who=val("ewho"),priv=secret(),no=(t,el)=>{msg.textContent=t;el.focus()};
if(!lab("etopic"))return no("Please choose what it is about.",kids("etopic")[0]);
if(val("etext").length<10)return no("Please write a few words about what happened.",$("etext"));
if(files.length>3)return no("Please attach up to 3 files.",$("efiles"));
if(files.some(f=>f.size>8*1024*1024))return no("Each file must be 8 MB or smaller.",$("efiles"));
if(idx("emode")<0)return no("Please choose how you appear.",kids("emode")[0]);
if(named()&&!val("ename"))return no("Please add your first name, or choose Anonymously.",$("ename"));
if(!$("eok").checked)return no("Please tick the box so we may use your story.",$("eok"));
const story=val("etext")+(val("ewish")?"\n\n"+WISH+"\n"+val("ewish"):"")+mark();
/* the worker keeps 6000 characters, and a new line counts as two */
if(story.replace(/\n/g,"\r\n").length>6000)return no("Your story is a little too long. Please shorten it.",$("etext"));
const fd=new FormData();fd.set("dev",lab("etopic")+(who?": "+who:""));fd.set("status",lab("ehow"));fd.set("story",story);fd.set("name",named()?val("ename"):"");fd.set("city",named()?val("ecity"):"");fd.set("contact",val("econtact"));
fd.set("publish",priv?"No, keep it private":named()?"Yes, with my first name and city":"Yes, anonymously");fd.set("website",$("ehp").value);files.forEach(f=>fd.append("files",f));
btn.disabled=true;msg.textContent=files.length?"Sending your story and documents…":"Sending…";
try{await post(fd);ef.reset();["etopic","ehow","emode"].forEach(id=>set(id));set("ecirc",kids("ecirc")[0]);show();window.bev&&bev("buyer_story",1);thanks(msg,priv)}catch(x){msg.textContent=failed(x)}
btn.disabled=false});
/* time back home. Photos are made smaller here, which also removes the place and time hidden inside phone photos; one the browser can't read is sent as it is */
const small=async f=>{try{const i=await createImageBitmap(f,{imageOrientation:"from-image"}),z=Math.min(1,2000/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*z);c.height=Math.round(i.height*z);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,"image/jpeg",.86));return b?new File([b],f.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"}):f}catch(e){return f}};
tf.addEventListener("submit",async e=>{e.preventDefault();const msg=$("tmsg"),btn=tf.querySelector("button[type=submit]"),me=named(),no=(t,id)=>{msg.textContent=t;$(id).focus()};
if(!val("ttitle"))return no("Please give your story a title.","ttitle");if(val("tstory").length<10)return no("Please write a few words about your trip.","tstory");
if(me&&!val("tname"))return no("Please add your first name, or choose Anonymously.","tname");if($("tfiles").files.length>5)return no("Please choose up to 5 photos.","tfiles");
if(!$("tok").checked)return no("Please tick the box so we may publish your story.","tok");
const title=val("ttitle"),story=title+"\n\n"+val("tstory")+mark();if(story.replace(/\n/g,"\r\n").length>6000)return no("Your story is a little too long. Please shorten it.","tstory");
const base=new FormData();base.set("dev","Time back home: "+lab("tkind"));base.set("site",val("tplace"));base.set("status",($("twhen").value?"When: "+$("twhen").value+" · ":"")+"Recommends: "+lab("trec"));
base.set("name",me?val("tname"):"");base.set("city",me?val("tcity"):"");base.set("contact",val("tcontact"));base.set("publish",me?"Yes, with my first name":"Yes, anonymously");base.set("website",$("thp").value);
btn.disabled=true;msg.textContent=$("tfiles").files.length?"Sending your story and photos…":"Sending…";
const files=[];for(const f of $("tfiles").files)files.push(await small(f));
if(files.some(f=>f.size>8*1024*1024)){btn.disabled=false;return no("Each photo must be 8 MB or smaller.","tfiles")}
const send=(text,list)=>{const fd=new FormData();for(const [n,v] of base)fd.set(n,v);fd.set("story",text);list.forEach(f=>fd.append("files",f));return post(fd)};
try{const j=await send(story,files);
/* the worker before 30 Dec 2026 keeps only the first 3 files and doesn't say how many it kept: send the others in a second message */
const kept=j.files==null?3:j.files;let lost=false;if(files.length>kept)try{await send("More photos for: "+title,files.slice(kept))}catch(x){lost=true}
tf.reset();["tkind","trec","tmode","tcirc"].forEach(id=>set(id,kids(id)[0]));pic();show();window.bev&&bev("buyer_story",1);thanks(msg,false,lost?"Some photos didn’t arrive. You can email them to hello@balagerhub.com.":"")}
catch(x){msg.textContent=failed(x)}
btn.disabled=false})}
/* ---------- stories approved in the admin pages (worker GET /trips; ?all=1 also gives experiences) ---------- */
const tw=$("twall");if(tw){const W="https://balager-counter.felleke.workers.dev",el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},
COL={"Gold on black":["#141814","#f5c542"],"Black on gold":["#f5c542","#141814"],Green:["#34d399","#141814"],Clay:["#e07a5f","#141814"],Blue:["#6b9bf2","#141814"],Cream:["#f2f1ec","#141814"]};
const card=s=>{const a=el("article","tcard"),b=el("div","tcb"),src=n=>`${W}/trip-photo?id=${encodeURIComponent(s.id)}&n=${n}`,pics=s.photos||[],exp=s.type==="exp";
if(pics.length){const ph=el("div","tph"),im=el("img");im.loading="lazy";im.alt=s.place?"Photo from "+s.place:"Photo from this story";im.src=src(pics[0]);im.onerror=()=>ph.remove();ph.append(im);a.append(ph);
if(pics.length>1){const th=el("div","tthumbs");pics.forEach((n,i)=>{const t=el("button"),m=el("img");t.type="button";t.setAttribute("aria-label","Show photo "+(i+1));t.setAttribute("aria-pressed",String(!i));m.loading="lazy";m.alt="";m.src=src(n);t.append(m);t.onclick=()=>{im.src=src(n);[...th.children].forEach(x=>x.setAttribute("aria-pressed",String(x===t)))};th.append(t)});b.append(th)}}
const who=el("div","twho"),av=el("span",s.name?"tav":"tav plain",s.name?s.name.split(/\s+/).map(w=>[...w][0]).join("").slice(0,2).toUpperCase():""),c=COL[s.circle]||COL["Gold on black"],n=el("div");if(s.name)av.style.cssText=`background:${c[0]};color:${c[1]};border-color:${c[0]}`;
const m=exp?String(s.at||"").slice(0,7):s.when,w=/^\d{4}-\d{2}$/.test(m)?new Date(m+"-15T12:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"}):"";
n.append(el("b","",s.name||"Anonymous"),el("small","",[s.city&&"Lives in "+s.city,s.place&&"Visited "+s.place,w].filter(Boolean).join(" · ")));who.append(av,n);
const tg=el("div","ttags");tg.append(el("span","",s.kind));if(s.rec)tg.append(el("span","","Recommends: "+s.rec));
/* the "What I wish I had known before" part of an experience gets its own gold box */
const at=exp?s.story.indexOf(WISH):-1,p=el("p","tcut",at<0?s.story:s.story.slice(0,at).trim()),wish=at<0?null:el("div","twish");if(wish){wish.append(el("b","",WISH),s.story.slice(at+WISH.length).trim());wish.hidden=true}
b.append(who,tg,el("h3","tth",s.title),p);if(wish)b.append(wish);const jl=joinLine(el("p","tjoin")," in Addis on balagerhub.com");b.append(jl);a.append(b);
return [a,()=>{if(!wish&&p.scrollHeight<=p.clientHeight+2){p.classList.remove("tcut");return}const r=el("button","tread","Read more");r.type="button";r.setAttribute("aria-expanded","false");r.onclick=()=>{const cut=p.classList.toggle("tcut");if(wish)wish.hidden=cut;r.textContent=cut?"Read more":"Show less";r.setAttribute("aria-expanded",String(!cut))};jl.before(r)}]};
let moved=false,all=[],l=[],i=0;const at=location.hash.length>1&&document.getElementById(location.hash.slice(1));["wheel","touchmove","keydown","pointerdown"].forEach(e=>addEventListener(e,()=>{moved=true},{once:true,passive:true}));
/* the first four: two stories without photos stacked on the left, two with photos beside them (v9.css, .tl and .tp). Without two of each, the newest four in the usual grid */
let four=false;const hasPic=s=>(s.photos||[]).length>0;
const more=()=>{const n=i?6:4,c=l.slice(i,i+n).map(s=>{const x=card(s);if(!i&&four)x[0].classList.add(hasPic(s)?"tp":"tl");return x});i+=n;c.forEach(x=>tw.append(x[0]));c.forEach(x=>x[1]());$("tmore").hidden=i>=l.length};$("tmore").onclick=more;
const note=t=>{$("tnone").textContent=t;$("tnone").hidden=!t};
const draw=f=>{l=all.filter(s=>!f||(s.type||"trip")===f);i=0;const top=[...l.filter(s=>!hasPic(s)).slice(0,2),...l.filter(hasPic).slice(0,2)];four=top.length===4;if(four)l=[...l.filter(s=>top.includes(s)),...l.filter(s=>!top.includes(s))];tw.replaceChildren();more();note(l.length?"":"No stories here yet. Be the first to share yours.")};
let ready=false;$("tfilter").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;[...$("tfilter").children].forEach(x=>x.setAttribute("aria-pressed",String(x===b)));if(ready)draw(b.dataset.f)});
fetch(W+"/trips?all=1").then(r=>r.json()).then(j=>{if(!j.ok||!Array.isArray(j.trips))throw 0;all=j.trips;ready=true;draw($("tfilter").querySelector("[aria-pressed=true]").dataset.f);
/* the stories arrive above the rest of the page: keep someone who came for a section lower down in the right place */
if(at&&!moved)at.scrollIntoView(at.id==="speakup"?{block:"center"}:undefined)}).catch(()=>note("The stories can’t be loaded right now. Please try again later."))}
})();

/* ---------- Talk with Selam (members): the microphone beside the text box, on every page ----------
   A member talks, the worker turns the voice into text (/stt), the question goes through Selam's normal chat (so the calendar
   and the rates answer as usual), and the answer is read out (/tts, or the phone's own voice). The worker checks the members' pass.
   Anyone else sees a card that says what it is. All of it also stays in the chat as text. */
(function(){
const API="https://balager-counter.felleke.workers.dev";
const $=id=>document.getElementById(id);
const sp=$("selam"),slog=$("slog"),form=$("sform"),inp=$("sin");
const mic=$("smic");if(!sp||!slog||!form||!inp||!mic)return;
const pass=()=>{try{return localStorage.getItem("bmpass")||""}catch(e){return""}};
const canRec=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const ETH=/[ሀ-፿]/;
const T={en:{ready:"Tap Talk and ask your question",listen:"Listening… just talk",think:"Thinking…",speak:"Selam is speaking",again:"Your turn: just talk",none:"I didn’t hear anything. Tap Talk to try again.",nomic:"I can’t use the microphone. Allow it in your browser, or type instead.",err:"Sorry, that didn’t work. Tap Talk to try again, or type.",limit:"That’s all the talking for today. You can keep typing.",noaudio:"I can’t read this out loud on this device, so here it is as text.",talk:"Talk",stop:"Done talking",hush:"Stop",back:"Back to typing",you:"You",priv:"Your voice is turned into text and not stored."},
am:{ready:"“ተናገር”ን ይንኩና ጥያቄዎን ይጠይቁ",listen:"እያዳመጥኩ ነው… ይናገሩ",think:"እያሰብኩ ነው…",speak:"ሰላም እየተናገረች ነው",again:"የእርስዎ ተራ ነው፤ ይናገሩ",none:"ምንም አልሰማሁም። እንደገና “ተናገር”ን ይንኩ።",nomic:"ማይክሮፎኑን መጠቀም አልቻልኩም። በብራውዘርዎ ይፍቀዱ ወይም ይጻፉ።",err:"ይቅርታ፣ አልተሳካም። እንደገና ይሞክሩ ወይም ይጻፉ።",limit:"የዛሬው የድምፅ ጥያቄ ገደብ አልቋል። በጽሑፍ መቀጠል ይችላሉ።",noaudio:"በዚህ መሣሪያ ድምፅ ማሰማት አልቻልኩም፤ መልሱ በጽሑፍ ይኸው።",talk:"ተናገር",stop:"ጨርሻለሁ",hush:"አቁም",back:"ወደ መጻፍ",you:"እርስዎ",priv:"ድምፅዎ ወደ ጽሑፍ ይቀየራል፤ አይቀመጥም።"}};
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
function clean(el){const c=el.cloneNode(true);c.querySelectorAll(".ssrc,form,small.sjmsg,a[href='/calendar']").forEach(x=>x.remove());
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
try{const r=await fetch(API+"/tts",{method:"POST",body:JSON.stringify({text,lang:l,pass:pass()})});if(done)return;
if(!r.ok){if(r.status===503)noServer[l]=true;return device()}
const url=URL.createObjectURL(await r.blob());if(done)return;player.src=url;player.onended=()=>fin(true);player.onerror=()=>device();await player.play()}catch(e){if(!done)device()}})}

/* the next answer Selam writes in the chat is the one to read out */
const waiters=[];
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches(".msg.bot")&&!n.classList.contains("typing"))waiters.splice(0).forEach(f=>f(n))}).observe(slog,{childList:true});

/* ---- not a member: a card in the chat ---- */
function card(){const old=slog.querySelector(".svcard");if(old)old.remove();
const pay=window.bhPay||"open",d=document.createElement("div");d.className="svcard";
d.innerHTML=`<h3>Talking with Selam is for members</h3><p>Ask anything out loud, in Amharic or English, and hear the answer back.</p><div class="svcb">${pay==="app"?"":`<a class="n-btn" href="/#membership">${pay==="closed"?"Join the waiting list":"Become a member"}</a>`}<button type="button" class="n-btn line">Keep chatting by text</button></div><a class="svlog" href="/members">Already a member? Log in</a>`;
d.querySelector("button").addEventListener("click",()=>{d.remove();inp.focus()});
slog.appendChild(d);slog.scrollTop=slog.scrollHeight;d.querySelector(".n-btn").focus({preventScroll:true});ev("selam_voice_card")}

/* ---- the call screen ---- */
const vo=document.createElement("div");vo.className="svoice";vo.hidden=true;vo.setAttribute("role","group");vo.setAttribute("aria-label","Talking with Selam");
vo.innerHTML=`<div class="svh"><b>Talking with Selam</b><div class="svlang"><button type="button" data-l="en">EN</button><button type="button" data-l="am" lang="am">አማ</button></div></div>
<div class="svbody"><div class="svav"></div><div class="svbars" aria-hidden="true">${"<i></i>".repeat(15)}</div><div class="svstate" aria-live="polite"></div><div class="svcap"><p class="svyou"></p><p class="svbot"></p></div></div>
<div class="svctl"><button type="button" class="svback"></button><button type="button" class="svgo"></button></div><div class="svpriv"></div>`;
vo.querySelector(".svav").innerHTML='<img src="/v9/media/selam-jebena.svg" width="92" height="92" alt="">';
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
async function listen(){hush();const my=++turn;if(!canRec)return setMode("idle",tr("nomic"));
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
let text="";try{const fd=new FormData();fd.set("pass",pass());fd.set("lang",lang);fd.set("m",mime||"");fd.set("audio",blob,"q");const r=await fetch(API+"/stt",{method:"POST",body:fd});const j=await r.json().catch(()=>({}));if(my!==turn)return;if(r.status===401){close();card();return}if(r.status===429)return setMode("idle",tr("limit"));text=(j&&j.ok&&j.text||"").trim()}catch(e){}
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
mic.addEventListener("click",()=>{if(!pass())return card();open()});
back.addEventListener("click",close);
go.addEventListener("click",()=>{unlock();if(mode==="listen")stopRec(true);else if(mode==="speak"){turn++;hush();listen()}else if(mode==="idle")listen()});
vo.querySelector(".svlang").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;lang=b.dataset.l;try{localStorage.setItem("svlang",lang)}catch(x){}
const was=mode;turn++;stopRec(false);endStream();hush();words();if(was==="listen"||was==="speak")listen();else setMode("idle")});
/* closing Selam ends the call */
new MutationObserver(()=>{if(!sp.classList.contains("open")&&!vo.hidden)close()}).observe(sp,{attributes:true,attributeFilter:["class"]});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!vo.hidden){e.stopImmediatePropagation();close()}},true);
words();
})();
