import {jsPDF} from 'jspdf';
import serifFonts from './document-fonts.mjs';
export const fieldTokens=(body,signatures=[])=>[...new Set(Array.from([...body,...signatures.flat()].join('\n').matchAll(/\{\{(\w+)\}\}/g),m=>m[1]))];
export const substitute=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(values[k]??'').trim()||'________________');
const clean=s=>String(s??'').replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/•/g,'-');
const section=/^(Parties and subject matter|First party|Second party|Vehicle particulars|Employment assignment|Hiring and operational|Fleet operations and financial|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/;
export const isDocumentHeading=text=>text.length<95&&!text.includes('\n')&&(section.test(text)||(/^\d+\.\s/.test(text)&&! /\.\s{2,}/.test(text)));
export const splitDocumentLead=text=>{const match=text.match(/^(.{1,72}?\.)\s{2,}([\s\S]+)$/)||text.match(/^(Subject:|To:)\s+([\s\S]+)$/);return match?[match[1],match[2]]:['',text]};
export const formatDocumentDate=date=>{if(!date)return '________';const m=String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);const months=['January','February','March','April','May','June','July','August','September','October','November','December'];return m&&months[Number(m[2])-1]?Number(m[3])+' '+months[Number(m[2])-1]+' '+m[1]:String(date)};
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo}){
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
 const size=11.4,lh=4.65,gap=2.6;
 function measure(word,bold){font('serif',bold?'bold':'normal',size,ink);return pdf.getTextWidth(word)}
 function layout(text,heading){
  const source=clean(text),[lead,rest]=heading?['',source]:splitDocumentLead(source);
  const runs=(lead?[{text:lead,bold:true},{text:rest,bold:false}]:[{text:source,bold:heading}]);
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
  const {rows,heading}=p;
  const height=rows.length*lh+gap;
  if(height<=LIMIT-45)ensure(height);
  for(const item of rows){
   ensure(lh);
   const {row,used,last,space}=item;const justify=!heading&&!last&&row.length>2;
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
  y+=gap;
 }
 const blocks=body.map(original=>({heading:isDocumentHeading(original),rows:layout(substitute(original,values),isDocumentHeading(original))}));
 const rowH=30,cw=(WIDTH-12)/2;
 function signatureLayout(group){
  font('serif','bold',11.3,ink);const names=group.map(([name])=>lines(substitute(name,values),cw));
  font('serif','normal',10,ink);const roles=group.map(([,role])=>lines(role,cw));
  const witness=group.some(([n])=>n.startsWith('Witness'));
  return {group,names,roles,h:Math.max(rowH,15+Math.max(...names.map(a=>a.length))*4.4+Math.max(...roles.map(a=>a.length))*4.2+(witness?13:4))};
 }
 const signatures=[];for(let i=0;i<template.signatures.length;i+=2)signatures.push(signatureLayout(template.signatures.slice(i,i+2)));
 const signatureHeight=signatures.reduce((s,r)=>s+r.h,0)+8;
 header();
 font('serif','bold',18,navy);const title=lines(template.title,WIDTH);ensure(title.length*7.1+8);font('serif','bold',18,navy);pdf.text(title,W/2,y,{align:'center',lineHeightFactor:1.1});y+=title.length*7.1+3;
 const ref=clean(reference||template.referencePrefix+'________');
 font('serif','normal',10.5,ink);const meta=lines('Reference: '+ref+'  |  Date: '+formatDocumentDate(date)+'  |  Place: '+(values.place||'________'),WIDTH);
 for(const l of meta){ensure(4.2);font('serif','normal',10.5,ink);pdf.text(l,M,y);y+=4.2}y+=3;
 font('serif','bold',9.4,[156,104,27]);ensure(7);font('serif','bold',9.4,[156,104,27]);pdf.text('DRAFT FOR REVIEW - NOT EXECUTED',M,y);y+=8;
 for(let i=0;i<blocks.length;i++){
  const p=blocks[i],next=blocks[i+1];
  // Prevent orphaned headings; reserve signatures only with the final text, not an entire section.
  if(p.heading&&next)ensure(p.rows.length*lh+gap+Math.min(next.rows.length,3)*lh+gap);
  if(i===blocks.length-1&&p.rows.length*lh+gap+signatureHeight<215)ensure(p.rows.length*lh+gap+signatureHeight);
  drawParagraph(p);
 }
 if(signatures.length){
  if(signatureHeight<215)ensure(signatureHeight);y+=8;
  for(const {group,names,roles,h} of signatures){
   ensure(h);
   group.forEach(([name],j)=>{const x=M+j*(cw+12);
    pdf.setDrawColor(...border);pdf.setLineWidth(.25);pdf.line(x,y+8,x+cw,y+8);
    font('serif','bold',11.3,ink);pdf.text(names[j],x,y+13,{lineHeightFactor:1.1});
    const ry=y+13+names[j].length*4.4;
    font('serif','normal',10,ink);pdf.text(roles[j],x,ry,{lineHeightFactor:1.1});
    let dy=ry+roles[j].length*4.2+1;if(name.startsWith('Witness')){pdf.text('Name: __________________',x,dy);pdf.text('Address: ________________',x,dy+4.5);dy+=9}pdf.text('Date: __________________',x,dy);
   });y+=h;
  }
 }
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.setLineWidth(.3);pdf.line(M,footerRule,R,footerRule);font('serif','normal',9,muted);for(let i=0;i<contactLines.length;i++)pdf.text(contactLines[i],W/2,footerRule+4+i*3.8,{align:'center'});font('serif','normal',8.5,muted);pdf.text('Draft for review',M,286);pdf.text('Page '+n+' of '+pages,R,286,{align:'right'})}return pdf;
}
