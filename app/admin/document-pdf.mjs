import {jsPDF} from 'jspdf';
import {signingForBlock,hasSigningAssets} from './document-signing.mjs';
import {STAGE_WIDTH,STAGE_HEIGHT} from './document-placement.mjs';
import serifFonts from './document-fonts.mjs';
export const fieldTokens=(body,signatures=[])=>[...new Set(Array.from([...body,...signatures.flat()].join('\n').matchAll(/\{\{(\w+)\}\}/g),m=>m[1]))];
export const substitute=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(values[k]??'').trim()||'________________');
const clean=s=>String(s??'').replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/•/g,'-');
const section=/^(Parties and subject matter|First party|Second party|Vehicle particulars|Employment assignment|Hiring and operational|Fleet operations and financial|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/;
export const isDocumentHeading=text=>text.length<95&&!text.includes('\n')&&(section.test(text)||(/^\d+\.\s/.test(text)&&! /\.\s{2,}/.test(text)));
export const splitDocumentLead=text=>{const match=text.match(/^(.{1,72}?\.)\s{2,}([\s\S]+)$/)||text.match(/^(Subject:|To:)\s+([\s\S]+)$/);return match?[match[1],match[2]]:['',text]};
// Structure original editable clauses without changing their substantive terms.
export function documentBlocks(body,values){
 const result=[];
 for(const original of body){
  if(isDocumentHeading(original)){result.push({kind:'heading',text:substitute(original,values)});continue}
  // Explicit template tokens make field breaks safe even when a name/address contains commas.
  let structured=original;
  if(/^To: \{\{manager\}\}/.test(original)){
   structured=original.replace(/, S\/o /g,'\nFather’s name: ').replace(/, DOB: /g,'\nDate of birth: ').replace(/, Aadhaar ending /g,'\nAadhaar ending: ').replace(/, PAN ending /g,'\nPAN ending: ').replace(/, residing at /g,'\nAddress: ');
  }else if(/^\{\{owner\}\}/.test(original)){
   structured=original.replace(/^\{\{owner\}\}/,'Name: {{owner}}').replace(/, S\/o /g,'\nFather’s name: ').replace(/, DOB /g,'\nDate of birth: ').replace(/, PAN /g,'\nPAN: ').replace(/, of /g,'\nAddress: ').replace(/(?<=\}\}\.) (?=Email: |He is )/g,'\n').replace(/; mobile: /g,'\nMobile: ');
  }else if(/^\{\{driverName\}\}/.test(original)){
   structured=original.replace(/^\{\{driverName\}\}/,'Name: {{driverName}}').replace(/, residing at /g,'\nAddress: ').replace(/, Driving Licence No\. /g,'\nDriving Licence No.: ').replace(/, (?=hereinafter called)/g,',\n');
  }else if(/^Proposed vehicle:/.test(original)){
   structured=original.replace(/, \{\{vehicleYear\}\}/g,'\nYear: {{vehicleYear}}').replace(/, \{\{vehicleType\}\}/g,'\nType: {{vehicleType}}').replace(/, current registration /g,'\nCurrent registration: ').replace(/, chassis /g,'\nChassis: ').replace(/, engine /g,'\nEngine: ').replace(/; new registration/g,'\nNew registration').replace(/\. (?=Details to be confirmed)/g,'.\n');
  }
  if(structured!==original||original.includes('\n')&&/^(?:To:|\{\{firmName\}\})/.test(original)){
   result.push({kind:'details',text:substitute(structured,values)});continue;
  }
  const [lead,rest]=splitDocumentLead(original);
  if(lead&&lead!=='To:'){
   result.push({kind:'heading',text:substitute(lead,values)});
   result.push({kind:'paragraph',text:substitute(rest,values)});
  }else result.push({kind:'paragraph',text:substitute(original,values)});
 }
 return result;
}
// Display-only document hierarchy shared by the web preview and PDF generator.
export const documentHeadingStyle=text=>/^\d+\.\s/.test(text)?'clause':/^(First party|Second party|Vehicle particulars)/i.test(text)?'subsection':/^(Parties and subject matter|Hiring and operational|Fleet operations and financial|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/i.test(text)?'section':'subsection';
export function documentDetailRows(text){return String(text).split('\n').map(line=>{const match=line.match(/^([^:]{1,36}:)\s*(.*)$/);return match?{label:match[1],value:match[2]}:{label:'',value:line}})}
const referenceCodes={'gm-01':'HR/APT','gm-02':'HR/EMP','gm-03':'AUTH/SIG','gm-04':'AUTH/POA','gm-05':'AUTH/DEL','gm-06':'AUTH/BANK','vehicle-01':'AGR/ATT','vehicle-02':'AGR/FLT','vehicle-03':'HR/DRV','vehicle-04':'AGR/OM','vehicle-05':'AGR/EMI'};
export const isCompleteDocumentReference=(value,template)=>!!String(value||'').trim()&&String(value).trim()!==template.referencePrefix&&!/\/$/.test(String(value).trim());
export function makeDocumentReference(template,date,randomId){
 const suffix=String(randomId||'').replace(/[^a-z0-9]/gi,'').slice(0,8).toUpperCase();
 if(!suffix)throw Error('A reference identifier is required');
 return 'SWK/'+(referenceCodes[template.id]||'DOC')+'/'+String(date).slice(0,4)+'/'+suffix;
}
export const formatDocumentDate=date=>{if(!date)return '________';const m=String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);const months=['January','February','March','April','May','June','July','August','September','October','November','December'];return m&&months[Number(m[2])-1]?Number(m[3])+' '+months[Number(m[2])-1]+' '+m[1]:String(date)};
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo,signingAssets={},signingSelection={},composedMarks={},specimenDate=date,existingPdf=null,manualSigning=false}){
 const pdf=existingPdf||new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 const firstPage=existingPdf?pdf.getNumberOfPages()+1:1;
 if(existingPdf){pdf.setPage(firstPage-1);pdf.addPage();}
 if(!existingPdf)for(const [style,data] of Object.entries(serifFonts)){const file='SWKDoc-'+style+'.ttf';pdf.addFileToVFS(file,data);pdf.addFont(file,'SWKSerif',style==='regular'?'normal':style)}
 const W=210,M=18,R=W-M,WIDTH=R-M;let y=0;
 const ref=clean(reference||template.referencePrefix+'________');
 const navy=[12,30,55],gold=[197,144,38],ink=[24,24,21],muted=[99,96,90],border=[158,156,150];
 const font=(family,style,size,color)=>{pdf.setFont(family==='serif'?'SWKSerif':family,style);pdf.setFontSize(size);pdf.setTextColor(...color)};
 function lines(text,width){return clean(text).split('\n').flatMap(s=>pdf.splitTextToSize(s||' ',width))}
 const contact=[values.firmAddress,values.firmPhone,values.firmEmail].filter(Boolean).join(' | ');
 font('serif','normal',9,muted);
 const contactLines=contact?lines(contact,WIDTH):[];
 const footerRule=contactLines.length?280-contactLines.length*3.8:280;
 const LIMIT=footerRule-6;
 function header(){
  if(logo)pdf.addImage(logo,'JPEG',M,12,40,11.05);else{font('helvetica','bolditalic',24,gold);pdf.text('SWK',M,21)}
  font('helvetica','bold',13,navy);const firm=lines((values.firmName||'SWK Infra & Logistics').toUpperCase(),WIDTH-47);let h=16;pdf.text(firm,R,h,{align:'right',lineHeightFactor:1.1});h+=firm.length*5;
  font('helvetica','normal',8.2,[152,108,27]);pdf.text('ROAD TRANSPORT & LOGISTICS SERVICES',R,h,{align:'right'});
  y=Math.max(29,h+6);pdf.setDrawColor(...gold);pdf.setLineWidth(.55);pdf.line(M,y,R,y);y+=7;
 }
 function newPage(){
  pdf.addPage();header();
  // Identify continuation sheets, including execution-only pages, when separated for signing.
  font('serif','bold',12,navy);const continuation=lines(template.title+' (continued)',WIDTH);
  for(const line of continuation){pdf.text(line,W/2,y,{align:'center'});y+=4.8;}
  font('helvetica','normal',8.5,muted);
  for(const line of lines('Reference: '+ref,WIDTH)){pdf.text(line,W/2,y,{align:'center'});y+=3.6;}
  y+=3;
 }
 function ensure(h){if(y+h>LIMIT)newPage()}
 const compact=template.id==='gm-01'||(manualSigning&&template.group==='gm'&&template.id!=='gm-04');
 const size=compact?11:11.2,lh=compact?4.25:4.75,gap=compact?1.6:2.8;
 const labelW=39,detailSize=compact?10.2:10.6,detailLh=compact?3.8:4.35,detailPad=compact?.25:.6;
 function bodyLines(text,w=WIDTH){font('serif','normal',size,ink);return lines(text,w)}
 function detailLayout(text){
  return documentDetailRows(text).map(row=>{
   font('serif','normal',detailSize,ink);const val=lines(row.value,row.label?WIDTH-labelW-5:WIDTH-5);
   font('serif','bold',detailSize,navy);const lab=row.label?lines(row.label,labelW-4):[];
   return {...row,val,lab,height:Math.max(val.length,lab.length,1)*detailLh+detailPad*2};
  });
 }
 function headingLayout(text){
  const style=documentHeadingStyle(text);const section=style==='section';
  font('helvetica','bold',section?10.6:10.5,navy);const wrapped=lines(text,WIDTH-(section?6:0));
  return {style,wrapped,height:wrapped.length*4.5+(section?4.4:compact?1.0:3)};
 }
 function blockLayout(b){
  if(b.kind==='heading'){const h=headingLayout(b.text);return {...b,...h,height:h.height}}
  if(b.kind==='details'){const rows=detailLayout(b.text);return {...b,rows,height:rows.reduce((n,r)=>n+r.height,0)+gap}}
  const rows=bodyLines(b.text);
  return {...b,rows,height:rows.length*lh+gap};
 }
 function openingHeight(b){
  if(!b)return 0;
  if(b.kind==='heading')return b.height;
  if(b.kind==='details')return Math.min(b.height,(b.rows[0]?.height||detailLh)+(b.rows[1]?.height||0));
  return Math.min(b.rows.length,2)*lh+gap;
 }
 function drawHeading(p){
  ensure(p.height);const top=y-3.6;
  if(p.style==='section'){pdf.setFillColor(238,242,245);pdf.rect(M,top,WIDTH,p.height-1,'F');pdf.setFillColor(...gold);pdf.rect(M,top,1.1,p.height-1,'F')}
  font('helvetica','bold',p.style==='section'?10.6:10.5,navy);
  const x=M+(p.style==='section'?3.2:0),offset=p.style==='section'?1.6:.2;
  p.wrapped.forEach((l,j)=>pdf.text(l,x,y+offset+j*4.5));y+=p.height;
 }
 function drawDetails(p){
  for(const row of p.rows){
   const count=Math.max(row.val.length,row.lab.length,1);
   let index=0;
   while(index<count){
    // Large addresses can continue on a new page rather than overflow.
    ensure(detailLh+2*detailPad);const available=Math.max(1,Math.floor((LIMIT-y-2*detailPad)/detailLh));
    const take=Math.min(count-index,available);const top=y-3.4;
    if(row.label){pdf.setFillColor(247,248,249);pdf.rect(M,top,labelW,take*detailLh+2*detailPad,'F')}
    for(let j=0;j<take;j++){
     const k=index+j,yy=y+detailPad+j*detailLh;
     if(row.lab[k]){font('serif','bold',detailSize,navy);pdf.text(row.lab[k],M+2,yy)}
     if(row.val[k]){font('serif','normal',detailSize,ink);pdf.text(row.val[k],row.label?M+labelW+2:M+2,yy)}
    }
    y+=take*detailLh+2*detailPad;
    pdf.setDrawColor(229,232,235);pdf.setLineWidth(.12);pdf.line(M,y-3.4,R,y-3.4);
    index+=take;
   }
  }
  y+=gap;
 }
 function drawParagraph(p){
  let index=0;
  while(index<p.rows.length){
   const remaining=p.rows.length-index;
   ensure(Math.min(remaining,2)*lh);let room=Math.max(1,Math.floor((LIMIT-y)/lh));let take=Math.min(room,remaining);
   if(remaining-take===1&&take>2)take--;
   font('serif','normal',size,ink);for(let j=0;j<take;j++)pdf.text(p.rows[index+j],M,y+j*lh);
   y+=take*lh;index+=take;
  }
  y+=gap;
 }
 const blocks=documentBlocks(body,values).map(blockLayout);
 const rowH=30,cw=(WIDTH-12)/2;
 const marked=!manualSigning&&hasSigningAssets(template,values,signingAssets,signingSelection);
 const draftLabel=manualSigning?'FOR MANUAL SIGNING':marked?'SPECIMEN - NOT EXECUTED':'DRAFT FOR REVIEW - NOT EXECUTED';
 function signatureLayout(group){
  font('serif','bold',11.3,ink);const names=group.map(([name])=>lines(substitute(name,values),cw));
  font('serif','normal',10,ink);const roles=group.map(([,role])=>lines(role,cw));
  const witness=group.some(([n])=>n.startsWith('Witness'));
  const marks=group.map(([name])=>manualSigning?{signature:null,seal:null}:signingForBlock(name,values,signingAssets,signingSelection,template));
  const stageW=compact?Math.min(cw,67):cw;
  const extra=manualSigning?(witness?18:template.id==='gm-01'?28:compact?30:34):marks.some(a=>a.signature||a.seal)?stageW*STAGE_HEIGHT/STAGE_WIDTH:0;
  return {group,names,roles,marks,extra,stageW,h:extra+Math.max(extra?24:rowH,(extra?9:15)+Math.max(...names.map(a=>a.length))*4.4+Math.max(...roles.map(a=>a.length))*4.2+(witness?13:4))};
 }
 const signatures=[];for(let i=0;i<template.signatures.length;i+=2)signatures.push(signatureLayout(template.signatures.slice(i,i+2)));
 const signatureHeight=signatures.reduce((s,r)=>s+r.h,0)+(compact?4:7);
 header();
 font('serif','bold',16,navy);const title=lines(template.title,WIDTH);
 ensure(title.length*7.1+8);title.forEach((l,j)=>pdf.text(l,W/2,y+j*7.1,{align:'center'}));y+=title.length*7.1+2;
 const meta=[['REFERENCE',ref],['DOCUMENT DATE',formatDocumentDate(date)],['PLACE',values.place||'________']];
 const colWidths=[WIDTH*.45,WIDTH*.33,WIDTH*.22];font('helvetica','normal',9.2,navy);
 const wrapped=meta.map(([k,v],i)=>lines(v,colWidths[i]-6));const metaH=9+Math.max(...wrapped.map(a=>a.length))*3.8;
 ensure(metaH);pdf.setFillColor(246,247,248);pdf.roundedRect(M,y-3.6,WIDTH,metaH,1.4,1.4,'F');
 let mx=M;meta.forEach(([k],i)=>{font('helvetica','bold',7.4,muted);pdf.text(k,mx+3,y+.4);font('helvetica','normal',9.2,navy);wrapped[i].forEach((l,j)=>pdf.text(l,mx+3,y+5+j*3.8));mx+=colWidths[i]});y+=metaH+2.4;
 font('helvetica','bold',8.7,[156,104,27]);ensure(6);pdf.text(draftLabel,M,y);y+=6.5;
 for(let i=0;i<blocks.length;i++){
  const p=blocks[i];
  // Keep the POA's execution instructions with its signature, witness and notarial areas.
  if(manualSigning&&template.id==='gm-04'&&p.kind==='heading'&&/^Execution and witness details/i.test(p.text)){
   const tail=blocks.slice(i).reduce((n,b)=>n+b.height,0)+signatureHeight;
   if(y+tail>LIMIT)newPage();
  }
  if(p.kind==='heading'){
   let total=0,j=i;while(j<blocks.length&&blocks[j].kind==='heading'){total+=blocks[j].height;j++}
   total+=openingHeight(blocks[j]);
   if(j===blocks.length-1&&blocks[j].height+total+signatureHeight<200)total+=blocks[j].height-openingHeight(blocks[j])+signatureHeight;
   ensure(total);drawHeading(p);
  }else if(p.kind==='details')drawDetails(p);else drawParagraph(p);
 }
 if(signatures.length){
  if(signatureHeight<215)ensure(signatureHeight);y+=compact?4:7;
  for(const {group,names,roles,marks,extra,stageW,h} of signatures){
   ensure(h);
   group.forEach(([name],j)=>{const x=M+j*(cw+12);
    const a=marks[j];
    function assetImage(src,left,top,maxW,maxH){if(!src)return;const props=pdf.getImageProperties(src);const scale=Math.min(maxW/props.width,maxH/props.height);const w=props.width*scale,h=props.height*scale;pdf.addImage(src,props.fileType,left+(maxW-w)/2,top+(maxH-h)/2,w,h);}
    if(extra&&(a.signature||a.seal)&&composedMarks[name]){pdf.addImage(composedMarks[name],'PNG',x+(cw-stageW)/2,y,stageW,extra);}
    else if(extra&&!manualSigning){
     // Cross-sign treatment: the authorised wet-signature image and firm seal overlap diagonally.
     // Both remain image assets; no synthetic signature or seal is generated.
     const sx=x+(cw-stageW)/2;
     assetImage(a.seal,sx+stageW*.54,y+1,stageW*.40,extra-2);
     assetImage(a.signature,sx+stageW*.05,y+3,a.seal?stageW*.67:stageW*.9,extra-5);
    }
    const sy=y+extra-(extra?6:0);
    pdf.setDrawColor(...border);pdf.setLineWidth(.25);pdf.line(x,sy+8,x+cw,sy+8);
    font('serif','bold',11.3,navy);pdf.text(names[j],x,sy+13,{lineHeightFactor:1.1});
    const ry=sy+13+names[j].length*4.4;
    font('serif','normal',10,ink);pdf.text(roles[j],x,ry,{lineHeightFactor:1.1});
    let dy=ry+roles[j].length*4.2+1;if(name.startsWith('Witness')){pdf.text('Name: __________________',x,dy);pdf.text('Address: ________________',x,dy+4.5);dy+=9}pdf.text(a.signature&&specimenDate?'Specimen date: '+formatDocumentDate(specimenDate):'Date: __________________',x,dy);
   });y+=h;
  }
 }
 const pages=pdf.getNumberOfPages();for(let n=firstPage;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.setLineWidth(.3);pdf.line(M,footerRule,R,footerRule);font('serif','normal',9,muted);for(let i=0;i<contactLines.length;i++)pdf.text(contactLines[i],W/2,footerRule+4+i*3.8,{align:'center'});font('serif','normal',8.5,muted);pdf.text(manualSigning?'Manual signing copy':marked?'Specimen - signature / seal images only':'Draft for review',M,286);pdf.text('Page '+(n-firstPage+1)+' of '+(pages-firstPage+1),R,286,{align:'right'})}return pdf;
}
