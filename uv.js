(()=>{
'use strict';
const $=id=>document.getElementById(id),C=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),{toast,parseDpi}=window.pngTools;
$('sheetActions').after($('uvActions'));
$('uvTab').onclick=()=>{
 $('editor').hidden=$('sheet').hidden=$('sheetActions').hidden=document.querySelector('.topactions').hidden=true;
 $('uv').hidden=$('uvActions').hidden=false;
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.id==='uvTab');
 draw();window.scrollTo(0,0)
};
let image=null,W=900,H=900,busy=false,db=new Map(),masks=[null,null,null];
const first='Kingjet · verify names',labels=['White base','Varnish','Second white'];
try{db=new Map(JSON.parse(localStorage.getItem('uv-presets-v1')||'[]'))}catch{}
db.set(first,{binary:true,plates:['Spot_White','Spot_1',''].map((name,i)=>({name,enabled:i<2,ink:100,r:0}))});
const controls=labels.map((label,i)=>{
 const e=document.createElement('section');e.className='inkCard';
 e.innerHTML='<label class="tick"><input type="checkbox"><strong>'+label+'</strong></label><input type="text" placeholder="RIP channel name" aria-label="'+label+' name" maxlength="40"><label>Coverage %<input type="number" min="1" max="100"></label><label>Choke (px)<input type="number" min="0" max="12"></label><button class="plain">+ Custom mask</button><input type="file" accept="image/png" hidden><small></small>';
 $('inks').append(e);const [on,name,ink,r,file]=e.querySelectorAll('input'),btn=e.querySelector('button'),note=e.querySelector('small');
 btn.onclick=()=>{if(masks[i]){masks[i]=null;draw()}else if(!image)toast('Open artwork first.');else file.click()};
 file.onchange=async()=>{try{if(!file.files.length)return;let ref=image,src=await decode(file.files[0]);if(ref!==image||src.width!==image.width||src.height!==image.height)throw Error('Match the original PNG pixel dimensions.');masks[i]={src,name:file.files[0].name};draw()}catch(e){toast(e.message)}finally{file.value=''}};
 return {on,name,ink,r,btn,note}
});
function config(){
 return {binary:$('uvBinary').checked,plates:controls.map((o,i)=>({enabled:o.on.checked,name:o.name.value.trim(),ink:+o.ink.value,r:+o.r.value,i}))}
}
function active(){
 let p=config().plates.filter(x=>x.enabled);
 if(!p.length)throw Error('Enable a spot channel.');
 for(let t of p)if(!/^[A-Za-z0-9_ .-]{1,40}$/.test(t.name)||!Number.isInteger(t.ink)||t.ink<1||t.ink>100||!Number.isInteger(t.r)||t.r<0||t.r>12)throw Error('Check '+labels[t.i]+' name, coverage (1–100) or choke (0–12).');
 if(new Set(p.map(x=>x.name.toLowerCase())).size!==p.length)throw Error('Each enabled plate needs a unique name.');
 return p
}
function options(v){$('presets').replaceChildren(...[...db.keys()].map(n=>new Option(n,n)));$('presets').value=v}
function apply(){
 const p=db.get($('presets').value);$('uvBinary').checked=p.binary;
 controls.forEach((c,i)=>{let t=p.plates[i];c.on.checked=t.enabled;c.name.value=t.name;c.ink.value=t.ink;c.r.value=t.r});draw()
}
$('presets').onchange=apply;
$('savePreset').onclick=()=>{try{active();const n=$('presetName').value.trim();if(!n||n===first)throw Error('Enter a new preset name.');if(db.has(n)&&!confirm('Replace this saved preset?'))return;
 db.set(n,config());localStorage.setItem('uv-presets-v1',JSON.stringify([...db]));options(n);$('presetName').value='';toast('Printer settings saved.')}catch(e){toast(e.message)}};
