/* Balager v2: small helpers that run before the shared /app.js.
   PAGEOF is copied from app.js by tools/build_v2.py. */
/* ---------- spam protection for the forms: Cloudflare Turnstile (an invisible "are you human" check) ----------
   TS_KEY is the public site key from Cloudflare → Turnstile. Empty = no check (the worker only insists once its TURNSTILE_SECRET is set). */
const TS_KEY="0x4AAAAAAHCK7wHALS2bvOv5";
window.bhHuman=()=>new Promise(res=>{if(!TS_KEY)return res("");
let done=false;const fin=t=>{if(done)return;done=true;res(t||"");setTimeout(()=>{const b=document.getElementById("bhts");if(b)b.innerHTML=""},300)};
const go=()=>{let b=document.getElementById("bhts");if(!b){b=document.createElement("div");b.id="bhts";document.body.appendChild(b)}b.innerHTML="";const el=document.createElement("div");b.appendChild(el);
try{turnstile.render(el,{sitekey:TS_KEY,appearance:"interaction-only",callback:fin,"error-callback":()=>fin(""),"timeout-callback":()=>fin("")})}catch(e){fin("")}setTimeout(()=>fin(""),45000)};
if(window.turnstile)return go();const s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.async=true;s.onload=go;s.onerror=()=>fin("");document.head.appendChild(s)});
window.bhPost=async(path,fd)=>{const t=await bhHuman();if(t)fd.set("cf-turnstile-response",t);return fetch("https://balager-counter.felleke.workers.dev/"+path,{method:"POST",body:fd})};
/* after joining: new email sign-ups must confirm their address first (the worker answers confirm:true) */
window.bhJoinMsg=j=>j&&j.confirm?"<span class=\"bhcheck\"><span class=\"bhci\" aria-hidden=\"true\">✉</span><span><b>Almost there: check your email.</b> We’ve sent a confirm link from hello@balagerhub.com. Open it to join. Not in your inbox? Look in Spam.</span></span>":"<b>You’re in. Thank you!</b> You’re on our email list. Check your inbox for a welcome email from hello@balagerhub.com.";
/* the confirm link in that email opens balagerhub.com/?confirm=…&t=… */
{const q=new URLSearchParams(location.search),ce=q.get("confirm"),ct=q.get("t");if(ce&&ct){history.replaceState(null,"",location.pathname+location.hash);
const show=(ok)=>{const d=document.createElement("div");d.className="bhconf"+(ok?"":" bad");d.setAttribute("role","status");d.innerHTML=(ok?"<b>You’re confirmed. Welcome to the Balagerhub family!</b> Our welcome email is on its way.":"<b>That confirm link didn’t work.</b> Copy the whole link from the email, or join again below.")+'<button type="button" aria-label="Close">×</button>';d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d);if(ok){try{localStorage.setItem("bmpop","joined");sessionStorage.setItem("mpop","1")}catch(e){}}};
fetch("https://balager-counter.felleke.workers.dev/confirm?json=1&e="+encodeURIComponent(ce)+"&t="+encodeURIComponent(ct)).then(r=>r.json()).then(j=>show(!!j.ok)).catch(()=>show(false))}}
(function(){
const PAGEOF={how:"guides",roadmap:"guides",moving:"guides",poa:"guides",fayda:"guides",goods:"guides",buyhome:"guides",remains:"guides",links:"guides",ratings:"developers",stories:"developers",verify:"developers",share:"developers",contract:"services",visit:"services",pricing:"services",soon:"services",home:"services",request:"services"};
/* sections that have their own page in v2 only */
const V2PAGE={money:"rates",ask:"community",member:"community"};
const pageOf=id=>V2PAGE[id]||PAGEOF[id]||"";
const v2url=id=>"/v9/"+pageOf(id)+"#"+id;

/* the shared app fetches boa.json, cbe.json and news.json relative to the page: point them at the site root */
const f=window.fetch;window.fetch=(u,o)=>f(typeof u==="string"&&/^[a-z]+\.json$/.test(u)?"/"+u:u,o);

/* links to a section on another page stay inside v2 (app.js would send them to the live pages) */
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented)return;
const id=a.getAttribute("href").slice(1);if(!id||document.getElementById(id))return;
e.preventDefault();e.stopImmediatePropagation();location.href=v2url(id)},true);
/* opened with a #section that lives on another v2 page: go there (before app.js sends it to the live page) */
const fixHash=()=>{const id=location.hash.slice(1);if(id&&!document.getElementById(id)&&pageOf(id)){history.replaceState(null,"",location.pathname);location.replace(v2url(id))}};

