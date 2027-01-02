/* Balager v2: small helpers that run before the shared /app.js.
   PAGEOF must match the one in app.js. */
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
const V2PAGE={money:"rates",ask:"community",member:"community",membership:""};
const pageOf=id=>V2PAGE[id]||PAGEOF[id]||"";
const v2url=id=>"/"+pageOf(id)+"#"+id;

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
fixHash();
})();

/* ---------- homepage blocks from the v2 brief (Dec 2026). Run once the shared app.js has set up ---------- */
(function(){
/* the live site's "What's new" also asks the worker: give up on it after 5 s so the panel never sits on "Loading…" */
const f0=window.fetch;window.fetch=(u,o)=>{if(typeof u==="string"&&u.includes("workers.dev/news")&&window.AbortController){const c=new AbortController();setTimeout(()=>c.abort(),5000);return f0(u,Object.assign({},o,{signal:c.signal}))}return f0(u,o)};
/* "Be a member" in Selam's nudge goes to the membership block */
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#snmem")){e.stopImmediatePropagation();const n=document.getElementById("snno");if(n)n.click();bhMembership()}},true);
/* every "Become a member" button: to the membership block on this page, or to the one on the homepage */
function bhMembership(){const m=document.getElementById("membership");if(!m){location.href="/#membership";return}
const c=document.getElementById("selam");if(c&&c.classList.contains("open")&&innerWidth<700)document.getElementById("sclose").click();
const p=document.getElementById("mpop");if(p&&!p.hidden)document.getElementById("mplater").click();
if(location.hash!=="#membership")history.pushState(null,"","#membership");m.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"start"})}
/* opened with #membership (or an old link to the plans or the member form): stay on it while the page above it fills in, until the visitor scrolls */
if(/^#(membership|pricing|member)$/.test(location.hash)){let moved=false;["wheel","touchmove","keydown","pointerdown"].forEach(t=>addEventListener(t,()=>{moved=true},{once:true,passive:true}));
const at=()=>{const m=document.getElementById("membership");if(m&&!moved)m.scrollIntoView()};addEventListener("load",()=>[0,300,900,1800].forEach(t=>setTimeout(at,t)))}
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href="/#membership"],a[href="#membership"]:not([data-plan])');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();bhMembership()},true);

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
vd.innerHTML=cards.map(d=>`<article class="v-dev ${lvl(d.pct)}"><div class="v-dev-top"><h3>${esc(d.n)}</h3><span class="v-score"><b>${d.pct}</b>/100</span></div><div class="v-bar" role="img" aria-label="Score ${d.pct} out of 100"><i style="width:${d.pct}%"></i></div><p class="v-dev-m">${esc(d.m)}</p><p class="v-dev-f">${esc(d.f)}</p><div class="v-dev-b"><span>Scored from public records</span><a href="/developers#ratings">See evidence →</a></div></article>`).join("")}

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

