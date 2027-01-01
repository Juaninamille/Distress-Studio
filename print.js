(()=>{
'use strict';
const u16=n=>[n>>8&255,n&255],u32=n=>[...u16(n>>>16),...u16(n)],str=s=>Array.from(s,c=>c.charCodeAt(0));
const res=(id,data)=>[...str('8BIM'),...u16(id),0,0,...u32(data.length),...data,...(data.length%2?[0]:[])];
function resources(names){
 const info=[0,0,255,255,255,255,255,255,0,0,0,0,2];
 const dpi=[...u32(300*65536),0,1,0,1];
 return [...res(1005,[...dpi,...dpi]),...res(1006,names.flatMap(s=>[s.length,...str(s)])),...res(1045,names.flatMap(s=>[...u32(s.length),...str(s).flatMap(u16)])),...res(1007,names.flatMap(()=>[...info,0])),...res(1077,[...u32(1),...names.flatMap(()=>info)])]
}
function header(w,h,names){
 const samples=3+names.length,rows=128,n=Math.ceil(h/rows),bytes=w*h*samples;
 if(bytes>4200000000)throw Error('Classic TIFF limit exceeded. Split the job.');
 const ps=resources(names),sizes=Array.from({length:n},(_,i)=>w*samples*Math.min(rows,h-i*rows));
 const tags=[[256,4,u32(w)],[257,4,u32(h)],[258,3,Array(samples).fill(8).flatMap(u16)],[259,3,u16(1)],[262,3,u16(2)],[273,4,Array(4*n).fill(0)],[277,3,u16(samples)],[278,4,u32(rows)],[279,4,sizes.flatMap(u32)],[282,5,[...u32(300),...u32(1)]],[283,5,[...u32(300),...u32(1)]],[284,3,u16(1)],[296,3,u16(2)],[338,3,names.flatMap(()=>u16(0))],[34377,1,ps]];
 let base=8+2+tags.length*12+4,offset=base;
 for(let t of tags)if(t[2].length>4){t[3]=offset;offset+=t[2].length+(t[2].length%2)}
 tags[5][2]=sizes.flatMap((_,i)=>u32(offset+i*w*rows*samples));
 const data=new Uint8Array(offset);data.set([77,77,0,42,...u32(8),...u16(tags.length)]);
 tags.forEach(([tag,type,b,ptr],i)=>{const k=10+i*12;data.set([...u16(tag),...u16(type),...u32(b.length/({1:1,3:2,4:4,5:8}[type]))],k);if(ptr)data.set(u32(ptr),k+8);data.set(b,ptr||k+8)});
 return data;
}
async function tiff(w,h,names,read,progress){
 const parts=[header(w,h,names)],samples=3+names.length;
 for(let y=0;y<h;y+=128){
 const height=Math.min(128,h-y),{rgba,plates}=read(y,height),buf=new Uint8Array(w*height*samples);
 for(let i=0,k=0;i<w*height;i++){let a=rgba[4*i+3]/255;for(let c=0;c<3;c++)buf[k++]=Math.round(255+(rgba[4*i+c]-255)*a);for(const p of plates)buf[k++]=255-p[i]}
 parts.push(new Blob([buf]));progress(y+height);await new Promise(done=>setTimeout(done,0))
 }
 return new Blob(parts,{type:'image/tiff'})
}
function binary(data,cut){
 let changed=0,remain=0;
 for(let i=3;i<data.length;i+=4){const a=data[i];if(a!==0&&a!==255){changed++;data[i]=a*100>=cut*255?255:0}if(data[i]!==0&&data[i]!==255)remain++}
 if(remain)throw Error('Alpha check failed. Export stopped.');return changed
}
function canvas(g,w,h,cut){let count=0;for(let y=0;y<h;y+=256){const frame=g.getImageData(0,y,w,Math.min(256,h-y));count+=binary(frame.data,cut);g.putImageData(frame,0,y)}return count}
window.press={binary,canvas,tiff};
})();