/* light or dark */
const b=document.getElementById("themeBtn"),root=document.documentElement,m=document.querySelector('meta[name=theme-color]');
const set=d=>{if(d)root.dataset.theme="dark";else delete root.dataset.theme;if(b)b.setAttribute("aria-label",d?"Switch to light theme":"Switch to dark theme");if(m)m.content="#0d1418";if(!root.dataset.lock)try{localStorage.setItem("btheme9",d?"dark":"light")}catch(e){}};
set(root.dataset.theme==="dark");if(b)b.addEventListener("click",()=>set(root.dataset.theme!=="dark"));

/* count plays of the intro video (it's a plain <video> with its own controls) */
const iv=document.querySelector("#vvideo video");if(iv)iv.addEventListener("play",()=>{window.bev&&bev("intro_video")},{once:true});
/* the preview's links stay inside /v9/, also the ones written by scripts */
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href^='/']");if(!a)return;const h=a.getAttribute("href");if(/^\/(rates|developers|services|guides|calendar|community|members|privacy|terms|news|about)(?=[#?\/]|$)/.test(h))a.setAttribute("href","/v9"+h);else if(/^\/(#.*)?$/.test(h))a.setAttribute("href","/v9"+h)},true);
fixHash();
})();

/* ---------- homepage blocks from the v2 brief (Dec 2026). Run once the shared app.js has set up ---------- */
(function(){
/* the live site's "What's new" also asks the worker: give up on it after 5 s so the panel never sits on "Loading…" */
const f0=window.fetch;window.fetch=(u,o)=>{if(typeof u==="string"&&u.includes("workers.dev/news")&&window.AbortController){const c=new AbortController();setTimeout(()=>c.abort(),5000);return f0(u,Object.assign({},o,{signal:c.signal}))}return f0(u,o)};
/* "Be a member" in Selam's nudge goes to the plans on the Services page */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#snmem")){e.stopImmediatePropagation();location.href="/v9/services#pricing"}},true);

document.addEventListener("DOMContentLoaded",()=>{
const $=id=>document.getElementById(id);
/* app.js keeps its data inside a block, so read what it renders into hidden holders (#amts, #mtable, #devs) */
const txt=el=>el?el.textContent.trim():"";

/* video: a clean cover; the file loads only when someone presses play */
const cv=document.querySelector(".v-cover"),vid=document.querySelector("#vvideo video");
if(cv&&vid){cv.addEventListener("click",()=>{cv.hidden=true;vid.play().catch(()=>{});vid.focus()});vid.addEventListener("play",()=>{cv.hidden=true;window.bev&&bev("intro_video")},{once:true})}

/* best rate today: amount buttons, and each app's rate and fee beside it */
const am=$("vamts"),ha=$("hamt"),src=$("amts"),mt=$("mtable");
if(am&&ha&&src){/* (preset buttons: kept for a page that has #vamts) */const val=t=>+t.replace(/[^0-9.]/g,"");
const draw=()=>{const sym=txt($("hsym"))||"$",list=[val(ha.value)].concat([...src.querySelectorAll("button")].map(b=>val(b.textContent))).filter((v,i,a)=>v>0&&a.indexOf(v)===i).sort((a,b)=>a-b),cur=val(ha.value);
am.innerHTML=list.map(v=>`<button type="button" aria-pressed="${v===cur}" data-v="${v}">${sym}${v.toLocaleString("en-US")}</button>`).join("")};
am.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;ha.value=b.dataset.v;ha.dispatchEvent(new Event("input"));draw()});
new MutationObserver(draw).observe(src,{childList:true});draw();
}

const rows=$("herorows"),addRate=()=>{if(!mt)return;const note={};mt.querySelectorAll("tr").forEach(tr=>{const td=tr.querySelectorAll("td");if(td.length===4)note[txt(td[0].querySelector("b"))]=txt(td[2])});
rows.querySelectorAll(".hrow").forEach(r=>{if(r.querySelector(".v-rate"))return;const n=txt(r.querySelector("b"));if(note[n]){const s=document.createElement("em");s.className="v-rate";s.textContent="Rate "+note[n];r.querySelector("span").appendChild(s);const sm=r.querySelector("small");if(sm)sm.hidden=true}})};
if(rows&&mt){new MutationObserver(addRate).observe(rows,{childList:true});new MutationObserver(addRate).observe(mt,{childList:true});addRate()}

/* developer ratings: the top four with a grade, one card each */
const vd=$("vdevs"),dv=$("devs");
if(vd&&dv){const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cards=[...dv.querySelectorAll("button")].map(b=>{const f=b.querySelector(".fact").cloneNode(true),graded=!!f.querySelector(".chip")&&!/Not enough/.test(txt(f.querySelector(".chip")));f.querySelectorAll(".chip").forEach(c=>c.remove());return {n:txt(b.querySelector("b")),pct:+txt(b.querySelector(".gr>span"))||0,m:txt(b.querySelector(".meta")),f:txt(f),graded}}).filter(d=>d.graded).slice(0,4);
const lvl=p=>p>=70?"strong":p>=55?"avg":"weak";
vd.innerHTML=cards.map(d=>`<article class="v-dev ${lvl(d.pct)}"><div class="v-dev-top"><h3>${esc(d.n)}</h3><span class="v-score"><b>${d.pct}</b>/100</span></div><div class="v-bar" role="img" aria-label="Score ${d.pct} out of 100"><i style="width:${d.pct}%"></i></div><p class="v-dev-m">${esc(d.m)}</p><p class="v-dev-f">${esc(d.f)}</p><div class="v-dev-b"><span>Scored from public records</span><a href="/v9/developers#ratings">See evidence →</a></div></article>`).join("")}

/* homepage membership: carry the email to the full form on the Community page */
const mf=$("vmem");if(mf)mf.addEventListener("submit",e=>{e.preventDefault();const v=mf.querySelector("input").value.trim();location.href="/v9/community?e="+encodeURIComponent(v)+"#member"});
const me=$("memail"),qe=new URLSearchParams(location.search).get("e");if(me&&qe&&!me.value)me.value=qe;
});
})();

