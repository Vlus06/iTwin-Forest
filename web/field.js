"use strict";
let cutoff=50, itinerary=[], currentGroups=[], distance=0, editingKey, photoVersion=0;
const recordKey=g=>g.id ? 'manual:'+site+':'+g.id : ["field-v2",site,checkpoint,cutoff,g.row,g.col].join(":");
function inspection(g){
  try {const data=JSON.parse(localStorage.getItem(recordKey(g))); if(data) return data;} catch {}
  return {status:"Chưa kiểm tra",note:"",photo:""};
}
let reviewTrigger=null;
function editGroup(g,i,trigger){
  editingKey=recordKey(g);
  reviewTrigger={button:trigger,container:trigger.parentElement};
  photoVersion++;
  const data=inspection(g);
  byId("point").textContent=t("Vị trí ")+(i+1)+" · "+format(g.pixels*pixelArea,1)+" m²";
  byId("gps").textContent=g.latitude+", "+g.longitude;
  if(g.id){
    byId("point").textContent=t("Ô ảnh ")+g.id;
    byId("gps").textContent=t("Tâm ô · ")+center(g).map(x=>format(x,1)).join(" / ")+" · EPSG:"+g.epsg;
  }
  byId("record").querySelector("small").textContent=g.id?t("Lưu riêng theo ô trên trình duyệt này."):t("Lưu trên trình duyệt này theo mức nhạy đang chọn.");
  byId("status").value=data.status;
  byId("note").value=data.note;
  byId("photo").value="";
  byId("save").disabled=false;
  byId("error").textContent="";
  showPhoto(data.photo);
  byId("maps").hidden=!!g.id;
  byId("gps").parentElement.open=false;
  if(!g.id) byId("maps").href="https://www.google.com/maps/search/?api=1&query="+g.latitude+","+g.longitude;
  const crop=byId("closeup"),c=crop.getContext("2d");
  crop.hidden=!!g.id;
  if(!g.id){
    c.fillStyle="#e3e5dd";c.fillRect(0,0,360,140);
    c.drawImage(mosaic,g.col-54,g.row-21,108,42,0,0,360,140);
    c.strokeStyle="#ffdc73";c.lineWidth=2;c.beginPath();c.arc(180,70,13,0,Math.PI*2);c.stroke();
  }
  byId("review").showModal();
}
function showPhoto(src){
  byId("thumb").hidden=byId("remove").hidden=!src;
  if(src) byId("thumb").src=src;
  else byId("thumb").removeAttribute("src");
}
async function loadPhoto(){
  const file=byId("photo").files[0];
  if(!file) return;
  const version=++photoVersion;
  byId("save").disabled=true;
  byId("error").textContent="";
  try{
    if(file.size>15000000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
    const img=await createImageBitmap(file);
    const c=document.createElement("canvas"), scale=Math.min(1,900/Math.max(img.width,img.height));
    c.width=Math.max(1,img.width*scale); c.height=Math.max(1,img.height*scale);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    img.close();
    if(version===photoVersion) showPhoto(c.toDataURL("image/jpeg",.76));
  }catch{if(version===photoVersion) byId("error").textContent=t("Chọn ảnh JPG, PNG hoặc WebP dưới 15 MB.");}
  finally{if(version===photoVersion) byId("save").disabled=false;}
}
function changeCut(){
  cutoff=100-Number(byId("sense").value);
  render();
}
const escapeText=s=>String(s).replace(/[&<>]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[x]));
function initField(){
  byId("sense").oninput=changeCut;
  byId("normal").onclick=()=>{byId("sense").value=50;changeCut();};
  byId("photo").onchange=loadPhoto;
  byId("remove").onclick=()=>{photoVersion++;showPhoto("");byId("photo").value="";byId("save").disabled=false;};
  byId("cancel").onclick=()=>byId("review").close();
  byId("review").addEventListener("close",()=>{
    if(!reviewTrigger||byId("review").open)return;
    const {button,container}=reviewTrigger;
    const replacement=[...container.querySelectorAll("[data-record]")].find(candidate=>candidate.dataset.record===editingKey);
    const target=(button.isConnected?button:replacement)||container.querySelector("button")||byId("title");
    target.focus();reviewTrigger=null;
  });
  byId("record").onsubmit=e=>{
    e.preventDefault();
    try{
      localStorage.setItem(editingKey,JSON.stringify({status:byId("status").value,note:byId("note").value,date:new Date().toISOString(),photo:byId("thumb").getAttribute("src")||""}));
    }catch{byId("error").textContent=t("Không lưu được. Kiểm tra bộ nhớ trình duyệt hoặc bỏ ảnh.");return;}
    byId("review").close();render();
  };
  byId("kml").onclick=exportKml;
  byId("pdf").onclick=printReport;
  byId("importBtn").onclick=()=>{byId("importer").showModal();};
  byId("closeImport").onclick=()=>byId("importer").close();
  byId("tiff").onchange=readGeo;
  byId("openSample").onclick=()=>{
    byId("importer").close();
    const tile=tiles.find(t=>t.id===byId("openSample").dataset.tile);
    if(!tile)return;
    const showTile=()=>{
      selected=tile;cx=(tile.col+.5)*224;cy=(tile.row+.5)*224;zoom=1.15;render();
    };
    if(page==="map")showTile();
    else {window.addEventListener("hashchange",()=>requestAnimationFrame(showTile),{once:true});location.hash="map";}
  };
}
async function readGeo(){
  const input=byId("tiff"), file=input.files[0];
  if(!file) return;
  const preview=byId("preview"),msg=byId("signal");
  input.disabled=true;
  byId("openSample").hidden=preview.hidden=true;
  byId("meta").textContent="";
  msg.textContent=t("Đang đọc ảnh…");msg.className="";
  try{
    if(file.size>64*1024**2) throw Error(t("Ảnh vượt quá 64 MB."));
    const buf=await file.arrayBuffer();
    const tif=await GeoTIFF.fromArrayBuffer(buf), im=await tif.getImage();
    const w=im.getWidth(),h=im.getHeight(),keys=im.getGeoKeys();
    if(w*h>16000000||!w||!h) throw Error(t("Kích thước ảnh không phù hợp."));
    const epsg=keys?.ProjectedCSTypeGeoKey||keys?.GeographicTypeGeoKey;
    if(!epsg||!im.getBoundingBox().every(Number.isFinite)) throw Error(t("Thiếu hệ tọa độ hoặc thông tin định vị."));
    if(im.getSamplesPerPixel()<3||![0,1,2].every(i=>im.getBitsPerSample(i)===8&&im.getSampleFormat(i)===1)) throw Error(t("Cần ba kênh đầu RGB 8-bit."));
    const digest=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buf)),b=>b.toString(16).padStart(2,"0")).join(""):"";
    const match=fieldData.hashes[digest];
    const scale=Math.min(1,700/Math.max(w,h));
    const width=preview.width=Math.max(1,Math.round(w*scale)),height=preview.height=Math.max(1,Math.round(h*scale));
    const bands=await im.readRasters({width,height,samples:match?[0,1,2,4]:[0,1,2]});
    const c=preview.getContext("2d"),img=c.createImageData(width,height),nd=im.getGDALNoData();
    const sum=[0,0,0],sq=[0,0,0];let n=0;
    for(let i=0;i<width*height;i++){
      if(match?bands[3][i]===255:nd!=null&&bands.every(b=>b[i]===nd)) continue;
      n++;
      for(let j=0;j<3;j++){
        const v=bands[j][i];sum[j]+=v;sq[j]+=v*v;img.data[i*4+j]=v;
      }
      img.data[i*4+3]=255;
    }
    if(!n) throw Error(t("Không có pixel hợp lệ."));
    c.putImageData(img,0,0);preview.hidden=false;
    const mean=sum.map(x=>x/n),sd=sq.map((v,i)=>Math.sqrt(Math.max(0,v/n-mean[i]**2)));
    const d=mean.concat(sd).map((x,i)=>x-fieldData.center[i]);
    const score=fieldData.inv.reduce((s,row,i)=>s+d[i]*row.reduce((v,x,j)=>v+x*d[j],0),0);
    const unusual=score>fieldData.limit;
    byId("meta").textContent=file.name+" · "+w+" × "+h+" · EPSG:"+epsg+t(" · RGB trung bình ")+mean.map(Math.round).join(" / ");
    msg.className=unusual?"alert":"ok";
    msg.textContent=(unusual?t("Cảnh báo màu ảnh khác xa mẫu nguồn. "):t("Màu ảnh trong khoảng tham chiếu. "))+
      t("So với ảnh rừng Colorado. ")+
      (match?t("Khớp ")+match+".":t("Chưa có dự đoán cho ảnh này. Chỉ xem trước."));
    byId("openSample").hidden=!match;
    byId("openSample").dataset.tile=match||"";
  }catch(e){msg.className="alert";msg.textContent=t("Không đọc được GeoTIFF. ")+e.message;}
  finally{input.disabled=false;}
}
