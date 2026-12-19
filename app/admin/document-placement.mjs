// Layout only: stored separately from original authenticated signature and seal assets.
export const STAGE_WIDTH=800,STAGE_HEIGHT=320;
const signatureDefault={x:43,y:53,size:76,angle:0};
const sealDefault={x:57,y:43,size:38,angle:0};
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))&&n!==null&&n!==''?Math.min(max,Math.max(min,Number(n))):fallback;
export const dateInIndia=(date=new Date())=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')};
export function sanitisePlacement(input={}){
 const clean=(v={},d)=>({x:clamp(v?.x,0,100,d.x),y:clamp(v?.y,0,100,d.y),size:clamp(v?.size,12,95,d.size),angle:clamp(v?.angle,-45,45,d.angle)});
 return Object.fromEntries(['proprietor','manager'].map(role=>{const p=input?.[role]||{};return [role,{signature:clean(p.signature,signatureDefault),seal:clean(p.seal,sealDefault),front:p.front==='seal'?'seal':'signature'}]}));
}
// Fit visible artwork, rotate around its centre, and constrain it inside the signing stage.
export function markGeometry(mark,iw,ih,width=STAGE_WIDTH,height=STAGE_HEIGHT){
 if(!(iw>0&&ih>0))return null;
 const maxW=width*mark.size/100,maxH=height*.90;
 const fit=Math.min(maxW/iw,maxH/ih);
 let w=iw*fit,h=ih*fit;
 const rad=mark.angle*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));
 let rw=w*c+h*s,rh=w*s+h*c;
 const scale=Math.min(1,(width-4)/rw,(height-4)/rh);w*=scale;h*=scale;rw*=scale;rh*=scale;
 const cx=Math.max(rw/2+2,Math.min(width-rw/2-2,mark.x/100*width)),cy=Math.max(rh/2+2,Math.min(height-rh/2-2,mark.y/100*height));
 return {cx,cy,w,h,rad,rw,rh};
}
export async function drawMarkStage(canvas,marks,placement){
 const layout=sanitisePlacement({proprietor:placement}).proprietor;
 const layerOrder=layout.front==='seal'?['signature','seal']:['seal','signature'];
 const images=await Promise.all(layerOrder.map(async kind=>{if(!marks[kind])return null;const img=new Image();img.src=marks[kind];await img.decode();return {kind,img}}));
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
 for(const item of images){if(!item)continue;const {kind,img}=item;const g=markGeometry(layout[kind],img.naturalWidth,img.naturalHeight,canvas.width,canvas.height);if(!g)continue;ctx.save();ctx.translate(g.cx,g.cy);ctx.rotate(g.rad);ctx.drawImage(img,-g.w/2,-g.h/2,g.w,g.h);ctx.restore()}
}
export async function composeMarkStage(marks,placement){
 const canvas=document.createElement('canvas');canvas.width=STAGE_WIDTH;canvas.height=STAGE_HEIGHT;
 await drawMarkStage(canvas,marks,placement);return canvas.toDataURL('image/png');
}