/* ---------- developer ratings page: one clear card per developer (v2 brief) ---------- */
document.addEventListener("DOMContentLoaded",()=>{
const dv=document.getElementById("devs"),dd=document.getElementById("ddetail");if(!dv||!dd||dv.hidden)return;
const MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11},checked={};
/* the newest dated item in each developer's evidence trail: open each card's detail once, quietly */
const siv=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){};
const btns=()=>[...dv.querySelectorAll("button")],sel=Math.max(0,btns().findIndex(b=>b.getAttribute("aria-pressed")==="true"));
btns().forEach((_,i)=>{const b=btns()[i];if(!b)return;const n=(b.querySelector("b")||{}).textContent;b.click();let best=null;
dd.querySelectorAll(".trail .d").forEach(x=>{const m=/(\d{1,2}) (\w{3}) (\d{4})/.exec(x.textContent);if(m&&MON[m[2]]!=null){const t=new Date(+m[3],MON[m[2]],+m[1]);if(!best||t>best)best=t}});
if(best)checked[n]=best.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})});
if(btns()[sel])btns()[sel].click();Element.prototype.scrollIntoView=siv;
const deco=()=>btns().forEach(b=>{if(b.dataset.v2)return;b.dataset.v2=1;const n=(b.querySelector("b")||{}).textContent,p=+((b.querySelector(".gr>span")||{}).textContent)||0,graded=!/Not enough/.test(b.textContent);
b.classList.add(!graded?"none":p>=70?"strong":p>=55?"avg":"weak");
const f=document.createElement("span");f.className="v-devfoot";f.innerHTML=`<span>${checked[n]?"Last checked "+checked[n]:""}</span><span class="v-ev">See evidence →</span>`;b.appendChild(f)});
new MutationObserver(deco).observe(dv,{childList:true});deco();
});

