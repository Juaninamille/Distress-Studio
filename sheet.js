(()=>{
'use strict';
const $=id=>document.getElementById(id),{crc32,dpiChunk,parseDpi,toast}=window.pngTools;
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
let art=[],job,busy=false;
function switchTab(g){ $('uv').hidden=true;$('uvActions').hidden=true;$('uvTab').setAttribute('aria-pressed',false);
 $('editor').hidden=document.querySelector('.topactions').hidden=g;
 $('sheet').hidden=$('sheetActions').hidden=!g;
 $('editTab').setAttribute('aria-pressed',!g);$('gangTab').setAttribute('aria-pressed',g);
 if(g) refresh();window.scrollTo(0,0);
}
$('editTab').onclick=()=>switchTab(false);$('gangTab').onclick=()=>switchTab(true);
$('look').onchange=()=>{document.documentElement.dataset.look=$('look').value;try{localStorage.setItem('press-style-v3',$('look').value)}catch{}};
try{$('look').value=localStorage.getItem('press-style-v3')||'oxide'}catch{}$('look').onchange();
function add({img,name,dpi}){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 const pitch=dpi>=25&&dpi<=2400?dpi:300;
 art.push({img,name,w,h,width:Math.max(1,Math.round(w*300/pitch)),qty:1,rot:false});
}
$('fromEditor').onclick=$('sendSheet').onclick=()=>{try{add(window.getDistressed());list();switchTab(true)}catch{toast('Unable to render that artwork. Try a smaller image.')}};
$('empty').onclick=$('loadFiles').onclick=()=>$('many').click();
$('many').onchange=e=>{load([...e.target.files]);e.target.value=''};
$('sheet').ondrop=e=>{e.preventDefault();load([...e.dataTransfer.files])};
async function load(files){
 let bad=[];
 for(const f of files)try{
 const info=await f.arrayBuffer(),v=new DataView(info);
 if(v.getUint32(0)!==0x89504e47)throw Error();
 const img=new Image(),url=URL.createObjectURL(f);
 try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
 add({img,name:f.name,dpi:parseDpi(info)?.x*.0254});
 }catch{bad.push(f.name)}
 list();if(bad.length)toast('Could not load PNG: '+bad.join(', '));
}
$('clear').onclick=()=>{if(confirm('Remove every design from this sheet?')){art=[];list()}};
const inch=p=>+(p/300).toFixed(4);
function dims(a){const h=Math.max(1,Math.round(a.width*a.h/a.w));return a.rot?[h,a.width]:[a.width,h]}
function list(){
 $('designs').replaceChildren();$('clear').hidden=!art.length;
 art.forEach((a,i)=>{
 const el=document.createElement('article');el.className='item';
 el.innerHTML='<header><canvas width="44" height="44"></canvas><strong></strong><button aria-label="Remove artwork">×</button></header><div class="fields"><label>Width ″<input type="number" min="0.003" step="any"></label><label>Height ″<input type="number" min="0.003" step="any"></label><label>Qty<input type="number" min="1" step="1"></label></div><footer><small></small><button>Rotate 90°</button></footer>';
 const q=s=>el.querySelector(s),factor=40/Math.max(a.w,a.h);q('canvas').getContext('2d').drawImage(a.img,22-a.w*factor/2,22-a.h*factor/2,a.w*factor,a.h*factor);
 q('strong').textContent=a.name;
 q('header button').onclick=()=>{art.splice(i,1);list()};
 q('footer button').onclick=()=>{a.rot=!a.rot;list()};
 const fields=[...el.querySelectorAll('input')];
 function values(){let [w,h]=dims(a);fields[0].value=inch(w);fields[1].value=inch(h);fields[2].value=a.qty;const res=Math.round(a.w*300/a.width);q('small').textContent=res+' PPI'+(a.rot?' · 90°':'');q('small').className=res<300?'warn':''}
 fields.forEach((input,j)=>input.onchange=()=>{const n=+input.value;
 if(n>0&&Number.isFinite(n)&&n<=10000&&(j!==2||Number.isInteger(n))){
 if(j===2)a.qty=n;else a.width=Math.max(1,Math.round(n*300*((j===0)!==a.rot?1:a.w/a.h)));
 }else toast('Enter a positive size or whole quantity up to 10,000.');
 values();refresh()});
 values();$('designs').append(el);
 });refresh();
}
function layout(){
 function read(id){let f=$(id);if(!f.value||!f.validity.valid||!Number.isFinite(+f.value))throw Error('Check '+f.parentElement.firstChild.textContent.trim()+'.');return +f.value}
 const W=Math.round(read('widthIn')*300),m=Math.round(read('edgeIn')*300),gap=Math.round(read('gapIn')*300),min=Math.ceil(read('lengthIn')*300),inside=W-2*m;
 if(inside<1)throw Error('Margins leave no printable width.');
 const opts={cut:read("gangCut"),W,m,gap,mirror:$('mirror').checked,spot:$('spot').checked,ink:read('ink')/100,r:read('choke'),solid:$('whiteMode').value==='solid'};
 const rows=[],pieces=[];let y=m;
 const sorted=art.map(a=>{let [w,h]=dims(a),rot=a.rot;
 if($('turn').checked&&h<=inside&&(w>inside||Math.floor((inside+gap)/(h+gap))/w>Math.floor((inside+gap)/(w+gap))/h)){[w,h]=[h,w];rot=!rot}
 if(w>inside)throw Error(a.name+' is too wide. Available width is '+inch(inside)+'″. Resize or rotate.');
 return {a,w,h,rot}}).sort((a,b)=>b.h-a.h);
 for(let p of sorted)for(let i=0;i<p.a.qty;i++){
 let row=rows.find(t=>t.end+p.w<=W-m&&t.h>=p.h);
 if(!row){row={y,h:p.h,end:m};rows.push(row);y+=p.h+gap}
 pieces.push({...p,x:row.end,y:row.y});row.end+=p.w+gap;
 }
 let H=Math.max(min,y-gap+m,1);
 if(!Number.isSafeInteger(H)||H>2147483647)throw Error('Length exceeds PNG limits.');
 return {...opts,H,pieces,rows};
}
function refresh(){ $('gangCutReport').textContent='';
 $('copies').textContent=art.reduce((s,a)=>s+a.qty,0)+' prints';
 $('empty').hidden=!!art.length;$('sheetBoard').hidden=true;job=null;
 $('size').textContent='Sheet preview';$('px').textContent='Transparent background';
 $('notice').className='';$('notice').textContent='Add artwork to start.';
 $('plate').disabled=!$('spot').checked;if(!$('spot').checked)$('plate').checked=false;
 if(art.length)try{
 const j=layout();job=j;
 $('size').textContent=inch(j.W)+'″ × '+inch(j.H)+'″';$('px').textContent=j.W+' × '+j.H+' px';
 const low=art.some(a=>a.w<a.width);
 $('notice').textContent=(j.spot?'PDF · RGB + Spot_1':'PDF · RGB only')+(low?' · Some artwork is below 300 PPI.':'')+(j.H>60000?' · Long PDF splits between rows at up to 200″ per page.':'');
 if(low)$('notice').className='warn';
 preview(j);
 }catch(e){$('notice').textContent=e.message;$('notice').className='warn';$('size').textContent='Check sheet setup'}
 $('dtfTiff').disabled=$('proof').disabled=!job||busy||!job.spot;
 for(let id of ['saveSheet','saveBottom','pdfBottom'])$(id).disabled=!job||busy;
}
function paint(g,p,x,y){
 g.save();g.translate(x,y);
 if(p.rot){g.translate(p.w,0);g.rotate(Math.PI/2);g.drawImage(p.a.img,0,0,p.h,p.w)}
 else g.drawImage(p.a.img,0,0,p.w,p.h);
 g.restore();
}
// Minimum alpha over a square neighborhood contracts the white plate.
function white(rgba,w,h,j){
 const a=new Uint8Array(w*h),r=j.r;
 for(let i=0;i<a.length;i++){let v=rgba[4*i+3];a[i]=j.solid&&v?255:v}
 if(r){const tmp=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=r;x<w-r;x++){let i=y*w+x,v=a[i];for(let k=1;k<=r&&v;k++)v=Math.min(v,a[i-k],a[i+k]);tmp[i]=v}
 a.fill(0);for(let y=r;y<h-r;y++)for(let x=0;x<w;x++){let i=y*w+x,v=tmp[i];for(let k=1;k<=r&&v;k++)v=Math.min(v,tmp[i-k*w],tmp[i+k*w]);a[i]=v}}
 if(j.ink<1)for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]*j.ink);
 return a;
}
let observer;
function preview(j){
 const board=$('sheetBoard');observer?.disconnect();board.replaceChildren();board.hidden=false;
 board.style.aspectRatio=j.W+' / '+j.H;board.style.transform=j.mirror?'scaleX(-1)':'';
 const bg=$('paper').value;board.style.background=$('plate').checked?'#151515':bg==='check'?'':bg;
 const cache=new Map();
 function draw(c,p){
 const key=p.a;
 if(cache.has(key)){let a=cache.get(key);c.width=a.width;c.height=a.height;c.getContext('2d').drawImage(a,0,0);return}
 let s=Math.min(1,1000/Math.max(p.w,p.h));c.width=Math.max(1,Math.round(p.w*s));c.height=Math.max(1,Math.round(p.h*s));
 const g=c.getContext('2d',{willReadFrequently:true});g.scale(c.width/p.w,c.height/p.h);paint(g,p,0,0);
 press.canvas(g,c.width,c.height,j.cut);if($('plate').checked){const data=g.getImageData(0,0,c.width,c.height),mask=white(data.data,c.width,c.height,{...j,r:Math.round(s*j.r)});for(let i=0;i<mask.length;i++){data.data.fill(255,i*4,i*4+3);data.data[i*4+3]=mask[i]}g.putImageData(data,0,0)}
 cache.set(key,c);
 }
 observer=new IntersectionObserver(entries=>{for(let e of entries){let c=e.target;if(e.isIntersecting)draw(c,c.p);else if(cache.get(c.p.a)!==c)c.width=c.height=1}},{rootMargin:'300px'});
 for(let p of j.pieces){const c=make(1,1);c.p=p;c.title=p.a.name+' · '+inch(p.w)+'″ × '+inch(p.h)+'″';Object.assign(c.style,{left:100*p.x/j.W+'%',top:100*p.y/j.H+'%',width:100*p.w/j.W+'%',height:100*p.h/j.H+'%'});board.append(c);observer.observe(c)}
}
document.querySelectorAll('.setup input,.setup select,#paper').forEach(e=>e.onchange=refresh);
const encode=s=>new TextEncoder().encode(s);
function u32(n){return new Uint8Array([n>>>24,n>>>16,n>>>8,n])}
function chunk(name,data){
 const b=new Uint8Array(4+data.length);b.set(encode(name));b.set(data,4);
 return new Blob([u32(data.length),b,u32(crc32(b))])
}
const zip=data=>new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).blob();
function strip(j,y,h,r){
 const c=make(j.W,h+2*r),g=c.getContext('2d',{willReadFrequently:true});
 if(!g)throw Error('Canvas memory unavailable. Try a smaller job.');
 if(j.mirror){g.translate(j.W,0);g.scale(-1,1)}
 for(const p of j.pieces){if(p.y>=y+h+r)break;if(p.y+p.h>y-r)paint(g,p,p.x,p.y-y+r)}
 const data=g.getImageData(0,0,c.width,c.height).data;j.cleaned=(j.cleaned||0)+press.binary(data.subarray(r*j.W*4,(h+r)*j.W*4),j.cut);if(r){press.binary(data.subarray(0,r*j.W*4),j.cut);press.binary(data.subarray((h+r)*j.W*4),j.cut)}c.width=c.height=1;return data;
}
function progress(y,j){$('saveSheet').textContent=Math.round(100*y/j.H)+'%';$('notice').textContent='Exporting · '+Math.round(100*y/j.H)+'%'}
async function png(j){
 const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',new Uint8Array([...u32(j.W),...u32(j.H),8,6,0,0,0])),dpiChunk(11811,11811)];
 const stream=new CompressionStream('deflate'),writer=stream.writable.getWriter();
 const draining=stream.readable.pipeTo(new WritableStream({write(b){parts.push(chunk('IDAT',b))}}));
 for(let y=0;y<j.H;y+=192){
 let h=Math.min(192,j.H-y),rgba=strip(j,y,h,0),stride=j.W*4,out=new Uint8Array((stride+1)*h);
 for(let k=0;k<h;k++)out.set(rgba.subarray(k*stride,(k+1)*stride),k*(stride+1)+1);
 await writer.write(out);progress(y+h,j)
 }
 await writer.close();await draining;parts.push(chunk('IEND',new Uint8Array()));return new Blob(parts,{type:'image/png'});
}
function pageRanges(j){
 const pages=[];let y=0;
 while(y<j.H){let end=Math.min(j.H,y+60000);
 if(end<j.H){const row=j.rows.find(a=>a.y<end&&a.y+a.h>end);
 if(row)end=row.y-Math.floor(j.gap/2);
 if(end<=y||j.rows.some(a=>a.y<end&&a.y+a.h>end))throw Error('One row exceeds the PDF page limit. Export a continuous PNG or reduce its size.');}
 pages.push([y,end]);y=end}
 return pages;
}
async function pdf(j){
 const pages=pageRanges(j),parts=[],offsets=[0];let n=0,pos=0;
 function put(a){let b=typeof a==='string'?encode(a):a;parts.push(b);pos+=b.size??b.length}
 function obj(id,dict,data){offsets[id]=pos;put(id+' 0 obj\n');if(data){put('<< '+dict+' /Length '+(data.size??data.length)+' >>\nstream\n');put(data);put('\nendstream')}else put(dict);put('\nendobj\n')}
 put('%PDF-1.6\n%ÿÿÿÿ\n');obj(++n,'<< /Type /Catalog /Pages 2 0 R >>');n=2;
 const kids=[],pt=p=>+(p*.24).toFixed(4);
 for(const [start,end] of pages){
 let refs='',commands='';
 for(let y=start;y<end;y+=256){
 const h=Math.min(end-y,256),r=j.spot?j.r:0,rgba=strip(j,y,h,r),len=h*j.W;
 const color=new Uint8Array(len*3),alpha=new Uint8Array(len),mask=j.spot?white(rgba,j.W,h+2*r,j).subarray(r*j.W,(h+r)*j.W):null;
 for(let i=0,k=r*j.W*4;i<len;i++,k+=4){color[i*3]=rgba[k];color[i*3+1]=rgba[k+1];color[i*3+2]=rgba[k+2];alpha[i]=rgba[k+3]}
 const image='/Type /XObject /Subtype /Image /Width '+j.W+' /Height '+h+' /BitsPerComponent 8 /Interpolate false /Filter /FlateDecode /ColorSpace ';
 const matrix='q '+pt(j.W)+' 0 0 '+pt(h)+' 0 '+pt(end-y-h)+' cm ';
 if(alpha.some(Boolean)){
 const aid=++n;obj(aid,image+'/DeviceGray',await zip(alpha));const cid=++n;obj(cid,image+'/DeviceRGB /SMask '+aid+' 0 R',await zip(color));refs+='/C'+cid+' '+cid+' 0 R ';commands+=matrix+'/C'+cid+' Do Q\n';
 if(mask){const sid=++n;obj(sid,image+'[/Separation /Spot_1 /DeviceCMYK << /FunctionType 2 /Domain [0 1] /C0 [0 0 0 0] /C1 [0 0 0 0] /N 1 >>]',await zip(mask));refs+='/W'+sid+' '+sid+' 0 R ';commands+=matrix+'/Over gs /W'+sid+' Do Q\n'}
 }
 progress(y+h,j)
 }
 const content=++n;obj(content,'',encode(commands));const id=++n;kids.push(id+' 0 R');
 obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pt(j.W)+' '+pt(end-start)+'] /Resources << /ExtGState << /Over << /Type /ExtGState /BM /Multiply /OP true /op true /OPM 1 >> >> /XObject << '+refs+'>> >> /Contents '+content+' 0 R >>');
 }
 obj(2,'<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>');
 const xref=pos;put('xref\n0 '+(n+1)+'\n0000000000 65535 f \n');for(let i=1;i<=n;i++)put(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 put('trailer\n<< /Size '+(n+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
// Flattened inspection copy. The fourth plane is a named spot ink, black = full ink.
async function proof(j){
 if(!j.spot)throw Error('Enable Spot_1 first.');
 if(j.H>300000)throw Error('Proof exceeds PSB limits. Split the sheet.');
 const large=j.H>30000, u16=v=>[v>>>8,v&255],u32=v=>[...u16(v>>>16),...u16(v&65535)];
 const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
 const res=(id,data)=>[...ascii('8BIM'),...u16(id),0,0,...u32(data.length),...data,...(data.length%2?[0]:[])];
 const dpi=[...u32(300*65536),0,1,0,1],name=ascii('Spot_1');
 const resources=[...res(1005,[...dpi,...dpi]),...res(1006,[name.length,...name]),
 ...res(1045,[...u32(name.length),...name.flatMap(u16)]),
 ...res(1077,[...u32(1),0,0,255,255,255,255,255,255,0,0,0,0,2])];
 const header=new Uint8Array([...ascii('8BPS'),0,large?2:1,0,0,0,0,0,0,0,4,...u32(j.H),...u32(j.W),0,8,0,3,
 ...u32(0),...u32(resources.length),...resources,...u32(0),...(large?u32(0):[]),0,0]);
 const planes=[[],[],[],[]],r=j.r;
 for(let y=0;y<j.H;y+=256){
  const h=Math.min(256,j.H-y),data=strip(j,y,h,r),mask=white(data,j.W,h+2*r,j);
  const p=planes.map(()=>new Uint8Array(h*j.W));
  for(let i=0,k=r*j.W;i<h*j.W;i++,k++){
   const a=data[k*4+3]/255;
   for(let c=0;c<3;c++)p[c][i]=Math.round(255+(data[k*4+c]-255)*a);
   p[3][i]=255-mask[k];
  }
  planes.forEach((parts,c)=>parts.push(new Blob([p[c]])));
  progress(y+h,j);await new Promise(resolve=>setTimeout(resolve,0));
 }
 return new Blob([header,...planes.flat()],{type:'image/vnd.adobe.photoshop'});
}
async function save(format){
 if(!job||busy)return;
 const j=job;j.cleaned=0;let sent=false;busy=true;let error='';
 try{
 if(!window.CompressionStream)throw Error('Use a current Chrome or Safari browser to export.');
 if(format==='pdf'&&j.H>60000&&!confirm('This PDF will have '+pageRanges(j).length+' pages. Check page spacing in the RIP. Continue?'))return;
 $('sheet').inert=true;$('saveSheet').disabled=true;progress(0,j);
 const file=format==='tif'?await press.tiff(j.W,j.H,['Spot_1'],(y,h)=>{const r=j.r,d=strip(j,y,h,r);return {rgba:d.subarray(4*j.W*r),plates:[white(d,j.W,h+2*r,j).subarray(j.W*r)]}},y=>progress(y,j)):format==='pdf'?await pdf(j):format==='png'?await png(j):await proof(j);
 let a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Gang-'+inch(j.W)+'x'+inch(j.H)+(format==='psd'?'-Spot_1-PROOF':format==='pdf'&&j.spot?'-Spot_1':'')+'.'+(format==='psd'&&j.H>30000?'psb':format);
 document.body.append(a);a.click();sent=true;a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('Export prepared · '+a.download)
 }catch(e){error=e.message||'Export failed. Try fewer copies.'}
 finally{busy=false;$('sheet').inert=false;$('saveSheet').textContent='Export PDF';refresh();if(sent&&job&&job.cut===j.cut)$('gangCutReport').textContent=j.cleaned.toLocaleString()+' cleaned · 0 partial pixels';if(error){$('notice').textContent=error;toast(error)}}
}
window.press.erode=white;$('dtfTiff').onclick=()=>save('tif');$('proof').onclick=()=>save('psd');$('saveSheet').onclick=$('pdfBottom').onclick=()=>save('pdf');$('saveBottom').onclick=()=>save('png');list();
})();
