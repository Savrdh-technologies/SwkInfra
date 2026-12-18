import QRCode from 'qrcode';
export const defaultTerms=[
 'Quotation is valid for 7 days from the date of issue, subject to vehicle availability.',
 'Rates apply to the stated route, cargo and payload. Changes, detention or additional handling require prior agreement.',
 'Payment schedule and applicable taxes are subject to mutually confirmed commercial terms.',
 'This quotation is not a tax invoice or proof of payment. Booking is subject to written confirmation.'
];
export const paymentDefaults={accountName:'SWK Infra & Logistics',bankName:'Demo Bank',accountNumber:'XXXX XXXX XXXX',ifsc:'DEMO IFSC',branch:'Demo Branch',upi:'',enabled:false,terms:defaultTerms.join('\n')};
export function validPayment(p){
 return !!p && !!p.accountName?.trim() && !!p.bankName?.trim() && /^[0-9]{6,25}$/.test(p.accountNumber?.trim()||'') && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(p.ifsc?.trim().toUpperCase()||'') && /^[a-zA-Z0-9._-]{2,100}@[a-zA-Z0-9.-]{2,64}$/.test(p.upi?.trim()||'');
}
export function quotePayment(entry){
 const profile={...paymentDefaults,...entry.input?.paymentProfile};
 const live=!!(profile.enabled&&validPayment(profile)&&!entry.sample&&entry.input?.verified&&entry.input?.customer?.trim()&&entry.input?.origin?.trim()&&entry.input?.destination?.trim()&&Number.isFinite(entry.result?.invoice)&&entry.result.invoice>0);
 const bank=live?profile:paymentDefaults;
 const terms=String(profile.terms||paymentDefaults.terms).split(/\n/).map(t=>t.trim()).filter(Boolean);
 const payload=live?'upi://pay?'+new URLSearchParams({pa:profile.upi.trim(),pn:profile.accountName.trim(),am:entry.result.invoice.toFixed(2),cu:'INR',tr:entry.id,tn:'SWK freight quotation'}).toString().replace(/\+/g,'%20'):'SWK DEMO - NOT A PAYMENT REQUEST';
 return {live,bank,terms,payload};
}
export function qrMatrix(payload){
 const {size,data}=QRCode.create(payload,{errorCorrectionLevel:'M'}).modules;
 return {size,data};
}
