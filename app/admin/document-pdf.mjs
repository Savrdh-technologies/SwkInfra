import {jsPDF} from 'jspdf';
import serifFonts from './document-fonts.mjs';
export const fieldTokens=(body,signatures=[])=>[...new Set(Array.from([...body,...signatures.flat()].join('\n').matchAll(/\{\{(\w+)\}\}/g),m=>m[1]))];
export const substitute=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(values[k]??'').trim()||'________________');
const clean=s=>String(s??'').replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/•/g,'-');
const section=/^(Parties and subject matter|First party|Second party|Vehicle particulars|Employment assignment|Hiring and operational|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/;
export const isDocumentHeading=text=>text.length<95&&!text.includes('\n')&&(section.test(text)||/^\d+\.\s/.test(text));
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo}){
 const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 for(const [style,data] of Object.entries(serifFonts)){const file='SWKDoc-'+style+'.ttf';pdf.addFileToVFS(file,data);pdf.addFont(file,'SWKSerif',style==='regular'?'normal':style)}
 const W=210,M=17,R=W-M,WIDTH=R-M;let y=0;
 const navy=[12,30,55],gold=[197,144,38],ink=[24,24,21],muted=[99,96,90],border=[158,156,150];
 const font=(family,style,size,color)=>{pdf.setFont(family==='serif'?'SWKSerif':family,style);pdf.setFontSize(size);pdf.setTextColor(...color)};
 function lines(text,width){return clean(text).split('\n').flatMap(s=>pdf.splitTextToSize(s||' ',width))}
 const contact=[values.firmAddress,values.firmPhone,values.firmEmail].filter(Boolean).join(' | ');
 font('serif','normal',9,muted);
 const contactLines=contact?lines(contact,WIDTH):[];
 const footerRule=contactLines.length?281-contactLines.length*3.8:281;
 const LIMIT=footerRule-6;
 function header(){
  if(logo)pdf.addImage(logo,'JPEG',M,11,38,10.5);else{font('helvetica','bolditalic',24,gold);pdf.text('SWK',M,20)}
  font('helvetica','bold',12.7,navy);const firm=lines((values.firmName||'SWK Infra & Logistics').toUpperCase(),WIDTH-45);let h=14.7;pdf.text(firm,R,h,{align:'right',lineHeightFactor:1.1});h+=firm.length*5;
  font('helvetica','normal',8.2,[152,108,27]);pdf.text('ROAD TRANSPORT & LOGISTICS SERVICES',R,h,{align:'right'});h+=4;
  y=Math.max(28,h+3);pdf.setDrawColor(...gold);pdf.setLineWidth(.55);pdf.line(M,y,R,y);y+=8;
 }
 function newPage(){pdf.addPage();header()}
 function ensure(h){if(y+h>LIMIT)newPage()}
 function paragraph(text,{heading=false}={}){
  const size=heading?11.7:11,lh=heading?5.1:4.55,gap=heading?1.4:3.05;
  font('serif',heading?'bold':'normal',size,heading?navy:ink);const ls=lines(text,WIDTH);
  // Keep short paragraphs and section headings together; long paragraphs flow naturally.
  if(heading)ensure(ls.length*lh+10);
  else if(ls.length<=7)ensure(ls.length*lh+gap);
  for(let i=0;i<ls.length;i++){ensure(lh);font('serif',heading?'bold':'normal',size,heading?navy:ink);pdf.text(ls[i],M,y);y+=lh}
  y+=gap;
 }
 header();
 font('serif','bold',18,navy);const title=lines(template.title,WIDTH);ensure(title.length*7.2+9);font('serif','bold',18,navy);pdf.text(title,W/2,y,{align:'center',lineHeightFactor:1.12});y+=title.length*7.2+4;
 const ref=clean(reference||template.referencePrefix+'________');
 paragraph('Reference: '+ref+' · Date: '+(date||'________')+' · Place: '+(values.place||'________'));
 font('serif','bold',9.7,[156,104,27]);ensure(7);font('serif','bold',9.7,[156,104,27]);pdf.text('DRAFT FOR REVIEW - NOT EXECUTED',M,y);y+=9;
 for(let i=0;i<body.length;i++){
  const original=body[i],heading=isDocumentHeading(original);
  if(/^Closing terms and execution/.test(original)){
   font('serif','normal',11,ink);
   const tail=body.slice(i).reduce((sum,p)=>sum+lines(substitute(p,values),WIDTH).length*4.6+3.5,0)+Math.ceil(template.signatures.length/2)*40+10;
   if(tail<215)ensure(tail);
  }
  if(heading&&i+1<body.length){
   font('serif','normal',11,ink);
   const count=lines(substitute(body[i+1],values),WIDTH).length;
   font('serif','bold',11.7,navy);
   ensure(lines(substitute(original,values),WIDTH).length*5.1+1.4+(count<=7?count*4.55+3.05:10));
  }
  paragraph(substitute(original,values),{heading});
 }
 // Keep signature rows together and reproduce the two-column preview.
 const groups=Math.ceil(template.signatures.length/2),rowH=29;
 if(groups*rowH+8<200)ensure(groups*rowH+8);
 y+=5;
 for(let i=0;i<template.signatures.length;i+=2){
  const group=template.signatures.slice(i,i+2),cw=(WIDTH-8)/2;
  font('serif','bold',11.3,ink);
  const nameRows=group.map(([name])=>lines(substitute(name,values),cw));
  font('serif','normal',9.8,ink);
  const roleRows=group.map(([,role])=>lines(role,cw));
  const h=10+Math.max(...nameRows.map(a=>a.length))*4.5+Math.max(...roleRows.map(a=>a.length))*4.1+8+(group.some(([name])=>name.startsWith('Witness'))?9:0);
  ensure(Math.max(rowH,h));
  group.forEach(([name,role],j)=>{const x=M+j*(cw+8);
   pdf.setDrawColor(...border);pdf.setLineWidth(.25);pdf.line(x,y+6,x+cw,y+6);
   font('serif','bold',11.3,ink);pdf.text(nameRows[j],x,y+11,{lineHeightFactor:1.1});
   const ry=y+11+nameRows[j].length*4.5;
   font('serif','normal',9.8,ink);pdf.text(roleRows[j],x,ry,{lineHeightFactor:1.1});
   let dy=ry+roleRows[j].length*4.1+1.5;if(name.startsWith('Witness')){pdf.text('Name: __________________',x,dy);pdf.text('Address: ________________',x,dy+4.5);dy+=9}pdf.text('Date: __________________',x,dy);
  });
  y+=Math.max(rowH,h);
 }
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.setLineWidth(.22);pdf.line(M,footerRule,R,footerRule);font('serif','normal',9,muted);for(let i=0;i<contactLines.length;i++)pdf.text(contactLines[i],W/2,footerRule+4+i*3.8,{align:'center'});font('serif','normal',8.5,muted);pdf.text('Draft for review',M,286);pdf.text('Page '+n+' of '+pages,R,286,{align:'right'})}return pdf;
}
