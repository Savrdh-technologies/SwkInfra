// Private, organisation-scoped assets. Original images remain unchanged in the database.
export const signingSlots=[
 {id:'signing-proprietor',name:'',role:'Proprietor signature'},
 {id:'signing-manager',name:'',role:'General Manager signature'},
 {id:'signing-firm-seal',name:'SWK Infra & Logistics',role:'Round firm seal'},
 {id:'signing-proprietor-seal',name:'SWK Infra & Logistics',role:'Proprietor stamp'},
 {id:'signing-manager-seal',name:'SWK Infra & Logistics',role:'GM / authorised signatory stamp'}
];
export const emptySelection={proprietor:false,manager:false,seal:''};
export const isSigningImage=image=>typeof image==='string'&&image.length<1500000&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(image);
const normalise=s=>String(s||'').trim().toLowerCase().replace(/^(mrs|ms|mr|shri|smt)\.?\s+/,'').replace(/\s+/g,' ');
export function matchSignatory(name,values,assets={}){
 const key=name==='{{proprietor}}'?'proprietor':name==='{{manager}}'?'manager':null;
 if(!key)return null;
 const asset=assets['signing-'+key];
 return asset&&normalise(values[key])&&normalise(values[key])===normalise(asset.name)&&isSigningImage(asset.image)?{key,asset}:null;
}
// Appointment, delegation, POA and banking-authority templates are owner approvals.
// Routine vehicle/driver agreements are signed only by the GM on behalf of the firm.
export const sealSignatory=template=>template?.group==='vehicle'?'manager':template?.group==='gm'||!template?'proprietor':null;
export function sealOptions(template){
 const role=sealSignatory(template);
 return role==='manager'?['signing-firm-seal','signing-manager-seal']:role==='proprietor'?['signing-firm-seal','signing-proprietor-seal']:[];
}
// Saved choices never bypass template role restrictions or identity checks.
export function sanitiseSigningSelection(template,selection={}){
 const accepts=role=>template.signatures.some(([name])=>name==='{{'+role+'}}');
 return {proprietor:accepts('proprietor')&&selection?.proprietor===true,manager:accepts('manager')&&selection?.manager===true,seal:sealOptions(template).includes(selection?.seal)?selection.seal:''};
}
export function defaultSigningSelection(template,values,assets,preferredSeal=''){
 const allowed=sealOptions(template),role=sealSignatory(template);
 const validSeal=key=>allowed.includes(key)&&isSigningImage(assets[key]?.image);
 const seal= [preferredSeal,role==='manager'?'signing-manager-seal':'signing-proprietor-seal','signing-firm-seal'].find(validSeal)||'';
 return sanitiseSigningSelection(template,{proprietor:!!matchSignatory('{{proprietor}}',values,assets),manager:!!matchSignatory('{{manager}}',values,assets),seal});
}
const displayImage=asset=>isSigningImage(asset?.displayImage)?asset.displayImage:isSigningImage(asset?.image)?asset.image:null;
export function signingForBlock(name,values,assets={},selection={},template){
 const match=matchSignatory(name,values,assets);
 const signature=match&&selection[match.key]?displayImage(match.asset):null;
 const allowed=sealOptions(template);
 const sealAsset=signature&&match.key===sealSignatory(template)&&normalise(values.firmName)==='swk infra & logistics'&&allowed.includes(selection.seal)?assets[selection.seal]:null;
 return {signature,seal:displayImage(sealAsset)};
}
export function hasSigningAssets(template,values,assets,selection){return template.signatures.some(([name])=>{const a=signingForBlock(name,values,assets,selection,template);return a.signature||a.seal})}

// Compute the visible ink bounds, excluding existing transparent and near-white margins.
// This only affects display copies; never creates, redraws or changes the saved signature.
export function inkBounds(data,width,height){
 let left=width,top=height,right=-1,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4;
  const contrast=(255-Math.min(data[i],data[i+1],data[i+2]))*data[i+3]/255;
  if(contrast<22)continue;
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return right<left?null:{left,top,right,bottom};
}
export async function prepareSigningAsset(asset){
 if(!isSigningImage(asset?.image)||typeof document==='undefined')return asset;
 try{
  const img=new Image();img.src=asset.image;await img.decode();
  const scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),b=inkBounds(pixels.data,canvas.width,canvas.height);
  if(!b)return asset;
  // Remove only white paper/background from the presentation layer while retaining ink colours.
  for(let i=0;i<pixels.data.length;i+=4){
   const white=Math.min(pixels.data[i],pixels.data[i+1],pixels.data[i+2])/255;
   if(white>=0.99){pixels.data[i+3]=0;continue}
   const opacity=1-white;
   for(let j=0;j<3;j++)pixels.data[i+j]=Math.round((pixels.data[i+j]-255*white)/opacity);
   pixels.data[i+3]=Math.round(pixels.data[i+3]*opacity);
  }
  ctx.putImageData(pixels,0,0);
  const pad=Math.max(2,Math.ceil(Math.max(b.right-b.left,b.bottom-b.top)*0.025));
  const out=document.createElement('canvas');out.width=b.right-b.left+1+2*pad;out.height=b.bottom-b.top+1+2*pad;
  out.getContext('2d').drawImage(canvas,b.left,b.top,b.right-b.left+1,b.bottom-b.top+1,pad,pad,b.right-b.left+1,b.bottom-b.top+1);
  const result=out.toDataURL('image/png');
  return isSigningImage(result)?{...asset,displayImage:result}:asset;
 }catch{return asset}
}
