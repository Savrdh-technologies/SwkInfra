export const defaults={origin:'',destination:'',customer:'',vehicle:'',loadedKm:'',emptyKm:'0',loadedMileage:'',emptyMileage:'',dieselPrice:'',tollOut:'0',tollReturn:'0',days:'1',driverDay:'0',helperDay:'0',maintenanceKm:'0',tyreKm:'0',fixedMonthly:'0',monthlyKm:'',loading:'0',parking:'0',other:'0',bufferPercent:'0',commissionPercent:'0',profitPercent:'20',tonnes:'',customFreight:'',taxAmount:'0'};
export const INR=n=>'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:0,maximumFractionDigits:2});
const nonnegative=['loadedKm','emptyKm','dieselPrice','tollOut','tollReturn','days','driverDay','helperDay','maintenanceKm','tyreKm','fixedMonthly','loading','parking','other','bufferPercent','commissionPercent','profitPercent','taxAmount'];
export function calculateFreight(input){
 const n=k=>Number(input[k]||0), issues=[];
 const finite=k=>Number.isFinite(n(k))&&n(k)>=0;
 for(const k of nonnegative)if(!finite(k))issues.push(k+' must be a non-negative number.');
 for(const k of ['loadedMileage','emptyMileage','monthlyKm','tonnes','customFreight'])if(input[k]!==''&&input[k]!=null&&!finite(k))issues.push(k+' must be a non-negative number.');
 if(!(n('loadedKm')>0))issues.push('Enter a positive loaded distance.');
 if(!(n('loadedMileage')>0))issues.push('Enter loaded mileage.');
 if(n('emptyKm')>0&&!(n('emptyMileage')>0))issues.push('Enter empty mileage for the return or repositioning distance.');
 if(!(n('dieselPrice')>0))issues.push('Enter a verified diesel price.');
 if(!(n('days')>0))issues.push('Enter trip duration.');
 if(n('fixedMonthly')>0&&!(n('monthlyKm')>0))issues.push('Enter planned monthly running KM for fixed-cost allocation.');
 if(n('commissionPercent')+n('profitPercent')>=100)issues.push('Commission and target profit must total less than 100%.');
 if(n('bufferPercent')>100)issues.push('Contingency must be at most 100%.');
 if(issues.length)return {valid:false,issues};
 const km=n('loadedKm')+n('emptyKm');
 const loadedLitres=n('loadedKm')/n('loadedMileage'),emptyLitres=n('emptyKm')>0?n('emptyKm')/n('emptyMileage'):0;
 const fuel=(loadedLitres+emptyLitres)*n('dieselPrice');
 const toll=n('tollOut')+n('tollReturn');
 const driver=n('days')*(n('driverDay')+n('helperDay'));
 const maintenance=km*n('maintenanceKm'), tyres=km*n('tyreKm');
 const fixed=n('fixedMonthly')>0?km*n('fixedMonthly')/n('monthlyKm'):0;
 const handling=n('loading')+n('parking')+n('other');
 const base=fuel+toll+driver+maintenance+tyres+fixed+handling;
 const buffer=base*n('bufferPercent')/100,total=base+buffer;
 const commissionRate=n('commissionPercent')/100,marginRate=n('profitPercent')/100;
 const breakEven=total/(1-commissionRate);
 const target=total/(1-commissionRate-marginRate);
 const recommended=Math.ceil(target/100)*100;
 const freight=input.customFreight!==''&&input.customFreight!=null?n('customFreight'):recommended;
 const commission=freight*commissionRate, profit=freight-commission-total;
 const values={km,loadedLitres,emptyLitres,fuel,toll,driver,maintenance,tyres,fixed,handling,base,buffer,total,breakEven,target,recommended,freight,commission,profit,margin:freight>0?profit/freight*100:0,perKm:total/km,quotePerLoadedKm:freight/n('loadedKm'),perTonne:n('tonnes')>0?freight/n('tonnes'):null,invoice:freight+n('taxAmount'),tax:n('taxAmount')};
 if(Object.values(values).some(v=>v!==null&&!Number.isFinite(v)))return {valid:false,issues:['Inputs produce an invalid or excessively large result.']};
 return {valid:true,issues:[],...values};
}

// Planning assumptions, not verified market rates. Admin may replace and save these once.
export const rateDefaults={loadedMileage:'4',emptyMileage:'5',dieselPrice:'95',tollPerKm:'3.75',dailyKm:'400',driverDay:'1000',helperDay:'0',maintenanceKm:'2',tyreKm:'1',fixedMonthly:'25000',monthlyKm:'8000',loading:'1000',parking:'0',other:'0',bufferPercent:'0',commissionPercent:'0',profitPercent:'20'};
export function validateRates(r){
 const numeric=Object.keys(rateDefaults);return numeric.every(k=>r[k]!==''&&r[k]!=null&&Number.isFinite(Number(r[k]))&&Number(r[k])>=0)&&['loadedMileage','emptyMileage','dieselPrice','dailyKm','monthlyKm'].every(k=>Number(r[k])>0)&&Number(r.commissionPercent)+Number(r.profitPercent)<100&&Number(r.bufferPercent)<=100;
}
export function quickInputs(raw,rates){
 const km=Number(raw.loadedKm||0),empty=raw.returnMode==='round'?km:raw.returnMode==='custom'?Number(raw.emptyKm||0):0;
 const auto=raw.mode!=='manual';
 const calc=auto?{...defaults,...rates,...raw,emptyKm:String(empty),days:String(Math.max(1,Math.ceil((km+empty)/Number(rates.dailyKm)))),tollOut:String(Math.round(km*Number(rates.tollPerKm))),tollReturn:String(Math.round(empty*Number(rates.tollPerKm)))}:{...defaults,...raw};
 if(auto){for(const k of ['loadedMileage','emptyMileage','dieselPrice','driverDay','helperDay','maintenanceKm','tyreKm','fixedMonthly','monthlyKm','loading','parking','other','bufferPercent','commissionPercent','profitPercent'])calc[k]=rates[k]}
 if(auto&&raw.tollOverride!==''&&raw.tollOverride!=null){calc.tollOut=raw.tollOverride;calc.tollReturn='0'}
 return calc;
}
export const dateCode=date=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'2-digit',month:'2-digit',day:'2-digit'}).formatToParts(new Date(date)).filter(x=>x.type!=='literal').reduce((o,x)=>({...o,[x.type]:x.value}),{});
export function shortReference(id,date){if(!id)return 'Unsaved';if(!/^FQ-[\da-f-]{36}$/i.test(id))return id;const d=dateCode(date||new Date());return 'SWK-FQ-'+d.year+d.month+d.day+'-'+id.slice(-8).toUpperCase()}
export function newReference(prefix='FQ',date=new Date(),uuid=globalThis.crypto.randomUUID()){const d=dateCode(date);return 'SWK-'+prefix+'-'+d.year+d.month+d.day+'-'+uuid.replace(/-/g,'').slice(0,8).toUpperCase()}