function dimensions(){ $('uw').value=+(W/300).toFixed(4);$('uh').value=+(H/300).toFixed(4);draw() }
function set(src,name,dpi){
 image=src;masks=[null,null,null];$('uvName').textContent=name;
 W=Math.max(1,Math.round(src.width*300/(dpi>=25&&dpi<=2400?dpi:300)));H=Math.max(1,Math.round(W*src.height/src.width));dimensions()
}
$('uw').onchange=()=>{if(image&&+$('uw').value>0){W=Math.max(1,Math.round(300*+$('uw').value));H=Math.max(1,Math.round(W*image.height/image.width))}dimensions()};
$('uh').onchange=()=>{if(image&&+$('uh').value>0){H=Math.max(1,Math.round(300*+$('uh').value));W=Math.max(1,Math.round(H*image.width/image.height))}dimensions()};
async function decode(f){
 if(!f||f.type!=='image/png')throw Error('Select a PNG file.');
 const src=new Image(),url=URL.createObjectURL(f);try{src.src=url;await src.decode();return src}finally{URL.revokeObjectURL(url)}
}
async function load(f){if(!f)return;try{let src=await decode(f);set(src,f.name,parseDpi(await f.arrayBuffer())?.x*.0254)}catch(e){toast(e.message)}}
$('pickUV').onclick=$('dropUV').onclick=()=>$('uvFile').click();
$('uvFile').onchange=e=>{load(e.target.files[0]);e.target.value=''};
$('uvStage').ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
$('fromUV').onclick=()=>{let a=window.getDistressed();set(a.img,a.name,a.dpi)};
function block(src,w,h,y,rows,pad){
 const c=C(w,rows+2*pad),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,pad-y,w,h);
 const data=g.getImageData(0,0,w,c.height).data;c.width=c.height=1;return data
}
function render(w,h,y,rows,plates,binary){
 const pad=Math.max(0,...plates.map(p=>p.r)),d=block(image,w,h,y,rows,pad);
 if(binary)press.binary(d,50);
 const layers=plates.map(p=>{
 let data=d;
 if(masks[p.i]){
 data=block(masks[p.i].src,w,h,y,rows,pad);
 for(let k=0;k<data.length;k+=4){
 const v=(data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722)*data[k+3]/255;
 data[k+3]=Math.round((binary?(v>=127.5?255:0):v)*d[k+3]/255)
 }}
 return press.erode(data,w,rows+pad*2,{solid:false,r:p.r,ink:p.ink/100}).subarray(w*pad,w*(rows+pad));
 });
 return {rgba:d.subarray(w*pad*4,w*(rows+pad)*4),plates:layers}
}
function draw(){
 const view=$('uvView'),last=view.value;view.replaceChildren(new Option('Color','color'));
 controls.forEach((c,i)=>{if(c.on.checked)view.add(new Option(labels[i],String(i)));for(let el of [c.name,c.ink,c.r,c.btn])el.disabled=!c.on.checked;c.btn.textContent=masks[i]?'Remove mask':'+ Custom mask';c.note.textContent=masks[i]?.name||''});
 view.value=[...view.options].some(o=>o.value===last)?last:'color';
 $('uvCanvas').hidden=!image;$('dropUV').hidden=!!image;
 $('uw').disabled=$('uh').disabled=!image;
 $('uvWrite').disabled=$('uvTop').disabled=true;
 try{const p=active();if(!image){$('uvStatus').textContent='Open PNG artwork to begin.';return}
 if(W>16384||H>100000||W*H>250000000)throw Error('Reduce size. Maximum 16,384 px wide, 100,000 px tall and 250 MP.');
 const f=Math.min(1,1300/Math.max(W,H)),w=Math.max(1,Math.round(W*f)),h=Math.max(1,Math.round(H*f)),c=$('uvCanvas');c.width=w;c.height=h;
 const selected=p.filter(t=>String(t.i)===view.value).map(t=>({...t,r:Math.round(t.r*f)}));
 const {rgba,plates}=render(w,h,0,h,selected,$('uvBinary').checked);
 if(plates.length)for(let k=0;k<w*h;k++){rgba.fill(255,k*4,k*4+3);rgba[k*4+3]=plates[0][k]}
 c.getContext('2d').putImageData(new ImageData(rgba,w,h),0,0);
 $('uvInfo').textContent=W+' × '+H+' px · 300 DPI · '+Math.round(image.width*300/W)+' source PPI';
 $('uvStatus').textContent=p.map(t=>t.name).join(' + ')+' · '+Math.ceil(W*H*(3+p.length)/1e6)+' MB TIFF';
 $('uvWrite').disabled=$('uvTop').disabled=busy;
 }catch(e){$('uvStatus').textContent=e.message}
}
$('uvView').onchange=$('uvBinary').onchange=draw;
$('inks').onchange=e=>{if(e.target.type!=='file')draw()};
$('uvWrite').onclick=$('uvTop').onclick=async()=>{
 if(busy||!image)return;busy=true;$('uv').inert=true;$('uvTop').disabled=true;
 try{const p=active(),binary=$('uvBinary').checked;
 const file=await press.tiff(W,H,p.map(t=>t.name),(y,h)=>render(W,H,y,h,p,binary),y=>$('uvStatus').textContent='Writing TIFF · '+Math.round(100*y/H)+'%');
 const link=document.createElement('a');link.download=$('uvName').textContent.replace(/\.png$/i,'')+'-UV.tif';link.href=URL.createObjectURL(file);document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }catch(e){toast(e.message)}finally{busy=false;$('uv').inert=false;draw()}
};
options(first);apply()
})();
