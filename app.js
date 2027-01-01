(() => {
"use strict";
const {$}= { $:id=>document.getElementById(id) };
const {presets,groups,generate,makeCanvas,clamp,SIZE}=window.TextureEngine;
const all=[...presets], customFields=new Map(), fieldCache=new Map(), maskCache=new Map(), thumbCache=new Map();
const settings={preset:presets.find(p=>p.id==="grunge-1"),density:45,scale:100,rotation:0,softness:10,variant:0,invert:false,bg:"#212321",mode:"after",zoom:1,split:.5};
let source,sourceName="desert-supply.png",sourceDpi=null,sourceIsSample=true,previewSource=null,originalAlpha=0,sourceRevision=0,customCount=0,renderTimer=0,toastTimer=0,thumbnailObserver,exporting=false;
let favorites;try{favorites=new Set(JSON.parse(localStorage.getItem("distress-favorites-v1")||"[]"))}catch{favorites=new Set()}
let onlyFavorites=false;
const ctx=$("preview").getContext("2d",{willReadFrequently:true});
const previewAfter=makeCanvas(1), afterCtx=previewAfter.getContext("2d",{willReadFrequently:true});
const selectedCtx=$("selectedThumb").getContext("2d");
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),3400)}
function getField(p,variant=0){
 if(p.type==="custom")return customFields.get(p.id);
 let key=p.id+":"+variant;
 if(fieldCache.has(key)){const f=fieldCache.get(key);fieldCache.delete(key);fieldCache.set(key,f);return f}
 const c=generate(p,variant),field=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,c.width,c.height);
 fieldCache.set(key,field);if(fieldCache.size>8)fieldCache.delete(fieldCache.keys().next().value);return field;
}
function makeMask(p,{density,softness,variant,invert}){
 const key=[p.id,density,softness,variant,invert].join(":");if(maskCache.has(key))return maskCache.get(key);
 const f=getField(p,variant),c=makeCanvas(f.width,f.height),ct=c.getContext("2d"),out=ct.createImageData(f.width,f.height);
 // Threshold controls holes, not an overlay. At zero no artwork is removed.
 let threshold=255*(1-density/100),feather=softness*1.05;
 if(density>0){for(let i=0;i<f.data.length;i+=4){let g=f.data[i],score=p.type==="custom"&&invert?255-g:g;
    let a=score===0?0:feather>0?clamp((score-threshold)/Math.max(1,feather)+.5,0,1)*255:(score>threshold?255:0);
    out.data[i+3]=Math.round(a);
 }}
 ct.putImageData(out,0,0);maskCache.set(key,c);if(maskCache.size>12)maskCache.delete(maskCache.keys().next().value);return c;
}
function applyTexture(ct,w,h,p,options){
 if(options.density<=0)return;
 const mask=makeMask(p,options);
 const span=Math.max(1,Math.min(w,h)*.58*options.scale/100),tileW=span,tileH=span*mask.height/mask.width;
 const rad=options.rotation*Math.PI/180,limit=Math.hypot(w,h)*.51+Math.max(tileW,tileH),rng=TextureEngine.random((p.seed||23)+options.variant*2713),offX=rng()*tileW,offY=rng()*tileH;
 ct.save();ct.globalCompositeOperation="destination-out";ct.imageSmoothingEnabled=true;ct.imageSmoothingQuality="high";ct.translate(w/2,h/2);ct.rotate(rad);
 if(p.type==="custom"){
    // Honor uploaded aspect ratio rather than stretching.
    const factor=Math.max(w/mask.width,h/mask.height)*options.scale/100;
    // Tiled custom textures cover the entire image exactly like built-in masks.
    const tw=Math.max(1,mask.width*factor),th=Math.max(1,mask.height*factor);
    for(let y=-limit-(offY%th);y<limit;y+=th)for(let x=-limit-(offX%tw);x<limit;x+=tw)ct.drawImage(mask,x,y,tw+.35,th+.35);
 }else for(let y=-limit-offY;y<limit;y+=tileH)for(let x=-limit-offX;x<limit;x+=tileW)ct.drawImage(mask,x,y,tileW+.35,tileH+.35);
 ct.restore();
}
function sampleArtwork(){
 const c=makeCanvas(3000),g=c.getContext("2d"),cream="#ede5cc",ochre="#d39659";
 g.scale(10,10);g.translate(150,150);g.lineCap="round";g.lineJoin="round";
 // Original desert-inspired sample graphic, transparent outside the ink.
 g.strokeStyle=cream;g.lineWidth=1.3;g.beginPath();g.arc(0,0,124,Math.PI*.08,Math.PI*.92,true);g.stroke();
 g.beginPath();g.arc(0,0,130,Math.PI*.09,Math.PI*.91,true);g.stroke();
 g.textAlign="center";g.fillStyle=cream;
 function type(text,y,size,tracking,weight="800",maxW=250,color=cream){
    g.save();g.fillStyle=color;g.font=weight+" "+size+"px Arial, sans-serif";g.textBaseline="middle";const chars=[...text],widths=chars.map(v=>g.measureText(v).width),total=widths.reduce((a,b)=>a+b,0)+(chars.length-1)*tracking,scale=Math.min(1,maxW/total);g.scale(scale,1);let pos=-total/2;g.textAlign="left";chars.forEach((ch,i)=>{g.fillText(ch,pos,y);pos+=widths[i]+tracking});g.restore();
 }
 type("DEATH VALLEY",-105,10,3,"700");
 type("DESERT",-64,50,-1.4,"900",235);
 type("SUPPLY CO.",-24,26,3.3,"900",224);
 // Sun and horizontal print stripes.
 g.save();g.beginPath();g.arc(0,45,48,0,Math.PI*2);g.clip();g.fillStyle=ochre;g.fillRect(-50,-3,100,40);for(let y=40;y<98;y+=9)g.fillRect(-50,y,100,5);g.restore();
 // Mountain silhouettes and cactus linework.
 g.fillStyle=cream;g.beginPath();g.moveTo(-115,78);g.lineTo(-62,36);g.lineTo(-43,52);g.lineTo(-10,19);g.lineTo(31,58);g.lineTo(50,39);g.lineTo(113,78);g.closePath();g.fill();
 g.strokeStyle="#212321";g.lineWidth=1.3;g.beginPath();g.moveTo(-63,38);g.lineTo(-55,63);g.lineTo(-44,54);g.moveTo(-10,21);g.lineTo(1,54);g.lineTo(13,46);g.moveTo(49,41);g.lineTo(58,61);g.stroke();
 // Lower horizon.
 g.fillStyle=cream;g.fillRect(-119,83,238,2);g.fillRect(-105,89,210,1);
 type("EST. 1987",104,12,3.1,"700");type("CALIFORNIA",123,8,3,"700");
 return c;
}
function setSource(img,name,meta,sample=false){
 source=img;sourceName=name;sourceDpi=meta;sourceIsSample=sample;sourceRevision++;settings.zoom=1;
 const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,scale=Math.min(1,1100/Math.max(w,h));
 previewSource=makeCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
 const pctx=previewSource.getContext("2d",{willReadFrequently:true});pctx.drawImage(source,0,0,previewSource.width,previewSource.height);
 let a=pctx.getImageData(0,0,previewSource.width,previewSource.height).data;originalAlpha=0;for(let i=3;i<a.length;i+=4)originalAlpha+=a[i];
 $("fileName").textContent=name;$("fileSize").textContent=w+" × "+h+" px · "+(sample?"Sample artwork":"PNG artwork");$("exportDimensions").textContent=w+" × "+h;
 $("preview").width=previewSource.width;$("preview").height=previewSource.height;previewAfter.width=previewSource.width;previewAfter.height=previewSource.height;
 fit();render();if($("artThumbs").checked)renderGrid();
}
function render(){ $("editCutReport").textContent="";
 if(!previewSource)return;
 const w=previewSource.width,h=previewSource.height;
 afterCtx.clearRect(0,0,w,h);afterCtx.drawImage(previewSource,0,0);applyTexture(afterCtx,w,h,settings.preset,settings);
 press.canvas(afterCtx,w,h,+$("editCut").value); const data=afterCtx.getImageData(0,0,w,h).data;let alpha=0;for(let i=3;i<data.length;i+=4)alpha+=data[i];
 const removed=originalAlpha?clamp((originalAlpha-alpha)/originalAlpha*100,0,100):0;
 $("coverage").textContent=removed.toFixed(1)+"%";$("coverageBar").style.width=removed+"%";
 drawPreview();
}
function drawPreview(){
 if(!previewSource)return;
 let w=previewSource.width,h=previewSource.height;ctx.clearRect(0,0,w,h);
 if(settings.mode==="before")ctx.drawImage(previewSource,0,0);
 else if(settings.mode==="split"){ctx.drawImage(previewAfter,0,0);ctx.save();ctx.beginPath();ctx.rect(0,0,w*settings.split,h);ctx.clip();ctx.clearRect(0,0,w,h);ctx.drawImage(previewSource,0,0);ctx.restore()}
 else ctx.drawImage(previewAfter,0,0);
 $("splitLine").hidden=settings.mode!=="split";$("splitLine").style.left=settings.split*100+"%";$("canvasState").textContent=settings.mode==="before"?"ORIGINAL ARTWORK":settings.mode==="split"?"ORIGINAL / DISTRESSED":"LIVE PREVIEW";
 $("artBoard").style.cursor=settings.mode==="split"?"ew-resize":"default";
}
function scheduleRender(){clearTimeout(renderTimer);renderTimer=setTimeout(render,20)}
function fit(){
 if(!source)return;const host=$("canvasScroll"),w=source.width||source.naturalWidth,h=source.height||source.naturalHeight;
 const s=Math.max(.02,Math.min(host.clientWidth*.93/w,host.clientHeight*.93/h))*settings.zoom;
 $("artBoard").style.width=Math.round(w*s)+"px";$("artBoard").style.height=Math.round(h*s)+"px";
 $("canvasScroll").style.justifyContent=settings.zoom>1?"safe center":"center";$("canvasScroll").style.alignItems=settings.zoom>1?"safe center":"center";
 $("zoomFit").textContent=settings.zoom===1?"Fit":Math.round(settings.zoom*100)+"%";
}
function setBackground(bg){settings.bg=bg;$("artBoard").classList.toggle("is-transparent",bg==="transparent");$("artBoard").style.backgroundColor=bg==="transparent"?"transparent":bg;document.querySelectorAll(".swatch").forEach(b=>b.classList.toggle("active",b.dataset.bg===bg));if(bg!=="transparent")$("bgColor").value=bg;if($("artThumbs").checked)renderGrid()}
function drawThumb(canvas,p,artwork){
 const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 g.clearRect(0,0,w,h);
 let local=artwork?{...settings,variant:p.id===settings.preset.id?settings.variant:0}:{density:60,softness:3,variant:0,invert:false,scale:100,rotation:0};
 if(artwork&&previewSource){
   const bg=settings.bg==="transparent"?"#565a53":settings.bg;
   g.fillStyle=bg;g.fillRect(0,0,w,h);
   const scale=Math.min((w-8)/previewSource.width,(h-8)/previewSource.height),ww=Math.max(1,Math.round(previewSource.width*scale)),hh=Math.max(1,Math.round(previewSource.height*scale)),tmp=makeCanvas(ww,hh),tc=tmp.getContext("2d");
   tc.drawImage(previewSource,0,0,ww,hh);applyTexture(tc,ww,hh,p,local);g.drawImage(tmp,(w-ww)/2,(h-hh)/2);
 }else{
   // White ink, dark transparent openings; visualizes the actual mask.
   let mask=makeMask(p,local);g.fillStyle="#dddcd1";g.fillRect(0,0,w,h);g.globalCompositeOperation="destination-out";
   g.drawImage(mask,0,0,mask.width,mask.height*Math.min(1,h/w),0,0,w,h);g.globalCompositeOperation="destination-over";g.fillStyle="#242622";g.fillRect(0,0,w,h);g.globalCompositeOperation="source-over";
 }
}
function renderSelected(){
 const p=settings.preset;$("selectedName").textContent=p.name;$("selectedCategory").textContent=p.category;$("invertRow").hidden=p.type!=="custom";
 $("selectedStar").textContent=favorites.has(p.id)?"★":"☆";$("selectedStar").classList.toggle("on",favorites.has(p.id));$("selectedStar").setAttribute("aria-pressed",favorites.has(p.id));
 drawThumb($("selectedThumb"),p,false);
 document.querySelectorAll(".texture-card").forEach(c=>{c.classList.toggle("active",c.dataset.id===p.id);c.setAttribute("aria-pressed",c.dataset.id===p.id?"true":"false")});
}
function choose(p){settings.preset=p;settings.variant=0;settings.invert=false;$("invert").checked=false;renderSelected();scheduleRender()}
function toggleFavorite(p){
 if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);
 try{localStorage.setItem("distress-favorites-v1",JSON.stringify([...favorites]))}catch{}
 renderSelected();renderGrid();
}
function renderGrid(){
 if(thumbnailObserver)thumbnailObserver.disconnect();const grid=$("textureGrid");
 const search=$("search").value.toLowerCase().trim(),cat=$("category").value,artwork=$("artThumbs").checked;
 const filtered=all.filter(p=>(cat==="all"||cat===p.category)&&(!onlyFavorites||favorites.has(p.id))&&(!search||(p.name+" "+p.category).toLowerCase().includes(search)));
 $("resultsCount").textContent=filtered.length+" texture"+(filtered.length===1?"":"s");$("totalCount").textContent=all.length;grid.replaceChildren();
 if(!filtered.length){let el=document.createElement("div");el.className="empty";el.textContent=onlyFavorites?"No matching favorites. Star a texture to save it.":"No textures match your search.";grid.append(el);return}
 const renderCard=(el,p)=>{const c=el.querySelector("canvas"),key=artwork?null:p.id;if(key&&thumbCache.has(key)){c.getContext("2d").drawImage(thumbCache.get(key),0,0,c.width,c.height);return}
 drawThumb(c,p,artwork);if(key){const cached=makeCanvas(c.width,c.height);cached.getContext("2d").drawImage(c,0,0);thumbCache.set(key,cached)}};
 let entries=new Map();
 if("IntersectionObserver" in window)thumbnailObserver=new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){let p=entries.get(e.target);if(p)renderCard(e.target,p);thumbnailObserver?.unobserve(e.target)}},{root:grid,rootMargin:"100px"});
 for(const p of filtered){
   let el=document.createElement("div");el.className="texture-card"+(p.id===settings.preset.id?" active":"");el.dataset.id=p.id;el.tabIndex=0;el.setAttribute("role","button");el.setAttribute("aria-label","Apply "+p.name);el.setAttribute("aria-pressed",p.id===settings.preset.id?"true":"false");
   let c=makeCanvas(210,136);c.setAttribute("aria-hidden","true");el.append(c);let name=document.createElement("div");name.className="card-name";let span=document.createElement("span");span.textContent=p.name;span.title=p.name;let star=document.createElement("button");star.className="star-btn"+(favorites.has(p.id)?" on":"");star.textContent=favorites.has(p.id)?"★":"☆";star.title="Toggle favorite";star.setAttribute("aria-label","Favorite "+p.name);star.setAttribute("aria-pressed",favorites.has(p.id));star.onclick=e=>{e.stopPropagation();toggleFavorite(p)};name.append(span,star);el.append(name);
   el.onclick=()=>choose(p);el.onkeydown=e=>{if(e.target===el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();choose(p)}};
   grid.append(el);entries.set(el,p);if(thumbnailObserver)thumbnailObserver.observe(el);else renderCard(el,p);
 }
}
function fillCategories(){const select=$("category"),previous=select.value;select.replaceChildren();for(const cat of ["all",...groups.map(g=>g.category),...(customCount?["Custom textures"]:[])]){const o=document.createElement("option");o.value=cat;o.textContent=cat==="all"?"All categories":cat;select.append(o)}if([...select.options].some(o=>o.value===previous))select.value=previous}
function syncControls(){
 for(let id of ["density","scale","rotation","softness"]){const input=$(id),v=settings[id];input.value=v;input.style.setProperty("--progress",100*(v-Number(input.min))/(Number(input.max)-Number(input.min))+"%");$(id+"Val").textContent=v+(id==="rotation"?"°":"%")}
}
function parseDpi(buffer){const b=new Uint8Array(buffer),v=new DataView(buffer);if(b.length<8)return null;for(let i=8;i+12<=b.length;){let n=v.getUint32(i);if(n>b.length-i-12)break;if(String.fromCharCode(...b.slice(i+4,i+8))==="pHYs"&&n===9&&b[i+16]===1){return {x:v.getUint32(i+8),y:v.getUint32(i+12)}}i+=12+n}return null}
async function loadArtwork(file){
 if(!file)return;if(!/\.png$/i.test(file.name)&&file.type!=="image/png"){toast("Choose a PNG artwork file.");return}
 try{const data=await file.arrayBuffer(),b=new Uint8Array(data);if(b[0]!==137||b[1]!==80||b[2]!==78||b[3]!==71)throw Error("Invalid PNG");
 const view=new DataView(data);if(data.byteLength<33)throw Error("Invalid PNG");
 let w=view.getUint32(16),h=view.getUint32(20);if(!w||!h||w*h>80000000||w>16384||h>16384)throw Error("This PNG is too large for browser processing (80 megapixel limit).");
 const url=URL.createObjectURL(file),img=new Image();try{img.src=url;await img.decode();setSource(img,file.name,parseDpi(data));toast("Artwork loaded. Choose a texture to begin.")}finally{URL.revokeObjectURL(url)}
 }catch(e){toast(e.message||"Could not open this PNG.")}
}
async function loadCustom(file){
 if(!file)return;
 try{let url=URL.createObjectURL(file),img=new Image();try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
  if(Math.max(img.naturalWidth,img.naturalHeight)/Math.min(img.naturalWidth,img.naturalHeight)>20)throw Error("Texture aspect ratio is too extreme.");let ratio=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight)),c=makeCanvas(Math.max(1,Math.round(img.naturalWidth*ratio)),Math.max(1,Math.round(img.naturalHeight*ratio))),g=c.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0,c.width,c.height);let data=g.getImageData(0,0,c.width,c.height);
  for(let i=0;i<data.data.length;i+=4){let d=data.data,a=d[i+3]/255,l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],value=Math.round((255-l)*a);d[i]=d[i+1]=d[i+2]=value;d[i+3]=255}
  let p={id:"custom-"+(++customCount),name:file.name.replace(/\.[^.]+$/,"").slice(0,60),category:"Custom textures",type:"custom",seed:9337+customCount};customFields.set(p.id,data);all.unshift(p);fillCategories();$("category").value="Custom textures";$("search").value="";onlyFavorites=false;$("favoritesBtn").classList.remove("active");$("favoritesBtn").setAttribute("aria-pressed","false");choose(p);renderGrid();toast("Custom mask imported. Dark areas remove ink.");
 }catch(e){toast(e.message||"Could not load this texture image.")}
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(bytes){let crc=0xffffffff;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
function dpiChunk(x,y){let c=new Uint8Array(21),v=new DataView(c.buffer);v.setUint32(0,9);c.set([112,72,89,115],4);v.setUint32(8,x);v.setUint32(12,y);c[16]=1;v.setUint32(17,crc32(c.subarray(4,17)));return c}
async function withDpi(blob,ppi){
 let target=ppi==="original"?sourceDpi:{x:Math.round(Number(ppi)/.0254),y:Math.round(Number(ppi)/.0254)};
 if(!target)return blob;
 let bytes=new Uint8Array(await blob.arrayBuffer()),view=new DataView(bytes.buffer),parts=[bytes.subarray(0,8)],inserted=false;
 for(let i=8;i+12<=bytes.length;){let n=view.getUint32(i),end=i+n+12;if(end>bytes.length)throw Error("Invalid PNG export.");let type=String.fromCharCode(...bytes.subarray(i+4,i+8));if(type!=="pHYs")parts.push(bytes.subarray(i,end));if(type==="IHDR"){parts.push(dpiChunk(target.x,target.y));inserted=true}i=end}
 if(!inserted)throw Error("Could not set PNG resolution.");return new Blob(parts,{type:"image/png"});
}
async function exportFile(){
 if(!source||exporting)return;exporting=true;const buttons=[$("exportBtn"),$("exportBtn2")],old=buttons.map(b=>b.innerHTML);buttons.forEach(b=>{b.disabled=true;b.textContent="Exporting…"});
 try{
   await new Promise(r=>setTimeout(r,50));let w=source.width||source.naturalWidth,h=source.height||source.naturalHeight,c=makeCanvas(w,h),g=c.getContext("2d");g.drawImage(source,0,0,w,h);applyTexture(g,w,h,settings.preset,{...settings});
   const cleaned=press.canvas(g,w,h,+$("editCut").value);
   const encoded=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error("Export failed. Try a smaller artwork.")),"image/png"));
   const blob=await withDpi(encoded,$("dpi").value),url=URL.createObjectURL(blob),link=document.createElement("a");
   link.href=url;link.download=sourceName.replace(/\.png$/i,"")+"-"+settings.preset.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-distressed.png";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);c.width=c.height=1;$("editCutReport").textContent=cleaned.toLocaleString()+" cleaned · 0 partial pixels";toast("Export ready — "+w+" × "+h+" transparent PNG.");
 }catch(e){toast(e.message||"Export failed. Try smaller artwork.")}
 finally{exporting=false;buttons.forEach((b,i)=>{b.disabled=false;b.innerHTML=old[i]})}
}
$("uploadBtn").onclick=()=>$("artInput").click();$("artInput").onchange=e=>{loadArtwork(e.target.files[0]);e.target.value=""};$("customBtn").onclick=()=>$("customInput").click();$("customInput").onchange=e=>{loadCustom(e.target.files[0]);e.target.value=""};
$("exportBtn").onclick=$("exportBtn2").onclick=exportFile;$("category").onchange=$("search").oninput=renderGrid;$("artThumbs").onchange=renderGrid;
$("favoritesBtn").onclick=()=>{onlyFavorites=!onlyFavorites;$("favoritesBtn").classList.toggle("active",onlyFavorites);$("favoritesBtn").setAttribute("aria-pressed",onlyFavorites);$("favoritesBtn").textContent=onlyFavorites?"★":"☆";renderGrid()};
$("selectedStar").onclick=()=>toggleFavorite(settings.preset);
for(let id of ["density","scale","rotation","softness"]){
 $(id).oninput=e=>{settings[id]=Number(e.target.value);syncControls();scheduleRender()};
 $(id).onchange=()=>{if($("artThumbs").checked)renderGrid()};
}
$("invert").onchange=e=>{settings.invert=e.target.checked;scheduleRender();if($("artThumbs").checked)renderGrid()};
$("randomBtn").onclick=()=>{settings.variant++;scheduleRender();if($("artThumbs").checked)renderGrid();toast("New texture variation applied.")};
$("resetBtn").onclick=()=>{Object.assign(settings,{density:45,scale:100,rotation:0,softness:10,variant:0,invert:false});$("invert").checked=false;syncControls();scheduleRender();if($("artThumbs").checked)renderGrid()};
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{settings.mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(o=>{o.classList.toggle("active",o===b);o.setAttribute("aria-pressed",o===b)});drawPreview()});
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>setBackground(b.dataset.bg));$("bgColor").oninput=e=>setBackground(e.target.value);
$("zoomOut").onclick=()=>{settings.zoom=clamp(settings.zoom/1.25,.45,5);fit()};$("zoomIn").onclick=()=>{settings.zoom=clamp(settings.zoom*1.25,.45,5);fit()};$("zoomFit").onclick=()=>{settings.zoom=1;fit()};
const dz=$("dropzone");["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add("dragging")}));dz.addEventListener("dragleave",e=>{if(!dz.contains(e.relatedTarget))dz.classList.remove("dragging")});dz.addEventListener("drop",e=>{e.preventDefault();dz.classList.remove("dragging");loadArtwork(e.dataTransfer.files[0])});
document.addEventListener("dragover",e=>e.preventDefault());document.addEventListener("drop",e=>e.preventDefault());
let dragging=false;function shiftSplit(e){const b=$("artBoard").getBoundingClientRect();settings.split=clamp((e.clientX-b.left)/b.width,.03,.97);drawPreview()}
$("artBoard").addEventListener("pointerdown",e=>{if(settings.mode==="split"){dragging=true;$("artBoard").setPointerCapture(e.pointerId);shiftSplit(e)}});$("artBoard").addEventListener("pointermove",e=>{if(dragging)shiftSplit(e)});$("artBoard").addEventListener("pointerup",()=>dragging=false);$("artBoard").addEventListener("pointercancel",()=>dragging=false);
if("ResizeObserver" in window)new ResizeObserver(fit).observe($("canvasScroll"));else window.addEventListener("resize",fit);
$("editCut").onchange=()=>{$("editCutReport").textContent="";render()};window.getDistressed=()=>{
 const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height,c=makeCanvas(w,h),g=c.getContext("2d");
 g.drawImage(source,0,0,w,h);applyTexture(g,w,h,settings.preset,{...settings});
 return {img:c,name:sourceName.replace(/\.png$/i,"")+" · "+settings.preset.name,dpi:sourceDpi?.x*.0254||300};
};
window.pngTools={crc32,dpiChunk,parseDpi,toast};
fillCategories();syncControls();renderSelected();setSource(sampleArtwork(),sourceName,null,true);renderGrid();
})();
