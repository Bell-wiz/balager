/* Balager v2: small helpers that run before the shared /app.js.
   PAGEOF is copied from app.js by tools/build_v2.py. */
(function(){
const PAGEOF={how:"guides",roadmap:"guides",moving:"guides",poa:"guides",fayda:"guides",goods:"guides",buyhome:"guides",remains:"guides",links:"guides",ratings:"developers",stories:"developers",verify:"developers",share:"developers",contract:"services",visit:"services",pricing:"services",soon:"services"};
const pageOf=id=>PAGEOF[id]||"";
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

/* intro video: a file in data-src (played here), or a YouTube video id in data-youtube */
const v=document.getElementById("vvideo");
if(v){const src=v.dataset.src,id=v.dataset.youtube;
v.addEventListener("click",()=>{if(v.querySelector("video,iframe"))return;
if(src){v.innerHTML='<video controls autoplay playsinline preload="auto"></video>';const el=v.firstChild;el.src=src;el.poster=v.style.backgroundImage.slice(5,-2);el.play&&el.play().catch(()=>{});window.bev&&bev("intro_video");return}
if(!id){location.hash="#how";return}
v.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0" title="Introducing Balagerhub" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'})}
fixHash();
})();
