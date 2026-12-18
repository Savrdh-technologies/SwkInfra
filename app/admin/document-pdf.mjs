import {jsPDF} from 'jspdf';
export const fieldTokens=(body,signatures=[])=>[...new Set(Array.from([...body,...signatures.flat()].join('\n').matchAll(/\{\{(\w+)\}\}/g),m=>m[1]))];
export const substitute=(text,values)=>text.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(values[k]??'').trim()||'________________');
const clean=s=>String(s??'').replace(/₹/g,'INR ').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/•/g,'-');
const partyHeading=/^(First party|Second party|Vehicle particulars|Employment assignment)/;
const sectionHeading=/^(Parties and subject matter|Hiring and operational|Closing terms|Employment and operational|Maintenance and operating|Payment and settlement|Execution and witness)/;
export function buildDocumentPdf({template,values,body=template.body,reference,date,logo}){
 const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const W=210,M=21,R=W-M,WIDTH=R-M,LIMIT=274;let y=0;
 const navy=[14,43,68],gold=[197,144,38],ink=[28,31,34],muted=[83,99,115],border=[190,202,213];
 const font=(family,style,size,color)=>{pdf.setFont(family,style);pdf.setFontSize(size);pdf.setTextColor(...color)};
 function lines(text,width){return clean(text).split('\n').flatMap(s=>pdf.splitTextToSize(s||' ',width))}
 function header(){
  const x=M+49,hw=R-x;
  if(logo)pdf.addImage(logo,'JPEG',M+2,14,42,11.6);else{font('helvetica','bolditalic',25,gold);pdf.text('SWK',M+2,24)}
  font('helvetica','bold',15,navy);const firm=lines((values.firmName||'SWK Infra & Logistics').toUpperCase(),hw);let h=13;pdf.text(firm,x,h,{lineHeightFactor:1.08});h+=firm.length*5.5;
  font('helvetica','bold',8.1,gold);pdf.text('ROAD TRANSPORT & LOGISTICS SERVICES',x,h);h+=4.5;
  font('helvetica','normal',8,muted);for(const item of [values.firmAddress,[values.firmPhone,values.firmEmail].filter(Boolean).join('  |  ')])if(item){const ls=lines(item,hw);pdf.text(ls,x,h,{lineHeightFactor:1.13});h+=ls.length*3.3;}
  y=Math.max(33,h+3);pdf.setDrawColor(...gold);pdf.setLineWidth(.65);pdf.line(M,y,R,y);y+=8;
 }
 function newPage(){pdf.addPage();header()}
 function ensure(h){if(y+h>LIMIT)newPage()}
 function lineText(text,x=M){pdf.text(clean(text),x,y)}
 function paragraph(text,{heading=false}={}){
  const size=heading?12.2:11,lh=heading?5.3:4.6;
  font('times',heading?'bold':'normal',size,heading?navy:ink);const ls=lines(text,WIDTH);
  if(heading)ensure(ls.length*lh+11);
  else if(ls.length<=8)ensure(ls.length*lh+2);
  for(const l of ls){ensure(lh);font('times',heading?'bold':'normal',size,heading?navy:ink);lineText(l);y+=lh}
  y+=heading?1.5:2.8;
 }
 function tableRow(label,content){
  const left=35,pad=2.5,lh=4.45;
  font('times','bold',10.7,navy);const labels=lines(label,left-2*pad);
  font('times','normal',10.7,ink);const contentLines=lines(content,WIDTH-left-2*pad);
  let index=0,first=true;
  while(index<contentLines.length){
   const remaining=contentLines.length-index,fullH=Math.max(first?labels.length:1,remaining)*lh+2*pad;
   if(fullH<=205&&y+fullH>LIMIT)newPage();
   if(LIMIT-y<14)newPage();
   const count=Math.min(remaining,Math.max(1,Math.floor((LIMIT-y-2*pad)/lh)));
   const h=Math.max(first?labels.length:1,count)*lh+2*pad;
   if(y+h>LIMIT){newPage();continue}
   pdf.setFillColor(232,238,243);pdf.rect(M,y,left,h,'F');pdf.setDrawColor(...border);pdf.setLineWidth(.18);pdf.rect(M,y,WIDTH,h);pdf.line(M+left,y,M+left,y+h);
   font('times','bold',10.7,navy);pdf.text(first?labels:['Continued'],M+pad,y+pad+3.1,{lineHeightFactor:1.18});
   font('times','normal',10.7,ink);pdf.text(contentLines.slice(index,index+count),M+left+pad,y+pad+3.1,{lineHeightFactor:1.18});
   y+=h;index+=count;first=false;
  }
 }
 header();font('times','bold',18,ink);const title=lines(template.title,WIDTH);pdf.text(title,W/2,y,{align:'center',lineHeightFactor:1.1});y+=title.length*7+1.5;
 font('times','normal',10,ink);const ref=clean(reference||template.referencePrefix+'________');const meta=lines('Ref: '+ref+'    Date: '+(date||'________')+'    Place: '+(values.place||'________'),WIDTH);pdf.text(meta,W/2,y,{align:'center',lineHeightFactor:1.1});y+=meta.length*4.4+2;
 font('helvetica','bold',8,[150,87,20]);pdf.text('DRAFT FOR REVIEW - NOT EXECUTED',W/2,y,{align:'center'});y+=8;
 for(let i=0;i<body.length;i++){
  const original=body[i],text=substitute(original,values);
  if(partyHeading.test(original)&&!original.includes('\n')&&i+1<body.length){
   if(i===0||!partyHeading.test(body[i-2]||''))y+=1;
   tableRow(clean(text),substitute(body[++i],values));
   if(!partyHeading.test(body[i+1]||''))y+=7;
   continue;
  }
  if(/^Closing terms and execution/.test(original)){
   font('times','normal',11,ink);const tailHeight=body.slice(i).reduce((sum,p)=>sum+lines(substitute(p,values),WIDTH).length*4.7+3.5,0)+Math.ceil(template.signatures.length/2)*34+12;
   if(tailHeight<205)ensure(tailHeight);
  }
  const heading=original.length<95&&!original.includes('\n')&&(/^(\d+\.\s)/.test(original)||sectionHeading.test(original));
  paragraph(text,{heading});
 }
 // Signatures stay together where possible; witness details have space to be handwritten.
 const groups=Math.ceil(template.signatures.length/2),rowH=34;
 if(groups*rowH+12<205)ensure(groups*rowH+12);
 paragraph('Execution and signatures',{heading:true});
 for(let i=0;i<template.signatures.length;i+=2){
  ensure(rowH);const group=template.signatures.slice(i,i+2),cw=(WIDTH-10)/2;
  group.forEach(([name,role],j)=>{const x=M+j*(cw+10),witness=name.startsWith('Witness');pdf.setDrawColor(...border);pdf.setLineWidth(.22);pdf.line(x,y+10,x+cw-2,y+10);
   font('times','bold',10.5,ink);pdf.text(lines(substitute(name,values),cw-2).slice(0,2),x,y+14,{lineHeightFactor:1.1});
   font('times','normal',9,muted);if(witness){pdf.text('Name: ___________________________',x,y+19);pdf.text('Address: _________________________',x,y+23.5);pdf.text('Date: ____________________________',x,y+28)}else{pdf.text(lines(role,cw-2).slice(0,2),x,y+22,{lineHeightFactor:1.1});pdf.text('Date: __________________',x,y+28)}});
  y+=rowH;
 }
 const pages=pdf.getNumberOfPages();for(let n=1;n<=pages;n++){pdf.setPage(n);pdf.setDrawColor(...gold);pdf.setLineWidth(.3);pdf.line(M,279,R,279);font('times','normal',9,muted);pdf.text(clean(ref+'  |  Draft for review'),M,285);pdf.text('Page '+n+' of '+pages,R,285,{align:'right'})}return pdf;
}
