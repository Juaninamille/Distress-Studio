/* Original, deterministic texture masks. No third-party assets. */
(() => {
"use strict";
const SIZE=768;
const groups=[
 {category:"Grain & speckle",type:"grain",names:["Fine Grain","Dust Bloom","Sand Blast","Dry Ink","Pinholes","Coarse Grain","Salt & Pepper","Powder Flecks"], params:[[.8,1.3,1],[1.3,1.8,.75],[2.1,1.2,1.15],[1.4,2.2,1],[.55,1,1.6],[3.3,1.7,.72],[2,2.8,.75],[1.1,3.2,.9]]},
 {category:"Vintage wash",type:"wash",names:["Faded Cotton","Sun Faded","Washed Black","Garment Dye","Vintage Fade","Soft Patina","Ghost Ink","Acid Wash"],params:[[1,1,1],[1.7,.7,1.1],[.8,1.5,1.4],[.65,1.1,.9],[2.5,.9,1],[1.3,1.7,.8],[3.4,1.2,1.3],[.9,2.6,1.8]]},
 {category:"Cracked ink",type:"crack",names:["Classic Crackle","Dry Mud","Antique Paint","Hairline Crack","Shattered Ink","Peeling Enamel","Micro Crackle","Glazed Ceramic"],params:[[9,1.8,1],[7,2.7,1.1],[12,2.6,1.4],[12,.6,.8],[5,3.4,1.3],[8,4.5,1.5],[22,.9,.8],[15,1.6,1.1]]},
 {category:"Heavy grunge",type:"grunge",names:["Print Breakdown","Rough Transfer","Heavy Decay","Grunge Streaks","Chipped Ink","Rust Patches","Distressed Stamp","Urban Decay"],params:[[1.1,1.3,1],[.75,2.2,1.25],[2,1.4,1.7],[1.2,4,1.5],[2.6,1,.8],[1.5,2.5,1.5],[3.1,1.4,1.3],[.65,2.7,1.2]]},
 {category:"Scratches & scuffs",type:"scratch",names:["Film Scratches","Scuffed Print","Crosshatch Wear","Blade Marks","Vertical Scuff","Friction Burn","Wire Brush","Fine Abrasion"],params:[[1.2,0,.8],[2.6,1.1,1.2],[1.7,2.4,1.4],[4.7,.55,.8],[3.8,1.57,1.2],[1.8,.4,2],[2,2.7,1],[.65,1.3,.7]]},
 {category:"Halftones",type:"half",names:["Classic Halftone","Micro Dots","Rough Dots","Offset Print","Fade Dot","Oval Screen","Diamond Screen","Newsprint"],params:[[22,1,0],[48,1,0],[27,1,1],[18,1,2],[30,1,3],[24,1.7,0],[24,1,4],[37,1,5]]},
 {category:"Ink erosion",type:"splat",names:["Ink Splatter","Dried Droplets","Paint Spray","Micro Splatter","Spotted Ink","Overspray","Water Damage","Burst Ink"],params:[[1.2,1.4,1],[2,1.2,1.4],[.9,1.1,1.8],[.45,1.8,.9],[3,1.25,.9],[.7,3,1.4],[4,1.4,.9],[1.8,2.6,1.7]]},
 {category:"Stone & concrete",type:"stone",names:["Concrete Pore","Rough Cement","Asphalt","Stone Dust","Pitted Metal","Corroded Steel","Weathered Wall","Granite"],params:[[1.1,1.2,1],[2.3,1.5,1.3],[.9,2,1.5],[.65,1,1.2],[1.3,.8,1.4],[1.7,2.8,1.8],[2.7,1.3,1.1],[.8,2.4,1]]},
 {category:"Fabric & fibers",type:"fiber",names:["Cotton Wear","Worn Denim","Canvas Weave","Linen Grain","Threadbare","Fleece Pilling","Knit Distress","Woven Abrasion"],params:[[1.2,1.5,1],[2,2,1.1],[2.7,1.1,1.3],[1.25,3.3,.9],[3.8,1.3,1.7],[.7,1.7,1.1],[1.8,3,1.4],[2.2,2.7,1.6]]},
 {category:"Paper & print",type:"paper",names:["Photocopy","Torn Paper","Old Poster","Newsprint Wear","Pulp Fibers","Xerox Noise","Paper Crease","Letterpress"],params:[[.75,1.2,1],[3,2.2,1.5],[2.2,1.8,1.3],[.5,1.1,.8],[1.2,3.4,1.3],[.65,2.5,1.6],[4,1.2,1.2],[1.7,1.4,1.5]]}
];
const presets=groups.flatMap((g,gi)=>g.names.map((name,i)=>({id:g.type+"-"+(i+1),name,category:g.category,type:g.type,params:g.params[i],seed:(gi+17)*7349+(i+2)*9127,index:i})));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function random(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function makeCanvas(w,h=w){let c=document.createElement("canvas");c.width=w;c.height=h;return c}
function generate(preset,variant=0) {
 const c=makeCanvas(SIZE),ctx=c.getContext("2d",{willReadFrequently:true}),r=random(preset.seed+variant*131071),s=SIZE,[a,b,d]=preset.params;
 ctx.fillStyle="#000";ctx.fillRect(0,0,s,s);
 function gray(g){return "rgb("+Math.round(g)+","+Math.round(g)+","+Math.round(g)+")"}
 function dot(x,y,rx,ry,rot,g){ctx.fillStyle=gray(g);ctx.beginPath();ctx.ellipse(x,y,Math.max(.18,rx),Math.max(.18,ry),rot,0,Math.PI*2);ctx.fill();}
 function irregular(x,y,rad,g,elong=1,angle=0){const n=6+Math.floor(r()*8);ctx.fillStyle=gray(g);ctx.beginPath();for(let k=0;k<n;k++){let t=k/n*Math.PI*2,rr=rad*(.42+r()*.86),px=Math.cos(t)*rr*elong,py=Math.sin(t)*rr,xx=x+px*Math.cos(angle)-py*Math.sin(angle),yy=y+px*Math.sin(angle)+py*Math.cos(angle);if(k)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy)}ctx.closePath();ctx.fill()}
 function flecks(n,min,max,elong=1){for(let j=0;j<n;j++){let z=min+Math.pow(r(),2.7)*(max-min);dot(r()*s,r()*s,z,z*(.45+r()*.8)*elong,r()*6.28,70+185*Math.pow(r(),.5))}}
 function grid(n){let data=Float32Array.from({length:n*n},r);return (x,y)=>{let xx=x/s*n,yy=y/s*n,ix=Math.floor(xx),iy=Math.floor(yy),fx=xx-ix,fy=yy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);let at=(i,j)=>data[((j%n+n)%n)*n+(i%n+n)%n];return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy}}
 function noiseField(mode){let n1=grid(Math.max(2,Math.round(4/a))),n2=grid(Math.round(17/a)+3),n3=grid(Math.round(45/a)+4),n4=grid(Math.round(110/a)+4);let img=ctx.createImageData(s,s),data=img.data;
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){let low=n1(x,y),med=n2(x,y),fine=n3(x,y),micro=n4(x,y),grain=r(),value;
 if(mode==="wash"){let f=(low*.39+med*.26+fine*.19+micro*.16);value=clamp((f-.43)*440+(grain-.55)*95*b,0,255);if(grain>.95) value=Math.max(value,90+150*r()*d);}
 else if(mode==="stone"){let f=low*.13+med*.25+fine*.34+micro*.28;value=clamp((f-.48)*720+(grain-.45)*110*b,0,255);}
 else if(mode==="grunge"){let f=low*.36+med*.28+fine*.25+micro*.11;value=clamp((f-.49)*730*d+(grain-.5)*55,0,255);}
 else {let f=low*.25+med*.23+fine*.22+micro*.3;value=clamp((f-.48)*560+(grain-.55)*110*b,0,255);}
 let i=(y*s+x)*4;data[i]=data[i+1]=data[i+2]=Math.round(value);data[i+3]=255;
 }ctx.putImageData(img,0,0);}
 const type=preset.type;
 if(type==="grain"){
    flecks(Math.floor(17000*d/(a*a*.72+.4)),.28*a,3.2*a,b*.68);
    for(let i=0;i<Math.floor(100*d);i++){let x=r()*s,y=r()*s,spread=4+r()*22*a;for(let j=0;j<25;j++){let angle=r()*6.28,rad=Math.sqrt(r())*spread,z=.35+r()*a*1.4;dot(x+Math.cos(angle)*rad,y+Math.sin(angle)*rad,z,z*.7,angle,95+r()*160)}}
 } else if(type==="wash"){
    noiseField("wash");flecks(Math.floor(4000*d),.25,1.6*a,.8);
 } else if(type==="crack"){
    const n=Math.round(a),step=s/n,pts=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)pts.push([(i+.1+r()*.8)*step,(j+.1+r()*.8)*step,100+r()*155]);
    const g=grid(n*3),img=ctx.createImageData(s,s),data=img.data;
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){let ix=Math.floor(x/step),iy=Math.floor(y/step),m1=1e12,m2=1e12,v=0;
      let warp=(g(x,y)-.5)*step*.28;let xx=x+warp,yy=y+(g(y,x)-.5)*step*.24;
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){let gx=ix+k,gy=iy+j,wx=(gx+n)%n,wy=(gy+n)%n,p=pts[wy*n+wx],px=p[0]+Math.floor(gx/n)*s,py=p[1]+Math.floor(gy/n)*s,dd=(px-xx)**2+(py-yy)**2;if(dd<m1){m2=m1;m1=dd;v=p[2]}else if(dd<m2)m2=dd}
      let gap=Math.sqrt(m2)-Math.sqrt(m1),width=b*(.42+g(x,y)*1.1);let v1=gap<width?(v+(r()-.28)*65)*(1-gap/(width*1.25)):0;
      if(d>1.2&&gap<width*3&&r()<.20) v1=Math.max(v1,110+r()*145);
      let idx=(y*s+x)*4;data[idx]=data[idx+1]=data[idx+2]=clamp(v1,0,255);data[idx+3]=255;
    }ctx.putImageData(img,0,0);flecks(Math.round(900*d),.4,1.6*b,.9);
 } else if(type==="grunge"){
    noiseField("grunge");for(let j=0;j<140*d;j++)irregular(r()*s,r()*s,1+Math.pow(r(),2)*13*a,90+r()*165,b*.8,r()*6.28);flecks(1800*d,.45,2*a,.9);
 } else if(type==="scratch"){
    for(let j=0;j<Math.round(570*d/a);j++){let x=r()*s,y=r()*s,len=(2+Math.pow(r(),2.4)*70)*a,ang=b+(r()-.5)*(preset.index===2?3.2:1.1),g=90+r()*165,w=(.3+Math.pow(r(),2)*2.1)*Math.sqrt(a);ctx.strokeStyle=gray(g);ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);ctx.stroke();if(r()<.25)dot(x,y,w*1.6,w*.7,ang,g)}
    flecks(1700,.35,1.6,.8);
 } else if(type==="half"){
    let step=s/a;const rot=preset.index===3?.37:0;ctx.save();ctx.translate(s/2,s/2);ctx.rotate(rot);ctx.translate(-s/2,-s/2);
    for(let y=-step*5;y<s+step*5;y+=step)for(let x=-step*5;x<s+step*5;x+=step){let g=135+r()*120,rad=step*(.15+r()*.19),xx=x,yy=y;
      if(d===1||d===5){xx+=(r()-.5)*step*.3;yy+=(r()-.5)*step*.3;irregular(xx,yy,rad,g,b,r()*6.28)}
      else if(d===4){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=gray(g);ctx.fillRect(-rad,-rad,rad*2,rad*2);ctx.restore()}
      else{if(d===3)rad*=.35+.65*(y+s*.1)/s; dot(xx,yy,Math.max(.3,rad),Math.max(.3,rad*b),0,g)}
    }ctx.restore();if(d===5)flecks(2300,.3,1.2,.8);
 } else if(type==="splat"){
    for(let j=0;j<Math.round(120*d);j++){let x=r()*s,y=r()*s,rad=(.6+Math.pow(r(),2.7)*12*a),g=90+r()*165;irregular(x,y,rad,g,b*.65,r()*6.28);for(let k=0;k<Math.round(12*b);k++){let angle=r()*6.28,dist=rad+r()*rad*4,rr=(.25+Math.pow(r(),1.6)*rad*.32);dot(x+Math.cos(angle)*dist,y+Math.sin(angle)*dist,rr,rr*(.6+r()*.5),angle,80+r()*175)}}
    flecks(1800*d,.25,1.2*a,.95);
 } else if(type==="stone"){
    noiseField("stone");for(let j=0;j<430*d;j++)irregular(r()*s,r()*s,.6+Math.pow(r(),2)*6*a,95+r()*160,.6+r()*1.4,r()*6.28);
 } else if(type==="fiber"){
    let n=Math.round(9000*d/(a+.3)),angle=preset.index===1?.72:preset.index===6?.2:0;
    for(let j=0;j<n;j++){let x=r()*s,y=r()*s,len=(.4+Math.pow(r(),2.3)*13)*a,ang=(r()<.55?0:Math.PI/2)+angle+(r()-.5)*.55,thick=(.25+r()*.75)*b;ctx.strokeStyle=gray(75+r()*180);ctx.lineWidth=thick;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.cos(ang+.2)*len*.5,y+Math.sin(ang+.2)*len*.5,x+Math.cos(ang)*len,y+Math.sin(ang)*len);ctx.stroke()}
    if(preset.index===5)flecks(3800,.5,4,1.2);
 } else if(type==="paper"){
    noiseField("paper");let n=Math.round(1600*d/a);
    for(let j=0;j<n;j++){let x=r()*s,y=r()*s,z=.55+Math.pow(r(),2)*7*a;irregular(x,y,z,90+r()*165,b*.9,r()*6.28)}
    if(preset.index===6){for(let j=0;j<13;j++){let x=r()*s,y=r()*s;ctx.strokeStyle=gray(135+r()*120);ctx.lineWidth=1+r()*3;ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<10;k++){x+=(r()-.35)*40;y+=r()*45;ctx.lineTo(x,y)}ctx.stroke()}}
 }
 return c;
}
window.TextureEngine={presets,groups,SIZE,generate,random,makeCanvas,clamp};
})();
