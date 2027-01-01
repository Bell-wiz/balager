{
const $=id=>document.getElementById(id)||document.createElement("div");
/* ---------- pages: links to a section that lives on another page ---------- */
const PAGEOF={how:"guides",roadmap:"guides",moving:"guides",poa:"guides",fayda:"guides",goods:"guides",buyhome:"guides",remains:"guides",links:"guides",ratings:"developers",stories:"developers",verify:"developers",share:"developers",contract:"services",visit:"services",pricing:"services",soon:"services",home:"services",request:"services"};
const CUR=document.getElementById("gtop")?"guides":document.getElementById("dtop")?"developers":document.getElementById("stop")?"services":"";
const pageOf=id=>PAGEOF[id]||"";
if(!CUR&&pageOf(location.hash.slice(1)))location.replace("/"+pageOf(location.hash.slice(1))+location.hash);
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented)return;const id=a.getAttribute("href").slice(1);if(!id)return;
if(pageOf(id)===CUR||document.getElementById(id))return;e.preventDefault();location.href="/"+pageOf(id)+"#"+id});
/* ---------- menu ---------- */
const mb=$("mbtn"),menu=$("menu");
mb.addEventListener("click",()=>{const o=menu.classList.toggle("open");mb.setAttribute("aria-expanded",String(o))});
menu.addEventListener("click",e=>{if(e.target.tagName==="A"){menu.classList.remove("open");mb.setAttribute("aria-expanded","false")}});

/* ---------- submenus ---------- */
const mgs=[...document.querySelectorAll(".mg")];
const closeMg=x=>mgs.forEach(g=>{if(g!==x){g.classList.remove("open");g.querySelector(".mt").setAttribute("aria-expanded","false")}});
mgs.forEach(g=>{const b=g.querySelector(".mt");b.addEventListener("click",e=>{e.stopPropagation();const o=!g.classList.contains("open");closeMg(g);g.classList.toggle("open",o);b.setAttribute("aria-expanded",String(o))});
g.querySelectorAll(".dd a").forEach(a=>a.addEventListener("click",()=>closeMg(null)))});
document.addEventListener("click",e=>{if(!e.target.closest(".mg"))closeMg(null)});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMg(null)});
/* ---------- rates ---------- */
/* Everyone sees today's highest and lowest rate and the National Bank rate (worker GET /rates). Which app or bank gives each one
   is for members: the worker sends that list only to someone signed in, so no names or named rates belong in this public file. */
