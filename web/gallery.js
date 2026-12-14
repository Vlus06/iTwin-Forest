"use strict";

window.addEventListener("DOMContentLoaded",()=>{
  const selector=document.getElementById("siteChoice");
  const url=new URL(location.href);
  const requested=url.searchParams.get("site");
  const site=[...selector.options].some(option=>option.value===requested)?requested:"ga_rw8";
  selector.value=site;
  selector.onchange=()=>{
    url.searchParams.set("site",selector.value);
    url.hash=location.hash;
    location.href=url.href;
  };
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=src;
      script.onload=resolve;
      script.onerror=()=>reject(new Error(src));
      document.head.append(script);
    });
  }
  Promise.resolve().then(()=>loadScript("sites/"+site+"/map.js"))
    .then(()=>loadScript("app.js"))
    .catch(()=>{document.getElementById("title").textContent=t("Không mở được dữ liệu khu khảo sát");});
});
