// Private assets are loaded from organisation-scoped, RLS-protected document profiles.
// They are never embedded in source code or public static assets.
export const signingSlots=[
 {id:'signing-proprietor',name:'',role:'Proprietor signature'},
 {id:'signing-manager',name:'',role:'General Manager signature'},
 {id:'signing-firm-seal',name:'SWK Infra & Logistics',role:'Round firm seal'},
 {id:'signing-proprietor-seal',name:'SWK Infra & Logistics',role:'Proprietor stamp'}
];
export const emptySelection={proprietor:false,manager:false,seal:''};
export const isSigningImage=image=>typeof image==='string'&&image.length<1500000&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(image);
const normalise=s=>String(s||'').trim().toLowerCase().replace(/^(mrs|ms|mr|shri|smt)\.?\s+/,'').replace(/\s+/g,' ');
export function matchSignatory(name,values,assets){
 const key=name==='{{proprietor}}'?'proprietor':name==='{{manager}}'?'manager':null;
 if(!key)return null;
 const asset=assets['signing-'+key];
 return asset&&normalise(values[key])&&normalise(values[key])===normalise(asset.name)&&isSigningImage(asset.image)?{key,asset}:null;
}
export function signingForBlock(name,values,assets={},selection={}){
 const match=matchSignatory(name,values,assets);
 const key=name==='{{proprietor}}'?'proprietor':name==='{{manager}}'?'manager':'';
 const signature=match&&selection[match.key]?match.asset.image:null;
 const sealOwner=selection.manager&&key==='manager'?'manager':(!selection.manager&&selection.proprietor&&key==='proprietor'?'proprietor':'');
 const sealAsset=sealOwner&&normalise(values.firmName)==='swk infra & logistics'&&['signing-firm-seal','signing-proprietor-seal'].includes(selection.seal)?assets[selection.seal]:null;
 return {signature,seal:isSigningImage(sealAsset?.image)?sealAsset.image:null};
}
export function hasSigningAssets(template,values,assets,selection){return template.signatures.some(([name])=>{const a=signingForBlock(name,values,assets,selection);return a.signature||a.seal})}
