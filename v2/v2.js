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
