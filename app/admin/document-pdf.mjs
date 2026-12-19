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
export const formatDocumentDate=date=>{if(!date)return '________';const m=String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);const months=['January','February','March','April','May','June','July','August','September','October','November','December'];return m&&months[Number(m[2])-1]?Number(m[3])+' '+months[Number(m[2])-1]+' '+m[1]:String(date)};
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo,signingAssets={},signingSelection={},composedMarks={},specimenDate=date}){
 const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 for(const [style,data] of Object.entries(serifFonts)){const file='SWKDoc-'+style+'.ttf';pdf.addFileToVFS(file,data);pdf.addFont(file,'SWKSerif',style==='regular'?'normal':style)}
 const W=210,M=19,R=W-M,WIDTH=R-M;let y=0;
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
  y=Math.max(29,h+6);pdf.setDrawColor(...gold);pdf.setLineWidth(.55);pdf.line(M,y,R,y);y+=9;
 }
 function newPage(){pdf.addPage();header()}
 function ensure(h){if(y+h>LIMIT)newPage()}
 const compact=template.id==='gm-01';const size=compact?10.8:11.1,lh=compact?4.15:4.45,gap=compact?1.9:2.5;
 function measure(word,bold){font('serif',bold?'bold':'normal',size,ink);return pdf.getTextWidth(word)}
 function layout(text,heading,kind){
  const source=clean(text);
  const runs=kind==='details'?source.split('\n').flatMap((l,i,rows)=>{const m=l.match(/^([^:]{1,36}:)\s*(.*)$/);return (m?[{text:m[1],bold:true},{text:m[2],bold:false}]:[{text:l,bold:false}]).concat(i<rows.length-1?[{text:'\n',bold:false}]:[])}):[{text:source,bold:heading}];
  const result=[];let row=[],used=0;const space=measure(' ',false);
  function flush(last){if(row.length)result.push({row,used,last,space});row=[];used=0}
  function wordAdd(word,bold){let w=measure(word,bold);if(w>WIDTH){for(const ch of word){const last=row[row.length-1];if(last?.fragment&&used+measure(ch,bold)<=WIDTH){last.word+=ch;const cw=measure(ch,bold);last.w+=cw;used+=cw}else{if(row.length)flush(false);row=[{word:ch,bold,w:measure(ch,bold),fragment:true}];used=row[0].w}}return}
   if(row.length&&used+space+w>WIDTH)flush(false);
   if(row.length)used+=space;row.push({word,bold,w});used+=w;
  }
  for(const run of runs){const chunks=run.text.split('\n');for(let i=0;i<chunks.length;i++){for(const word of chunks[i].trim().split(/\s+/).filter(Boolean))wordAdd(word,run.bold);if(i<chunks.length-1)flush(true)}}
  flush(true);return result;
 }
 function drawParagraph(p){
  const {rows,heading,kind}=p;const after=heading?1:gap;
  const height=rows.length*lh+after;
  if(height<=LIMIT-45)ensure(height);
  for(const item of rows){
   ensure(lh);
   const {row,used,last,space}=item;const justify=kind==='paragraph'&&!last&&row.length>2;
   const extra=justify?Math.min((WIDTH-used)/(row.length-1),space*1.3):0;
   let x=M,run='',runBold=null,runX=M;
   const flushRun=()=>{if(run){font('serif',runBold?'bold':'normal',size,heading?navy:ink);pdf.text(run,runX,y);run=''}};
   row.forEach((token,k)=>{
     if(extra>0){font('serif',token.bold?'bold':'normal',size,heading?navy:ink);pdf.text(token.word,x,y)}
     else {if(runBold!==token.bold){flushRun();runBold=token.bold;runX=x;run=token.word}else run+=(run?' ':'')+token.word}
     x+=token.w+space+extra;
   });
   flushRun();y+=lh;
  }
  y+=after;
 }
 const blocks=documentBlocks(body,values).map(b=>({...b,heading:b.kind==='heading',rows:layout(b.text,b.kind==='heading',b.kind)}));
 const rowH=30,cw=(WIDTH-12)/2;
 const marked=hasSigningAssets(template,values,signingAssets,signingSelection);
 const draftLabel=marked?'SPECIMEN - NOT EXECUTED':'DRAFT FOR REVIEW - NOT EXECUTED';
 function signatureLayout(group){
  font('serif','bold',11.3,ink);const names=group.map(([name])=>lines(substitute(name,values),cw));
  font('serif','normal',10,ink);const roles=group.map(([,role])=>lines(role,cw));
  const witness=group.some(([n])=>n.startsWith('Witness'));
  const marks=group.map(([name])=>signingForBlock(name,values,signingAssets,signingSelection,template));
  const extra=marks.some(a=>a.signature||a.seal)?cw*STAGE_HEIGHT/STAGE_WIDTH:0;
  return {group,names,roles,marks,extra,h:extra+Math.max(rowH,15+Math.max(...names.map(a=>a.length))*4.4+Math.max(...roles.map(a=>a.length))*4.2+(witness?13:4))};
 }
 const signatures=[];for(let i=0;i<template.signatures.length;i+=2)signatures.push(signatureLayout(template.signatures.slice(i,i+2)));
 const signatureHeight=signatures.reduce((s,r)=>s+r.h,0)+8;
 header();
 font('serif','bold',18,navy);const title=lines(template.title,WIDTH);ensure(title.length*7.1+8);font('serif','bold',18,navy);pdf.text(title,W/2,y,{align:'center',lineHeightFactor:1.1});y+=title.length*7.1+3;
 const ref=clean(reference||template.referencePrefix+'________');
 font('serif','normal',10.5,ink);const meta=lines('Reference: '+ref+'  |  Date: '+formatDocumentDate(date)+'  |  Place: '+(values.place||'________'),WIDTH);
 for(const l of meta){ensure(4.2);font('serif','normal',10.5,ink);pdf.text(l,M,y);y+=4.2}y+=3;
 font('serif','bold',9.4,[156,104,27]);ensure(7);font('serif','bold',9.4,[156,104,27]);pdf.text(draftLabel,M,y);y+=8;
 for(let i=0;i<blocks.length;i++){
  const p=blocks[i],next=blocks[i+1];
  // Prevent orphaned headings; reserve signatures only with the final text, not an entire section.
  if(p.heading&&next){let total=0,j=i;while(j<blocks.length&&blocks[j].heading){total+=blocks[j].rows.length*lh+1;j++}if(j<blocks.length)total+=Math.min(blocks[j].rows.length,Math.floor((LIMIT-58)/lh))*lh+gap;if(j===blocks.length-1&&total+signatureHeight<215)total+=signatureHeight;ensure(total);y+=0.7}
  if(i===blocks.length-1&&p.rows.length*lh+gap+signatureHeight<215)ensure(p.rows.length*lh+gap+signatureHeight);
  drawParagraph(p);
 }
 if(signatures.length){
  if(signatureHeight<215)ensure(signatureHeight);y+=8;
  for(const {group,names,roles,marks,extra,h} of signatures){
   ensure(h);
   group.forEach(([name],j)=>{const x=M+j*(cw+12);
    const a=marks[j];
    function assetImage(src,left,top,maxW,maxH){if(!src)return;const props=pdf.getImageProperties(src);const scale=Math.min(maxW/props.width,maxH/props.height);const w=props.width*scale,h=props.height*scale;pdf.addImage(src,props.fileType,left+(maxW-w)/2,top+(maxH-h)/2,w,h);}
    if(extra&&(a.signature||a.seal)&&composedMarks[name]){pdf.addImage(composedMarks[name],'PNG',x,y,cw,cw*STAGE_HEIGHT/STAGE_WIDTH);}
    else if(extra){
     // Cross-sign treatment: the authorised wet-signature image and firm seal overlap diagonally.
     // Both remain image assets; no synthetic signature or seal is generated.
     assetImage(a.seal,x+cw-35,y+1,33,33);
     assetImage(a.signature,x+1,y+6,a.seal?cw-17:cw-5,25);
    }
    const sy=y+extra;
    pdf.setDrawColor(...border);pdf.setLineWidth(.25);pdf.line(x,sy+8,x+cw,sy+8);
    font('serif','bold',11.3,ink);pdf.text(names[j],x,sy+13,{lineHeightFactor:1.1});
    const ry=sy+13+names[j].length*4.4;
    font('serif','normal',10,ink);pdf.text(roles[j],x,ry,{lineHeightFactor:1.1});
    let dy=ry+roles[j].length*4.2+1;if(name.startsWith('Witness')){pdf.text('Name: __________________',x,dy);pdf.text('Address: ________________',x,dy+4.5);dy+=9}pdf.text(a.signature&&specimenDate?'Specimen date: '+formatDocumentDate(specimenDate):'Date: __________________',x,dy);
   });y+=h;
  }
 }
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.setLineWidth(.3);pdf.line(M,footerRule,R,footerRule);font('serif','normal',9,muted);for(let i=0;i<contactLines.length;i++)pdf.text(contactLines[i],W/2,footerRule+4+i*3.8,{align:'center'});font('serif','normal',8.5,muted);pdf.text(marked?'Specimen - signature / seal images only':'Draft for review',M,286);pdf.text('Page '+n+' of '+pages,R,286,{align:'right'})}return pdf;
}