const RATES_API="https://balager-counter.felleke.workers.dev";
/* where the sender lives: their currency, amount buttons, hero amount, and the country codes an app quotes for it */
const FROM={US:{l:"United States",c:"USD",s:"$",a:[200,500,1000,5000],h:100,cc:["US"]},
GB:{l:"United Kingdom",c:"GBP",s:"£",a:[150,400,800,4000],h:100,cc:["GB"]},
CA:{l:"Canada",c:"CAD",s:"C$",a:[300,700,1400,7000],h:150,cc:["CA"]},
EU:{l:"Euro countries",c:"EUR",s:"€",a:[200,500,1000,5000],h:100,cc:["DE","NL","BE","AT","IE","ES","PT","FI","GR","LU","MT","CY","EE","SK","HR","FR","IT"]},
AE:{l:"UAE",c:"AED",s:"AED ",a:[750,2000,4000,20000],h:400,cc:["AE"]},
SA:{l:"Saudi Arabia",c:"SAR",s:"SAR ",a:[750,2000,4000,20000],h:400,cc:["SA"]}};
const guessFrom=()=>{try{const s=localStorage.getItem("bfrom");if(FROM[s])return s}catch(x){}
const z=(Intl.DateTimeFormat().resolvedOptions().timeZone||"");
return z==="Europe/London"?"GB":/^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Whitehorse|Yellowknife)$/.test(z)?"CA":z==="Asia/Dubai"?"AE":z==="Asia/Riyadh"?"SA":/^Europe\/(Berlin|Paris|Rome|Madrid|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Helsinki|Athens|Luxembourg|Malta|Nicosia|Tallinn|Bratislava|Zagreb|Riga|Vilnius|Ljubljana)$/.test(z)?"EU":"US"};
let FR=guessFrom(),F=FROM[FR];
const feeTxt=(f,o)=>o.feePct?o.feePct+"% fee":o.fee?f.s+o.fee+" fee":"no fee";
let FULL=false,PUB=null,tried=false,apps=[],RX={};
const NOCASH={nbe:0,bureaus:[]};let R=NOCASH;
const hl=()=>(PUB&&PUB.from&&PUB.from[FR])||{},pcash=()=>(PUB&&PUB.cash&&PUB.cash[F.c])||{};
/* members: each app's figures for the country picked; say so plainly when it publishes none for that currency */
const noteOf=(f,o)=>`${o.rate.toFixed(2)}${o.lo?` (${o.lo.toFixed(2)} in some countries)`:""}, ${o.nofee?"fee not known":feeTxt(f,o)}${o.bonus?`, incl. ${o.bonus}% bonus`:""} (${o.live?"live, ":""}${day(o.at.slice(0,10))})`;
function applyFrom(){apps.forEach(a=>{const o=a.by[FR],any=Object.keys(a.by).length;a.rate=o?o.rate:null;a.fee=o?o.fee:0;a.feePct=o?o.feePct:0;a.na=!o&&any?1:0;
a.note=o?noteOf(F,o):any?(a.loc?`No ${F.c} rate published, check in the app`:`No ${F.c} quote found`):"In-app quote"})}
let amt=F.a[1];
/* app link: the company's own site, or the right store for this phone */
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),ANDROID=/android/i.test(navigator.userAgent);
const appUrl=a=>a.url||(IOS&&a.ios)||(a.play&&(ANDROID||!a.web)?(ANDROID?(a.play.startsWith("http")?a.play:"https://play.google.com/store/search?q="+encodeURIComponent(a.play)+"&c=apps"):a.ios):a.web)||a.ios||"";
const getApp=a=>{const u=appUrl(a);return u?` · <a class="getapp" href="${u}" target="_blank" rel="noopener nofollow">Get the app ↗</a>`:""};
const day=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
const br=v=>"ETB "+Math.round(v).toLocaleString("en-US");
const cash=v=>F.s+(+v).toLocaleString("en-US");
const best=()=>R.bureaus.find(b=>!b[3])||R.bureaus[0]||null;
function rows(){
const b=best();
const live=apps.filter(a=>a.rate!=null).map(a=>({...a,v:Math.max(0,(amt*(1-(a.feePct||0)/100)-a.fee)*a.rate)}));
live.sort((x,y)=>y.v-x.v);return {live,b}}
let hamt=F.h;$("hamt").addEventListener("input",e=>{const v=parseFloat(e.target.value);hamt=v>0?v:0;drawMoney()});
/* site.js (loaded first) sets bhOpen while people can pay; without it these lines point to the waiting list */
const SEE=window.bhOpen?"Members see":"When membership opens, members will see";
const LOCK=`<div class="ratelock"><b>Which app or bank gives it?</b><p>${SEE} every app, bank and bureau by name, and how many birr arrive with each one.</p><div><a class="btn" href="${window.bhOpen?"/services#pricing":"/community#member"}">${window.bhOpen?"See who gives the highest rate":"Join the waiting list"}</a><a href="/members">Already a member? Sign in</a></div></div>`;
/* three cards: highest, lowest, and what the difference is worth on the amount typed */
function hlCards(v,h,l,what){const n=x=>Math.round(x).toLocaleString("en-US"),card=(t,sub,x,c)=>`<div class="hrow ${c||""}"><span><b>${t}</b><small>${sub}</small></span><strong>${x}</strong></div>`;
if(!h)return `<div class="hrow none"><span><b>${tried?`No ${F.c} rate to show right now`:"Loading today’s rates…"}</b><small>${tried?"please try again later":""}</small></span></div>`;
return card("Highest today",`${h.toFixed(2)} birr for 1 ${F.c}${what}`,v?n(v*h):"—","best")+(l?card("Lowest today",`${l.toFixed(2)} birr for 1 ${F.c}${what}`,v?n(v*l):"—")+card("The difference",`on ${cash(v)}`,v?n(v*(h-l)):"—","gap"):"")}
const nbeLine=v=>{const c=pcash();return c.nbe?`National Bank rate: <b>${c.nbe.toFixed(2)}</b> birr for 1 ${F.c} (${day(c.nbeDate||c.date)})${v?` · ${cash(v)} = ${Math.round(v*c.nbe).toLocaleString("en-US")} birr`:""}`:""};
function drawPublic(){const h=hl(),c=pcash();
$("herorows").innerHTML=hlCards(hamt,h.high,h.low," after fees");$("heronbe").innerHTML=nbeLine(hamt);
$("pubA").innerHTML=hlCards(amt,h.high,h.low," after fees");$("pubE").innerHTML=hlCards(amt,c.high,c.low," in cash");
$("nbeA").innerHTML=$("nbeE").innerHTML=nbeLine(amt);$("lockA").innerHTML=$("lockE").innerHTML=LOCK;
$("mstrip").innerHTML=""}
function drawMoney(){
document.querySelectorAll("[data-rates]").forEach(e=>e.hidden=(e.dataset.rates==="full")!==FULL);
if(!FULL)return drawPublic();
const {live,b}=rows();
/* Ethiopian banks and telebirr first, international apps below; each group ranked by birr received */
const row=(a,i)=>a.rate!=null?`<tr class="${i===0?"best":""}"><td><b>${a.n}</b><small>${a.k}${getApp(a)}</small></td><td class="mhide">${a.to}</td><td>${a.note}</td><td class="r got">${amt?br(a.v):"—"}</td></tr>`:`<tr${a.na?' class="na"':""}><td><b>${a.n}</b><small>${a.k}${getApp(a)}</small></td><td class="mhide">${a.to}</td><td>${a.note}</td><td class="r soon">${a.na?"—":"Live soon"}</td></tr>`;
const grp=(t,loc)=>`<tr class="grp"><td colspan="4">${t}</td></tr>`+live.filter(a=>!!a.loc===loc).concat(apps.filter(a=>a.rate==null&&!!a.loc===loc)).map((a,i)=>row(a,loc?i:-1)).join("");
$("mtable").innerHTML=grp("Ethiopian banks and telebirr",true)+grp("International apps",false)
+(!R.nbe?"":`<tr class="ref"><td><b>NBE official rate</b><small>${F.c}, for comparison</small></td><td class="mhide">—</td><td>${R.nbe.toFixed(2)} (${day(R.nbeDate||R.date)})</td><td class="r">${amt?br(amt*R.nbe):"—"}</td></tr>`);
$("btable").innerHTML=R.bureaus.map(([n,bu,se,st],i)=>`<tr class="${i===0&&!st?"best":""}"><td><b>${n}</b>${st?`<small>last update ${day(st)}</small>`:""}</td><td class="r">${bu.toFixed(2)}</td><td class="r mhide">${se.toFixed(2)}</td><td class="r got">${amt?br(amt*bu):"—"}</td></tr>`).join("")
+(!R.nbe?"":`<tr class="ref"><td><b>NBE official rate</b><small>${day(R.nbeDate||R.date)}</small></td><td class="r">${R.nbe.toFixed(2)}</td><td class="r mhide">—</td><td class="r">${amt?br(amt*R.nbe):"—"}</td></tr>`);
const top=live[0];
$("mstrip").innerHTML=(top?`<div class="g">Best from abroad<b>${top.n} ${top.rate.toFixed(2)}</b></div>`:`<div class="g">From ${F.l}<b>No live app quote yet</b></div>`)+(b?`<div class="g">Best in Ethiopia, cash ${F.c}<b>${b[0]} ${b[1].toFixed(2)}</b></div><div>Official NBE rate<b>${R.nbe.toFixed(2)}</b></div>`:"");$("heronbe").innerHTML="";
const hr=apps.filter(a=>a.rate!=null).map(a=>({n:a.n,s:feeTxt(F,a),v:Math.max(0,(hamt*(1-(a.feePct||0)/100)-a.fee)*a.rate)})).sort((x,y)=>y.v-x.v).slice(0,3);
$("herorows").innerHTML=(hr.length?hr.map((a,i)=>`<div class="hrow ${i===0?"best":""}"><span><b>${a.n}</b><small>${a.s}</small></span><strong>${Math.round(a.v).toLocaleString("en-US")}</strong></div>`).join(""):`<div class="hrow"><span><b>No app quotes ${F.c} yet</b><small>see the full table</small></span><strong>—</strong></div>`);
}
function drawBureaus(){
const sp=(n,t)=>`<span><b>${n}</b>${t}</span>`,more=[sp("Remittances 2025/26","$8.2bn"),sp("Site visits","open now")];let items;
if(FULL){$("bdate").textContent=R.date?"· "+day(R.date):"";$("bcur").textContent=F.c;
const live=apps.filter(x=>x.rate!=null).map(x=>({n:x.n,r:x.rate,v:(500*(1-(x.feePct||0)/100)-x.fee)*x.rate})).sort((x,y)=>y.v-x.v);
items=R.bureaus.slice(0,5).map(x=>sp(x[0],`${x[1].toFixed(2)} buys ${F.c}`)).concat(R.nbe?[sp("NBE",`${F.c} ${R.nbe.toFixed(2)} · ${day(R.nbeDate||R.date)}`)]:[],live.slice(0,2).map(x=>sp(x.n,`${x.r.toFixed(2)} from ${F.c}`)),more)}
else{const c=pcash();items=[];Object.values(FROM).forEach(f=>{const k=Object.keys(FROM).find(x=>FROM[x]===f),h=(PUB&&PUB.from&&PUB.from[k])||{};if(h.high)items.push(sp("Highest "+f.c,h.high.toFixed(2)));if(h.low&&f===F)items.push(sp("Lowest "+f.c,h.low.toFixed(2)))});
if(c.nbe)items.push(sp("National Bank",`${F.c} ${c.nbe.toFixed(2)} · ${day(c.nbeDate||c.date)}`));items=items.concat(more)}
const c=pcash(),b=FULL?best():null,top=b?b[1]:c.high,nbe=FULL&&R.nbe?R.nbe:c.nbe;if(top&&nbe)$("prem").textContent=Math.round((top/nbe-1)*100)+"%";
$("tick").innerHTML=items.join("")+items.join("");
}
function drawAmts(){$("amts").innerHTML=F.a.map((v,i)=>`<button aria-pressed="${v===amt}">${cash(v)}</button>`).join("")+`<input id="amt" inputmode="decimal" aria-label="Other amount in ${F.c}" placeholder="Other ${F.s.trim()}">`;
$("amt").addEventListener("input",e=>{const v=parseFloat(e.target.value.replace(/[^0-9.]/g,""));$("amts").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed","false"));amt=v>0?v:0;drawMoney()})}
$("amts").addEventListener("click",e=>{const bt=e.target.closest("button");if(!bt)return;$("amts").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed","false"));bt.setAttribute("aria-pressed","true");amt=parseFloat(bt.textContent.replace(/[^0-9.]/g,""));$("amt").value="";drawMoney()});
/* "Sending from" pickers (money table and hero) stay in step; the choice is remembered on this browser */
function setFrom(k,save){FR=FROM[k]?k:"US";F=FROM[FR];R=RX[F.c]||NOCASH;amt=F.a[1];hamt=F.h;
if(save)try{localStorage.setItem("bfrom",FR)}catch(x){}
["mfrom","hfrom"].forEach(id=>{$(id).value=FR});$("hamt").value=hamt;$("hsym").textContent=F.s.trim();
drawAmts();applyFrom();drawBureaus();drawMoney();document.dispatchEvent(new Event("bh:from"))}
["mfrom","hfrom"].forEach(id=>{const s=$(id);s.innerHTML=Object.entries(FROM).map(([k,f])=>`<option value="${k}">${f.l} · ${f.c}</option>`).join("");s.addEventListener("change",()=>setFrom(s.value,1))});
setFrom(FR);
const mtab=w=>{const e=w==="E";$("tabA").setAttribute("aria-selected",!e);$("tabE").setAttribute("aria-selected",e);$("panA").hidden=e;$("panE").hidden=!e;try{localStorage.setItem("btab",w)}catch(x){}};
$("tabA").onclick=()=>mtab("A");$("tabE").onclick=()=>mtab("E");
try{if(localStorage.getItem("btab")==="E")mtab("E")}catch(x){}
const redraw=()=>{applyFrom();drawBureaus();drawMoney();document.dispatchEvent(new Event("bh:rates"))};
window.BH={FROM,get k(){return FR},get F(){return F},get full(){return FULL},get tried(){return tried},get at(){return PUB&&PUB.at||""},hl,pcash,cash,
live:()=>apps.filter(a=>a.rate!=null).map(a=>({n:a.n,rate:a.rate,fee:a.fee||0,pct:a.feePct||0})),
setFrom:k=>{setFrom(k,1)},setAmt:v=>{amt=v;const b=[...$("amts").querySelectorAll("button")];b.forEach(x=>x.setAttribute("aria-pressed",String(parseFloat(x.textContent.replace(/[^0-9.]/g,""))===v)));if(b.length&&!b.some(x=>x.getAttribute("aria-pressed")==="true"))$("amt").value=v||"";drawMoney()}};
fetch(RATES_API+"/rates").then(r=>r.ok?r.json():Promise.reject()).then(j=>j&&j.ok&&j.from?j:Promise.reject()).then(j=>{if(j&&j.ok)PUB=j}).catch(()=>{}).then(()=>{tried=true;redraw()});
/* a signed-in member gets the full list; the worker checks the pass and the membership every time */
{let pass="";try{pass=localStorage.getItem("bmpass")||""}catch(x){}
if(pass){const fd=new FormData();fd.set("pass",pass);fetch(RATES_API+"/member/rates",{method:"POST",body:fd}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{if(!j.ok||!j.apps)return;
apps=j.apps;RX=j.cash||{};R=RX[F.c]||NOCASH;FULL=true;$("ratebtn").textContent="See all banks & apps";$("ratebtn").href="/rates";redraw()}).catch(()=>{})}}

/* ---------- ratings ---------- */
const GC={A:"#4fc1c6",B:"#9ad6a0",C:"#f7e463",D:"#f0954a"};
const CAT=[["hand","Handover on time",25],["court","Court & dispute record",25],["lic","Licence & registration",15],["perm","Permits & compliance",15],["esc","Escrow / closed account",10],["visit","Our site-visit findings",10]];
const DEV=[
{n:"Sunshine Construction",m:"Since 1984 · own contractor",f:"Thousands of units handed over · no dispute found",s:{hand:20,court:20},sum:"Long record of delivered housing and a parent group with hotel and road income. No buyer dispute found in the press; court registries not yet searched.",e:[["14 Jun 2014 · Press","543 apartments and villas inaugurated at CMC and Bole Beshale","https://www.2merkato.com/news/alerts/3044-ethiopia-sunshines-newly-developed-real-estates-inaugurated"],["Press","Building 2,500 of 5,000 Ethiopian Airlines staff units with CCCC","https://www.thereporterethiopia.com/39133/"],["23 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Noah Real Estate",m:"10+ years · Addis Ababa",f:"About 10,000 homes built · court freeze in 2024",s:{hand:25,court:10},sum:"Largest delivery record in Addis, but buyers have taken it to court over cancelled contracts and unfinished units.",e:[["Oct 2024 · Press","About 10,000 homes built over the past decade","https://allafrica.com/stories/202410280651.html"],["Press","Court froze Noah Victory flats after buyers said contracts were cancelled for resale","https://addisfortune.news/court-freezes-noah-flats-as-buyers-open-second-front"],["Press","Buyers threatened legal action over unfinished units at Lemi Kura","https://www.thereporterethiopia.com/40320/"]]},
{n:"Aman Properties",m:"5 years · Addis Ababa",f:"3 sites delivered · no dispute found",s:{hand:10,court:20},sum:"Young developer with a short delivery record. Most coverage so far is advertorial.",e:[["Sep 2026 · Press","Public debut: 3 sites delivered, Kazanchis twin tower under way","https://capitalethiopia.com/2026/09/03/aman-properties-makes-its-public-debut-and-announces-aman-addis-expo-2026/"],["23 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Jenboro Real Estate",m:"Addis Ababa",f:"3 of 6 projects delivered · no dispute found",s:{hand:10,court:20},sum:"Half of its projects delivered so far. No buyer dispute found in the press.",e:[["Press","Has delivered 3 of its 6 projects; diaspora discount with the Diaspora Association","https://capitalethiopia.com/?p=52886"],["23 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Ayat Real Estate",m:"Since 1997 · Ayat, CMC",f:"10,000+ houses · mall buyers waiting 16 years",s:{hand:25,court:5},sum:"One of the biggest house builders in Addis, but 550 Ayat Mall shop buyers are still waiting 16 years after paying, and it declared financial distress in 2015.",e:[["Encyclopedia","Offered more than 10,000 houses since 1997","https://en.wikipedia.org/wiki/Ayat_Real_Estate"],["Press","550 Ayat Mall shop buyers still waiting 16 years after paying","https://www.thereporterethiopia.com/43988/"],["Press","Told shop owners in 2015 it was in financial distress","https://addisfortune.news/ayat-mall-caught-in-limbo-as-owners-developer-clash-over-delayed-permits"]]},
{n:"Tsehay Real Estate",m:"Since 2011 · CGCOC-backed",f:"Court loss to 300 homeowners · deed dispute",s:{hand:15,court:10},sum:"Delivered its Poly Lotus site, but lost in court to 300 homeowners and used title deeds as bank collateral.",e:[["Press","Court ordered Tsehay to respond to 300 homeowners’ demands","https://addisfortune.news/?p=19373"],["Press","Dispute over using title deeds as bank collateral without buyer consent","https://www.thereporterethiopia.com/42237/"]]},
{n:"Flintstone Homes",m:"Since 2008 · 22 projects active",f:"Court repayment order · account frozen",s:{hand:15,court:5},sum:"Many active projects, but a court ordered repayment of over 50m birr, froze an account, and the Supreme Court let it reprice signed deals.",e:[["Press","Court ordered repayment of 50m+ birr and froze an account","https://www.thereporterethiopia.com/43134/"],["Press","Supreme Court let it reprice decade-old fixed-price sales","https://addisfortune.news/supreme-court-ruling-lets-developers-reprice-a-signed-deal"]]},
{n:"Ovid Real Estate",m:"Ovid Group · Addis Ababa",f:"248 homes handed over · no dispute found",s:{hand:10,court:20},sum:"Arm of Ovid Group, picked for the biggest private housing project in the city’s history. Its documented handover so far is 248 homes built for the Army Foundation.",e:[["Press","Handed over 248 homes built for the Army Foundation","https://capitalethiopia.com/?p=57877"],["Press","City approved its 450bn birr housing project, the largest private one yet","https://www.thereporterethiopia.com/35615/"],["30 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Metropolitan Real Estate",m:"US-based · in Addis since 2008",f:"2 apartment projects inaugurated · no dispute found",s:{hand:10,court:20},sum:"Builds luxury apartments in Sarbet and Bole. Two projects inaugurated so far; most coverage is about launches rather than handovers.",e:[["Press","Sarbet Gabriel apartments inaugurated in 2017, Bole Midtown later; new 19-storey Sarbet tower planned","https://addisfortune.news/?p=16271"],["30 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Access Real Estate",m:"Since 2008 · projects stalled",f:"Homes undelivered to 2,000+ buyers · court ordered compensation",s:{hand:0,court:0},sum:"Collected billions of birr but failed to deliver homes to more than 2,000 buyers. In 2024 the Federal High Court ordered compensation, eight years after buyers sued.",e:[["Press","Fell short of delivering homes to more than 2,000 buyers","https://addisfortune.news/tag/amelga"],["Aug 2024 · Press","Federal High Court ordered compensation for undelivered homes","https://addisfortune.news/?p=26291"],["Press","Faced five refund suits at the Federal High Court","https://ethiosports.com/?p=18935"]]},
{n:"Purpose Black",m:"Trading company · apartment sales",f:"Court ordered full refunds · fraud case",s:{hand:0,court:0},sum:"Buyers found they had bought company shares, not apartments. The High Court terminated the contracts and ordered full refunds with interest; its leaders face fraud charges.",e:[["Sep 2025 · Press","High Court terminated buyer contracts and ordered full refunds with interest","https://addisinsight.net/2025/09/01/purpose-black-loses-homebuyers-win-refunds-and-damages/"]]},
{n:"Impero Real Estate",m:"Addis Ababa",f:"Court froze transfers after buyer suit",s:{court:5},sum:"51 buyers who say they paid 125m birr over seven years took it to court, and the Federal High Court froze its property. Handover record not found, so no grade.",e:[["Press","Federal High Court suspended the transfer of its apartments","https://www.thereporterethiopia.com/11815/"],["Press","Court injunction after 51 buyers said they paid 125m birr over seven years","https://addisfortune.news/judge-orders-tsehay-real-estate-to-transfer-deeds-to-homeowners"]]},
{n:"MIDROC",m:"MIDROC Investment Group · Sarbet",f:"Handover record not found",s:{court:20},sum:"Large investment group that began its first major real estate project in Sarbet in 2022 and was chosen for the city’s big private housing scheme. No homes handed over yet that we could find, so no grade.",e:[["Sep 2022 · Press","Sarbet project is its first major real estate venture","https://addisfortune.news/midroc-embarks-on-mega-real-estate-project"],["Press","Chosen for the city’s large private housing scheme","https://www.thereporterethiopia.com/35615/"],["30 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Eniy Construction",m:"Addis Ababa",f:"Handover record not found",s:{court:20},sum:"Chosen with Ovid, Flintstone and Gift for the city’s big private housing scheme. We found no published record of homes handed over to buyers, so no grade yet.",e:[["Press","Chosen for the city’s large private housing scheme","https://www.thereporterethiopia.com/35615/"],["30 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Gift Real Estate",m:"Since 2005 · Addis Ababa",f:"Handover record not published",s:{court:20},sum:"Chosen for the city’s large housing scheme, but it doesn’t publish units handed over, so there isn’t enough evidence for a grade.",e:[["Press","Chosen for the city’s large private housing scheme","https://www.thereporterethiopia.com/35615/"],["23 Nov 2026 · Press search","No buyer dispute found",""]]},
{n:"Temer Properties",m:"Since 2010 EC · several sites",f:"Handover record not published",s:{court:20},sum:"Active across Piassa, Sarbet, Ayat and other sites, mostly in sponsored coverage. Not enough independent evidence for a grade.",e:[["Real estate developer site","Projects in Piassa, Sarbet, Ayat, Garment, Lycee","https://temerproperties.com/?p=20932"],["23 Nov 2026 · Press search","No buyer dispute found",""]]}];
DEV.forEach(d=>{let got=0,max=0;CAT.forEach(([k,,w])=>{if(d.s[k]!=null){got+=d.s[k];max+=w}});d.got=got;d.max=max;d.pct=max?Math.round(got/max*100):0;d.g=max>=50?(d.pct>=85?"A":d.pct>=70?"B":d.pct>=55?"C":"D"):null});
DEV.sort((a,b)=>(b.g?1:0)-(a.g?1:0)||b.pct-a.pct);
let dsel=0;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ring=d=>{const r=22,C=2*Math.PI*r,v=d.g?d.pct/100:0;return `<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5"/><circle cx="26" cy="26" r="${r}" fill="none" stroke="${d.g?GC[d.g]:"transparent"}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-v)}" transform="rotate(-90 26 26)"/></svg>`};
function drawDevs(){$("devs").innerHTML=DEV.map((d,i)=>`<button aria-pressed="${i===dsel}" data-i="${i}"><b>${d.n}</b><span class="gr">${ring(d)}<span>${d.g?d.pct:"–"}</span></span><span class="meta">${d.m}</span><span class="fact">${d.g?`<span class="chip" style="background:${GC[d.g]}">Grade ${d.g}</span> `:`<span class="chip" style="background:rgba(255,255,255,.1);color:var(--mute)">Not enough evidence</span> `}${d.f}</span></button>`).join("");
const d=DEV[dsel];
$("ddetail").innerHTML=`<div><div class="small">HOW ${esc(d.n.toUpperCase())} SCORES</div><div style="font:700 28px Hanken Grotesk,sans-serif;margin-top:6px">${d.g?`Grade ${d.g} · ${d.pct}%`:"Not enough evidence"}</div><div class="small">${d.got} of ${d.max} points earned on the ${d.max} checked so far</div><div class="bars">${CAT.map(([k,l,w])=>d.s[k]==null?`<div class="bar no"><div class="l"><span>${l}</span><span>Not checked yet · ${w}</span></div><div class="t"></div></div>`:`<div class="bar"><div class="l"><span>${l}</span><span><b>${d.s[k]}</b> / ${w}</span></div><div class="t"><i style="width:${d.s[k]/w*100}%"></i></div></div>`).join("")}</div><p style="margin:16px 0 0;color:var(--mute)">${esc(d.sum)}</p></div><div><div class="small">EVIDENCE TRAIL · EVERY ITEM SOURCED</div><ul class="trail">${d.e.map(([dt,t,u])=>`<li><div class="d">${esc(dt)}</div>${u?`<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t)}</li>`).join("")}</ul><p class="small" style="margin-top:14px">Right of reply: none submitted.</p></div>`}
$("devs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;dsel=+b.dataset.i;drawDevs();if(innerWidth<960)$("ddetail").scrollIntoView({behavior:"smooth",block:"start"})});
drawDevs();
$("weights").innerHTML=CAT.map(([,l,w])=>`<div class="bar"><div class="l"><span>${l}</span><span><b>${w}</b> pts</span></div><div class="t"><i style="width:${w*4}%;background:var(--gold)"></i></div></div>`).join("");

/* ---------- roadmap ---------- */
const T={
Property:[
{t:"Developer scorecard",a:"የገንቢ ደረጃ",b:"Free",i:"Check a developer’s record before you sign: homes handed over, court cases and finances.",f:[["Developers rated","9 in Addis"],["Score","Out of 100"],["Updated","23 Nov 2026"],["Right of reply","Yes"]],c:["Find the developer in the ratings","Read the evidence trail behind the score","Ask for the developer’s licence number","Visit a building they have finished"],w:["A low dispute score means buyers have gone to court.","“No dispute found” is not a clean bill of health."]},
{t:"Site verification visit",a:"የሳይት ምርመራ",b:"Open now",i:"An independent engineer visits your plot or building and reports within an agreed timeline.",f:[["Price","Agreed before we start"],["Delivery","Agreed timeline"],["Evidence","GPS photos, video"],["Report","Signed, dated"]],c:["Send the address and your contract","Choose what to check: progress, title, floors","Receive the dated report","Share it with family or your lawyer"],w:["Never trust a “verified” badge without a date and a name."]},
{t:"Buying a Home",a:"ቤት መግዛት",b:"Checklist",i:"Land stays state-owned: you buy the lease right and the building. Check the developer, the title and the money route first.",f:[["Licence","Developer licence required"],["Pre-sale money","Closed / escrow account"],["Handover","From 80% complete"],["Payments","Via banks only"],["Transfer costs","About 6% (2% stamp + ~4% city)"],["Property tax","Yearly, Hamle–Yekatit"]],l:[["Step by step ↓","#buyhome"]],c:["Developer licence and scorecard checked","Pre-sale money goes into a closed (escrow) account","Handover not before 80% completion","Karta / title and liens checked at the land office","Seller’s spousal consent","Property tax and lease paid up to date","Price per m² compared with similar homes"],w:["Never pay a large deposit to an agent or relative.","Ask: who verified this, and when?"]},
{t:"Property agreement",a:"ስምምነት",b:"Checklist",i:"Read the reservation or sale agreement clause by clause before you pay.",f:[["Price","Fixed, in writing"],["Payments","Tied to stages"],["Delay","Penalty stated"],["Review","Independent lawyer"]],c:["Total price fixed, with no input-cost repricing clause","Payment schedule tied to construction stages","Handover date and penalty for delay","Exact unit, floor and size in m²","Refund terms if the project stops","Reviewed by an independent lawyer"],w:["Courts have let developers reprice signed, fixed-price deals."]}],
Money:[
{t:"Send money home",a:"ገንዘብ መላክ",b:"Free",i:"See today’s highest and lowest rate after fees. "+SEE+" which app or bank gives it.",f:[["Channels","NBE-licensed only"],["Ranked by","Birr received"],["Updated","Daily"],["Benchmark","NBE indicative"]],c:["Enter your amount in the table below","Compare the fee and the rate together","Use a licensed app, never an informal agent","Keep the receipt"],w:["An informal “better rate” has no protection if the money disappears."]},
{t:"Change cash on a visit",a:"የውጭ ምንዛሪ",b:"Free",i:"Licensed bureaus pay more for cash dollars than banks. Check today’s rates before you go.",f:[["Licensed bureaus","About 15"],["Staying 90+ days","Deposit within 90 days"],["Residents","Convert within 30 days"],["Fees","Some 0.5–2%"]],c:["Check today’s bureau rates","Bring clean, newer notes","Ask for a receipt","Deposit leftover foreign cash on time"],w:["Street dealers are illegal and offer no receipt or recourse."]},
{t:"Large property payment",a:"ትልቅ ክፍያ",b:"Checklist",i:"On a big payment, one bad day’s rate can cost thousands of birr.",f:[["Route","Through a bank"],["Into","Closed / escrow account"],["Timing","Rate alerts"],["Hedging","Ask about forward rates"]],c:["Pay through a bank into the project’s closed account","Set a rate alert","Ask your bank about forward rates (FXD/04/2026)","Never pay cash to an agent"],w:["Cash payments leave you with no proof and no recourse."]}],
Paperwork:[
{t:"Yellow Card",a:"ቢጫ ካርድ",b:"Guide",i:"The Ethiopian Origin ID lets you live, work and invest without a visa or permits.",f:[["Issue / renew","$300"],["If lost","$340"],["Apply","Online"],["Law","Proclamation 270/2002"]],c:["Apply or renew online","Set a reminder before it expires","Keep a scan somewhere safe","Carry it when you visit"],w:["Late renewals have been penalised. Fees and steps change, so check before you apply."]},
{t:"Power of attorney",a:"ውክልና",b:"Guide",i:"Give a trusted person power to act for you, narrowly and for a set time. Power of attorney and document authentication are both done online now, through E-POA (Digital MoFA).",f:[["Apply","E-POA / Digital MoFA, web or app"],["Also","Document authentication"],["Documents from abroad","Legalise them in the country that issued them first"],["E-POA help line","+1 202 800 4410 (US number)"],["ID check","Video ID (teleSign)"],["Pay","telebirr"],["Time","About 24–48 hours"],["Embassy walk-in","Ended (US, Apr 2026)"],["Revoke","Online"]],l:[["Open E-POA ↗","https://eepoa.org/"],["Digital MoFA app ↗","https://digitalmofa.com/"],["በአማርኛ ↗","https://amh.digitalmofa.com/"]],c:["Apply on E-POA (Digital MoFA), the official service of the Ministry of Foreign Affairs with Ethio Telecom","Document from abroad going to Ethiopia? Have it legalised in the country that issued it first: the US Department of State, the UK FCDO Legalisation Office, Global Affairs Canada, or the foreign ministry in an EU or Gulf country. Then submit it on E-POA","Limit it to one task","Set an end date","Revoke it when the task is done"],w:["A general, open-ended power of attorney is a common way families lose property.","Use only eepoa.org, digitalmofa.com or the official Digital MoFA app, opened from here or your embassy’s own site, never from a link sent on WhatsApp. Embassies no longer take power of attorney or authentication in person, so anyone selling a “fast” paper route is a red flag."]},
{t:"Fayda digital ID",a:"ፋይዳ",b:"Deadline",i:"Banks will require Fayda for diaspora accounts once the National Bank’s waiver ends around 30–31 December 2026. Registration is free but only in person in Ethiopia, so if you can’t travel, a power of attorney lets someone you trust handle the account.",f:[["Diaspora waiver ends","≈ 30–31 Dec 2026"],["Accounts held in Ethiopia","Deadline passed: 14 May 2026 in major cities, 9 Nov 2026 elsewhere"],["Where","Walk-in centre, in Ethiopia"],["Bring","Yellow Card"],["At the centre","About 1–3 hours"],["Card","Printed via id.gov.et, 3–5 days (24 h expedited), telebirr only"]],c:["Ask your bank what happens to your account after the deadline","Not in Ethiopia before then? Give a trusted person a power of attorney for the account","Next time you’re home: walk in to a registration centre with your Yellow Card","Give fingerprints, eye scan and photo","Receive your Fayda number by SMS","Print your ID card at id.gov.et","Link Fayda to your bank accounts"],w:["The National Bank’s waiver for people living abroad ends around 30–31 December 2026; no extension has been announced yet.","There are two deadlines. For people living in Ethiopia, linking accounts to Fayda was due by 14 May 2026 in major cities and 9 November 2026 elsewhere; those have passed, and unlinked accounts may be restricted.","Fayda needs your fingerprints, eyes and photo in person in Ethiopia; registration abroad isn’t confirmed. Alerts saying “get Fayda now” don’t work for most people abroad.","Unlinked accounts can be put on “No Debit”: money can come in, but nothing can go out.","Deadlines have moved before. Confirm the current date with your bank."]}],
"Moving home":[
{t:"Household goods",a:"የቤት ዕቃ",b:"Guide",i:"Things you’ve used for 12 months or more come in duty-free. There’s no official list: you make your own.",f:[["Used for","12+ months"],["Electronics","One of each"],["Embassy letter","5+ years abroad"],["Time in Ethiopia","Max 90 days while abroad"],["Excluded","Vehicles"]],l:[["Open the embassy page ↗","https://ethiopianembassy.org/duty-free-notes/"],["Step by step ↓","#goods"]],c:["Check you qualify (5+ years abroad for the embassy letter)","List your items on the embassy form, with their age","Send the embassy application by tracked mail","Bring originals and the bill of lading to customs"],w:["There’s no official item list. Anything new, or a second of the same electronic item, pays duty.","Older guides list allowances that have since changed."]},
{t:"Bringing a car",a:"መኪና",b:"Warning",i:"Petrol and diesel car imports have been banned since January 2024.",f:[["Petrol, diesel","Banned"],["Returnee route","Closed"],["Electric, built","15% duty"],["Charging","Expanding"]],c:["Decide whether an EV suits your city","Price a locally assembled EV","Sell your current car before you move"],w:["Agents selling a “returnee car exemption” are offering something that no longer exists."]},
{t:"Banking and cash",a:"ባንክ",b:"Guide",i:"Set up the right accounts before you move your money.",f:[["Account","Non-resident FCY"],["90-day rule","Deposit foreign cash"],["Residents","30 days to convert"],["Loans","Up to 80% for homes"]],c:["Open a non-resident foreign-currency account","Register for Fayda","Plan how and when to move large sums"],w:["Confirm tax on foreign pensions with an adviser first."]}]};
let tab="Property",task=2;const done={};
function drawTabs(){$("tabs").innerHTML=Object.keys(T).map(k=>`<button role="tab" aria-selected="${k===tab}">${k}</button>`).join("")}
function drawTasks(){$("tasks").innerHTML=T[tab].map((x,i)=>`<button role="tab" aria-selected="${i===task}" data-i="${i}"><span><b>${x.t}</b><small class="am">${x.a}</small></span><span class="badge">${x.b}</span></button>`).join("")}
function drawPanel(){const x=T[tab][task],key=tab+task,d=done[key]||(done[key]=x.c.map(()=>false));
$("panel").innerHTML=`<h3>${x.t}<small>${x.a}</small></h3><p style="color:var(--mute);margin:10px 0 0">${x.i}</p><div class="facts">${x.f.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join("")}</div>${x.l?`<div class="cardlinks">${x.l.map(([t,u])=>`<a class="btn${t.startsWith("Open")?"":" ghost"}" href="${u}"${u.startsWith("#")?"":` target="_blank" rel="noopener"`}>${t}</a>`).join("")}</div>`:""}<div class="small" style="margin-bottom:8px">CHECKLIST <span class="ready" id="ready"></span></div><ul class="checks">${x.c.map((c,i)=>`<li><label><input type="checkbox" data-c="${i}" ${d[i]?"checked":""}><span>${c}</span></label></li>`).join("")}</ul><div class="watch"><b>WATCH OUT</b>${x.w.map(w=>`<p>${w}</p>`).join("")}</div>`;
ready()}
function ready(){const d=done[tab+task];$("ready").textContent=d.filter(Boolean).length+" of "+d.length+" ready"}
function openTask(name){for(const k of Object.keys(T)){const i=T[k].findIndex(x=>x.t===name);if(i>=0){tab=k;task=i;drawTabs();drawTasks();drawPanel();const r=$("roadmap");if(r)r.scrollIntoView({behavior:"smooth"});return true}}return false}
const HASHTASK={"#fayda":"Fayda digital ID"};
{const pb=document.getElementById("poabox");let P=null;for(const k of Object.keys(T)){const x=T[k].find(x=>x.t==="Power of attorney");if(x)P=x}
if(pb&&P)pb.innerHTML=`<div class="poagrid"><div class="rule"><h3>The facts</h3><ul>${P.f.map(([k,v])=>`<li><b>${k}:</b> ${v}</li>`).join("")}</ul></div><div class="rule"><h3>Do this</h3><ul>${P.c.map(x=>`<li>${x}</li>`).join("")}</ul></div><div class="rule warn"><h3>Watch out</h3><ul>${P.w.map(x=>`<li>${x}</li>`).join("")}</ul></div></div><div class="poalinks">${P.l.map(([t,u],i)=>`<a class="btn${i?" ghost":""}" href="${u}" target="_blank" rel="noopener">${t}</a>`).join("")}</div>`}
const fromHash=()=>{const n=HASHTASK[location.hash];if(n)setTimeout(()=>openTask(n),60)};
addEventListener("hashchange",fromHash);fromHash();
$("tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;tab=b.textContent;task=tab==="Property"?2:0;drawTabs();drawTasks();drawPanel()});
$("tasks").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;task=+b.dataset.i;drawTasks();drawPanel()});
$("panel").addEventListener("change",e=>{if(e.target.dataset.c!=null){done[tab+task][+e.target.dataset.c]=e.target.checked;ready()}});
drawTabs();drawTasks();drawPanel();

/* ---------- Selam ---------- */
const sb=$("selamBtn"),sp=$("selam"),slog=$("slog");
const openS=o=>{sp.classList.toggle("open",o);sb.style.display=o?"none":"flex";sb.setAttribute("aria-expanded",String(o));if(o){if(!slog.children.length)greet();setTimeout(()=>$("sin").focus(),50)}};
sb.addEventListener("click",()=>openS(true));$("sclose").addEventListener("click",()=>openS(false));
let lastQ="";
function say(html,chips,me){const d=document.createElement("div");d.className="msg "+(me?"me":"bot");d.innerHTML=html;slog.appendChild(d);
if(chips&&chips.length){const c=document.createElement("div");c.className="chips";c.innerHTML=chips.map(x=>`<button type="button">${x}</button>`).join("");slog.appendChild(c)}slog.scrollTop=slog.scrollHeight}
const go=id=>`<a href="#${id}" data-go="${id}">`;
slog.addEventListener("submit",async e=>{const f=e.target.closest(".sjoin");if(!f)return;e.preventDefault();const inp=f.querySelector("input"),msg=f.nextElementSibling,btn=f.querySelector("button");
const fd=new FormData();fd.set("email",inp.value.trim());fd.set("newsletter","1");fd.set("waitlist","1");btn.disabled=true;msg.textContent="Joining…";
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){try{localStorage.setItem("bmpop","joined")}catch(x){}f.remove();msg.innerHTML=bhJoinMsg(j);window.bev&&bev("join_member",1)}
else{msg.textContent=j.error||"Sorry, that didn’t work. Please try again.";btn.disabled=false}}catch(x){msg.textContent="No connection? Please try again.";btn.disabled=false}});
function greet(){say("Selam! What can I help you with today?",["Best exchange rate","Check an offer","Check my building","Paperwork"])}
function bestSend(a){return apps.filter(x=>x.rate!=null).map(x=>({n:x.n,v:(a*(1-(x.feePct||0)/100)-x.fee)*x.rate,note:x.note})).sort((x,y)=>y.v-x.v)}
function pubRates(a){const h=hl(),c=pcash(),n=x=>"ETB "+Math.round(a*x).toLocaleString("en-US");
return say(`${h.high?`For ${cash(a)} from ${F.l}, the highest rate today brings about <b>${n(h.high)}</b> after fees${h.low?` and the lowest about ${n(h.low)}: a difference of ${n(h.high-h.low)}`:""}. `:`I have no live ${F.c} rate right now. `}${c.nbe?`At the National Bank rate it would be ${n(c.nbe)}. `:""}${SEE} which app or bank gives each rate. ${go("money")}Today’s rates →</a> · ${window.bhOpen?go("pricing")+"See who gives the highest rate →":go("member")+"Join the waiting list →"}</a>`,["Change cash on a visit","Talk to a person"])}
function ruleAnswer(q){const t=q.toLowerCase();if(!/person|human|talk|contact/.test(t))lastQ=q;
if(/\bmember|membership|join|newsletter|waiting ?list|sign ?up|subscribe|አባል/.test(t)){if(!window.bhOpen)return say(`Membership is opening soon. It will be $7.99 a month or $79 a year: the full list of who pays which birr rate, an email when the rate goes up, evidence notes on developers and a members’ newsletter. Leave your email and we’ll tell you first:<form class="sjoin"><input type="email" required placeholder="you@example.com" aria-label="Your email"><button type="submit">Join</button></form><small class="sjmsg"></small>`,["Cheapest way to send $500","Check a developer"]);
return say(`Membership is $7.99 a month or $79 a year: the full list of who pays which birr rate, an email when the rate goes up, evidence notes on developers and a members’ newsletter. Members can also talk with me by voice, in Amharic or English. Cancel any time. ${go("pricing")}See membership →</a><br>Just want our newsletter? Leave your email here:<form class="sjoin"><input type="email" required placeholder="you@example.com" aria-label="Your email"><button type="submit">Join</button></form><small class="sjmsg"></small>`,["Cheapest way to send $500","Check a developer"]);}
const dev=DEV.find(d=>t.includes(d.n.split(" ")[0].toLowerCase()));
if(dev){return say(`<b>${esc(dev.n)}</b>: ${dev.g?`provisional grade <b>${dev.g}</b> (${dev.pct}% of the ${dev.max} points checked)`:"not enough evidence for a grade yet"}. ${esc(dev.sum)} ${go("ratings")}See the evidence →</a>`,["Book a site visit","Check an offer"])}
if(/offer|negotiat|price per|asking|counter/.test(t))return say(`I don’t negotiate for you: Balager never earns from the price you pay. To check an offer: 1) look up the developer’s grade, 2) work out the price per m² and compare it with other listings in the same area, 3) check the agreement for a repricing clause, a handover date with a delay penalty, and payments tied to construction stages. ${go("roadmap")}Open the agreement checklist →</a>`,["Check a developer","Book a site visit","Talk to a person"]);
if(/visa|e-visa|evisa/.test(t))return say(`Apply for an Ethiopian visa only at <a href="https://www.evisa.gov.et" target="_blank" rel="noopener">evisa.gov.et</a>, the government site. Look-alike sites (such as ethiopiaevisa.com or ethiopia-evisa.com) take your money and the visa isn’t valid. Yellow Card holders don’t need a visa. ${go("links")}All official links →</a>`);
if(/property tax|land tax|house tax|yearly tax|annual tax|የንብረት ግብር|የቤት ግብር/.test(t))return say(`Property tax is yearly. Ethiopia’s tax year starts on Hamle 1 (about 8 July), and in Addis Ababa homeowners have paid between <b>Hamle and Yekatit (July to February)</b>, after an SMS notice from the city; pay at your woreda revenue office or online. Under the 2025 Property Tax Proclamation, 25% of the property’s value is taxed at 0.1% to 1% a year, phased in over four years. Leasehold plots not fully paid also owe a yearly lease instalment. ${go("buyhome")}Buying a home guide →</a>`,["What fees do I pay when buying?","Contract review"]);
if(/stamp duty|title (deed|transfer)|transfer (fee|tax|cost)|karta|ካርታ|ashura|closing cost|(buying|purchase) (fee|cost)|fees? (when|for) buy|what fees/.test(t)&&!/\$|dollar|remit|send|wire|western|taptap|xe\b/.test(t))return say(`Buying a resale home in Addis Ababa costs about <b>6% on top of the price</b>: 2% stamp duty plus a city transfer fee of about 4%, usually paid by the buyer. The seller pays 15% capital gains tax on their gain; new homes from a developer may carry 15% VAT (ask if it’s in the price). The title is reissued at the sub-city land office after the contract is signed at DARA. Rates vary, so get the exact amount in writing first. ${go("buyhome")}Step by step and all fees →</a>`,["When is property tax paid?","Contract review"]);
if(/1388|foreigner|foreign national|foreign citizen|foreign passport|non.?citizen|can i (own|buy)|allowed to (own|buy)/.test(t))return say(`The 2025 law that lets foreigners own a home (Proclamation 1388/2025) <b>excludes people of Ethiopian origin</b>. If you hold a foreign passport, you buy with your Yellow Card (Proclamation 270/2002), which already gives you the same right to own property as a citizen. Ethiopian passport holders buy as citizens. ${go("buyhome")}Buying a home guide →</a>`,["Yellow Card","What fees do I pay when buying?"]);
if(/another payment|pay again|next payment|my building|site visit|inspect(or|ion)/.test(t))return say(`Before you pay again, see what is really built. An inspector in Addis Ababa visits the site and sends you dated, located photos and a plain summary of what is built and what is missing. Site visits are open now, and we agree the price and date with you before we start.<br><a class="sact" href="/services?want=visit#request">Request a visit</a>`,["Check an offer","Talk to a person"]);
if(/contract|agreement|lawyer|legal review|ውል|ጠበቃ/.test(t))return say(`Contract review: an independent and verified lawyer checks the agreement and documents so you know every cost: no hidden price rises, fees or surprises. We’re taking requests now, and we agree the price and timing with you before we start. ${go("contract")}See contract review →</a>`,["Book a site visit","Talk to a person"]);
if(/send|remit|transfer|cheap|arrive|\$\s?\d|dollar/.test(t)&&!/cash|bureau|visit/.test(t)){const m=t.match(/\d[\d,]*/);const a=m?Math.min(1e6,parseFloat(m[0].replace(/,/g,""))):500;if(!FULL)return pubRates(a);const l=bestSend(a),bb=best();return say(`For ${cash(a)} from ${F.l}: ${l.slice(0,3).map((x,i)=>`${i+1}. ${esc(x.n)} ≈ ETB ${Math.round(x.v).toLocaleString("en-US")} (${esc(x.note)})`).join("<br>")}<br>${bb?`Once you’re in Ethiopia with cash ${F.c}, ${esc(bb[0])} bureau pays ${bb[1].toFixed(2)} (≈ ETB ${Math.round(a*bb[1]).toLocaleString("en-US")}). `:""}${go("money")}Full table →</a>`,["Change cash on a visit","Talk to a person"])}
if(/developer|builder|rating|score|real estate|grade/.test(t))return say(`Each developer is scored out of 100: handover on time 25, court record 25, licence 15, permits 15, escrow 10 and our own site visits 10. So far handover and court records are checked. Highest provisional grade: <b>${esc(DEV[0].n)}</b> (${DEV[0].g}). Name a developer and I’ll tell you what we found. ${go("ratings")}Open the ratings →</a>`,DEV.slice(0,4).map(d=>d.n.split(" ")[0]));
if(/bureau|cash|forex|exchange|rate|90 day|nbe/.test(t)){const b=FULL&&best(),c=pcash();if(!b)return say(`${c.high?`For cash ${F.c} in Ethiopia, licensed bureaus pay up to <b>${c.high.toFixed(2)}</b> birr today${c.low?` and as little as ${c.low.toFixed(2)}`:""}, against the National Bank rate of ${c.nbe.toFixed(2)}. `:c.nbe?`The National Bank rate is ${c.nbe.toFixed(2)} birr for 1 ${F.c}. `:""}${SEE} which bureau, bank or app pays the most. If you stay more than 90 days, foreign cash you still hold must go into a non-resident foreign-currency account within 90 days of your entry stamp. ${go("money")}Today’s rates →</a> · ${window.bhOpen?go("pricing")+"See who gives the highest rate →":go("member")+"Join the waiting list →"}</a>`,["Cheapest way to send $500"]);return say(`Today (${day(R.date)}) the best licensed bureau is <b>${b[0]}</b>, buying ${F.c} at ${b[1].toFixed(2)} birr, against the NBE rate of ${R.nbe.toFixed(2)}. If you stay more than 90 days, foreign cash you still hold must go into a non-resident foreign-currency account within 90 days of your entry stamp. ${go("money")}All bureaus →</a>`,["Cheapest way to send $500"])}
if(/sim ?card|telebirr wallet|open telebirr|get telebirr|register telebirr|ቴሌብር|ሲም/.test(t))return say(`telebirr in six steps: get an Ethio Telecom SIM at any Ethio Telecom shop with your passport or Yellow Card, then dial *127# or download the telebirr SuperApp, verify your ID, set a secret PIN, and add money at an agent or from your bank. You need it to pay for Fayda printing and more. Never share your PIN or SMS codes. ${go("how")}See the steps →</a>`);
if(/visit|inspect|site|engineer|check my|my building|another payment|book/.test(t))return say(`Before you pay again, see what is really built. An inspector in Addis Ababa visits the site and sends you dated, located photos and a plain summary of what is built and what is missing. Site visits are open now, and we agree the price and date with you before we start.<br><a class="sact" href="/services?want=visit#request">Request a visit</a>`,["Check an offer","Talk to a person"]);
if(/^paperwork|documents?$/.test(t))return say(`Which paper do you need? Each one has a step-by-step guide. ${go("roadmap")}Open all the checklists →</a>`,["Fayda ID","Power of attorney","Yellow Card","Talk to a person"]);
if(/yellow|origin id|ቢጫ/.test(t))return say(`Yellow Card (Ethiopian Origin ID): apply or renew online, about $300 ($340 if lost). It lets you live and work without a visa or permits and invest as a domestic investor. Renew before it expires; late renewals have been penalised. ${go("roadmap")}Open the checklist →</a>`);
if(/power of attorney|poa|wekil|ውክልና|attorney/.test(t))return say(`Power of attorney and document authentication are now done online through <a href="https://eepoa.org/" target="_blank" rel="noopener">E-POA</a> (Digital MoFA, web or app, <a href="https://amh.digitalmofa.com/" target="_blank" rel="noopener">Amharic here</a>), the official Ministry of Foreign Affairs service run with Ethio Telecom: video ID, pay by telebirr, about 24–48 hours. Help line +1 202 800 4410. Documents issued abroad must first be legalised in that country (US State Department, UK FCDO Legalisation Office, Global Affairs Canada, or the foreign ministry in the EU or Gulf). The US embassy no longer takes it in person; elsewhere, ask your embassy. Keep it narrow: one task and an end date, and revoke it when done. ${go("poa")}Power of attorney guide →</a>`);
if(/fayda|ፋይዳ|digital id/.test(t))return say(`Fayda: walk in to a registration centre in Ethiopia with your Yellow Card. They take your fingerprints, eyes and photo, your 12-digit number comes by SMS, then you print the card at id.gov.et and link it to your bank accounts. Expect about 1–3 hours at the centre; printing takes 3–5 days (24 hours expedited) and is paid by telebirr only. Banks are expected to require it, with a deadline reported as 31 December 2026. ${go("roadmap")}Open the checklist →</a>`);
if(/\bcars?\b|vehicle|\bev\b|electric/.test(t))return say(`Petrol and diesel car imports have been banned since January 2024, and the returnee car route is closed. Only electric cars can be imported; fully built EVs pay 15% duty. ${go("moving")}All moving-home rules →</a>`);
if(/household|goods|furniture|luggage|duty|shipment|container/.test(t))return say(`Moving your things home: there’s no official list of allowed items; you make your own on the embassy form. Things you’ve used for 12+ months come in duty-free, with one of each electronic item; anything new, a second of the same item, or a vehicle pays duty. Most people need an embassy letter, which requires 5+ years abroad (and no more than 90 days a year back home). ${go("goods")}Step by step, with the forms →</a>`);
if(/pension|salary|income tax/.test(t))return say(`Tax on foreign pensions and salaries is still being checked with a tax adviser, so I won’t guess. A person can follow up with you.`,["Talk to a person"]);
if(/buy|home|house|apartment|condo|flat|property|ቤት/.test(t))return say(`Buying a home: you buy the lease right and the building. Check the title deed (ካርታ) and the seller’s spouse consent, have a lawyer review the agreement, sign at DARA, then transfer the title at the sub-city land office; budget about 6% on top of the price. From a developer: check the grade, pre-sale money into a closed (escrow) account, handover only from 80% complete. Pay through banks only. ${go("buyhome")}Step by step, fees and property tax →</a>`,["Contract review","Book a site visit","What fees do I pay when buying?"]);
if(/how does|how it works|what is|who are|balager|independent/.test(t))return say(`Balager is independent: today’s highest and lowest birr rates, developer ratings and step-by-step guides, site visits by an inspector in Addis Ababa, and contract review by a verified lawyer. Scores are never for sale, we never hold your money, and every check shows who did it and when.`,["Cheapest way to send $500","Check a developer","Book a site visit"]);
if(/person|human|talk|contact|email|call/.test(t))return human();
if(/^(hi|hello|hey|selam|ሰላም)/.test(t))return say("Selam! What can I help you with?",["Cheapest way to send $500","Check a developer","Yellow Card"]);
say("I don’t have a checked answer for that yet, and I’d rather not guess. A person can answer it.",["Talk to a person","How does it work?"])}

/* Selam AI: free questions go to the worker, which answers from kb.json with Workers AI. Live calculations stay here. */
const SH=[];
const QUICK=/visit|inspect|my building|another payment|^paperwork$|^fayda$|^power of attorney$|^yellow card$|^check an offer$|\bmember|membership|newsletter|waiting ?list|sign ?up|subscribe|አባል|\bperson\b|human|talk to|contact|^(hi|hello|hey|selam|ሰላም)\b|^send \$|bureau cash/;
function liveFacts(){const h=hl(),c=pcash();return `Visitor sends from ${F.l} in ${F.c}. `+(h.high?`Highest rate today after fees ${h.high.toFixed(2)} birr per ${F.c}${h.low?`, lowest ${h.low.toFixed(2)}`:""}. `:"")+(c.nbe?`National Bank rate ${c.nbe.toFixed(2)} birr per ${F.c} (${c.nbeDate||c.date}). `:"")+(c.high?`Licensed bureaus in Ethiopia pay up to ${c.high.toFixed(2)} for cash ${F.c}. `:"")+"Which app, bank or bureau gives each rate is not shown publicly; "+(window.bhOpen?"members see it.":"members will see it when membership opens. Membership is not open yet: people can join the waiting list on the Community page.")+" Latest, newer than the sources: site visits, contract review and property & home help take requests now, and the price is agreed with the customer before the work starts. Arrival services, family care and bereavement support come later."}
function aiHtml(text,src){const byN={};(src||[]).forEach(s=>byN[s.n]=s);const link=s=>{if(/^https?:/.test(s.u))return `href="${esc(s.u)}" target="_blank" rel="noopener"`;const h=s.u.includes("#")?"#"+s.u.split("#")[1]:s.u;return `href="${esc(h)}" data-go="${esc(h.replace("#",""))}"`};
let h=esc(text).replace(/\[(\d)\]/g,(m,n)=>byN[n]?`<a class="cite" ${link(byN[n])}>[${n}]</a>`:"");
h=h.split(/\n+/).map(l=>/^\s*[-•*]\s+/.test(l)?"• "+l.replace(/^\s*[-•*]\s+/,""):l).join("<br>");
const uniq=(src||[]).filter((s,i,a)=>a.findIndex(x=>x.u===s.u)===i);if(uniq.length)h+=`<div class="ssrc">From: ${uniq.map(s=>`<a ${link(s)}>${esc(s.t)}</a>`).join(" · ")}</div>`;return h}
async function answer(q){const t=q.toLowerCase();
if(QUICK.test(t)||(/send|remit|\$\s?\d|dollar/.test(t)&&/\d/.test(t)&&!/fee (when|for) buy|property/.test(t)))return ruleAnswer(q);
lastQ=q;const d=document.createElement("div");d.className="msg bot typing";d.innerHTML="<i></i><i></i><i></i>";slog.appendChild(d);slog.scrollTop=slog.scrollHeight;
try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),25000);
const r=await fetch(COUNTER_URL+"/ask",{method:"POST",body:JSON.stringify({q,hist:SH.slice(-4),live:liveFacts()}),signal:ctl.signal});clearTimeout(to);
const j=await r.json().catch(()=>({}));d.remove();
if(r.ok&&j.ok&&j.answer){SH.push({r:"me",t:q},{r:"bot",t:j.answer});say(aiHtml(j.answer,j.sources),/checked answer|talk to a person/i.test(j.answer)?["Talk to a person"]:null);window.bev&&bev("selam_ai");return}
}catch(e){d.remove()}
ruleAnswer(q)}
function human(){const body=`Question from the Balager site:\n\n${lastQ}\n\nMy name:\nWhere I live:\n`;say(`A person will answer by email. <a href="mailto:hello@balagerhub.com?subject=${encodeURIComponent("Question for Balager")}&body=${encodeURIComponent(body)}">Email hello@balagerhub.com with your question →</a> (your email app opens with it filled in).`)}
const chipMap={"Best exchange rate":"send $500","Check my building":"check my building visit","Paperwork":"paperwork","Fayda ID":"fayda","Power of attorney":"power of attorney","How does it work?":"how does it work","Cheapest way to send $500":"send $500","Check a developer":"developer rating","Check an offer":"check an offer","Yellow Card":"yellow card","Talk to a person":"talk to a person","Change cash on a visit":"bureau cash","Book a site visit":"site visit","Contract review":"contract review","What fees do I pay when buying?":"what fees when buying","When is property tax paid?":"property tax","Buying a home":"buy a home"};
slog.addEventListener("click",e=>{const a=e.target.closest("[data-go]");if(a){if(innerWidth<700)openS(false);return}const b=e.target.closest(".chips button");if(!b)return;const txt=b.textContent;say(esc(txt),null,true);answer(chipMap[txt]||txt)});
$("sform").addEventListener("submit",e=>{e.preventDefault();const v=$("sin").value.trim();if(!v)return;$("sin").value="";say(esc(v),null,true);setTimeout(()=>answer(v),250)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sp.classList.contains("open"))openS(false)});

/* ---------- visit counter ---------- */
const COUNTER_URL="https://balager-counter.felleke.workers.dev";
const SRC={tg:"Telegram",wa:"WhatsApp",fb:"Facebook",ig:"Instagram",tt:"TikTok",x:"X (Twitter)",li:"LinkedIn",em:"Email",yt:"YouTube",qr:"QR code",app:"Balager app"};
function visitSource(){let s="";try{const q=new URLSearchParams(location.search);const t=(q.get("src")||"").toLowerCase();if(t){s=SRC[t]||t.slice(0,20);q.delete("src");const qs=q.toString();history.replaceState(null,"",location.pathname+(qs?"?"+qs:"")+location.hash)}}catch(e){}
if(s)return s;let r="";try{r=new URL(document.referrer).hostname.replace(/^www\./,"")}catch(e){}
if(!r||r==="balagerhub.com")return "";const M=[[/t\.me|telegram/,"Telegram"],[/whatsapp|wa\.me/,"WhatsApp"],[/facebook|fb\.com|fb\.me/,"Facebook"],[/instagram/,"Instagram"],[/google\./,"Google"],[/bing\./,"Bing"],[/t\.co$|twitter|x\.com/,"X (Twitter)"],[/linkedin|lnkd/,"LinkedIn"],[/tiktok/,"TikTok"],[/youtube|youtu\.be/,"YouTube"]];
for(const [re,n] of M)if(re.test(r))return n;return r.slice(0,40)}
const vsrc=visitSource();
if(COUNTER_URL){let first=true,isNew=false,owner=false;
try{const q=new URLSearchParams(location.search);if(q.has("me")){if(q.get("me")==="0")localStorage.removeItem("bowner");else localStorage.setItem("bowner","1");history.replaceState(null,"",location.pathname+location.hash)}
owner=!!localStorage.getItem("bowner");first=!sessionStorage.getItem("bv");sessionStorage.setItem("bv","1");if(!owner){isNew=!localStorage.getItem("bu");localStorage.setItem("bu","1")}}catch(e){}
const dev=(matchMedia("(display-mode: standalone)").matches||navigator.standalone)?"a":(matchMedia("(pointer:coarse)").matches||innerWidth<800)?"m":"d";
try{if(first)sessionStorage.setItem("bsrc",vsrc||"")}catch(e){}
fetch(COUNTER_URL+(first&&!owner?"/hit?"+(isNew?"new=1&":"")+"dev="+dev+(vsrc?"&src="+encodeURIComponent(vsrc):""):"/"),{cache:"no-store"}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{if(j&&j.visits>0){const v=$("visits");v.textContent=j.visits.toLocaleString("en-US")+" visits since launch"+(owner?" · your visits aren’t counted":"");v.hidden=false}}).catch(()=>{})}
/* ---------- how it works + simple mode ---------- */
const FLOW={
house:{en:"Check a house",am:"ቤት ማረጋገጥ",c:"#f5c542",ic:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',s:[["Tell us the address","አድራሻውን ይንገሩን","Send the location, the developer or seller, and what you want checked."],["We send an independent inspector","ገለልተኛ ተቆጣጣሪ እንልካለን","Never chosen by the seller. Trained, rotated and spot-checked."],["Photos and video from the site","ፎቶና ቪዲዮ ከቦታው","Every photo has GPS and time. Live video if you want."],["Signed report on an agreed timeline","በተስማማንበት ጊዜ የተፈረመ ሪፖርት","What was checked, what was found, and what we could not check."],["You decide","እርስዎ ይወስናሉ","Pay, negotiate or walk away, with evidence in your hand."]]},
buy:{en:"Buy a home safely",am:"ቤት በጥንቃቄ መግዛት",c:"#f48fb1",ic:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',s:[["Check the developer rating","የገንቢውን ደረጃ ይመልከቱ","Licence, court record and handover history, free on Balager."],["Check the title deed","ካርታውን ያረጋግጡ","Owner, liens and court orders checked at the land office."],["Visit the site","ቦታውን ይጎብኙ","An inspector goes for you and sends GPS photos."],["A lawyer checks the agreement","ጠበቃ ውሉን ይመረምራል","Price, dates, refunds and penalties, before you sign."],["Pay in stages through the bank","በባንክ በደረጃ ይክፈሉ","Money goes to a closed (escrow) account, never to an agent."],["Get the keys and register","ቁልፍ ይረከቡ፣ ያስመዝግቡ","Handover from 80% complete, then register in your name."]]},
fayda:{en:"Get Fayda ID",am:"ፋይዳ መታወቂያ ማውጣት",c:"#5fd3a0",ic:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/>',s:[["Bring your Yellow Card","ቢጫ ካርድዎን ይዘው ይምጡ","Diaspora members need a Yellow Card (Ethiopian Origin ID) to register."],["Walk in to a registration centre","ወደ ምዝገባ ማዕከል ይሂዱ","No appointment needed. Registration is free and done in person in Ethiopia."],["Fingerprints, eyes and photo","የጣት አሻራ፣ አይን፣ ፎቶ","Your biometrics are taken at the centre. Allow about 1–3 hours, including the wait."],["Your number comes by SMS","ቁጥሩ በኤስኤምኤስ ይደርስዎታል","You receive your 12-digit Fayda number by text message. Keep it safe."],["Print your ID card","መታወቂያዎን ያትሙ","Order the printed card at id.gov.et and pay by telebirr (see Get telebirr). Ready in 3–5 days, or 24 hours expedited."],["Link your bank accounts","ከባንክ ሂሳብዎ ጋር ያገናኙ","Connect your Fayda to your bank accounts."]],
w:{en:"<b>Bank deadline for people abroad: about 30–31 December 2026.</b> After that, banks can block withdrawals and transfers (“No Debit”) on accounts not linked to Fayda. Fayda needs you in person in Ethiopia; registration abroad isn’t confirmed. Can’t travel in time? Ask your bank what will happen to your account, and give someone you trust a power of attorney so they can handle it for you.",am:"<b>ውጭ ለሚኖሩ የባንክ ቀነ ገደብ፦ ታኅሣሥ 21–22 ቀን 2019 ዓ.ም. (30–31 December 2026) ገደማ።</b> ከዚያ በኋላ ከፋይዳ ጋር ያልተገናኘ ሂሳብ ገንዘብ ማውጣትና ማስተላለፍ ሊታገድ ይችላል። ፋይዳ በአካል በኢትዮጵያ ብቻ ነው የሚሰጠው። በጊዜ መምጣት ካልቻሉ ባንክዎን ይጠይቁ፣ እና የሚያምኑት ሰው ሂሳብዎን እንዲያስተዳድር ውክልና ይስጡ።"},
t:{3:{en:"1–3 hours",am:"1–3 ሰዓት",ti:"1–3 ሰዓት",om:"sa'aatii 1–3"},5:{en:"3–5 days",am:"3–5 ቀናት",ti:"3–5 መዓልቲ",om:"guyyaa 3–5"}},
n:{h:{en:"How long it takes",am:"የሚወስደው ጊዜ",ti:"ዝወስዶ ግዜ",om:"Yeroo fudhatu"},
en:["Step 3, biometrics: about 1–3 hours at the centre.","Step 5, printing: 3–5 days, or 24 hours with expedited printing. Payment by telebirr only."],
am:["ደረጃ 3፣ አሻራ፣ አይን እና ፎቶ፦ በማዕከሉ ከ1–3 ሰዓት ገደማ።","ደረጃ 5፣ ህትመት፦ ከ3–5 ቀናት፤ በአስቸኳይ ህትመት በ24 ሰዓት። ክፍያ በቴሌብር ብቻ።"],
ti:["ደረጃ 3፣ ኣሰር ኣጻብዕ፣ ዓይኒን ስእልን፦ ኣብ ማእከል ዳርጋ 1–3 ሰዓት።","ደረጃ 5፣ ሕትመት፦ 3–5 መዓልቲ፤ ብቕልጡፍ ሕትመት ኣብ 24 ሰዓት። ክፍሊት ብቴሌብር ጥራይ።"],
om:["Tarkaanfii 3, mallattoo quba, ija fi suuraa: wiirtuu keessatti gara sa'aatii 1–3.","Tarkaanfii 5, maxxansa: guyyaa 3–5, yookaan maxxansa ariifachiisaan sa'aatii 24. Kaffaltiin telebirr qofaan."]}},
telebirr:{en:"Get telebirr",am:"ቴሌብር መክፈት",c:"#7fd1e8",ic:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/><path d="M10 7h4v4h-4z"/>',s:[["Get a local SIM card","የአገር ውስጥ ሲም ካርድ ያውጡ","Buy an Ethio Telecom SIM at any Ethio Telecom shop. Bring your passport or Yellow Card."],["Open your telebirr wallet","የቴሌብር ዋሌት ይክፈቱ","Dial *127# or download the telebirr SuperApp and create an account with your new number."],["Verify your ID","መታወቂያዎን ያረጋግጡ","Upload your ID and a recent photo in the app, or visit an Ethio Telecom shop or telebirr agent. A passport is accepted."],["Set a secret PIN","ሚስጥራዊ ፒን ያዘጋጁ","Never share your PIN or the codes sent by SMS, not even with someone claiming to be from telebirr."],["Add money","ገንዘብ ያስገቡ","Cash in at a telebirr agent, move money from your bank account, or receive money from abroad."],["Pay and send","ይክፈሉ፣ ይላኩ","Use it for Fayda card printing, bills, transfers and other government services."]],go:"money"},
money:{en:"Send money",am:"ገንዘብ መላክ",c:"#9ec5f0",ic:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',s:[["Choose the amount","መጠኑን ይምረጡ","For example $200, $500 or $1,000."],["Compare the birr received","የሚደርሰውን ብር ያወዳድሩ","See today’s highest and lowest rate after fees. "+SEE+" who pays it."],["Pick a licensed app","ፈቃድ ያለው መተግበሪያ ይምረጡ","Only NBE-licensed channels. Never the black market."],["Send and keep the receipt","ይላኩ፣ ደረሰኙን ያስቀምጡ","Keep it until the money has arrived."]],go:"money"},
move:{en:"Move home",am:"ወደ አገር ቤት መመለስ",c:"#f6b48a",ic:'<path d="M3 11l18-8-8 18-2-8z"/>',s:[["Get your papers ready","ወረቀቶችን ያዘጋጁ","6 months before: Yellow Card or passport; stamp your diplomas."],["Embassy letter and list of goods","የኤምባሲ ደብዳቤና የዕቃ ዝርዝር","3 months before: the embassy letter needs 5+ years abroad; list the items you’ve used 12+ months."],["Pets and shipping","የቤት እንስሳና ጭነት","1 month before: pet papers; book a licensed shipper."],["Arrive and clear customs","ሲደርሱ፦ ጉምሩክ ያስፈጽሙ","Be there in person with your papers and list. Customs decides; new items or duplicates pay duty."],["First 90 days","የመጀመሪያ 90 ቀናት","Fayda, bank, driving licence, school. Rent before you buy."]],go:"moving"}};
const HT=["house","buy","telebirr","fayda","money","move"];let ht="house";
function drawHow(){$("htabs").innerHTML=HT.map(k=>`<button role="tab" aria-selected="${k===ht}" data-k="${k}">${FLOW[k].en}</button>`).join("");
const F=FLOW[ht];$("hsteps").innerHTML=F.s.map((s,i)=>`<li><span class="k">STEP ${i+1}${F.t&&F.t[i+1]?` <span class="tchip">⏱ ${F.t[i+1].en}</span>`:""}</span><b>${s[0]}</b><p>${s[2]}</p></li>`).join("");
$("hnote").innerHTML=(F.w?`<div class="hwarn">⚠ ${F.w.en} <a href="#poa">Power of attorney →</a></div>`:"")+(F.n?`<b>${F.n.h.en}</b>${F.n.en.map(x=>`<p>${x}</p>`).join("")}`:"");$("hnote").hidden=!F.n&&!F.w}
$("htabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b){ht=b.dataset.k;drawHow()}});drawHow();
let lang="en",scr=null;
const L={en:{q:"What do you want to do?",tap:"Tap one. We will show you step by step.",back:"← Back",full:"Full site",step:"Step",talk:"Talk to a person",ask:"Ask Selam",more:"See the details →",mail:"Email us"},am:{q:"ምን ማድረግ ይፈልጋሉ?",tap:"አንዱን ይንኩ። ደረጃ በደረጃ እናሳይዎታለን።",back:"← ተመለስ",full:"ሙሉ ገጽ",step:"ደረጃ",talk:"ሰው ያነጋግሩ",ask:"ሰላምን ይጠይቁ",more:"ዝርዝሩን ይመልከቱ →",mail:"ኢሜይል ይላኩ"}};
const TR={ti:{house:["ገዛ ምርግጋጽ",["ኣድራሻ ንገሩና","ናጻ ተቆጻጻሪ ንሰድድ","ካብ ቦታ ስእልን ቪድዮን","ኣብ ዝተሰማማዕናሉ ግዜ ዝተፈረመ ጸብጻብ","ንስኹም ትውስኑ"]],
buy:["ብጥንቃቐ ገዛ ምዕዳግ",["ደረጃ ናይቲ ሃናጺ ርኣዩ","ካርታ ኣረጋግጹ","ቦታ በጽሑ","ጠበቓ ውዕል ይምርምር","ብባንኪ ብደረጃ ክፈሉ","መፍትሕ ተረከቡ፣ ኣመዝግቡ"]],
fayda:["መንነት ፋይዳ ምውጻእ",["ብጫ ካርድኹም ሒዝኩም ምጹ","ናብ መዝገቢ ማእከል ኪዱ","ኣሰር ኣጻብዕ፣ ዓይኒ፣ ስእሊ","ቁጽሪ ብኤስኤምኤስ ይመጸኩም","መንነት ካርድኹም ሕተሙ","ምስ ሕሳብ ባንክኹም ኣራኽቡ"]],
money:["ገንዘብ ምልኣኽ",["መጠን ምረጹ","ዝበጽሕ ብር ኣወዳድሩ","ፍቓድ ዘለዎ ኣፕ ምረጹ","ስደዱ፣ ቅብሊት ሓዙ"]],
telebirr:["ቴሌብር ምኽፋት",["ናይ ዓዲ ሲም ካርድ ኣውጹ","ዋሌት ቴሌብር ክፈቱ","መንነትኩም ኣረጋግጹ","ምስጢራዊ ፒን ኣዳልዉ","ገንዘብ ኣእትዉ","ክፈሉን ስደዱን"]],
move:["ናብ ዓዲ ምምላስ",["ሰነዳትኩም ኣዳልዉ","ደብዳቤ ኤምባሲን ዝርዝር ንብረትን","ዘቤታዊ እንስሳን ጽዕነትን","ምስ በጻሕኩም፦ ጉምሩክ ኣሕልፉ","ቀዳሞት 90 መዓልታት"]]},
om:{house:["Mana mirkaneessuu",["Teessoo nutti himi","To'ataa walabaa ni ergina","Suuraa fi viidiyoo bakka sanaa","Gabaasa mallattaa'e yeroo waliigalame keessatti","Ati murteessita"]],
buy:["Mana nageenyaan bituu",["Sadarkaa ijaaraa ilaali","Kaartaa mirkaneessi","Bakka sana daawwadhu","Abukaatoon waliigaltee ni qorata","Baankiidhaan sadarkaan kaffali","Furtuu fudhadhu, galmeessi"]],
fayda:["Eenyummaa Faayidaa baasuu",["Kaardii Keelloo kee qabadhu","Wiirtuu galmeessaa deemi","Mallattoo quba, ija fi suuraa","Lakkoofsi kee SMS'n sitti dhufa","Kaardii eenyummaa kee maxxansi","Herrega baankii kee waliin walqabsiisi"]],
money:["Maallaqa erguu",["Hanga filadhu","Qarshii ga'u wal bira qabi","Appii hayyama qabu filadhu","Ergi, nagahee qabadhu"]],
telebirr:["Telebirr banachuu",["Kaardii SIM biyya keessaa baafadhu","Waaletii telebirr bani","Eenyummaa kee mirkaneessi","PIN icciitii qopheessi","Maallaqa galchi","Kaffali fi ergi"]],
move:["Biyyatti deebi'uu",["Waraqaalee kee qopheessi","Xalayaa embaasii fi tarree meeshaalee","Bineensota manaa fi geejjiba","Yeroo geessu: gumurukaa xumuri","Guyyoota 90 jalqabaa"]]}};
L.ti={q:"እንታይ ክትገብሩ ትደልዩ?",tap:"ሓደ ጠውቑ። ደረጃ ብደረጃ ከነርእየኩም ኢና።",back:"← ንድሕሪት",full:"ምሉእ ገጽ",step:"ደረጃ",talk:"ምስ ሰብ ተዛረቡ",ask:"ንሰላም ሕተቱ",more:"ዝርዝር ርኣዩ →",mail:"ኢመይል ስደዱ",note:"ትግርኛ፦ ኣርእስታት ብትግርኛ፣ መብርሂታት ብእንግሊዝኛ። Draft translation, being checked by native speakers."};
L.om={q:"Maal gochuu barbaadda?",tap:"Tokko tuqi. Tarkaanfii tarkaanfiin si agarsiifna.",back:"← Deebi'i",full:"Marsariitii guutuu",step:"Tarkaanfii",talk:"Nama waliin haasa'i",ask:"Selaam gaafadhu",more:"Bal'ina isaa ilaali →",mail:"Imeelii ergi",note:"Afaan Oromoo: mata dureewwan Afaan Oromootiin, ibsi Afaan Ingiliziitiin. Draft translation, being checked by native speakers."};
L.am.note="የአማርኛ ጽሑፍ፦ ርዕሶች በአማርኛ፣ ማብራሪያዎች በእንግሊዝኛ።";L.en.note="Also in አማርኛ, ትግርኛ and Afaan Oromoo.";
const tTitle=k=>lang==="en"?FLOW[k].en:lang==="am"?FLOW[k].am:TR[lang][k][0];
const tStep=(k,i)=>lang==="en"?FLOW[k].s[i][0]:lang==="am"?FLOW[k].s[i][1]:TR[lang][k][1][i];
const ico=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="#141814" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const mailto="mailto:hello@balagerhub.com?subject="+encodeURIComponent("Question for Balager");
function drawSimple(){const t=L[lang];$("smclose").textContent=t.full;
document.querySelectorAll("#langs [data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===lang)));
if(!scr){$("smbody").innerHTML=`<h2>${t.q}</h2><p class="sub">${t.tap}</p><div class="tiles">${HT.map(k=>`<button data-k="${k}" style="background:${FLOW[k].c}">${ico(FLOW[k].ic)}<span>${tTitle(k)}${lang!=="en"?`<small>${FLOW[k].en}</small>`:""}</span></button>`).join("")}<button data-k="talk" style="background:#2f7d57;color:#fff">${ico('<path d="M4 5h16v11H8l-4 4z"/>').replace('stroke="#141814"','stroke="#fff"')}<span>${t.talk}</span></button></div><div class="sfoot2"><a class="btn" href="${mailto}">${t.mail}: hello@balagerhub.com</a><button class="btn ghost" type="button" data-ask>${t.ask}</button></div><p class="small" style="margin-top:18px">${t.note}</p>`;return}
const f=FLOW[scr];$("smbody").innerHTML=`<button class="sback" data-back>${t.back}</button><h2>${tTitle(scr)}</h2>${lang!=="en"?`<p class="sub">${f.en}</p>`:""}<ol class="ssteps">${f.s.map((s,i)=>`<li><div><b>${tStep(scr,i)}</b>${f.t&&f.t[i+1]?`<span class="tchip">⏱ ${f.t[i+1][lang]||f.t[i+1].en}</span>`:""}<p>${s[2]}</p></div></li>`).join("")}</ol>${f.w?`<div class="tnote hwarn">⚠ ${f.w[lang]||f.w.en}</div>`:""}${f.n?`<div class="tnote"><b>${f.n.h[lang]||f.n.h.en}</b>${(f.n[lang]||f.n.en).map(x=>`<p>${x}</p>`).join("")}</div>`:""}<div class="sfoot2">${f.go?`<a class="btn" href="#${f.go}" data-close>${t.more}</a>`:""}<a class="btn ghost" href="${mailto}">${t.talk}</a><button class="btn ghost" type="button" data-ask>${t.ask}</button></div>`;$("simple").scrollTop=0}
const openSimple=o=>{$("simple").classList.toggle("open",o);document.body.style.overflow=o?"hidden":"";if(o){scr=null;drawSimple()}};
document.querySelectorAll("[data-simple]").forEach(b=>b.addEventListener("click",()=>{menu.classList.remove("open");openSimple(true)}));
$("smclose").addEventListener("click",()=>openSimple(false));
$("langs").addEventListener("click",e=>{const b=e.target.closest("[data-lang]");if(b){lang=b.dataset.lang;drawSimple()}});
$("smbody").addEventListener("click",e=>{const tile=e.target.closest(".tiles button");if(tile){if(tile.dataset.k==="talk"){location.href=mailto;return}scr=tile.dataset.k;drawSimple();return}
if(e.target.closest("[data-back]")){scr=null;drawSimple();return}
if(e.target.closest("[data-close]")){openSimple(false);return}
if(e.target.closest("[data-ask]")){openSimple(false);openS(true)}});
/* ---------- real stories ---------- */
const ST=[
{c:"dev",w:"Diaspora homebuyers",co:"O-LOGO PLC · Kazanchis, Addis Ababa",q:"…the company has stolen our money…",f:"17 yrs",fl:"some buyers waited, after paying in full; the building’s title deed was given as loan collateral",h:"Developer rating plus a title and lien check before paying",s:"Capital Ethiopia · Jun 2019",u:"https://capitalethiopia.com/2019/06/03/homebuyers-swindled-by-diaspora-firm/"},
{c:"dev",w:"Sewnet, diaspora investor",co:"Noah Real Estate · Addis Ababa",q:"We paid in dollars when the rate was ETB 52 per dollar.",f:"1+ year",fl:"past the delivery deadline, as of June 2026",h:"Monthly site visits and payments tied to construction stages",s:"The Reporter · Sep 2026",u:"https://www.thereporterethiopia.com/52665/"},
{c:"dev",w:"Azeb Worku, artist",co:"Access Real Estate · African Avenue (Bole Road)",q:"The company has tricked many.",f:"1.5M Br",fl:"paid for an apartment that was never delivered, on a plot the developer did not own",h:"Title check: who really owns the land?",s:"Addis Fortune · Nov 2022",u:"https://addisfortune.news/?p=26291"},
{c:"dev",w:"Homebuyers, mostly from the US diaspora",co:"May Real Estate · Addis Ababa",q:"After eight years of fierce court battle…",f:"8 yrs",fl:"in court before title deeds for 20 units were transferred",h:"Agreement review: title transfer dates and penalties in writing",s:"Addis Fortune · Feb 2019",u:"https://addisfortune.news/?p=3034"},
{c:"dev",w:"Homebuyers’ groups",co:"Key Housing · Addis Ababa",q:"…incomplete and built only to block level.",f:"236 + 32",fl:"homebuyers in two court cases; the 32 say their homes were handed over unfinished",h:"Independent site visit before you accept handover",s:"Addis Fortune · Apr 2026",u:"https://addisfortune.news/homebuyers-sue-key-housing-bunna-insurance-over-alleged-breach-losses"},
{c:"cost",w:"About 60 households",co:"Country Club Developers (CCD) · outskirts of Addis",q:"…water supply would be cut unless each paid 35,000 Br.",f:"35,000 Br",fl:"per household, or the water is cut",h:"Agreement review: service charges and who controls utilities",s:"Addis Fortune · Jul 2026",u:"https://addisfortune.news/decades-in-ccd-keeps-the-keys-sends-the-invoices"},
{c:"scam",w:"Ethiopian immigrants in Seattle",co:"Fraud victims study",q:"…had not reported or filed complaints with legal bodies.",f:"Silent",fl:"most fraud victims in the study never filed a complaint",h:"Check before you pay, and report it if it happens",s:"Loline Magazine · May 2026 (2018 study)",u:"https://www.lolinemag.com/articles/why-ethiopians-keep-getting-scammed"}];
let sc="all";
function drawStories(){$("storygrid").innerHTML=ST.filter(x=>sc==="all"||x.c===sc).map(x=>`<article class="story"><div class="who">${x.w}</div><div class="co">${x.co}</div><q>${x.q}</q><div class="fig">${x.f}</div><div class="fl">${x.fl}</div><div class="help">✓ Balager: ${x.h}</div><div class="src"><a href="${x.u}" target="_blank" rel="noopener">${x.s} ↗</a></div></article>`).join("");
document.querySelectorAll("#schips button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.c===sc)))}
$("schips").addEventListener("click",e=>{const b=e.target.closest("button");if(b){sc=b.dataset.c;drawStories();$("storygrid").scrollLeft=0;sNav()}});drawStories();
const sg=$("storygrid");
function sNav(){const max=sg.scrollWidth-sg.clientWidth-4;$("sprev").disabled=sg.scrollLeft<=4;$("snext").disabled=sg.scrollLeft>=max;
const cards=sg.children.length,per=Math.max(1,Math.round(sg.clientWidth/((sg.firstElementChild||{}).offsetWidth||1))),pages=Math.max(1,cards-per+1),cur=Math.min(pages-1,Math.round(sg.scrollLeft/(((sg.firstElementChild||{}).offsetWidth||1)+14)));
$("sdots").innerHTML=pages>1?Array.from({length:pages},(_,i)=>`<i class="${i===cur?"on":""}"></i>`).join(""):""}
const sStep=d=>{const w=((sg.firstElementChild||{}).offsetWidth||300)+14;sg.scrollBy({left:d*w,behavior:"smooth"})};
$("sprev").onclick=()=>sStep(-1);$("snext").onclick=()=>sStep(1);
sg.addEventListener("scroll",()=>requestAnimationFrame(sNav),{passive:true});addEventListener("resize",sNav);
sg.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();sStep(1)}if(e.key==="ArrowLeft"){e.preventDefault();sStep(-1)}});sNav();
/* auto-slide every 5 s; pauses on hover, touch, focus, when off screen, after a manual move, and for reduced-motion users */
if(sg.isConnected){let hold=false,vis=false,quietUntil=0;const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const quiet=()=>{quietUntil=Date.now()+12000};
["mouseenter","focusin","touchstart"].forEach(ev=>sg.parentElement.addEventListener(ev,()=>{hold=true;quiet()},{passive:true}));
["mouseleave","focusout","touchend"].forEach(ev=>sg.parentElement.addEventListener(ev,()=>{hold=false;quiet()},{passive:true}));
$("sprev").addEventListener("click",quiet);$("snext").addEventListener("click",quiet);$("schips").addEventListener("click",quiet);
if("IntersectionObserver" in window)new IntersectionObserver(es=>{vis=es[0].isIntersecting},{threshold:.4}).observe(sg);else vis=true;
if(!reduce)setInterval(()=>{if(hold||!vis||document.hidden||Date.now()<quietUntil)return;
const max=sg.scrollWidth-sg.clientWidth-4;if(sg.scrollLeft>=max)sg.scrollTo({left:0,behavior:"smooth"});else sStep(1)},5000)}
/* ---------- community q&a ---------- */
let qtopic="Property & building";
$("qtopics").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;qtopic=b.textContent;document.querySelectorAll("#qtopics button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))});
$("qform").addEventListener("submit",e=>{e.preventDefault();const q=$("qtext").value.trim();if(!q)return;bev("ask_question",1);
const body=`Topic: ${qtopic}\n\nQuestion:\n${q}\n\nFirst name: ${$("qname").value.trim()||"(not given)"}\nCity: ${$("qcity").value.trim()||"(not given)"}\nPublish with name and city: ${$("qok").checked?"Yes":"No, publish anonymously"}\n`;
location.href="mailto:hello@balagerhub.com?subject="+encodeURIComponent("Community question: "+qtopic)+"&body="+encodeURIComponent(body);
$("qmsg").textContent="Your email app should open with the question ready. Press Send. If nothing opens, email it to hello@balagerhub.com."});
/* ---------- buyer experience form ---------- */
{const sel=$("xdev");DEV.map(d=>d.n).sort().concat(["Other"]).forEach(n=>{const o=document.createElement("option");o.textContent=n;sel.appendChild(o)});
sel.addEventListener("change",()=>{$("xotherw").hidden=sel.value!=="Other"});
$("xstat").addEventListener("click",e=>{const b=e.target.closest("button");if(b)b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")==="true"?"false":"true")});
$("xpub").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;[...$("xpub").children].forEach(x=>x.setAttribute("aria-pressed",String(x===b)))});
$("xform").addEventListener("submit",async e=>{e.preventDefault();const t=$("xtext").value.trim(),msg=$("xmsg"),btn=$("xform").querySelector("button[type=submit]");let d=sel.value;
if(!d){msg.textContent="Please choose the real estate developer.";sel.focus();return}if(t.length<10){msg.textContent="Please write a few words about your experience.";$("xtext").focus();return}
if(d==="Other")d=$("xother").value.trim()||"Other";
const files=[...$("xfiles").files];if(files.length>3){msg.textContent="Please attach up to 3 files.";return}
if(files.some(f=>f.size>8*1024*1024)){msg.textContent="Each file must be 8 MB or smaller.";return}
const fd=new FormData();fd.set("dev",d);fd.set("site",$("xsite").value);fd.set("year",$("xyear").value);
fd.set("status",[...$("xstat").children].filter(b=>b.getAttribute("aria-pressed")==="true").map(b=>b.textContent).join(", "));
fd.set("story",t);fd.set("name",$("xname").value);fd.set("city",$("xcity").value);fd.set("contact",$("xcontact").value);
fd.set("publish",([...$("xpub").children].find(b=>b.getAttribute("aria-pressed")==="true")||{}).textContent||"");fd.set("website",$("xhp").value);
files.forEach(f=>fd.append("files",f));
btn.disabled=true;msg.textContent=files.length?"Sending your story and documents…":"Sending…";
try{const r=await bhPost("submit",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){$("xform").reset();$("xotherw").hidden=true;[...$("xstat").children].forEach(b=>b.setAttribute("aria-pressed","false"));bev("buyer_story",1);msg.innerHTML="<span class='tthanks'><b>Thank you for sharing your experience!</b> We’re reviewing it, and we’ll contact you if we need anything.</span>";}
else msg.textContent=j.error||"Sorry, it didn’t go through. Please try again, or email hello@balagerhub.com.";}
catch(x){msg.textContent="Sorry, it didn’t go through (no connection?). Please try again, or email hello@balagerhub.com."}
btn.disabled=false})}
/* ---------- Be a member: newsletter + membership waiting list ---------- */
$("mform").addEventListener("submit",async e=>{e.preventDefault();const msg=$("mmsg"),btn=$("mform").querySelector("button[type=submit]");
const fd=new FormData();fd.set("email",$("memail").value.trim());fd.set("name",$("mname").value);fd.set("city",$("mcity").value);
fd.set("newsletter","1");fd.set("waitlist","1");fd.set("website",$("mhp").value);
btn.disabled=true;msg.textContent="Joining…";
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){$("mform").reset();bev("join_member",1);try{localStorage.setItem("bmpop","joined")}catch(x){}msg.innerHTML=bhJoinMsg(j);}
else msg.textContent=j.error||"Sorry, that didn’t work. Please try again, or email hello@balagerhub.com.";}
catch(x){msg.textContent="Sorry, that didn’t go through (no connection?). Please try again."}
btn.disabled=false});
/* ---------- Selam nudge ---------- */
{const nd=$("snudge");let seen=false;try{seen=!!sessionStorage.getItem("snudge")}catch(e){}
const hide=()=>{nd.classList.remove("show");try{sessionStorage.setItem("snudge","1")}catch(e){}};
/* one pop-up per visit: no Selam nudge when the membership pop-up has shown */
$("snyes").addEventListener("click",()=>{hide();openS(true)});$("snno").addEventListener("click",hide);$("snmem").addEventListener("click",()=>{hide();if(!document.getElementById("member")){location.href="/community#member";return}const m=$("member");m.scrollIntoView({behavior:"smooth",block:"start"});history.replaceState(null,"","#member");setTimeout(()=>{try{$("memail").focus({preventScroll:true})}catch(x){}},700)});sb.addEventListener("click",hide)}
/* ---------- request a service (services page): name, email, one or more services ---------- */
{const F=document.getElementById("wl");if(F){const box=$("svcsel"),mb=$("svcbtn"),ml=$("svclist"),mv=$("svcval"),msg=$("wlmsg"),cbs=[...F.querySelectorAll('input[name="want"]')];
const show=()=>{const on=cbs.filter(c=>c.checked).map(c=>c.parentNode.textContent.trim());mv.textContent=on.length?on.join(", "):"Choose one or more";box.classList.toggle("has",on.length>0)};
const open=o=>{ml.hidden=!o;mb.setAttribute("aria-expanded",o?"true":"false")};
mb.addEventListener("click",()=>open(ml.hidden));cbs.forEach(c=>c.addEventListener("change",()=>{show();box.classList.remove("bad");$("svcerr").hidden=true}));
document.addEventListener("click",e=>{if(!box.contains(e.target))open(false)});box.addEventListener("keydown",e=>{if(e.key==="Escape"){open(false);mb.focus()}});
/* "Request this" buttons tick their service and bring the form into view */
document.querySelectorAll("[data-want]").forEach(b=>b.addEventListener("click",()=>{const c=cbs.find(x=>x.value===b.dataset.want);if(c){c.checked=true;show()}
$("request").scrollIntoView({behavior:"smooth",block:"start"});history.replaceState(null,"","#request");setTimeout(()=>{try{($("wlname").value?$("wlem"):$("wlname")).focus({preventScroll:true})}catch(x){}},700)}));
const pre=new URLSearchParams(location.search).get("want");if(pre)pre.split(",").forEach(v=>{const c=cbs.find(x=>x.value===v);if(c)c.checked=true});show();
/* arriving from another page with ?want= or #request: land on the form once the page has settled (banners and fonts shift it after the first jump) */
if(pre||location.hash==="#request")addEventListener("load",()=>setTimeout(()=>{$("request").scrollIntoView({block:"start"});try{$("wlname").focus({preventScroll:true})}catch(x){}},250));
F.addEventListener("submit",async e=>{e.preventDefault();const nm=$("wlname").value.trim(),em=$("wlem").value.trim(),want=cbs.filter(c=>c.checked).map(c=>c.value),btn=F.querySelector('button[type="submit"]');
if(!nm){msg.textContent="Please write your name.";$("wlname").focus();msg.scrollIntoView({block:"nearest"});return}
if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){msg.textContent="Please enter a valid email address.";$("wlem").focus();return}
if(!want.length){msg.textContent="";box.classList.add("bad");$("svcerr").hidden=false;open(true);box.scrollIntoView({behavior:"smooth",block:"center"});return}
const fd=new FormData();fd.set("name",nm);fd.set("email",em);fd.set("services","1");want.forEach(w=>fd.append("want",w));fd.set("website",$("svchp").value);
btn.disabled=true;msg.textContent="Sending…";open(false);msg.scrollIntoView({behavior:"smooth",block:"nearest"});
try{const r=await bhPost("join",fd);const j=await r.json().catch(()=>({}));
if(r.ok&&j.ok){F.reset();show();bev("join_services",1);msg.innerHTML="<b class='okmsg'>Thank you, we have your request.</b> We’ll email you soon to talk it through.";msg.scrollIntoView({behavior:"smooth",block:"nearest"});}
else msg.textContent=j.error||"Sorry, that didn’t work. Please try again, or email hello@balagerhub.com.";}
catch(x){msg.textContent="Sorry, that didn’t go through (no connection?). Please try again."}
btn.disabled=false})}}
}

/* App: installable from the site (PWA) */
(function(){
const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
if(standalone)document.documentElement.classList.add("standalone");
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("/sw.js").catch(()=>{});
if(standalone)return;
const btns=[...document.querySelectorAll("[data-install]")];let ev=null;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!/crios|fxios/i.test(navigator.userAgent);
const show=()=>btns.forEach(b=>b.hidden=false);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();ev=e;show()});
if(ios)show();
btns.forEach(b=>b.addEventListener("click",async()=>{
if(ev){ev.prompt();try{await ev.userChoice}catch(x){}ev=null;btns.forEach(x=>x.hidden=true)}
else if(ios){document.getElementById("iosTip").hidden=false}}));
document.getElementById("iosTipX").onclick=()=>document.getElementById("iosTip").hidden=true;
addEventListener("appinstalled",()=>btns.forEach(x=>x.hidden=true));
})();

/* Selam button: just the flag at the top of the page on phones, full label once the visitor scrolls */
(function(){const b=document.getElementById("selamBtn");if(!b)return;const f=()=>b.classList.toggle("mini",scrollY<500);addEventListener("scroll",f,{passive:true});f()})();

/* close the dropdowns once a menu link is chosen */
document.querySelectorAll(".dd a").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".mg .mt[aria-expanded='true']").forEach(b=>{b.setAttribute("aria-expanded","false");b.parentElement.classList.remove("open")});document.activeElement&&document.activeElement.blur()}));

/* phone menu: hide Selam while the menu is open */
(function(){const m=document.querySelector(".menu");if(!m)return;new MutationObserver(()=>document.documentElement.classList.toggle("menuopen",m.classList.contains("open"))).observe(m,{attributes:true,attributeFilter:["class"]})})();

/* ---------- what people do: sections reached, clicks and sign-ups (counted once per visit, no personal data) ---------- */
window.bev=function(name,always){try{if(localStorage.getItem("bowner"))return;const k="be:"+name;if(!always&&sessionStorage.getItem(k))return;sessionStorage.setItem(k,"1");
const u="https://balager-counter.felleke.workers.dev/ev?e="+encodeURIComponent(name)+"&src="+encodeURIComponent(sessionStorage.getItem("bsrc")||"");
if(navigator.sendBeacon)navigator.sendBeacon(u);else fetch(u,{method:"POST",keepalive:true,mode:"no-cors"})}catch(e){}};
/* which page was opened (once per visit per page) */
{const pg=(location.pathname.replace(/^\/|\.html$|\/$/g,"")||"home").split("/")[0];if(/^(home|index|rates|developers|guides|services|community|calendar|news|about|members|terms|privacy)$/.test(pg))bev("page:"+(pg==="index"?"home":pg))}
(function(){
if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){bev("sec:"+e.target.id);io.unobserve(e.target)}}),{threshold:.33});
["money","problem","ratings","how","roadmap","verify","moving","ask","member","pricing","stories","silence","experience","share","trip"].forEach(id=>{const el=document.getElementById(id);if(el&&!el.hidden)io.observe(el)})}
document.addEventListener("click",e=>{const t=e.target.closest("a,button");if(!t)return;
if(t.classList.contains("getapp"))bev("get_app");
else if(/digitalmofa\.com|eepoa\.org/.test(t.getAttribute("href")||""))bev("mofa");
else if(t.classList.contains("navcta"))bev("member_btn");
else if(t.id==="selamBtn")bev("selam_open");
else if(t.hasAttribute("data-install"))bev("install");
else if(t.hasAttribute("data-simple"))bev("simple_mode");
else if(t.id==="tabE")bev("tab_ethiopia")},true);
})();

/* ---------- What's new: checked news from news.json (built from pages/news.md) ---------- */
{const NB=document.getElementById("newsBtn"),NP=document.getElementById("news"),NS=document.getElementById("nshade");
let items=[],tag="All";const nesc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const today=new Date().toISOString().slice(0,10),fmt=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const seen=()=>store("bnews_seen")||[];
const href=u=>u.startsWith("/")?(u.includes("#")&&location.pathname.replace(/\.html$/,"").replace(/\/$/,"")===(u.split("#")[0].replace(/\/$/,""))?"#"+u.split("#")[1]:u):u;
function badge(){const n=items.filter(x=>!seen().includes(x.id)).length,b=document.getElementById("nbadge");if(!b)return;b.textContent=n;b.hidden=!n;if(n&&NB)NB.classList.add("ring")}
function draw(){const tags=["All",...new Set(items.map(x=>x.tag))];document.getElementById("ntags").innerHTML=tags.map(t=>`<button type="button" class="${t===tag?"on":""}" data-t="${nesc(t)}">${nesc(t)}</button>`).join("");
const s=seen(),list=items.filter(x=>tag==="All"||x.tag===tag);
document.getElementById("nlist").innerHTML=list.map(x=>{const ext=!x.u.startsWith("/");return `<div class="nitem"><div class="nm">${x.urgent?'<span class="ntag nurg">Alert</span>':""}<span class="ntag">${nesc(x.tag)}</span><span>${fmt(x.d)}${x.src?" · "+nesc(x.src):""}</span>${s.includes(x.id)?"":'<span class="nnew">● New</span>'}</div><h4>${nesc(x.t)}</h4><p>${nesc(x.b)}</p><a href="${nesc(href(x.u))}"${ext?' target="_blank" rel="noopener"':""} data-nclose>${x.src?"Read in "+nesc(x.src)+" ↗":ext?"Official source ↗":"Read more →"}</a></div>`}).join("")||'<p class="small">Nothing new yet.</p>'}
function open_(){if(!NP)return;draw();NP.classList.add("open");NP.setAttribute("aria-hidden","false");NS.hidden=false;NB.setAttribute("aria-expanded","true");NB.classList.remove("ring");
setTimeout(()=>{store("bnews_seen",[...new Set([...seen(),...items.map(x=>x.id)])]);badge()},1500);window.bev&&bev("news_open")}
function close_(){if(!NP)return;NP.classList.remove("open");NP.setAttribute("aria-hidden","true");NS.hidden=true;NB.setAttribute("aria-expanded","false");draw()}
if(NB&&NP){NB.addEventListener("click",()=>NP.classList.contains("open")?close_():open_());document.getElementById("nclose").addEventListener("click",close_);NS.addEventListener("click",close_);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&NP.classList.contains("open"))close_()});
NP.addEventListener("click",e=>{const t=e.target.closest("[data-t]");if(t){tag=t.dataset.t;draw();return}if(e.target.closest("[data-nclose]"))close_()});
Promise.all([fetch("/news.json",{cache:"no-cache"}).then(r=>r.json()).catch(()=>({items:[]})),fetch("https://balager-counter.felleke.workers.dev/news").then(r=>r.json()).catch(()=>({items:[]}))]).then(([a,b])=>{const all=[...(a.items||[]),...(b.items||[])],su=new Map();/* the same story can be in news.json and in the news watch: keep one, and keep it urgent if either copy is */items=all.filter(x=>!x.x||x.x>=today).filter(x=>{if(su.has(x.u)){if(x.urgent)su.get(x.u).urgent=true;return false}su.set(x.u,x);return true}).sort((p,q)=>p.d<q.d?1:p.d>q.d?-1:0);badge();
/* urgent banner: a ticker that scrolls every urgent story this visitor hasn't hidden, newest first, each linking to its story; it stops while hovered, focused or touched */
const R_=document.getElementById("nribbon"),urg=items.filter(x=>x.urgent&&!(store("bnews_hide")||[]).includes(x.id));
if(R_&&urg.length){const one=urg.map(x=>{const ext=!x.u.startsWith("/");return `<a href="${nesc(x.u)}"${ext?' target="_blank" rel="noopener"':""}>${nesc(x.t)}${x.src?` <small>· ${nesc(x.src)}</small>`:""}</a>`}).join('<span class="nrsep" aria-hidden="true">•</span>');
R_.innerHTML=`<b class="nrlab">⚠ Alert</b><div class="nrtrack"><div class="nrmove">${one}<span class="nrsep" aria-hidden="true">•</span><span aria-hidden="true" class="nrcopy">${one.replace(/<a /g,'<a tabindex="-1" ')}<span class="nrsep">•</span></span></div></div><button type="button" aria-label="Hide these alerts" id="nrx">×</button>`;
const mv=R_.querySelector(".nrmove");mv.style.animationDuration=Math.max(18,Math.round(urg.reduce((n,x)=>n+x.t.length+12,0)/7))+"s";R_.hidden=false;
const hold=v=>()=>R_.classList.toggle("held",v);R_.addEventListener("mouseenter",hold(true));R_.addEventListener("mouseleave",hold(false));R_.addEventListener("focusin",hold(true));R_.addEventListener("focusout",hold(false));
R_.addEventListener("touchstart",e=>{if(e.target.closest("a,button"))return;R_.classList.toggle("held")},{passive:true});
document.getElementById("nrx").addEventListener("click",()=>{store("bnews_hide",[...(store("bnews_hide")||[]),...urg.map(x=>x.id)]);R_.hidden=true})}}).catch(()=>{})}}

