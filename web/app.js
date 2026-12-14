"use strict";
const {tiles,site,state,checkpoint}=survey,byId=id=>document.getElementById(id);
const format=(n,d=0)=>n.toLocaleString(locale(),{maximumFractionDigits:d});
const text=(id,s)=>byId(id).textContent=s;
const title={map:"Bản đồ khảo sát",route:"Tuyến tuần tra",log:"Nhật ký kiểm tra",summary:"Báo cáo khảo sát",lab:"Đối chiếu kỹ thuật"};
const {width:mapWidth,height:mapHeight}=geo;
byId("workspace").style.setProperty("--map-ratio",mapWidth/mapHeight);
const pixelSize=tiles[0].pixelSize,pixelArea=pixelSize**2;
const surveyArea=tiles.length*(224*pixelSize)**2;
const areaLabel=()=>format(surveyArea/10000,1)+" ha";
const sitePath="sites/"+site+"/";
const center=t=>[t.x+112*pixelSize,t.y-112*pixelSize],storageKey="itwin-review:"+site;
const queue=new Set();
try{for(const id of JSON.parse(localStorage.getItem(storageKey)||"[]"))queue.add(id);}catch{}
let requestedPoints=5;
const statusLabel=g=>({"Đúng":"Có cây chết","Sai":"Không thấy cây chết"})[inspection(g).status]||"Chưa kiểm tra";
const statusName=g=>t(statusLabel(g));
const teamName=()=>team.accuracy==null?t(team.source):"GPS ±"+format(team.accuracy)+" m";
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const prob=new Float32Array(bytes(geo.prob).buffer),labels=bytes(geo.label);
const terrain=byId("terrain"),ctx=terrain.getContext("2d"),pins=byId("pins");
let page="map", selected=tiles[0],placing=false,zoom=1,cx=150,cy=156,drag=null;
let team={col:tiles[0].col*224+72,row:tiles[0].row*224+99,source:"Điểm xuất phát mẫu"}, legs=[];
function makeCanvas(){
  const c=document.createElement("canvas");c.width=mapWidth;c.height=mapHeight;return c;
}
const mosaic=makeCanvas(),heat=new Image(),mask=makeCanvas();
function thresholdMask(){
  const c=mask.getContext("2d"),im=c.createImageData(mapWidth,mapHeight);
  prob.forEach((v,i)=>{if(v>=cutoff/100) im.data.set([255,179,53,196],i*4);});
  c.putImageData(im,0,0);
}
function lab(){
  const c=byId("miss").getContext("2d");
  c.clearRect(0,0,mapWidth,mapHeight);
  c.drawImage(mosaic,0,0);
  for(let y=0;y<mapHeight;y+=14)for(let x=0;x<mapWidth;x+=14){
    let n=0,hits=0,sum=0;
    for(let j=y;j<y+14;j++)for(let k=x;k<x+14;k++){
      const i=j*mapWidth+k;
      if(labels[i]){n++;hits+=Number(prob[i]>=cutoff/100);sum+=prob[i];}
    }
    if(!n)continue;
    const score=1-(hits+sum)/(2*n);
    c.fillStyle="rgba(255,"+Math.round(225-210*score)+",36,"+(.25+.6*score)+")";
    c.fillRect(x,y,13.7,13.7);
  }
  const preview=byId("ours").getContext("2d");
  preview.clearRect(0,0,mapWidth,mapHeight);
  preview.drawImage(mosaic,0,0);
  preview.drawImage(mask,0,0);
  text("labText",t("Ngưỡng {threshold} · {state} {site} ({split}). Lớp rà soát dùng nhãn có sẵn.",{threshold:format(cutoff/100,2),state,site,split:t(survey.split)}));
}
function coord({row,col}){
  const [longitude,latitude]=geo.origin.map((v,i)=>v+(geo.east[i]-v)*col/mapWidth+(geo.south[i]-v)*row/mapHeight);
  return {longitude,latitude};
}
function locate(lon,lat){
  const [a,b]=geo.east.map((v,i)=>v-geo.origin[i]),[c,d]=geo.south.map((v,i)=>v-geo.origin[i]);
  const x=lon-geo.origin[0],y=lat-geo.origin[1];
  return {col:mapWidth*(x*d-y*c)/(a*d-b*c),row:mapHeight*(y*a-x*b)/(a*d-b*c)};
}
const inside=g=>g.col>=0&&g.row>=0&&g.col<mapWidth&&g.row<mapHeight;
const metersBetween=(a,b)=>pixelSize*Math.hypot(a.row-b.row,a.col-b.col);

