import {jsPDF} from 'jspdf';
import serifFonts from './document-fonts.mjs';
import {shortReference} from './freight-math.mjs';
const money=n=>'INR '+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const date=d=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(d));
export function buildQuotePdf({entry,firm={},logo}){
 const {input:i,result:r}=entry,p=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 for(const [style,data] of Object.entries(serifFonts)){const f='SWK-'+style+'.ttf';p.addFileToVFS(f,data);p.addFont(f,'SWKSerif',style==='regular'?'normal':style)}
 const M=18,R=192,W=174,navy=[12,30,55],gold=[197,144,38],muted=[90,92,96];let y=0;
 const font=(size,bold=false,color=navy)=>{p.setFont('SWKSerif',bold?'bold':'normal');p.setFontSize(size);p.setTextColor(...color)};
 function header(){if(logo)p.addImage(logo,'JPEG',M,12,41,11.3);font(15,true);p.text('SWK INFRA & LOGISTICS',R,16,{align:'right'});font(9,false,gold);p.text('ROAD TRANSPORT & LOGISTICS SERVICES',R,22,{align:'right'});p.setDrawColor(...gold);p.setLineWidth(.6);p.line(M,29,R,29);y=39}
 function ensure(h){if(y+h>267){p.addPage();header()}}
 function wrap(s,w=W){return p.splitTextToSize(String(s??''),w)}
 function para(s,size=11,bold=false,color=navy){font(size,bold,color);const ls=wrap(s);for(const l of ls){ensure(5);font(size,bold,color);p.text(l,M,y);y+=5}y+=2}
 function row(label,value){font(11,false,muted);const ls=wrap(value,110);ensure(Math.max(1,ls.length)*5+6);font(10,false,muted);p.text(label,M+3,y+4);font(11,true);p.text(ls,M+55,y+4,{lineHeightFactor:1.25});y+=Math.max(1,ls.length)*5+6;p.setDrawColor(226,225,219);p.setLineWidth(.2);p.line(M,y-2,R,y-2)}
 header();font(20,true);p.text('FREIGHT QUOTATION',M,y);y+=9;
 para(entry.sample?'PLANNING EXAMPLE - NOT A LIVE QUOTE':i.verified?'DRAFT QUOTATION - SUBJECT TO CONFIRMATION':'UNVERIFIED ESTIMATE - NOT FOR ISSUE',10,true,gold);
 row('Quotation reference',shortReference(entry.id,entry.createdAt));row('Date',date(entry.createdAt));row('Customer',i.customer||'Not specified');row('Pickup',i.origin||'Not specified');row('Delivery',i.destination||'Not specified');row('Vehicle / service',i.vehicleLabel||i.vehicleType||'Road freight');if(i.tonnes)row('Chargeable payload',i.tonnes+' tonnes');if(i.cargo)row('Cargo',i.cargo);row('Loaded distance',i.loadedKm+' km (estimate)');
 ensure(39);y+=4;p.setFillColor(...navy);p.rect(M,y,W,9,'F');font(11,true,[255,255,255]);p.text('Service description',M+3,y+6);p.text('Amount',R-3,y+6,{align:'right'});y+=9;
 function amount(label,value,highlight=false){ensure(12);if(highlight){p.setFillColor(255,244,196);p.rect(M,y,W,12,'F')}font(highlight?13:11,highlight);p.text(label,M+3,y+8);p.text(money(value),R-3,y+8,{align:'right'});y+=12}
 amount('Road freight (excluding tax)',r.freight);amount('Tax amount (as entered)',r.tax);amount('Total quotation',r.invoice,true);y+=8;
 para('Terms & conditions',11,true);para('Subject to confirmed cargo details, route, vehicle availability, applicable taxes and agreed commercial terms. This document is a quotation, not an invoice or transport contract.',10,false,muted);
 const contact=[firm.firmAddress,firm.firmPhone,firm.firmEmail].filter(Boolean).join(' | ');font(9,false,muted);const ls=wrap(contact);const rule=279-ls.length*3.8;const pages=p.getNumberOfPages();for(let n=1;n<=pages;n++){p.setPage(n);p.setDrawColor(...gold);p.setLineWidth(.3);p.line(M,rule,R,rule);font(9,false,muted);ls.forEach((l,j)=>p.text(l,105,rule+4+j*3.8,{align:'center'}));p.text('Page '+n+' of '+pages,R,287,{align:'right'})}return p;
}