/* ---------- Community: recommend an inspector (sent by email, like the question form) ---------- */
document.addEventListener("DOMContentLoaded",()=>{
const f=document.getElementById("rform");if(!f)return;const v=id=>(document.getElementById(id)||{}).value.trim();
f.addEventListener("submit",e=>{e.preventDefault();window.bev&&bev("inspector_recommend",1);
location.href="mailto:hello@balagerhub.com?subject="+encodeURIComponent("Inspector recommendation: "+v("xname"))+"&body="+encodeURIComponent(`Name: ${v("xname")}\nCity: ${v("xcity")}\nPhone / WhatsApp: ${v("xphone")}\n`);
const m=document.getElementById("rmsg");if(m)m.textContent="Your email app should open with it ready. Press Send. If nothing opens, email it to hello@balagerhub.com."});
});

/* ---------- Ethiopian calendar: date conversion for every page (the Guides menu shows today's date; /calendar uses it too) ---------- */
(function(){
const g2j=(y,m,d)=>{const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045};
const j2e=j=>{const r=(j-1723856)%1461,n=r%365+365*Math.floor(r/1460);return{y:4*Math.floor((j-1723856)/1461)+Math.floor(r/365)-Math.floor(r/1460),m:Math.floor(n/30)+1,d:n%30+1}};
const e2j=(y,m,d)=>1723856+365*y+Math.floor(y/4)+30*(m-1)+d-1;
const j2g=j=>{const a=j+32044,b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4),d=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*d/4),m=Math.floor((5*e+2)/153);return new Date(Date.UTC(100*b+d-4800+Math.floor(m/10),m+3-12*Math.floor(m/10)-1,e-Math.floor((153*m+2)/5)+1))};
const AM=["መስከረም","ጥቅምት","ኅዳር","ታኅሣሥ","ጥር","የካቲት","መጋቢት","ሚያዝያ","ግንቦት","ሰኔ","ሐምሌ","ነሐሴ","ጳጉሜ"];
const EN=["Meskerem","Tikimt","Hidar","Tahsas","Tir","Yekatit","Megabit","Miyazia","Ginbot","Sene","Hamle","Nehase","Pagume"];
const E={AM,EN,g2j,j2e,e2j,j2g,
  /* Gregorian Date (UTC midnight) -> {y,m,d} Ethiopian */
  toEth:g=>j2e(g2j(g.getUTCFullYear(),g.getUTCMonth()+1,g.getUTCDate())),
  /* Ethiopian -> Gregorian Date (UTC midnight) */
  toGreg:(y,m,d)=>j2g(e2j(y,m,d)),
  /* days in an Ethiopian month: 30, Pagume 5 or 6 (6 when the year is one before a multiple of 4) */
  monthDays:(y,m)=>m<13?30:(y%4===3?6:5),
  today:()=>{const n=new Date();return new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))}};
window.EthCal=E;
const fill=()=>{const t=E.toEth(E.today());document.querySelectorAll("[data-ethtoday]").forEach(el=>{el.textContent=(el.dataset.ethtoday==="en"?EN[t.m-1]:AM[t.m-1])+" "+t.d+", "+t.y})};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",fill):fill();
})();

/* ---------- Membership pop-up (Dec 2026): asks a few seconds after a visitor arrives, once per visit.
   "Not now" or × waits 7 days; anyone who has joined (here, on /community or in Selam) never sees it again.
   Not shown on the Community page (it has the full form), the members' page, the terms or the privacy page, or to a signed-in member. ---------- */