function spacedPoints(groups, limit, separation){
  const points=[];
  for(const group of groups){
    if(points.every(chosen=>metersBetween(chosen,group)>=separation)) points.push(group);
    if(points.length===limit) break;
  }
  return points;
}

function improvedRoute(origin,points,includeReturn){
  const remaining=points.slice();
  const route=[];
  let current=origin;
  while(remaining.length){
    let nearest=0;
    for(let i=1;i<remaining.length;i++){
      if(metersBetween(current,remaining[i])<metersBetween(current,remaining[nearest]))nearest=i;
    }
    current=remaining.splice(nearest,1)[0];
    route.push(current);
  }
  // Reverse segments when the two changed connections shorten the route.
  // Include the return edge only when the route ends back at the origin.
  let comparisons=0;
  for(let pass=0;pass<8 && comparisons<250000;pass++){
    let changed=false;
    for(let start=0;start<route.length-1 && comparisons<250000;start++){
      for(let end=start+1;end<route.length && comparisons<250000;end++){
        comparisons++;
        const before=start?route[start-1]:origin;
        const after=route[end+1]||(includeReturn?origin:null);
        const first=route[start],last=route[end];
        const oldCost=metersBetween(before,first)+(after?metersBetween(last,after):0);
        const newCost=metersBetween(before,last)+(after?metersBetween(first,after):0);
        if(newCost+1e-7<oldCost){
          for(let a=start,b=end;a<b;a++,b--)[route[a],route[b]]=[route[b],route[a]];
          changed=true;
        }
      }
    }
    if(!changed)break;
  }
  return route;
}

function shortestRoute(origin,points,includeReturn){
  const n=points.length;
  if(!n)return [];
  if(n>10)return improvedRoute(origin,points,includeReturn);
  const full=(1<<n)-1;
  const best=new Float64Array((full+1)*n).fill(Infinity);
  const parent=new Int8Array(best.length).fill(-1);
  const distances=points.map(a=>points.map(b=>metersBetween(a,b)));
  const fromOrigin=points.map(point=>metersBetween(origin,point));
  // Store the shortest path visiting a subset of points and ending at each point.
  for(let i=0;i<n;i++)best[(1<<i)*n+i]=fromOrigin[i];
  for(let visited=1;visited<full;visited++){
    for(let last=0;last<n;last++){
      const cost=best[visited*n+last];
      if(!Number.isFinite(cost))continue;
      for(let next=0;next<n;next++){
        if(visited&(1<<next))continue;
        const index=(visited|(1<<next))*n+next;
        const candidate=cost+distances[last][next];
        if(candidate<best[index]){
          best[index]=candidate;
          parent[index]=last;
        }
      }
    }
  }
  let end=-1,minCost=Infinity;
  for(let i=0;i<n;i++){
    const cost=best[full*n+i]+(includeReturn?fromOrigin[i]:0);
    if(cost<minCost){minCost=cost;end=i;}
  }
  const route=[];
  for(let visited=full;end!==-1;){
    route.push(points[end]);
    const previous=parent[visited*n+end];
    visited^=1<<end;
    end=previous;
  }
  return route.reverse();
}

