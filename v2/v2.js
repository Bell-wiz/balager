/* Balager v2: small helpers that run before the shared /app.js.
   PAGEOF is copied from app.js by tools/build_v2.py. */
(function(){
const PAGEOF={how:"guides",roadmap:"guides",moving:"guides",poa:"guides",fayda:"guides",goods:"guides",buyhome:"guides",remains:"guides",links:"guides",ratings:"developers",stories:"developers",verify:"developers",share:"developers",contract:"services",visit:"services",pricing:"services",soon:"services"};
/* sections that have their own page in v2 only */
const V2PAGE={money:"rates",ask:"community",member:"community"};
const pageOf=id=>V2PAGE[id]||PAGEOF[id]||"";
const v2url=id=>"/v2/"+pageOf(id)+"#"+id;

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
const set=d=>{if(d)root.dataset.theme="dark";else delete root.dataset.theme;if(b)b.setAttribute("aria-label",d?"Switch to light theme":"Switch to dark theme");if(m)m.content=d?"#0b0f0c":"#fbf8f2";try{localStorage.setItem("btheme",d?"dark":"light")}catch(e){}};
set(root.dataset.theme==="dark");if(b)b.addEventListener("click",()=>set(root.dataset.theme!=="dark"));

/* count plays of the intro video (it's a plain <video> with its own controls) */
const iv=document.querySelector("#vvideo video");if(iv)iv.addEventListener("play",()=>{window.bev&&bev("intro_video")},{once:true});
/* the news ribbon sticks right under the header (the live CSS assumes the taller live header) */
const hdr=document.querySelector("header.top"),rib=document.getElementById("nribbon");
const pin=()=>{if(hdr&&rib)rib.style.top=hdr.offsetHeight+"px"};pin();addEventListener("resize",pin,{passive:true});
fixHash();
})();

