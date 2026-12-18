import {jsPDF} from 'jspdf';
export const fieldTokens=(body,signatures=[])=>[...new Set(Array.from([...body,...signatures.flat()].join('\n').matchAll(/\{\{(\w+)\}\}/g),m=>m[1]))];
export const substitute=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(values[k]??'').trim()||'________________');
const clean=s=>String(s??'').replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/•/g,'-');
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo}){
 const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const W=210,H=297,M=17,R=W-M,LIMIT=276;let y=0;
 const navy=[12,30,55],gold=[204,153,34],ink=[31,37,44];
 const write=(text,x= M,options={})=>pdf.text(clean(text),x,y,options);
 function header(){
  pdf.setFillColor(...navy);pdf.rect(0,0,W,30,'F');
  if(logo)pdf.addImage(logo,'JPEG',M,5,56,15);else {pdf.setFont('helvetica','bolditalic');pdf.setFontSize(27);pdf.setTextColor(...gold);pdf.text('SWK',M,18)}
  pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(13);const firm=clean(values.firmName||'SWK Infra & Logistics');const firmLines=pdf.splitTextToSize(firm,105);pdf.text(firmLines.slice(0,2),R,10,{align:'right',lineHeightFactor:1.05});
  pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.text('ROAD TRANSPORT & LOGISTICS SERVICES',R,22,{align:'right'});
  pdf.setFillColor(...gold);pdf.rect(0,30,W,1.2,'F');pdf.setTextColor(...ink);pdf.setFontSize(8.6);
  y=36;const address=clean([values.firmAddress,values.firmPhone,values.firmEmail].filter(Boolean).join(' | '));
  if(address){const lines=pdf.splitTextToSize(address,W-M*2);pdf.text(lines,M,y,{lineHeightFactor:1.2});y+=lines.length*3.8+2}
  pdf.setDrawColor(...gold);pdf.line(M,y,R,y);y+=7;
 }
 function newPage(){pdf.addPage();header();}
 function ensure(h){if(y+h>LIMIT)newPage()}
 function paragraph(text,{heading=false}={}){
  const size=heading?11:10.2,lh=heading?5:4.7;pdf.setFont('helvetica',heading?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...(heading?navy:ink));
  const lines=clean(text).split('\n').flatMap(s=>pdf.splitTextToSize(s||' ',W-2*M));
  if(heading)ensure(lines.length*lh+10);
  for(const line of lines){ensure(lh);pdf.setFont('helvetica',heading?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...(heading?navy:ink));write(line);y+=lh}
  y+=heading?2:3;
 }
 header();pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.setTextColor(...navy);
 const titleLines=pdf.splitTextToSize(clean(template.title),W-M*2);pdf.text(titleLines,W/2,y,{align:'center',lineHeightFactor:1.15});y+=titleLines.length*7+2;
 pdf.setFontSize(9);pdf.setFont('helvetica','normal');pdf.setTextColor(...ink);paragraph('Reference: '+(reference||template.referencePrefix+'________')+'    Date: '+(date||'________')+'    Place: '+(values.place||'________'));
 pdf.setTextColor(150,87,20);pdf.setFont('helvetica','bold');pdf.setFontSize(8.5);write('DRAFT FOR REVIEW — NOT EXECUTED');y+=7;
 for(const original of body){const text=substitute(original,values);const heading=original.length<95&&!original.includes('\n')&&(/^(\d+\.\s|Parties and subject|First party|Second party|Vehicle particulars|Employment assignment|Hiring and operational|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/.test(original));paragraph(text,{heading})}
 ensure(11+Math.ceil(template.signatures.length/2)*42);paragraph('Execution and signatures',{heading:true});
 for(let i=0;i<template.signatures.length;i+=2){ensure(42);const group=template.signatures.slice(i,i+2),cw=(W-2*M-10)/2;
  group.forEach(([name,role],j)=>{const x=M+j*(cw+10);pdf.setDrawColor(...gold);pdf.line(x,y+12,x+cw-3,y+12);pdf.setFont('helvetica','bold');pdf.setTextColor(...ink);pdf.setFontSize(9);const lines=pdf.splitTextToSize(clean(substitute(name,values)),cw-2);pdf.text(lines.slice(0,2),x,y+17);pdf.setFont('helvetica','normal');pdf.setFontSize(8.2);if(!name.startsWith('Witness'))pdf.text(pdf.splitTextToSize(clean(role),cw-2).slice(0,2),x,y+25);if(name.startsWith('Witness')){pdf.text('Name: ________________________',x,y+23);pdf.text('Address: ______________________',x,y+28);pdf.text('Date: _________________________',x,y+34)}else{pdf.text('Date: __________________',x,y+33)}});y+=42;
 }
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.line(M,281,R,281);pdf.setFontSize(8);pdf.setFont('helvetica','normal');pdf.setTextColor(90,95,100);pdf.text('Draft for review | '+clean(reference||template.referencePrefix),M,286);pdf.text('Page '+n+' of '+pages,R,286,{align:'right'});}return pdf;
}