/* ---------- Ethiopian calendar: dates, holidays and fasts for every page (the Guides menu shows today's date; /calendar and Selam use it too) ---------- */
/* CALENDAR RULES: this block is the same, word for word, in v9/site.js and counter/worker.js (counter/test-calendar.mjs checks it). The calendar page and Selam both answer from it. */
const BhCal = (() => {
  const g2j = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
  const j2e = j => { const r = (j - 1723856) % 1461, n = r % 365 + 365 * Math.floor(r / 1460); return { y: 4 * Math.floor((j - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460), m: Math.floor(n / 30) + 1, d: n % 30 + 1 }; };
  const e2j = (y, m, d) => 1723856 + 365 * y + Math.floor(y / 4) + 30 * (m - 1) + d - 1;
  const j2g = j => { const a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4), d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153); return new Date(Date.UTC(100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10) - 1, e - Math.floor((153 * m + 2) / 5) + 1)); };
  const AM = ["መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት", "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜ"];
  const EN = ["Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit", "Miyazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"];
  const E = { AM, EN, g2j, j2e, e2j, j2g,
    toEth: g => j2e(g2j(g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate())), /* Gregorian Date (UTC midnight) -> {y,m,d} Ethiopian */
    toGreg: (y, m, d) => j2g(e2j(y, m, d)), /* Ethiopian -> Gregorian Date (UTC midnight) */
    monthDays: (y, m) => m < 13 ? 30 : (y % 4 === 3 ? 6 : 5), /* Pagume has 6 days when the year is one before a multiple of 4 */
    today: () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); } };
  const iso = d => d.toISOString().slice(0, 10), D = s => new Date(s + "T00:00:00Z"), plus = (s, n) => iso(new Date(D(s).getTime() + n * 864e5)), g8 = (y, m, d) => iso(E.toGreg(y, m, d));

  /* Holidays and fasts, worked out for any Ethiopian year. Movable feasts and fasts come from Bahire Hasab (ባሕረ ሃሳብ); fixed ones from their Ethiopian dates;
     Muslim holidays from the tabular Hijri calendar, marked expected (exp) because they depend on the moon.
     Bahire Hasab for year y E.C.: Wenber, Metqe, Beale Metqe and its Tewsak give Mebaja Hamer, the day of Nineveh; every movable date counts from Nineveh */
  function nineveh(y) { const wenber = (5500 + y - 1) % 19, metqe = (wenber * 19) % 30 || 30, mm = metqe > 14 ? 1 : 2, tewsak = [7, 6, 5, 4, 3, 2, 8][E.toGreg(y, mm, metqe).getUTCDay()];
    return iso(new Date(E.toGreg(y, mm + 4, 1).getTime() + (metqe + tewsak - 1) * 864e5)); }
  const hijri = (hy, hm, hd) => iso(j2g(hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439)); /* can be a day or two off the sighted moon */
  const MOON = { "2027": { fitr: "2027-03-10", adha: "2027-05-17", mawlid: "2027-08-15" } }; /* announced or published dates override the table */
  const years = {};
  function yearEv(y) {
    if (years[y]) return years[y];
    const N = nineveh(y), F = plus(N, 69), first = g8(y, 1, 1), last = plus(g8(y + 1, 1, 1), -1), genna = g8(y, 4, y % 4 === 0 ? 28 : 29), ev = [
      { t: "holiday", n: "Enkutatash", a: "እንቁጣጣሽ", o: "Ethiopian New Year " + y + " · public holiday", from: first },
      { t: "holiday", n: "Meskel", a: "መስቀል", o: "Finding of the True Cross · public holiday", from: g8(y, 1, 17) },
      { t: "fast", n: "Tsome Nebiyat", a: "ጾመ ነቢያት", o: "Advent fast", from: g8(y, 3, 15), to: plus(genna, -1) },
      { t: "holiday", n: "Genna", a: "ገና", o: "Ethiopian Christmas · public holiday", from: genna },
      { t: "holiday", n: "Ketera", a: "ከተራ", o: "Eve of Timket (Tir 10) · tabots go to the water", from: g8(y, 5, 10) },
      { t: "fast", n: "Tsome Gehad", a: "ጾመ ገሀድ", o: "One-day fast, eve of Timket", from: g8(y, 5, 10) },
      { t: "holiday", n: "Timket", a: "ጥምቀት", o: "Epiphany · public holiday", from: g8(y, 5, 11) },
      { t: "fast", n: "Fast of Nineveh", a: "ጾመ ነነዌ", o: "3 days", from: N, to: plus(N, 2) },
      { t: "holiday", n: "Adwa Victory Day", a: "የዓድዋ ድል", o: "Public holiday", from: g8(y, 6, 23) },
      { t: "fast", n: "Abiy Tsom (Hudade)", a: "ዐቢይ ጾም", o: "Great Lent · 55 days", from: plus(N, 14), to: plus(F, -1) },
      { t: "holiday", n: "Debre Zeit", a: "ደብረ ዘይት", o: "Mid-Lent Sunday", from: plus(N, 41) },
      { t: "holiday", n: "Hosanna", a: "ሆሳዕና", o: "Palm Sunday", from: plus(N, 62) },
      { t: "holiday", n: "Siklet", a: "ስቅለት", o: "Good Friday · public holiday", from: plus(N, 67) },
      { t: "holiday", n: "Fasika", a: "ፋሲካ", o: "Easter · public holiday", from: F },
      { t: "free", n: "No-fasting period", a: "በዓለ ሃምሳ", o: "50 days from Fasika to Peraklitos · no Wednesday or Friday fast", from: F, to: plus(F, 49) },
      { t: "holiday", n: "Patriots’ Victory Day", a: "የአርበኞች ቀን", o: "Public holiday", from: g8(y, 8, 27) },
      { t: "holiday", n: "Erget", a: "ዕርገት", o: "Ascension", from: plus(F, 39) },
      { t: "holiday", n: "Derg Downfall Day", a: "ግንቦት 20", o: "Public holiday", from: g8(y, 9, 20) },
      { t: "holiday", n: "Peraklitos", a: "ጰራቅሊጦስ", o: "Pentecost", from: plus(F, 49) },
      { t: "fast", n: "Tsome Hawaryat", a: "ጾመ ሐዋርያት", o: "Fast of the Apostles (Sene Tsom)", from: plus(F, 50), to: g8(y, 11, 4) },
      { t: "fast", n: "Tsome Filseta", a: "ጾመ ፍልሰታ", o: "Fast of the Assumption · 15 days", from: g8(y, 12, 1), to: g8(y, 12, 15) }];
    const may1 = +first.slice(0, 4) + 1 + "-05-01"; if (may1 >= first && may1 <= last) ev.push({ t: "holiday", n: "International Labour Day", a: "የሠራተኞች ቀን", o: "Public holiday", from: may1 });
    const hy0 = Math.floor((+first.slice(0, 4) + 1 - 622) * 33 / 32) - 1;
    for (let hy = hy0; hy <= hy0 + 2; hy++) for (const [k, m, d, n, a, o] of [["fitr", 10, 1, "Eid al-Fitr", "ኢድ አል ፈጥር", "End of Ramadan · public holiday"], ["adha", 12, 10, "Eid al-Adha", "አረፋ", "Public holiday"], ["mawlid", 3, 12, "Mawlid", "መውሊድ", "Prophet’s birthday · public holiday"]]) {
      let s = hijri(hy, m, d); const w = MOON[s.slice(0, 4)] && MOON[s.slice(0, 4)][k]; if (w && Math.abs(D(w) - D(s)) < 5 * 864e5) s = w;
      if (s >= first && s <= last) ev.push({ t: "holiday", n, a, o, from: s, exp: true });
    }
    ev.sort((p, q) => p.from < q.from ? -1 : p.from > q.from ? 1 : 0); ev.fasika = F; return years[y] = ev;
  }
  const evAt = s => yearEv(E.toEth(D(s)).y);
  const during = (s, t) => evAt(s).find(e => e.t === t && s >= e.from && s <= (e.to || e.from)) || null;
  const inFast = s => during(s, "fast"), noFast = s => during(s, "free"), holiday = s => evAt(s).find(e => e.t === "holiday" && e.from === s) || null;
  /* Wednesday and Friday are fast days all year, except the 50 days from Fasika to Peraklitos, and Genna and Timket themselves */
  const wedfri = s => { const w = D(s).getUTCDay(); return (w === 3 || w === 5) && !noFast(s) && !evAt(s).some(e => e.from === s && /^(Genna|Timket)$/.test(e.n)); };

  /* ---- Selam's calendar answers: worked out from the rules above, never guessed ---- */
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], MONAM = ["ጃንዋሪ", "ፌብሩዋሪ", "ማርች", "ኤፕሪል", "ሜይ", "ጁን", "ጁላይ", "ኦገስት", "ሴፕቴምበር", "ኦክቶበር", "ኖቬምበር", "ዲሴምበር"];
  const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], DAYAM = ["እሑድ", "ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"];
  const say = (s, am) => { const g = D(s), e = E.toEth(g); return am ? `${DAYAM[g.getUTCDay()]}፣ ${AM[e.m - 1]} ${e.d} ቀን ${e.y} ዓ.ም. (እ.ኤ.አ. ${MONAM[g.getUTCMonth()]} ${g.getUTCDate()}፣ ${g.getUTCFullYear()})` : `${DAY[g.getUTCDay()]}, ${g.getUTCDate()} ${MON[g.getUTCMonth()]} ${g.getUTCFullYear()} (${EN[e.m - 1]} ${e.d}, ${e.y} in the Ethiopian calendar)`; };
  const plain = q => " " + String(q).toLowerCase().replace(/[’']/g, "").replace(/[ሐኀኃሓ]/g, "ሀ").replace(/ሑ|ኁ/g, "ሁ").replace(/ኅ|ሕ/g, "ህ").replace(/ሠ/g, "ሰ").replace(/ሣ/g, "ሳ").replace(/ሥ/g, "ስ").replace(/[ዐዓኣ]/g, "አ").replace(/ዕ/g, "እ").replace(/ፆ/g, "ጾ").replace(/ፀ/g, "ጸ").replace(/[፣።፤፧?!.,;:()"]/g, " ").replace(/\s+/g, " ") + " ";
  const NAMES = [[/enkutatash|ethiopian new year|እንቁጣጣሽ|አዲስ አመት/, "Enkutatash"], [/meskel(?!em|erem)|መስቀል/, "Meskel"], [/nebiyat|advent|ነቢያት|ነብያት|የገና ጾም|gena fast|genna fast|christmas fast/, "Tsome Nebiyat"], [/\bgenn?a\b|ethiopian christmas|christmas|የገና|ገና (በአል|መቼ)|(ዛሬ|ነገ) ገና/, "Genna"], [/gehad|gahad|ገሀድ|ገሃድ/, "Tsome Gehad"], [/ketera|ከተራ/, "Ketera"], [/timket|timkat|epiphany|ጥምቀት/, "Timket"],
    [/nineveh|nenewe|ነነዌ/, "Fast of Nineveh"], [/\badwa|አድዋ/, "Adwa Victory Day"], [/abiy tsom|hudade|great lent|\blent\b|አብይ ጾም|አቢይ ጾም|ሁዳዴ/, "Abiy Tsom (Hudade)"], [/hosanna|hosaena|palm sunday|ሆሳእና/, "Hosanna"], [/siklet|good friday|ስቅለት/, "Siklet"], [/fasika|easter|ፋሲካ|ትንሳኤ/, "Fasika"], [/hawaryat|apostles|sene tsom|ሀዋርያት|ሰኔ ጾም/, "Tsome Hawaryat"], [/filseta|assumption|ፍልሰታ/, "Tsome Filseta"],
    [/peraklitos|paraclete|pentecost|ጰራቅሊጦስ/, "Peraklitos"], [/eid al.?fit|ኢድ አል ?ፈጥር/, "Eid al-Fitr"], [/eid al.?adha|arafa|አረፋ/, "Eid al-Adha"], [/mawlid|መውሊድ/, "Mawlid"]];
  const FASTW = /\bfasting\b|\bfasts\b|\btsome?\b|\bwe fast\b|\b(which|what|orthodox|lent|advent) fast\b(?! (way|one|option|transfer|delivery|service|app|route|answer|internet|loan|money))|\bthe fast (start|end|begin|is|now|today)|\bfast days?\b|\bfast (today|tomorrow|now|on|of)\b|ጾም|ጾመ|ጾሙ|ይጾማል|እንጾማለን/, HOLW = /holidays?\b|በአል|በአላት/, ASK = /\bwhen\b|\bnext\b|\btoday|\bnow\b|\btomorrow|\bis (it|there|this)\b|what (day|date)|which (day|date)|\bdate of\b|\bstarts?\b|\bends?\b|\bbegins?\b|how (long|many days)|መቼ|ዛሬ|አሁን|ነገ |ቀጣይ|የሚቀጥለው|ስንት|ይጀምራል|ያበቃል|ያልቃል/, MONEY = /dollar|birr|\brates?\b|price|cost|\bsend|money|transfer|deliver|\$|ዶላር|ብር|ምንዛሪ|ዋጋ|ገንዘብ|ክፍያ/, PLACE = /square|museum|street|hotel|gift|customs|አደባባይ|ሙዚየም/;
  const DATEQ = /(what|which).{0,24}\b(date|day|month|year)\b.{0,30}\b(today|now)\b|(what|which) (ethiopian )?(date|day|month|year) is (it|today)|todays? (ethiopian )?date|ethiopian date|\bdate (is it )?(today|now)|what is today /.source + /|(ዛሬ|አሁን).{0,24}(ቀን|ስንት|ቀኑ)|ቀኑ ስንት|ስንተኛ ቀን|ምን ቀን ነው/.source, DATERE = new RegExp(DATEQ);
  /* the day a question is about: today unless it names another; "?" when it names one we can't place for certain */
  function dayIn(q, t) {
    if (/day after tomorrow|ከነገ ወዲያ|day before yesterday|ከትናንት/.test(q)) return "?";
    if (/\btomorrow|ነገ /.test(q)) return plus(t, 1);
    if (/\byesterday|ትናንት|ትላንት/.test(q)) return plus(t, -1);
    const ok = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? iso(x) : "?"; };
    let m = / (\d{4})-(\d\d?)-(\d\d?) /.exec(q); if (m) return ok(+m[1], +m[2], +m[3]);
    const near = f => { for (let i = -1; i < 3; i++) { const s = f(i); if (s === "?" || s >= t) return s; } return "?"; };
    for (const [list, eth] of [[EN.map(x => x.toLowerCase()), 1], [AM.map(x => plain(x).trim()), 1], [MON.map(x => x.toLowerCase().slice(0, 3) + "(?:" + x.toLowerCase().slice(3) + ")?"), 0], [MONAM, 0]]) for (let i = 0; i < list.length; i++) {
      m = new RegExp("[ በለከየ]" + list[i] + " (\\d\\d?)(?:st|nd|rd|th)?(?: ቀን)?(?: (\\d{4}))?(?= )").exec(q) || (x => x && [x[0], x[1], x[2]])(new RegExp(" (\\d\\d?)(?:st|nd|rd|th)?(?: of)? " + list[i] + "(?: (\\d{4}))?(?= )").exec(q));
      if (!m) continue;
      const d = +m[1], y = +m[2] || 0, made = yy => eth ? (d >= 1 && d <= E.monthDays(yy, i + 1) ? g8(yy, i + 1, d) : "?") : ok(yy, i + 1, d);
      return y ? made(y) : near(k => made((eth ? E.toEth(D(t)).y : +t.slice(0, 4)) + k));
    }
    if (/\d{1,2}[\/]\d{1,2}|next (week|month|year)|last (week|month|year)|\b(20|19)\d\d\b|በሚቀጥለው|ሚቀጥለው ሳምንት|ባለፈው|(this|next|last|coming) (sun|mon|tues|wednes|thurs|fri|satur)day/.test(q)) return "?";
    return t;
  }
  const unsure = am => am ? "ስለዚህ የተረጋገጠ መልስ የለኝም፤ መገመትም አልፈልግም። እባክዎ የቀን መቁጠሪያውን ገጽ ይመልከቱ።" : "I’m not sure about that one, and I won’t guess. Please look at our calendar page.";
  const note = am => am ? "ይህ በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን የጾም ሥርዓት ነው።" : "This follows the Ethiopian Orthodox calendar.";
  /* is s a fast day, and which one */
  function fastLine(s, t, am) {
    const f = inFast(s), w = wedfri(s), x = noFast(s), past = s < t, when = s === t ? (am ? "ዛሬ" : "today") : s === plus(t, 1) ? (am ? "ነገ" : "tomorrow") : s === plus(t, -1) ? (am ? "ትናንት" : "yesterday") : am ? "ያ ቀን" : "that day", W = when[0].toUpperCase() + when.slice(1), wd = D(s).getUTCDay();
    if (am) return f ? `አዎ፣ ${when} ጾም ${past ? "ነበር" : "ነው"}፦ ${f.a}።${f.to ? ` ከ${say(f.from, 1)} እስከ ${say(f.to, 1)} ድረስ ነው።` : ""}` : w ? `አዎ፣ ${when} ${DAYAM[wd]} ስለ${past ? "ነበረ" : "ሆነ"} ጾም ${past ? "ነበር" : "ነው"} (የረቡዕና የዓርብ ጾም)።` : x ? `አይ፣ ${when} ጾም አይደለም። ከፋሲካ እስከ ጰራቅሊጦስ ባለው በዓለ ሃምሳ ረቡዕና ዓርብም አይጾምም።` : `አይ፣ ${when} የጾም ቀን ${past ? "አልነበረም" : "አይደለም"}።`;
    return f ? `Yes. ${W} ${past ? "was" : "is"} a fasting day: ${f.n} (${f.a}), ${f.o.split(" · ")[0]}.${f.to ? ` It runs from ${say(f.from)} to ${say(f.to)}.` : ""}` : w ? `Yes. ${W} ${past ? "was" : "is"} a ${DAY[wd]}, a weekly fasting day.` : x ? `No. ${W} ${past ? "was" : "is"} in the no-fasting period, the 50 days from Fasika to Peraklitos, when even Wednesdays and Fridays are not fasted.` : `No. ${W} ${past ? "was" : "is"} not a fasting day.`;
  }
  const coming = (t, pick) => { const y = E.toEth(D(t)).y; return [...yearEv(y), ...yearEv(y + 1)].filter(e => pick(e) && (e.to || e.from) >= t)[0]; };
  function evLine(e, t, am) {
    const on = e.from <= t && (e.to || e.from) >= t, x = e.exp ? (am ? " ቀኑ በጨረቃ ስለሚወሰን በአንድ ቀን ሊለወጥ ይችላል።" : " This date is expected: it depends on the moon and may move by a day.") : "";
    if (am) return (e.to ? `${e.a} ከ${say(e.from, 1)} እስከ ${say(e.to, 1)} ድረስ ነው።${on ? " አሁን በዚህ ጊዜ ውስጥ ነን።" : ""}` : `${e.a}${on ? " ዛሬ ነው፦" : ""} ${say(e.from, 1)} ነው።`) + x;
    return (e.to ? `${e.n} (${e.a}) ${on ? "is happening now: it runs" : "runs"} from ${say(e.from)} to ${say(e.to)}.` : `${e.n} (${e.a}) is ${on ? "today, " : "on "}${say(e.from)}.`) + x;
  }
  /* a question about the date, holidays or fasting -> {text, sure}; any other question -> null. t is today, "YYYY-MM-DD" */
  function answer(question, t) {
    const q = plain(question), am = /[ሀ-፿]/.test(question), fast = FASTW.test(q), name = NAMES.find(n => n[0].test(q)), no = { text: unsure(am), sure: false }, yes = (...x) => ({ text: x.filter(Boolean).join(" "), sure: true });
    const now = am ? `ዛሬ ${say(t, 1)} ነው።` : `Today is ${say(t)}.`;
    if (!fast && !(name && ASK.test(q) && !PLACE.test(q)) && !(HOLW.test(q) && ASK.test(q)) && !DATERE.test(q)) return null;
    if (MONEY.test(q) && !/fasting|tsom|ጾም|ጾመ/.test(q)) return null;
    if (/ramad[ah]n|muslim|islam|catholic|protestant|jewish|yom kippur|intermittent|weight|ረመዳን|ሮመዳን|ሙስሊም|እስላም|ካቶሊክ|ፕሮቴስታንት/.test(q) && !(name && /Eid|Mawlid/.test(name[1]))) return no;
    if (fast && /\b(eat|food|fish|meat|milk|eggs?|drink|why|break|rules?|pregnan|sick|children|restaurant|recipe)\b|ምግብ|መብላት|ይበላል|አሳ|ሥጋ|ስጋ|ወተት|ለምን/.test(q)) return { text: `${now} ${fastLine(t, t, am)} ${unsure(am)}`, sure: false };
    const s = dayIn(q, t);
    if (name) { if (/\b(20|19)\d\d\b|last (year|month)|next year|ባለፈው|በሚቀጥለው/.test(q)) return no;
      const e = coming(t, e => e.n === name[1]); if (!e) return no;
      if (s !== "?" && /\bis (it|today|tomorrow|this)\b|ዛሬ|ነገ /.test(q) && !/\bwhen\b|መቼ/.test(q)) { const hit = s >= e.from && s <= (e.to || e.from); return yes(am ? (hit ? "አዎ።" : "አይ።") : hit ? "Yes." : "No.", evLine(e, t, am), e.t === "fast" ? note(am) : ""); }
      return yes(evLine(e, t, am), e.t === "fast" ? note(am) : ""); }
    if (fast) {
      if (/wednesdays?|fridays?|weekly|ረቡእ|ረቡዕ|አርብ|ሮብ/.test(q) && !/\btoday|\btomorrow|\bnow\b|ዛሬ|አሁን|ነገ /.test(q)) return yes(am ? "ረቡዕና ዓርብ ዓመቱን ሙሉ የጾም ቀናት ናቸው፤ ከፋሲካ እስከ ጰራቅሊጦስ ባለው በዓለ ሃምሳ እና ገናና ጥምቀት ሲውሉባቸው ግን አይጾምም።" : "Wednesdays and Fridays are fasting days all year, except in the 50 days from Fasika to Peraklitos, and when Genna or Timket falls on that day.", note(am));
      if (s === "?") return no;
      if (/\bnext\b|\bwhen\b|ቀጣይ|የሚቀጥለው|መቼ/.test(q) && !/\btoday|\bnow\b|ዛሬ|አሁን/.test(q)) { const cur = inFast(t), e = coming(t, e => e.t === "fast" && e.from > t);
        if (/\b(end|ends|over|finish|stop)|ያበቃል|ያልቃል|ይፈታል|ይፈሰካል/.test(q)) return cur ? yes(evLine(cur, t, am), note(am)) : yes(fastLine(t, t, am), note(am));
        return yes(cur ? evLine(cur, t, am) : "", am ? "ቀጣዩ የጾም ወቅት፦" : "The next fasting season:", evLine(e, t, am), note(am)); }
      const d = s === t ? now : am ? `ቀኑ ${say(s, 1)} ነው።` : `The day is ${say(s)}.`;
      return yes(fastLine(s, t, am), d, note(am)); }
    if (HOLW.test(q)) { if (s === "?") return no;
      if (s !== t || /\btoday|ዛሬ/.test(q)) { const all = evAt(s).filter(e => e.t === "holiday" && e.from === s), l = am ? `ቀኑ ${say(s, 1)} ነው።` : `${s === t ? "Today" : "The day"} is ${say(s)}.`;
        const nx = s === t ? coming(plus(t, 1), e => e.t === "holiday" && /public holiday/i.test(e.o)) : null;
        return yes(l, all.length ? all.map(e => am ? `በዓሉ ${e.a} ነው።` : `It is ${e.n} (${e.a}): ${e.o.replace(" · ", ", ")}${e.exp ? " (expected, it depends on the moon)" : ""}.`).join(" ") : am ? "በቀን መቁጠሪያችን በዚህ ቀን በዓል የለም።" : "There is no holiday on that day in our calendar.", nx ? (am ? "ቀጣዩ ብሔራዊ በዓል፦ " : "The next public holiday: ") + evLine(nx, t, am) : ""); }
      if (/\bnext\b|\bwhen\b|ቀጣይ|የሚቀጥለው|መቼ/.test(q)) return yes(am ? "ቀጣዩ ብሔራዊ በዓል፦" : "The next public holiday:", evLine(coming(t, e => e.t === "holiday" && /public holiday/i.test(e.o)), t, am));
      return null; }
    if (s === "?") return no;
    const f = inFast(s), h = holiday(s);
    return yes(s === t ? now : am ? `ቀኑ ${say(s, 1)} ነው።` : `The day is ${say(s)}.`, h ? (am ? `በዓሉ ${h.a} ነው።` : `It is ${h.n} (${h.a}).`) : "", s === t && f ? (am ? `አሁን ${f.a} ነው።` : `The fasting season now is ${f.n} (${f.a}).`) : "");
  }
  /* the calendar as plain lines, for Selam's longer written answers and for her voice calls */
  function facts(t) {
    const y = E.toEth(D(t)).y, L = [`Today is ${say(t)}. ${say(t, 1)}`, fastLine(t, t), `Tomorrow is ${say(plus(t, 1))}. ${fastLine(plus(t, 1), t)}`, "Orthodox Christians fast every Wednesday and Friday, except in the 50 days from Fasika to Peraklitos and when Genna or Timket falls on that day."];
    return [...L, ...[...yearEv(y), ...yearEv(y + 1)].filter(e => (e.to || e.from) >= t && e.from <= plus(t, 400)).map(e => `${e.t === "fast" ? "Fast" : e.t === "free" ? "No fasting" : "Holiday"}: ${e.n} (${e.a}), ${e.o}: ${say(e.from)}${e.to ? " to " + say(e.to) : ""}${e.exp ? ", expected, depends on the moon" : ""}.`)].join("\n")
      /* every Ethiopian date also in Amharic, so Selam never translates a month name herself (she once said ጥር for ታኅሣሥ) */
      .replace(/\((\S+) (\d+), (\d+) in the Ethiopian calendar\)/g, (m, mo, d, yy) => EN.includes(mo) ? `(${mo} ${d}, ${yy} in the Ethiopian calendar; ${AM[EN.indexOf(mo)]} ${d} ቀን ${yy} ዓ.ም.)` : m);
  }
  return { E, iso, D, plus, yearEv, inFast, noFast, holiday, wedfri, answer, facts };
})();
/* END OF CALENDAR RULES */
window.EthCal=BhCal.E;window.BhCal=BhCal;
(function(){const E=BhCal.E;
const fill=()=>{const t=E.toEth(E.today());document.querySelectorAll("[data-ethtoday]").forEach(el=>{el.textContent=(el.dataset.ethtoday==="en"?E.EN[t.m-1]:E.AM[t.m-1])+" "+t.d+", "+t.y})};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",fill):fill();
})();