let returnLeg=0;
function plan(){
  const pendingOnly=byId("pending").checked;
  const includeReturn=byId("returnTrip").checked;
  const eligible=currentGroups.filter(group=>!pendingOnly||inspection(group).status==="Chưa kiểm tra");
  itinerary=shortestRoute(team,eligible,includeReturn);
  legs=itinerary.map((group,i)=>metersBetween(i?itinerary[i-1]:team,group));
  returnLeg=includeReturn&&itinerary.length?metersBetween(itinerary.at(-1),team):0;
  distance=legs.reduce((total,leg)=>total+leg,returnLeg);
  const gps=coord(team);
  text("start",teamName()+" · "+gps.latitude.toFixed(6)+", "+gps.longitude.toFixed(6));
  text("length",itinerary.length?t("{count} điểm · {distance} m",{count:itinerary.length,distance:format(distance,1)}):t("Chưa có điểm trong tuyến"));
  text("routeMethod",itinerary.length>10?t("Thứ tự đi gợi ý cho tuyến nhiều điểm."):"");
  text("returnDistance",includeReturn&&itinerary.length?t("Chặng về điểm xuất phát: {distance} m.",{distance:format(returnLeg,1)}):"");
  byId("kml").disabled=!itinerary.length;
  byId("geojson").disabled=!currentGroups.length;
}
function wholeZoom(){
  const w=terrain.clientWidth, h=terrain.clientHeight;
  return w&&h?292*Math.max(w/mapWidth,h/mapHeight)/Math.min(w,h):292/Math.max(mapWidth,mapHeight);
}
function focusArea(){
  cx=mapWidth/2;cy=mapHeight/2;zoom=wholeZoom();draw();
}
function fitTeam(){
  const w=terrain.clientWidth,h=terrain.clientHeight;
  if(!w)return;
  const points=[team,...itinerary];
  const xs=points.map(p=>p.col),ys=points.map(p=>p.row);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  cx=(left+right)/2;cy=(top+bottom)/2;
  zoom=Math.min(2,w/(right-left+100)*292/Math.min(w,h),h/(bottom-top+100)*292/Math.min(w,h));
  draw();
}
let factor=1,left=0,topY=0;
function draw(){
  const w=terrain.clientWidth,h=terrain.clientHeight;
  if(!w||!h)return;
  const ratio=window.devicePixelRatio||1;
  terrain.width=w*ratio;terrain.height=h*ratio;
  factor=Math.max(w/mapWidth,h/mapHeight,zoom*Math.min(w,h)/292);
  const origin=(center,size,extent)=>Math.min(0,Math.max(size-extent*factor,size/2-center*factor));
  left=origin(cx,w,mapWidth);topY=origin(cy,h,mapHeight);
  cx=(w/2-left)/factor;cy=(h/2-topY)/factor;
  ctx.setTransform(ratio*factor,0,0,ratio*factor,left*ratio,topY*ratio);
  ctx.drawImage(mosaic,0,0);
  const mode=byId("layer").value;
  const showPoints=page==="route"||byId("showPoints").checked;
  if(mode==="mask")ctx.drawImage(mask,0,0);
  if(mode==="heat"&&heat.complete&&heat.naturalWidth)ctx.drawImage(heat,0,0);
  if(selected!==tiles[0]&&page==="map"&&(mode!=="rgb"||showPoints)){
    ctx.strokeStyle="#ffcf5b";ctx.strokeRect(selected.col*224,selected.row*224,224,224);
  }
  pins.replaceChildren();
  function pin(g,s,cls,click){
    const b=document.createElement("button");b.textContent=s;b.className="pin "+cls;
    b.style.left=(left+g.col*factor)+"px";b.style.top=(topY+g.row*factor)+"px";
    b.onclick=click;b.disabled=placing;b.title=cls==="origin"?t("Vị trí đội"):t("Kiểm tra điểm ")+s;
    if(cls!=="origin")b.dataset.record=recordKey(g);
    pins.append(b);
  }
  if(page==="route"){
    ctx.beginPath();ctx.moveTo(team.col,team.row);
    for(const g of itinerary)ctx.lineTo(g.col,g.row);
    ctx.setLineDash([]);ctx.strokeStyle="#122634";ctx.lineWidth=6/factor;ctx.stroke();
    ctx.strokeStyle="#fff";ctx.lineWidth=3/factor;ctx.stroke();
    if(returnLeg){
      const last=itinerary.at(-1);
      ctx.beginPath();ctx.moveTo(last.col,last.row);ctx.lineTo(team.col,team.row);
      ctx.strokeStyle="#92c7ff";ctx.setLineDash([6/factor,4/factor]);ctx.stroke();
      ctx.setLineDash([]);
    }
    pin(team,t("Đội"),"origin",()=>text("message",t("Chọn Đặt trên bản đồ để đổi điểm đi.")));
  }
  if(showPoints)(page==="route"?itinerary:currentGroups).forEach(g=>{
    const i=currentGroups.indexOf(g);
    pin(g,page==="route"?itinerary.indexOf(g)+1:i+1,inspection(g).status==="Chưa kiểm tra"?"":"checked",event=>editGroup(g,i,event.currentTarget));
  });
  const meters=[5,10,20,50,100,200].filter(m=>m*factor/pixelSize<100).pop()||5;
  text("scale",meters+" m");byId("scale").style.width=meters*factor/pixelSize+"px";
  const legend=byId("legend");legend.dataset.layer=mode;
  if(mode==="heat")legend.innerHTML=t("Ít dấu hiệu <i></i> Nhiều");
  else legend.textContent=t(mode==="mask"?"Vùng AI đánh dấu":"Ảnh hàng không");
  text("mark",(queue.has(selected.id)?t("Bỏ lưu "):t("Lưu ô "))+selected.id);
}
function point(e){
  const r=terrain.getBoundingClientRect();
  return {col:(e.clientX-r.left-left)/factor,row:(e.clientY-r.top-topY)/factor};
}
terrain.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  terrain.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
};
terrain.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<=5)return;
  drag.moved=true;
  drag.x=e.clientX;drag.y=e.clientY;
  cx-=dx/factor;cy-=dy/factor;draw();
};
terrain.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
terrain.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5;
  drag=null;
  const g=point(e);if(moved||!inside(g))return;
  if(placing){team={...g,source:"Đặt thủ công"};setPlace(false);render();fitTeam();}
  else if(page==="map"){
    const tile=tiles.find(t=>t.col===Math.floor(g.col/224)&&t.row===Math.floor(g.row/224));
    if(!tile)return;
    selected=tile;
    cx=g.col;cy=g.row;zoom=Math.max(zoom,1.32);draw();
  }
};
function setPlace(on){
  placing=on;terrain.classList.toggle("pick",on);
  text("message",on?t("Chạm vào ảnh để đặt vị trí đội tuần tra."):"");
  text("place",on?t("Hủy đặt"):t("Đặt trên bản đồ"));draw();
}
byId("place").onclick=()=>setPlace(!placing);
byId("gpsBtn").onclick=()=>{
  setPlace(false);text("message",t("Đang lấy vị trí…"));
  if(!navigator.geolocation)return text("message",t("Thiết bị chưa hỗ trợ GPS. Hãy chọn điểm trên ảnh."));
  navigator.geolocation.getCurrentPosition(({coords:c})=>{
    if(page!=="route"||placing)return; const pos=locate(c.longitude,c.latitude);
    if(!inside(pos))return text("message",t("Bạn ở ngoài khu đang mở. Vị trí đội chưa đổi. Hãy đặt điểm trên bản đồ để thử."));
    team={...pos,accuracy:c.accuracy};text("message","");render();fitTeam();
  },()=>text("message",t("Chưa lấy được GPS. Kiểm tra quyền vị trí hoặc đặt điểm trên ảnh.")),{enableHighAccuracy:true,timeout:10000});
};
byId("plus").onclick=()=>{zoom=Math.min(6,zoom*1.4);draw();};
byId("minus").onclick=()=>{zoom=Math.max(wholeZoom(),zoom/1.4);draw();};
byId("wide").onclick=focusArea;
byId("layer").onchange=draw;
byId("showPoints").onchange=draw;
new ResizeObserver(draw).observe(terrain);
function el(tag,content,parent,cls=""){
  const e=document.createElement(tag);e.textContent=content;e.className=cls;parent.append(e);return e;
}
function displayDate(value){
  return /^\d{4}-\d{2}-\d{2}T/.test(value)?new Date(value).toLocaleString(locale()):value;
}
function addPoint(parent,g,leg=null,full=false){
  const i=currentGroups.indexOf(g),r=inspection(g);
  const b=el("button","",parent,"item");
  b.dataset.record=recordKey(g);
  el("b",g.id||String(i+1).padStart(2,"0"),b,"num");
  const meta=el("div","",b);
  el("strong",g.id?t("Ô đã lưu"):leg!==null?t("Chặng {leg} · {distance} m đến điểm {point}",{leg:itinerary.indexOf(g)+1,distance:format(leg,1),point:i+1}):t("Điểm {point} · {area} m²",{point:i+1,area:format(g.pixels*pixelArea,1)}),meta);
  el("p",statusName(g)+(full&&r.date?" · "+displayDate(r.date):""),meta);
  if(full){
    if(!g.id)el("p",g.latitude+", "+g.longitude,meta);
    if(r.note)el("p",r.note,meta);
    if(r.photo)el("img","",b).src=r.photo;
  }
  el("span","›",b);
  b.onclick=event=>editGroup(g,i,event.currentTarget);
}
function logPage(){
  const list=byId("entries"),manual=byId("queue"),f=byId("filter").value;
  list.replaceChildren();manual.replaceChildren();
  for(const g of currentGroups)if(f==="Tất cả"||statusLabel(g)===f)addPoint(list,g,null,true);
  if(!list.children.length)el("p",t("Không có điểm phù hợp."),list);
  for(const t of tiles)if(queue.has(t.id))addPoint(manual,t,null,true);
  if(!manual.children.length)el("p",t("Chọn ô trên bản đồ rồi bấm Lưu ô."),manual);
  byId("download").disabled=!queue.size;
  text("logHint",t("Danh sách ưu tiên ở mức nhạy {level}. Ghi chú và ảnh lưu trên trình duyệt này.",{level:byId("sense").value}));
}
function routeDescription(){
  if(!itinerary.length)return t("Chưa có điểm trong tuyến");
  const summary=t("KML gồm {count} điểm theo thứ tự đi từ vị trí đội ({team}), khoảng {distance} m đường thẳng.",{count:itinerary.length,team:teamName(),distance:format(distance,1)});
  return summary+(returnLeg?" "+t("Đã tính cả đường về."):"");
}
function reportPage(all,area,done){
  const root=byId("summaryBody");root.replaceChildren();
  const yes=currentGroups.filter(g=>inspection(g).status==="Đúng").length;
  const stats=el("div","",root,"counts");
  for(const [label,count] of [["Có cây chết",yes],["Không thấy cây chết",done-yes],["Chưa kiểm tra",currentGroups.length-done]]){
    const d=el("div",t(label),stats);el("strong",count,d);
  }
  el("p",t("Đã kiểm tra {done}/{total} điểm ưu tiên. Khu khảo sát có {clusters} cụm nghi ngờ với tổng diện tích {area} m², bằng {percent}% diện tích toàn khu.",{done,total:currentGroups.length,clusters:all.length,area:format(area,1),percent:format(area/surveyArea*100,3)}),root);
  el("p",t("Diện tích trên là ước tính từ ảnh, chưa phải diện tích cây chết đã xác nhận."),root);
  for(const g of currentGroups)addPoint(root,g,null,true);
  text("handover",routeDescription()+" "+t("GeoJSON gồm tất cả điểm ưu tiên."));
}
function render(){
  const all=fieldData.levels[cutoff];
  const limit=requestedPoints;
  const separation=Number(byId("spacing").value);
  currentGroups=spacedPoints(all,limit,separation);
  text("spacingFeedback","");
  text("spread",t("{count} / {limit} điểm · {spacing}",{count:currentGroups.length,limit,spacing:separation?t("Cách nhau ít nhất {distance} m",{distance:separation}):t("Không giới hạn khoảng cách")}));
  const area=all.reduce((s,g)=>s+g.pixels*pixelArea,0);
  const done=currentGroups.filter(g=>inspection(g).status!=="Chưa kiểm tra").length;
  text("cut",t("Mức {level}. Danh sách thay đổi theo độ nhạy. Quay về mức cũ để xem lại ghi nhận; bản đồ nhiệt không đổi.",{level:byId("sense").value}));
  text("numbers",t("AI đánh dấu {count} cụm, khoảng {area} m²",{count:all.length,area:format(area,1)}));
  text("progress",t("Đã kiểm tra {done} / {total} điểm ưu tiên",{done,total:currentGroups.length}));
  const count=currentGroups.length;
  const action=byId("plan");
  action.setAttribute("aria-disabled",String(!count));
  if(count)action.href="#route";else action.removeAttribute("href");
  text("plan",count?t("Lập tuyến cho {count} điểm",{count}):t("Chưa thể lập tuyến"));
  text("openPoints",t("Xem {count} điểm",{count}));
  byId("openPoints").disabled=!count;
  plan();thresholdMask();
  const list=byId("candidates");list.replaceChildren();
  if(page==="route")itinerary.forEach((g,i)=>addPoint(list,g,legs[i]));
  else currentGroups.forEach(g=>addPoint(list,g));
  if(!list.children.length){
    el("p",t(page==="map"?"Không có điểm với bộ lọc này. Thử đổi độ nhạy hoặc đặt lại.":count?"Không còn điểm chưa kiểm tra. Bỏ lọc để xem lại tuyến.":"Chưa có điểm. Quay về bản đồ để chỉnh bộ lọc."),list);
    if(page==="route"&&!count){const back=el("a",t("Xem điểm"),list,"secondary-action");back.href="#map";}
  }
  if(page==="log")logPage();
  if(page==="summary")reportPage(all,area,done);
  if(page==="lab")lab();
  draw();
}
function navigate(){
  page=Object.hasOwn(title,location.hash.slice(1))?location.hash.slice(1):"map";
  text("title",t(title[page]));document.title=t(title[page])+" · iTwin Forest";
  for(const a of document.querySelectorAll("nav a")){
    if(a.hash==="#"+page)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  }
  document.body.classList.toggle("survey-map",page==="map");
  for(const id of ["lab","log","summary"])byId(id).hidden=id!==page;
  byId("tools").hidden=byId("workspace").hidden=!["map","route"].includes(page);
  byId("team").hidden=page!=="route";
  for(const id of ["overview","mark","pointVisibility"])byId(id).hidden=page!=="map";
  setPlace(false);render();if(page==="route")fitTeam();if(page==="map")focusArea();
  window.scrollTo(0,0);
}
function saveFile(name,type,content){
  const a=document.createElement("a");a.download=name;a.href=URL.createObjectURL(new Blob([content],{type}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function exportKml(){
  const origin=coord(team);
  const nodes=[origin,...itinerary];
  const line=returnLeg?[...nodes,origin]:nodes;
  const coords=g=>g.longitude+","+g.latitude;
  const points=nodes.map((g,i)=>"<Placemark><name>"+(i?i+t(". Điểm ")+(currentGroups.indexOf(g)+1):escapeText(teamName()))+"</name><description>"+(i?escapeText(statusName(g)+" · "+inspection(g).note):"")+" </description><Point><coordinates>"+coords(g)+"</coordinates></Point></Placemark>");
  saveFile("tuan-tra.kml","application/vnd.google-earth.kml+xml",'<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+points.join("")+"<Placemark><LineString><coordinates>"+line.map(coords).join(" ")+"</coordinates></LineString></Placemark></Document></kml>");
}
byId("geojson").onclick=()=>saveFile("diem.geojson","application/geo+json",JSON.stringify({type:"FeatureCollection",features:currentGroups.map((g,i)=>({
  type:"Feature",geometry:{type:"Point",coordinates:[g.longitude,g.latitude]},properties:{rank:i+1,area_m2:+(g.pixels*pixelArea).toFixed(2),visit:itinerary.indexOf(g)+1||null,status:statusName(g),note:inspection(g).note,threshold:cutoff/100,site,job:survey.job}
}))}));
byId("download").onclick=()=>saveFile("nhat-ky.csv","text/csv","\ufefftile,epsg,east,north,status,note\r\n"+tiles.filter(t=>queue.has(t.id)).map(t=>[t.id,t.epsg,...center(t),statusName(t),'"'+inspection(t).note.replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'].join(",")).join("\r\n"));
async function printReport(){
  const sheet=byId("report");sheet.replaceChildren();
  el("h1",t("iTwin Forest · Báo cáo khảo sát"),sheet);
  el("p",new Date().toLocaleDateString(locale())+" · "+state+" · "+areaLabel()+t(" · Mức nhạy ")+byId("sense").value,sheet);
  const summary=byId("summaryBody").cloneNode(true);summary.removeAttribute("id");sheet.append(summary);
  el("h2",t("Tuyến đề xuất"),sheet);el("p",routeDescription(),sheet);
  el("p",[teamName(),...itinerary.map((g,i)=>t("{distance} m đến điểm {point}",{distance:format(legs[i],1),point:currentGroups.indexOf(g)+1}))].concat(returnLeg?[t("{distance} m về điểm xuất phát",{distance:format(returnLeg,1)})]:[]).join(" → "),sheet);
  if(queue.size)el("h2",t("Ô ảnh lưu thủ công"),sheet);
  for(const t of tiles)if(queue.has(t.id))addPoint(sheet,t,null,true);
  el("small",t("TreeFinder · Wang và cộng sự · CC BY 4.0"),sheet);
  await Promise.allSettled([...sheet.querySelectorAll("img")].map(im=>im.decode()));window.print();
}
byId("mark").onclick=()=>{
  if(queue.has(selected.id))queue.delete(selected.id);else queue.add(selected.id);
  localStorage.setItem(storageKey,JSON.stringify([...queue]));draw();
};
byId("pending").onchange=byId("returnTrip").onchange=()=>{render();fitTeam();};
byId("spacing").onchange=()=>{
  const previous=currentGroups;
  render();
  const count=currentGroups.length;
  const unchanged=count===previous.length&&currentGroups.every((group,i)=>group===previous[i]);
  const message=unchanged&&count>1?"Danh sách không đổi: các điểm hiện tại đã đủ xa.":
    unchanged?"Danh sách không đổi.":count===previous.length?"Danh sách đã đổi vị trí, vẫn có {count} điểm.":"Theo khoảng cách mới, chọn được {count}/{limit} điểm.";
  text("spacingFeedback",t(message,{count,limit:requestedPoints}));
};
byId("filter").onchange=logPage;
byId("budgetForm").onsubmit=event=>{
  event.preventDefault();
  const budget=byId("budget");
  if(!Number.isSafeInteger(budget.valueAsNumber)||budget.valueAsNumber<1)return;
  requestedPoints=budget.valueAsNumber;
  render();
};
byId("openPoints").onclick=()=>{
  const first=byId("candidates").querySelector("button");
  if(first){first.focus({preventScroll:true});first.scrollIntoView({block:"center"});}
};
window.onhashchange=()=>{navigate();byId("title").focus({preventScroll:true});};
heat.onload=draw;heat.src=sitePath+"heat.png";
function refreshLanguage(){
  text("region",t("{state} / Hoa Kỳ · {area}",{state,area:areaLabel()}));
  text("split",t(survey.split==="test"?"Ảnh mẫu · Tập kiểm thử":survey.split==="train"?"Ảnh mẫu · Tập huấn luyện":"Ảnh mẫu"));
  text("coverage",t("Đã phân tích {count} ô ảnh · {area}",{count:tiles.length,area:areaLabel()}));
  text("title",t(title[page]));
  document.title=t(title[page])+" · iTwin-Forest";
  setPlace(placing);
  render();
}
window.addEventListener("languagechange",refreshLanguage);
refreshLanguage();
byId("sampleLink").href=sitePath+tiles[0].id+".tif";
for(const id of ["miss","ours"]){byId(id).width=mapWidth;byId(id).height=mapHeight;}
initField();navigate();
Promise.all(tiles.map(async t=>{
  const im=new Image();im.src=sitePath+t.id+".jpg";await im.decode();
  mosaic.getContext("2d").drawImage(im,t.col*224,t.row*224);
})).then(()=>{
  // The RGB previews paint NoData dark. Use the original validity mask
  // to make those pixels transparent, keeping the map and GPS grid aligned.
  const footprint=makeCanvas();
  const footprintCtx=footprint.getContext("2d");
  const alpha=footprintCtx.createImageData(mapWidth,mapHeight);
  for(let i=0;i<prob.length;i++)alpha.data[4*i+3]=prob[i]>=0?255:0;
  footprintCtx.putImageData(alpha,0,0);
  const mosaicCtx=mosaic.getContext("2d");
  mosaicCtx.save();
  mosaicCtx.globalCompositeOperation="destination-in";
  mosaicCtx.drawImage(footprint,0,0);
  mosaicCtx.restore();
  draw();
  if(page==="lab")lab();
});