(function(){
const DELAY=6000,WAIT_DAYS=7,box=document.getElementById("mpop");if(!box)return;
const p=location.pathname.replace(/^\/v9/,"").replace(/\.html$/,"");if(/^\/(community|privacy|terms|members|lab)\b/.test(p)||location.hash==="#member")return;
const get=(s,k)=>{try{return s.getItem(k)}catch(e){return null}},put=(s,k,v)=>{try{s.setItem(k,v)}catch(e){}};
const st=get(localStorage,"bmpop");if(get(localStorage,"bmpass")||st==="joined"||(st&&Date.now()-+st<WAIT_DAYS*864e5)||get(sessionStorage,"mpop"))return;
const $=id=>document.getElementById(id),form=$("mpform"),msg=$("mpmsg");let back=null,tries=0;
/* wait while Selam, Simple mode, the menu, What's new or the iPhone tip is open */
const busy=()=>document.querySelector("#selam.open,#simple.open,html.menuopen,#iosTip:not([hidden])")||($("nshade")&&!$("nshade").hidden);
const open=()=>{if(busy()){if(++tries<10)setTimeout(open,3000);return}
put(sessionStorage,"mpop","1");const n=$("snudge");if(n)n.classList.remove("show");
back=document.activeElement;box.hidden=false;requestAnimationFrame(()=>box.classList.add("show"));form.focus({preventScroll:true});window.bev&&bev("member_popup")};
const close=joined=>{if(!joined)put(localStorage,"bmpop",String(Date.now()));box.classList.remove("show");setTimeout(()=>{box.hidden=true},250);if(back&&back.focus)try{back.focus({preventScroll:true})}catch(e){}};
$("mpx").addEventListener("click",()=>close());$("mplater").addEventListener("click",()=>close());$("mpshade").addEventListener("click",()=>close());
box.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
form.addEventListener("submit",async e=>{e.preventDefault();const btn=form.querySelector("button[type=submit]");
const fd=new FormData();fd.set("email",$("mpemail").value.trim());fd.set("newsletter","1");fd.set("waitlist","1");fd.set("website",$("mphp").value);
btn.disabled=true;msg.textContent="Joining…";
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){put(localStorage,"bmpop","joined");form.classList.add("done");msg.innerHTML=bhJoinMsg(j);$("mplater").textContent="Close";if(window.bev){bev("join_member",1);bev("member_popup_join",1)}if(!j.confirm)setTimeout(()=>close(true),5000)}
else{msg.textContent=j.error||"Sorry, that didn’t work. Please try again, or email hello@balagerhub.com.";btn.disabled=false}}
catch(x){msg.textContent="Sorry, that didn’t go through (no connection?). Please try again.";btn.disabled=false}});
setTimeout(open,DELAY);
})();

/* ---------- Become a member (homepage, Dec 2026): email or WhatsApp number, into the membership waiting list ---------- */
(function(){const f=document.getElementById("bhform");if(!f)return;const inp=document.getElementById("bhcontact"),note=document.getElementById("bhnote"),btn=f.querySelector("button");
f.addEventListener("submit",async e=>{e.preventDefault();const v=inp.value.trim(),isMail=v.includes("@"),ph=v.replace(/[\s\-().]/g,"");
if(!isMail&&!/^\+?\d{7,15}$/.test(ph)){note.textContent="Please enter an email address, or a WhatsApp number with country code (for example +1 332 248 7854).";inp.focus();return}
const fd=new FormData();fd.set(isMail?"email":"whatsapp",isMail?v:ph);fd.set("newsletter","1");fd.set("waitlist","1");fd.set("website",document.getElementById("bhhp").value);
btn.disabled=true;note.textContent="Joining…";
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){f.remove();try{localStorage.setItem("bmpop","joined")}catch(x){}window.bev&&bev("join_member",1);
note.innerHTML=isMail?(j.confirm?bhJoinMsg(j):"<b>Welcome to the Balagerhub family.</b> Check your inbox for our welcome email from hello@balagerhub.com."):"<b>Welcome to the Balagerhub family.</b> We’ll message you on WhatsApp.";}
else{note.textContent=j.error||"Sorry, that didn’t work. Please try again, or email hello@balagerhub.com.";btn.disabled=false}}
catch(x){note.textContent="Sorry, that didn’t go through (no connection?). Please try again.";btn.disabled=false}});
inp.addEventListener("input",()=>{inp.autocomplete=/^[+\d]/.test(inp.value)?"tel":"email"})})();

/* ---------- Paid membership (Stripe) ----------
   TO OPEN PAYMENTS: paste the two LIVE Stripe payment links and the customer portal link, then set open to true.
   While open is false visitors see the waiting list. /services?paytest=1#pricing shows the buttons with the Stripe sandbox links
   (no real money); add ?paytest=0 to leave that test view. */