/* ---------- homepage blocks from the v2 brief (Dec 2026). Run once the shared app.js has set up ---------- */
(function(){
/* the live site's "What's new" also asks the worker: give up on it after 5 s so the panel never sits on "Loading…" */
const f0=window.fetch;window.fetch=(u,o)=>{if(typeof u==="string"&&u.includes("workers.dev/news")&&window.AbortController){const c=new AbortController();setTimeout(()=>c.abort(),5000);return f0(u,Object.assign({},o,{signal:c.signal}))}return f0(u,o)};
/* "Be a member" in Selam's nudge goes to the v2 Community page, not the live homepage */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#snmem")&&!document.getElementById("member")){e.stopImmediatePropagation();location.href="/v2/community#member"}},true);

document.addEventListener("DOMContentLoaded",()=>{
const $=id=>document.getElementById(id);
/* app.js keeps its data inside a block, so read what it renders into hidden holders (#amts, #mtable, #devs) */
const txt=el=>el?el.textContent.trim():"";

/* video: a clean cover; the file loads only when someone presses play */
const cv=document.querySelector(".v-cover"),vid=document.querySelector("#vvideo video");
if(cv&&vid){cv.addEventListener("click",()=>{cv.hidden=true;vid.play().catch(()=>{});vid.focus()});vid.addEventListener("play",()=>{cv.hidden=true;window.bev&&bev("intro_video")},{once:true})}

/* best rate today: amount buttons, and each app's rate and fee beside it */
const am=$("vamts"),ha=$("hamt"),src=$("amts"),mt=$("mtable");
if(am&&ha&&src){const val=t=>+t.replace(/[^0-9.]/g,"");
const draw=()=>{const sym=txt($("hsym"))||"$",list=[val(ha.value)].concat([...src.querySelectorAll("button")].map(b=>val(b.textContent))).filter((v,i,a)=>v>0&&a.indexOf(v)===i).sort((a,b)=>a-b),cur=val(ha.value);
am.innerHTML=list.map(v=>`<button type="button" aria-pressed="${v===cur}" data-v="${v}">${sym}${v.toLocaleString("en-US")}</button>`).join("")};
am.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;ha.value=b.dataset.v;ha.dispatchEvent(new Event("input"));draw()});
new MutationObserver(draw).observe(src,{childList:true});draw();
const rows=$("herorows"),addRate=()=>{if(!mt)return;const note={};mt.querySelectorAll("tr").forEach(tr=>{const td=tr.querySelectorAll("td");if(td.length===4)note[txt(td[0].querySelector("b"))]=txt(td[2])});
rows.querySelectorAll(".hrow").forEach(r=>{if(r.querySelector(".v-rate"))return;const n=txt(r.querySelector("b"));if(note[n]){const s=document.createElement("em");s.className="v-rate";s.textContent="Rate "+note[n];r.querySelector("span").appendChild(s);const sm=r.querySelector("small");if(sm)sm.hidden=true}})};
if(rows){new MutationObserver(addRate).observe(rows,{childList:true});new MutationObserver(addRate).observe(mt,{childList:true});addRate()}}

/* developer ratings: the top four with a grade, one card each */
const vd=$("vdevs"),dv=$("devs");
if(vd&&dv){const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cards=[...dv.querySelectorAll("button")].map(b=>{const f=b.querySelector(".fact").cloneNode(true),graded=!!f.querySelector(".chip")&&!/Not enough/.test(txt(f.querySelector(".chip")));f.querySelectorAll(".chip").forEach(c=>c.remove());return {n:txt(b.querySelector("b")),pct:+txt(b.querySelector(".gr>span"))||0,m:txt(b.querySelector(".meta")),f:txt(f),graded}}).filter(d=>d.graded).slice(0,4);
const lvl=p=>p>=70?"strong":p>=55?"avg":"weak";
vd.innerHTML=cards.map(d=>`<article class="v-dev ${lvl(d.pct)}"><div class="v-dev-top"><h3>${esc(d.n)}</h3><span class="v-score"><b>${d.pct}</b>/100</span></div><div class="v-bar" role="img" aria-label="Score ${d.pct} out of 100"><i style="width:${d.pct}%"></i></div><p class="v-dev-m">${esc(d.m)}</p><p class="v-dev-f">${esc(d.f)}</p><div class="v-dev-b"><span>Scored from public records</span><a href="/v2/developers#ratings">See evidence →</a></div></article>`).join("")}

/* homepage membership: carry the email to the full form on the Community page */
const mf=$("vmem");if(mf)mf.addEventListener("submit",e=>{e.preventDefault();const v=mf.querySelector("input").value.trim();location.href="/v2/community?e="+encodeURIComponent(v)+"#member"});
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

/* ---------- Community: become or recommend an inspector (sent by email, like the question form) ---------- */
document.addEventListener("DOMContentLoaded",()=>{
const v=id=>(document.getElementById(id)||{}).value||"",mail=(subj,body,msg)=>{location.href="mailto:hello@balagerhub.com?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(body);const m=document.getElementById(msg);if(m)m.textContent="Your email app should open with it ready. Press Send. If nothing opens, email it to hello@balagerhub.com."};
const fi=document.getElementById("iform");if(fi)fi.addEventListener("submit",e=>{e.preventDefault();window.bev&&bev("inspector_apply",1);
mail("Inspector application: "+v("iname").trim(),`Name: ${v("iname")}\nPhone / WhatsApp: ${v("iphone")}\nCity and areas: ${v("icity")}\nValid ID: ${v("iid")}\nBackground: ${v("ibg")||"(not given)"}\n\nWriting test:\n${v("itest")}\n\nReference: ${v("rname")}, ${v("rphone")} (${v("rrel")})\nNo work for developers, brokers or sellers: yes\n`,"imsg")});
const fr=document.getElementById("rform");if(fr)fr.addEventListener("submit",e=>{e.preventDefault();window.bev&&bev("inspector_recommend",1);
mail("Inspector recommendation: "+v("xname").trim(),`Name: ${v("xname")}\nPhone / WhatsApp: ${v("xphone")}\nCity: ${v("xcity")}\n\nWhy I trust them:\n${v("xwhy")}\n`,"rmsg")});
});