/* ---------- Membership pop-up (Dec 2026): asks a few seconds after a visitor arrives, once per visit.
   "Not now" or × waits 7 days; anyone who has joined (here, on /community or in Selam) never sees it again.
   Not shown on the Community page (it has the full form), the members' page, the terms or the privacy page, or to a signed-in member. ---------- */
(function(){
const DELAY=6000,WAIT_DAYS=7,box=document.getElementById("mpop");if(!box)return;
const p=location.pathname.replace(/\.html$/,"");if(/^\/(community|privacy|terms|members|lab)\b/.test(p)||/^#(member|membership|pricing)$/.test(location.hash))return;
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

/* ---------- The newsletter box in the membership block ---------- */
(function(){const f=document.getElementById("bhform");if(!f)return;const inp=document.getElementById("bhcontact"),note=document.getElementById("bhnote"),btn=f.querySelector("button");
f.addEventListener("submit",async e=>{e.preventDefault();const v=inp.value.trim(),isMail=v.includes("@");
if(!isMail){note.textContent="Please enter an email address.";inp.focus();return}
const fd=new FormData();fd.set("email",v);fd.set("newsletter","1");fd.set("waitlist","1");fd.set("website",document.getElementById("bhhp").value);
btn.disabled=true;note.textContent="Joining…";
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){f.remove();try{localStorage.setItem("bmpop","joined")}catch(x){}window.bev&&bev("join_member",1);
note.innerHTML=j.confirm?bhJoinMsg(j):"<b>Welcome to the Balagerhub family.</b> Check your inbox for our welcome email from hello@balagerhub.com.";}
else{note.textContent=j.error||"Sorry, that didn’t work. Please try again, or email hello@balagerhub.com.";btn.disabled=false}}
catch(x){note.textContent="Sorry, that didn’t go through (no connection?). Please try again.";btn.disabled=false}});})();

/* ---------- Paid membership (Stripe) ----------
   Open since the start date. To close payments again, set open to false: visitors then see the waiting list. /services?paytest=1#pricing shows the buttons with the Stripe sandbox links
   (no real money); add ?paytest=0 to leave that test view. */
const PAID={open:true,month:"https://buy.stripe.com/8x26oGePt3nydeU4Isew800",year:"https://buy.stripe.com/7sY00igXB9LW4Io8YIew801",portal:"https://billing.stripe.com/p/login/8x26oGePt3nydeU4Isew800",
test:{month:"https://buy.stripe.com/test_eVq7sK7mNa8e6bq1EK2VG00",year:"https://buy.stripe.com/test_cNieVc36xcgm2ZefvA2VG01"}};
/* app.js and v9.js read this as they load, before the page is ready */
{const q=new URLSearchParams(location.search).get("paytest");let s="";try{s=sessionStorage.getItem("paytest")}catch(e){}window.bhOpen=PAID.open||(q===null?s==="1":q==="1")}
document.addEventListener("DOMContentLoaded",()=>{
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){return null}};
const q=new URLSearchParams(location.search).get("paytest");if(q!==null)ss("paytest",q==="1"?"1":"");
if(/^android-app:/.test(document.referrer))ss("inapp","1");/* the Android app: Google Play has its own rules on selling subscriptions, so no payment buttons there */
const test=ss("paytest")==="1",links=test?PAID.test:PAID,on=test||(PAID.open&&PAID.month&&PAID.year),state=!on?"closed":ss("inapp")?"app":"open";
/* in the Android app: the "app" text where a page has one, otherwise the "open" text, but never a payment button */
document.querySelectorAll("[data-pay]").forEach(el=>{const app=state==="app"&&!el.parentElement.querySelector(':scope>[data-pay="app"]');el.hidden=el.dataset.pay!==(app?"open":state)});
window.bhPay=state;if(state==="app")document.querySelectorAll("[data-join]").forEach(a=>{a.hidden=true});
/* signed in on this browser: the header says "My membership" instead of "Sign in", and drops "Become a member" */
window.bhSignedIn=on=>{document.querySelectorAll('.n-acct a[href="/members"]').forEach(a=>{a.textContent=on?"My membership":"Sign in";if(on)a.hidden=false});document.querySelectorAll(".n-acct [data-join]").forEach(a=>{a.hidden=on||state==="app"})};
try{if(localStorage.getItem("bmpass"))bhSignedIn(true)}catch(e){}
if(state==="app")document.querySelectorAll("[data-plan]").forEach(a=>{const row=a.closest(".n-acts");(row||a).hidden=true;if(row&&row.nextElementSibling)row.nextElementSibling.hidden=true});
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
$("mlate").hidden=!m.late;$("mvoice").hidden=!m.voice;$("mmail").textContent=m.email;$("malerts").checked=m.alerts;
const p=$("mportal");if(PAID.portal&&!m.test)p.href=PAID.portal+"?prefilled_email="+encodeURIComponent(m.email);else p.href="mailto:hello@balagerhub.com?subject="+encodeURIComponent("My membership");p.textContent=PAID.portal&&!m.test?"Cancel, change plan or card":"Email us to change or cancel";
$("mposts").innerHTML=m.posts.length?m.posts.map(x=>`<article class="mpost"><div class="small">${KIND[x.kind]||"Note"} · ${date(x.at)}</div><h3>${links2(x.title)}</h3><div class="mbody">${links2(x.body)}</div></article>`).join(""):'<p class="v-sub">The first members’ notes will appear here soon. We’ll email you when they do.</p>';view("page")};
const load=async()=>{view("load");try{const m=await api("me",{pass});if(m.ok)return show(m);
if(m.status===401){put("");pass="";window.bhSignedIn&&bhSignedIn(false);say("Please sign in again. If your membership has ended, you can rejoin on the plans page.")}else say("We couldn’t open your page right now. Please try again in a few minutes.",true)}catch(e){say("No connection. Please check your internet and reload the page.",true)}view("in")};
(async()=>{const h=/^#in=(.+)$/.exec(location.hash);
if(h){history.replaceState(null,"",location.pathname);try{const s=await api("session",{link:h[1]});if(s.ok){pass=s.pass;put(pass);window.bhSignedIn&&bhSignedIn(true)}else if(s.error==="ended"){put("");pass="";window.bhSignedIn&&bhSignedIn(false);say("This email doesn’t have an active membership any more, so the members’ page can’t open. If you’d like to rejoin, choose a plan on the membership page.",true);return view("in")}else if(!pass){say("That sign-in link has expired or was cut short. Ask for a new one below.",true);return view("in")}}catch(e){say("No connection. Please open the link from your email again.",true);return view("in")}}
if(pass)return load();
if(new URLSearchParams(location.search).get("paid"))say("Thank you, your payment went through on Stripe. Enter the email you paid with and we’ll send your sign-in link. A bank payment can take a few days to clear.");
view("in")})();
$("msign").addEventListener("submit",async e=>{e.preventDefault();const b=$("msign").querySelector("button");b.disabled=true;say("Sending…");
try{const fd=new FormData();fd.set("email",$("msemail").value.trim());const r=await bhPost("member/login",fd),j=await r.json().catch(()=>({}));
if(j.ok){say("Check your email. If that address has an active membership, a sign-in link is on its way from hello@balagerhub.com. Not in your inbox? Look in Spam.");window.bev&&bev("member_signin",1)}else say(j.error||"Sorry, that didn’t work. Please try again.",true)}catch(x){say("Sorry, that didn’t go through (no connection?). Please try again.",true)}b.disabled=false});
$("malerts").addEventListener("change",async e=>{const c=e.target,want=c.checked,st=$("malst");c.disabled=true;let ok=false;try{ok=(await api("alerts",{pass,on:want?"1":"0"})).ok}catch(x){}
c.disabled=false;if(!ok)c.checked=!want;st.textContent=ok?"Saved.":"That didn’t save. Please try again."});
window.addEventListener("hashchange",()=>{if(/^#in=/.test(location.hash))location.reload()});
$("mout").addEventListener("click",()=>{put("");pass="";window.bhSignedIn&&bhSignedIn(false);$("mposts").innerHTML="";say("You’re signed out on this browser.");view("in")});
});