const PAID={open:false,month:"https://buy.stripe.com/8x26oGePt3nydeU4Isew800",year:"https://buy.stripe.com/7sY00igXB9LW4Io8YIew801",portal:"https://billing.stripe.com/p/login/8x26oGePt3nydeU4Isew800",
test:{month:"https://buy.stripe.com/test_eVq7sK7mNa8e6bq1EK2VG00",year:"https://buy.stripe.com/test_cNieVc36xcgm2ZefvA2VG01"}};
document.addEventListener("DOMContentLoaded",()=>{
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){return null}};
const q=new URLSearchParams(location.search).get("paytest");if(q!==null)ss("paytest",q==="1"?"1":"");
if(/^android-app:/.test(document.referrer))ss("inapp","1");/* the Android app: Google Play has its own rules on selling subscriptions, so no payment buttons there */
const test=ss("paytest")==="1",links=test?PAID.test:PAID,on=test||(PAID.open&&PAID.month&&PAID.year),state=!on?"closed":ss("inapp")?"app":"open";
document.querySelectorAll("[data-pay]").forEach(el=>{el.hidden=el.dataset.pay!==state});
if(state==="open")document.querySelectorAll("[data-plan]").forEach(a=>{a.href=links[a.dataset.plan];a.rel="noopener";a.addEventListener("click",()=>window.bev&&bev("pay_"+a.dataset.plan))});
if(test){const d=document.createElement("div");d.className="paytest";d.innerHTML='Test view: payments here use Stripe’s sandbox, no real money. <a href="?paytest=0">Leave</a>';document.body.appendChild(d)}