/* rental income tax calculator (guides#renttax) */
(()=>{const F=document.getElementById("rtform");if(!F)return;const $=id=>document.getElementById(id);
const BR=[[24000,0],[48000,.15],[84000,.2],[120000,.25],[168000,.3],[Infinity,.35]];
const st={per:"m",who:"i",books:"n"},n=id=>{const v=parseFloat(($(id).value||"").replace(/[^\d.]/g,""));return isFinite(v)&&v>0?v:0},
fmt=v=>Math.round(v).toLocaleString("en-US"),
calc=()=>{const amt=n("rtamt"),gross=st.per==="m"?amt*12:amt,fee=n("rtfee"),books=st.who==="b"||st.books==="y",
exp=books?n("rtexp"):gross*.5,taxable=Math.max(0,gross-exp-fee);let tax=0,rows=[];
if(st.who==="b"){tax=taxable*.3;rows.push(["30% flat on "+fmt(taxable),tax])}
else{let lo=0;for(const [hi,r] of BR){if(taxable<=lo)break;const part=Math.min(taxable,hi)-lo;if(r&&part>0){tax+=part*r;rows.push([`${r*100}% on ${fmt(part)} (${fmt(lo+1)}${hi===Infinity?"+":" – "+fmt(hi)})`,part*r])}lo=hi}}
$("rtyear").textContent=fmt(tax);$("rtmonth").textContent=fmt(tax/12);$("rteff").textContent=(gross?(tax/gross*100):0).toFixed(1)+"%";
const L=[["Rent for the year",gross],[books?"Minus expenses":"Minus 50% allowance",-exp]];if(fee)L.push(["Minus city fees",-fee]);L.push(["Taxable rent",taxable,"tot"]);
$("rtlines").innerHTML=L.map(([a,b,c])=>`<div class="rtline ${c||""}"><span>${a}</span><b>${b<0?"− ":""}${fmt(Math.abs(b))}</b></div>`).join("")+rows.map(([a,b])=>`<div class="rtline br"><span>${a}</span><b>${fmt(b)}</b></div>`).join("")+(taxable>0&&taxable<=24000&&st.who==="i"?`<div class="rtline br"><span>Under 24,000 a year: no tax</span><b>0</b></div>`:"");
const w=[];if(gross>=2e6)w.push("<b>ETB 2 million or more a year</b> makes you Category A: you must keep books, so the 50% allowance won’t apply. Choose “I keep books” and enter your real expenses.");
if(st.who==="b")w.push("Companies keep books and deduct their real expenses.");
$("rtwarn").innerHTML=w.join("<br><br>");$("rtwarn").hidden=!w.length};
F.addEventListener("click",e=>{const b=e.target.closest("button[data-per],button[data-who],button[data-books]");if(!b)return;const k=Object.keys(b.dataset)[0];st[k]=b.dataset[k];
b.parentElement.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));
if(k==="who"){$("rtbooks").hidden=$("rtbooksl").hidden=st.who==="b";}
const books=st.who==="b"||st.books==="y";$("rtexpw").hidden=!books;$("rthint").hidden=books||st.who==="b";calc()});
["rtamt","rtexp","rtfee"].forEach(id=>{const i=$(id);i.addEventListener("input",calc);i.addEventListener("blur",()=>{const v=n(id);i.value=v?fmt(v):""})});
calc()})();
