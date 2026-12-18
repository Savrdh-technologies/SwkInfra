import {jsPDF} from 'jspdf';
import {shortReference} from './freight-math.mjs';
import {quotePayment,qrMatrix} from './freight-payment.mjs';
const money=n=>'INR '+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(d));
export function buildQuotePdf({entry,firm={},logo}){
 const {input:i,result:r}=entry,p=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 const M=16,R=194,W=178,navy=[13,32,54],gold=[183,134,38],muted=[90,99,111],line=[219,224,230],light=[246,248,250];let y=0;
 const font=(size,bold=false,color=navy)=>{p.setFont('helvetica',bold?'bold':'normal');p.setFontSize(size);p.setTextColor(...color)};
 const wrap=(s,w)=>p.splitTextToSize(String(s??''),w);
 const rule=(at)=>{p.setDrawColor(...line);p.setLineWidth(.2);p.line(M,at,R,at)};
 function header(){if(logo)p.addImage(logo,'JPEG',M,12,39,10.8);font(14,true);p.text('SWK INFRA & LOGISTICS',R,16,{align:'right'});font(8,false,gold);p.text('ROAD TRANSPORT & LOGISTICS SERVICES',R,21,{align:'right'});p.setDrawColor(...gold);p.setLineWidth(.6);p.line(M,28,R,28);y=36}
 function ensure(h){if(y+h>265){p.addPage();header()}}
 function labelValue(label,value,x,at,width){font(8,false,muted);p.text(label,x,at);font(10,true);const ls=wrap(value,width);p.text(ls,x,at+5,{lineHeightFactor:1.18});return 6+ls.length*4.2}
 function pair(a,b,c,d){font(10,true);const h=Math.max(wrap(b,82).length,wrap(d,82).length)*4.2+9;ensure(h);labelValue(a,b,M+3,y+3,82);labelValue(c,d,M+92,y+3,82);y+=h;}
 const pay=quotePayment(entry);
 header();font(21,true);p.text('FREIGHT QUOTATION',M,y);font(9,true);p.text(shortReference(entry.id,entry.createdAt),R,y-1,{align:'right'});font(9,false,muted);p.text(date(entry.createdAt),R,y+5,{align:'right'});y+=11;
 font(8,true,gold);p.text(entry.sample?'SAMPLE / NOT PAYABLE':i.verified?'DRAFT / SUBJECT TO CONFIRMATION':'UNVERIFIED ESTIMATE / NOT FOR ISSUE',M,y);y+=5;rule(y);y+=4;
 pair('PREPARED FOR',i.customer||'Not specified','VEHICLE / SERVICE',i.vehicleLabel||i.vehicleType||'Road freight');
 pair('PICKUP LOCATION',i.origin||'Not specified','DELIVERY LOCATION',i.destination||'Not specified');
 pair('CARGO / PAYLOAD',(i.cargo||'General cargo')+(i.tonnes?' / '+i.tonnes+' tonnes':''),'LOADED DISTANCE',i.loadedKm+' km (estimate)');
 y+=2;ensure(40);p.setFillColor(...navy);p.rect(M,y,W,8,'F');font(9,true,[255,255,255]);p.text('SERVICE DESCRIPTION',M+4,y+5.3);p.text('AMOUNT (INR)',R-4,y+5.3,{align:'right'});y+=8;
 function amount(label,value,highlight=false){if(highlight){p.setFillColor(255,244,204);p.rect(M,y,W,11,'F')}else rule(y+8);font(highlight?12:10,highlight);p.text(label,M+4,y+ (highlight?7:5.5));p.text(money(value),R-4,y+(highlight?7:5.5),{align:'right'});y+=highlight?11:8}
 amount('Road freight (excluding tax)',r.freight);amount('Tax amount (as entered)',r.tax);amount('TOTAL QUOTATION',r.invoice,true);
 y+=8;ensure(10);font(10,true);p.text('TERMS & CONDITIONS',M,y);y+=5;
 pay.terms.forEach((term,k)=>{font(8.5,false,muted);const ls=wrap(term,W-7);for(let j=0;j<ls.length;j++){ensure(4.2);font(8.5,false,muted);if(j===0)p.text(String(k+1)+'.',M,y);p.text(ls[j],M+6,y);y+=4.2}y+=1.3});
 y+=4;
 const bank=pay.bank,fields=[['Account holder',bank.accountName],['Bank / branch',bank.bankName+(bank.branch?' / '+bank.branch:'')],['Account number',bank.accountNumber],['IFSC',bank.ifsc],['UPI ID',pay.live?bank.upi:'Not configured']];
 let bankHeight=0;for(const [,v] of fields){font(8.5,true);bankHeight+=Math.max(1,wrap(v,67).length)*3.7+2}
 const boxHeight=Math.max(48,bankHeight+11);ensure(boxHeight+6);font(10,true);p.text('PAYMENT DETAILS',M,y);y+=4;
 p.setFillColor(...light);p.roundedRect(M,y,122,boxHeight,2,2,'F');p.setDrawColor(...line);p.roundedRect(M+126,y,52,boxHeight,2,2,'S');
 let by=y+7;for(const [label,v] of fields){font(8,false,muted);p.text(label,M+4,by);font(8.5,true);const ls=wrap(v,67);p.text(ls,M+49,by,{lineHeightFactor:1.22});by+=Math.max(1,ls.length)*3.7+2}
 const {size,data}=qrMatrix(pay.payload),q=31,unit=q/(size+8),qx=M+136.5,qy=y+3;p.setFillColor(255,255,255);p.rect(qx,qy,q,q,'F');p.setFillColor(0,0,0);for(let a=0;a<size;a++)for(let b=0;b<size;b++)if(data[a*size+b])p.rect(qx+(b+4)*unit,qy+(a+4)*unit,unit,unit,'F');
 font(8,true,pay.live?navy:gold);p.text(pay.live?'SCAN TO PAY':'DEMO - DO NOT PAY',M+152,y+39,{align:'center'});font(7,false,muted);p.text(pay.live?'Verify recipient before paying':'Payment not enabled',M+152,y+44,{align:'center'});
 y+=boxHeight+5;
 const contact=[firm.firmAddress,firm.firmPhone,firm.firmEmail].filter(Boolean).join(' | ');font(8,false,muted);const ls=wrap(contact,W);const ruleY=279-ls.length*3.5;const pages=p.getNumberOfPages();for(let n=1;n<=pages;n++){p.setPage(n);p.setDrawColor(...gold);p.setLineWidth(.35);p.line(M,ruleY,R,ruleY);font(8,false,muted);ls.forEach((l,j)=>p.text(l,105,ruleY+4+j*3.5,{align:'center'}));p.text('SWK INFRA & LOGISTICS  |  QUOTATION',M,288);p.text('Page '+n+' of '+pages,R,288,{align:'right'})}return p;
}