/* the members' page: sign in with an emailed link, then the worker sends the members-only content */
const box=document.getElementById("mbox");if(!box)return;
const $=id=>document.getElementById(id),KEY="bmpass",get=()=>{try{return localStorage.getItem(KEY)||""}catch(e){return""}},put=v=>{try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(e){}};
let pass=get();
const api=(what,o)=>{const fd=new FormData();for(const k in o)fd.set(k,o[k]);return fetch("https://balager-counter.felleke.workers.dev/member/"+what,{method:"POST",body:fd}).then(async r=>({status:r.status,...await r.json().catch(()=>({}))}))};
const view=v=>["load","in","page"].forEach(x=>{$("m-"+x).hidden=x!==v});
const say=(t,bad)=>{const m=$("mnote");m.textContent=t;m.hidden=!t;m.classList.toggle("bad",!!bad)};
const date=s=>new Date(s).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
const links2=t=>t.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g,u=>`<a href="${u}" rel="noopener" target="_blank">${u}</a>`);
const KIND={evidence:"Developer evidence",letter:"Members’ newsletter",note:"Note"};
const show=m=>{$("mhello").textContent=m.name?"Selam, "+m.name.trim().split(/\s+/)[0]:"Selam";
$("mplan").textContent=(m.plan==="year"?"Yearly membership, $79 a year":m.plan==="month"?"Monthly membership, $7.99 a month":"Membership")+(m.ends?`. It ends on ${date(m.ends)} and won’t renew.`:m.until?`. Renews on ${date(m.until)}.`:".")+(m.test?" (Test payment)":"");
$("mlate").hidden=!m.late;$("mmail").textContent=m.email;$("malerts").checked=m.alerts;
const p=$("mportal");if(PAID.portal&&!m.test)p.href=PAID.portal+"?prefilled_email="+encodeURIComponent(m.email);else p.href="mailto:hello@balagerhub.com?subject="+encodeURIComponent("My membership");p.textContent=PAID.portal&&!m.test?"Cancel, change plan or card":"Email us to change or cancel";
$("mposts").innerHTML=m.posts.length?m.posts.map(x=>`<article class="mpost"><div class="small">${KIND[x.kind]||"Note"} · ${date(x.at)}</div><h3>${links2(x.title)}</h3><div class="mbody">${links2(x.body)}</div></article>`).join(""):'<p class="v-sub">The first members’ notes will appear here soon. We’ll email you when they do.</p>';view("page")};
const load=async()=>{view("load");try{const m=await api("me",{pass});if(m.ok)return show(m);
if(m.status===401){put("");pass="";say("Please sign in again. If your membership has ended, you can rejoin on the plans page.")}else say("We couldn’t open your page right now. Please try again in a few minutes.",true)}catch(e){say("No connection. Please check your internet and reload the page.",true)}view("in")};
(async()=>{const h=/^#in=(.+)$/.exec(location.hash);
if(h){history.replaceState(null,"",location.pathname);try{const s=await api("session",{link:h[1]});if(s.ok){pass=s.pass;put(pass)}else if(!pass){say("That sign-in link has expired or was cut short. Ask for a new one below.",true);return view("in")}}catch(e){say("No connection. Please open the link from your email again.",true);return view("in")}}
if(pass)return load();
if(new URLSearchParams(location.search).get("paid"))say("Thank you, your payment went through on Stripe. Enter the email you paid with and we’ll send your sign-in link. A bank payment can take a few days to clear.");
view("in")})();
$("msign").addEventListener("submit",async e=>{e.preventDefault();const b=$("msign").querySelector("button");b.disabled=true;say("Sending…");
try{const fd=new FormData();fd.set("email",$("msemail").value.trim());const r=await bhPost("member/login",fd),j=await r.json().catch(()=>({}));
if(j.ok){say("Check your email. If that address has an active membership, a sign-in link is on its way from hello@balagerhub.com. Not in your inbox? Look in Spam.");window.bev&&bev("member_signin",1)}else say(j.error||"Sorry, that didn’t work. Please try again.",true)}catch(x){say("Sorry, that didn’t go through (no connection?). Please try again.",true)}b.disabled=false});
$("malerts").addEventListener("change",async e=>{const c=e.target,want=c.checked,st=$("malst");c.disabled=true;let ok=false;try{ok=(await api("alerts",{pass,on:want?"1":"0"})).ok}catch(x){}
c.disabled=false;if(!ok)c.checked=!want;st.textContent=ok?"Saved.":"That didn’t save. Please try again."});
window.addEventListener("hashchange",()=>{if(/^#in=/.test(location.hash))location.reload()});
$("mout").addEventListener("click",()=>{put("");pass="";$("mposts").innerHTML="";say("You’re signed out on this browser.");view("in")});
});

/* ---------- PREVIEW ONLY: today's highest and lowest rate, worked out here until the new worker answers /rates.
   Remove this when payments open. No app or bank is named on the page. ---------- */
window.bhPreviewRates=async FROM=>{const get=(u,ms)=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null),W="https://balager-counter.felleke.workers.dev";
const [live,b1,b2,board]=await Promise.all([get(W+"/apps"),get("/boa.json"),get("/cbe.json"),get("https://forex.mabellesystems.com/rates.json")]);
const from={},cash={},old=(a,d)=>Date.now()-Date.parse(a)>d*864e5,REF={US:500,GB:400,CA:700,EU:500,AE:2000,SA:2000},two=v=>+v.toFixed(2);
for(const k in FROM){const f=FROM[k],v=[];[b1,b2].forEach(b=>{const r=b&&b.rates&&b.rates[f.c];if(r&&r.rate>0&&!old(b.board,4))v.push(r.rate)});
Object.values(live||{}).forEach(a=>{if(!a||!a.rates||old(a.at,1.25))return;const q=f.cc.map(c=>a.rates[c]).filter(t=>t&&t.rate>0&&(!t.cur||t.cur===f.c)).sort((x,y)=>y.rate-x.rate)[0];if(q)v.push(Math.max(0,(REF[k]*(1-(q.feePct||0)/100)-(q.fee||0))*q.rate)/REF[k])});
v.sort((x,y)=>y-x);from[k]={high:v.length?two(v[0]):null,low:v.length>1?two(v[v.length-1]):null}}
const d=board&&board.days&&board.days[0];if(d)Object.values(FROM).forEach(({c})=>{const q=Object.values(d.quotes||{}).map(x=>x.rates&&x.rates[c]&&x.rates[c].buy).filter(x=>x>0);cash[c]={nbe:d.nbe&&d.nbe[c],nbeDate:d.date,date:d.date,high:q.length?Math.max(...q):null,low:q.length>1?Math.min(...q):null}});
return{ok:Object.values(from).some(x=>x.high),at:new Date().toISOString(),from,cash}};
