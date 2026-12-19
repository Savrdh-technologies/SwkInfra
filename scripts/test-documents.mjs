import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildDocumentPdf,fieldTokens,substitute,documentBlocks,isCompleteDocumentReference,makeDocumentReference} from '../app/admin/document-pdf.mjs';
const templates=JSON.parse(readFileSync(new URL('../app/admin/document-templates.json',import.meta.url),'utf8'));
const logo=new Uint8Array(readFileSync(new URL('../public/document-logo.jpg',import.meta.url)));
assert.equal(templates.length,11);assert.equal(templates.filter(t=>t.group==='vehicle').length,5);assert.equal(templates.filter(t=>t.group==='gm').length,6);
assert.equal(substitute('Hello {{owner}}',{owner:'Demo Owner'}),'Hello Demo Owner');
const output=join(tmpdir(),'swk-document-test');mkdirSync(output,{recursive:true});
for(const template of templates){
 const values=Object.fromEntries(fieldTokens(template.body,template.signatures).map(k=>[k,'Demo '+k]));
 Object.assign(values,{firmName:'SWK Infra & Logistics',firmAddress:'Example address, Madhya Pradesh',proprietor:'Demo Proprietor',owner:'Demo Owner',manager:'Demo Manager',driverName:'Demo Driver',place:'Bareli, MP'});
 const blocks=documentBlocks(template.body,values);
 assert.ok(blocks.some(b=>b.kind==='heading'),template.id+' has separate headings');
 if(template.id==='gm-01'){
  assert.ok(blocks[0].text.includes('\nDate of birth:'));
  assert.ok(blocks.some(b=>b.kind==='heading'&&b.text==='Remuneration.'));
  assert.ok(blocks.some(b=>b.kind==='paragraph'&&b.text.startsWith('Gross monthly salary')));
 }
 if(template.id==='vehicle-01')assert.ok(blocks.some(b=>b.kind==='details'&&b.text.includes('\nChassis:')));
 const pdf=buildDocumentPdf({template,values,date:'2026-12-18',reference:'TEST-'+template.id,logo});
 const bytes=Buffer.from(pdf.output('arraybuffer'));assert(bytes.subarray(0,5).toString()==='%PDF-');assert(pdf.getNumberOfPages()>=1);
 writeFileSync(join(output,template.id+'.pdf'),bytes);console.log(template.id,pdf.getNumberOfPages()+' pages',bytes.length+' bytes');
}
console.log('PASS: all 11 draft PDF templates generated with synthetic data');

import {signingForBlock,hasSigningAssets,matchSignatory} from '../app/admin/document-signing.mjs';
const testImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAA8CAIAAABuCSZCAAADNElEQVR4nO3bMUvrUBTA8dvXiN6CxMmKg2u3BBTUSmOjmDYodDNTwUFxEHFyKyg4qIN2cymST1BQwcFktg4KIoK4inGxUMVBKbF6HILB57NSsPrw9Pym22NuTPjDFYQGAIARvP787wcg34sCI0eBkaPAyFFg5CgwchQYOQqMHAVGjgIjR4GRo8DIUWDkKDByFBg5CowcBUaOAiNHgZGjwMhRYOS+FHhra0tVVVVVBUHwFvl8PhQKqa+y2Sxj7Pj4OJFIDA0NaZrmOM6Hu7wbtrW1eQvOuWEY/i9Kp9Occ//j5uZmc3Pz9fW19zGXy/X29g4MDIyOjl5dXXnDfx+jQUE9iKL44dojy7LjOACQz+cNw/jkSn8iiqIkSZVKBQCen5/7+/vfXpxKpebn503TBADbtnVdd10XAFZXVxOJRLWbN6afOKKLxWK5XGaMpVKp2dnZGnd1d3cfHR0xxk5OTiRJ8ucPDw/39/dTU1O7u7uMsbW1taWlpaamJsbYzMwM5/zp6an+7/Br/UTg5eVlRVEmJyf39/cVRalxVzKZtCyLMWZZVjKZ9OeWZem6HolELi4uXNc9Ozvz87e2tm5vbweDwbq/wi9Wl3Pg7XnIOY+/Ojg48IY3NzemaUqStLi4+OGudxNRFEulUiwWAwBN0+7u7vwfTUxMyLLc19fX0dFh23Y4HC6XywCwvr4ej8cjkcgnj9GAvv1vcLFYLBQK/jocDle7Ev4ODACDg4OXl5eapvmTSqUSjUa9a/b29ubm5mKx2OHhoTe5vb1taWmpdvPG9O1HdCAQMAzDcRzGWKlU6urqqn2vruuZTGZkZMSfFAoFWZa9taIotm1PT08vLCw8Pj4yxjY2Nuh8fkeo+x1d11VV1VtHo9GVlZVcLjc+Ps45DwaDpmnWfquxsbFMJnN6eupPdnZ2hoeHvXUoFGpvb+/p6Tk/P5ckqbOzM51OC4JQ7TG+/Ga/UgDo24Wo0X+ykKPAyFFg5CgwchQYOQqMHAVGjgIjR4GRo8DIUWDkKDByFBg5CowcBUaOAiNHgZGjwMhRYOQoMHIUGDkKjBwFRo4CI0eBkaPAyFFg5CgwchQYuRfehKnBy8u3xAAAAABJRU5ErkJggg==';
const signingAssets={'signing-proprietor':{name:'Demo Proprietor',image:testImage},'signing-manager':{name:'Demo Manager',image:testImage},'signing-firm-seal':{name:'SWK Infra & Logistics',image:testImage}};
const val={firmName:'SWK Infra & Logistics',proprietor:'Mrs. Demo Proprietor',manager:'Mr. Demo Manager',owner:'Demo Owner',place:'Bareli'};
const select={proprietor:true,manager:true,seal:'signing-firm-seal'};
assert(matchSignatory('{{proprietor}}',val,signingAssets));
assert(!matchSignatory('{{proprietor}}',{...val,proprietor:'Other Person'},signingAssets));
assert(!signingForBlock('{{owner}}',val,signingAssets,select).signature);
assert(!signingForBlock('{{manager}}',val,signingAssets,select).seal);
assert(!signingForBlock('{{proprietor}}',val,signingAssets,{}).signature);
assert(hasSigningAssets(templates.find(t=>t.id==='gm-01'),val,signingAssets,select));
const marked=buildDocumentPdf({template:templates.find(t=>t.id==='gm-01'),values:val,reference:'TEST-SPECIMEN',date:'2026-12-18',logo,signingAssets,signingSelection:select});
writeFileSync(join(output,'specimen-test.pdf'),Buffer.from(marked.output('arraybuffer')));
assert.equal(marked.getNumberOfPages(),1,'standard appointment specimen should fit A4');
console.log('PASS: explicit specimen selection, role matching, witness isolation and PDF placement');
import {sealSignatory,sealOptions,inkBounds} from '../app/admin/document-signing.mjs';
const gmTemplate=templates.find(t=>t.id==='gm-01'),vehicleTemplate=templates.find(t=>t.id==='vehicle-01');
for(const t of templates.filter(t=>t.group==='gm')){
 assert.equal(sealSignatory(t),'proprietor');
 assert(signingForBlock('{{proprietor}}',val,signingAssets,select,t).seal);
 assert(!signingForBlock('{{manager}}',val,signingAssets,select,t).seal);
}
for(const t of templates.filter(t=>t.group==='vehicle')){
 assert.equal(sealSignatory(t),'manager');
 assert(signingForBlock('{{manager}}',val,signingAssets,select,t).seal);
 assert(!signingForBlock('{{proprietor}}',val,signingAssets,select,t).seal);
}
assert(!sealOptions(vehicleTemplate).includes('signing-proprietor-seal'));
assert(!sealOptions(gmTemplate).includes('signing-manager-seal'));
assert(!signingForBlock('{{manager}}',{...val,manager:'Other manager'},signingAssets,select,vehicleTemplate).seal);
assert(!signingForBlock('{{proprietor}}',val,signingAssets,{...select,proprietor:false},gmTemplate).seal);
const pixels=new Uint8ClampedArray(4*4*4).fill(255);pixels.set([0,0,0,255],(2*4+1)*4);
assert.deepEqual(inkBounds(pixels,4,4),{left:1,top:2,right:1,bottom:2});
const transparent=new Uint8ClampedArray(64);assert.equal(inkBounds(transparent,4,4),null);
console.log('PASS: all six authority templates seal only proprietor; all five routine templates seal only GM; correct image bounds and identity checks');
import {sanitisePlacement,markGeometry,dateInIndia} from '../app/admin/document-placement.mjs';
const pos=sanitisePlacement({proprietor:{signature:{x:-20,y:150,size:500,angle:100},seal:null,front:'seal'}});
assert.equal(pos.proprietor.signature.x,0);
assert.equal(pos.proprietor.signature.y,100);
assert.equal(pos.proprietor.signature.size,95);
assert.equal(pos.proprietor.signature.angle,45);
assert.equal(pos.proprietor.front,'seal');
const g=markGeometry(pos.proprietor.signature,500,100);
assert(g.cx-g.rw/2>=0&&g.cx+g.rw/2<=800&&g.cy-g.rh/2>=0&&g.cy+g.rh/2<=320);
assert.equal(dateInIndia(new Date('2026-12-18T19:00:00Z')),'2026-12-19');
assert.equal(dateInIndia(new Date('2026-12-19T19:00:00Z')),'2026-12-20');
const composed=buildDocumentPdf({template:gmTemplate,values:val,reference:'TEST-PLACEMENT',date:'2026-12-19',logo,signingAssets,signingSelection:select,composedMarks:{'{{proprietor}}':testImage,'{{manager}}':testImage}});
writeFileSync(join(output,'placement-test.pdf'),Buffer.from(composed.output('arraybuffer')));
assert.equal(composed.getNumberOfPages(),1,'composed signing marks should fit A4');
const longValues={...val,firmAddress:'House No. 01, Example Main Road (NH-12), Example Town, District Raisen, Madhya Pradesh - 464668',managerAddress:'House No. 01, Example Premises, Example Main Road, NH-12, Example Town, District Raisen, Madhya Pradesh - 464668',managerFather:'Mr. Demo Father',managerDob:'05 April 1992',managerAadhaarEnd:'1234',managerPanEnd:'123A',firmPhone:'0000000000',firmEmail:'office@example.com',salary:'INR 25,000',authorityLimit:'INR 1,00,000'};
const realSize=buildDocumentPdf({template:gmTemplate,values:longValues,reference:makeDocumentReference(gmTemplate,'2026-12-19','12345678-aaaa'),date:'2026-12-19',logo,signingAssets,signingSelection:select,composedMarks:{'{{proprietor}}':testImage,'{{manager}}':testImage}});
assert.equal(realSize.getNumberOfPages(),1);
assert.equal(makeDocumentReference(gmTemplate,'2026-12-19','12345678-aaaa'),'SWK/HR/APT/2026/12345678');
assert(!isCompleteDocumentReference(gmTemplate.referencePrefix,gmTemplate));
assert(isCompleteDocumentReference('SWK/GM/01/0003',gmTemplate));
const extended=buildDocumentPdf({template:gmTemplate,values:longValues,body:[...gmTemplate.body,'Additional details. '+('Extended example paragraph with preserved text. '.repeat(600))],date:'2026-12-19',logo});
assert(extended.getNumberOfPages()>1,'long edited letters should paginate rather than shrink');
console.log('PASS: placement bounds, front layer, India date and composed-mark PDF');

import {defaultSigningSelection,sanitiseSigningSelection} from '../app/admin/document-signing.mjs';
let combinedPdf=null, expectedPages=0;
const roleAssets={...signingAssets,'signing-manager-seal':{name:val.firmName,image:testImage}};
for(const t of templates){
 const chosen=defaultSigningSelection(t,val,roleAssets);
 assert.equal(chosen.manager,true);
 assert.equal(chosen.proprietor,t.group==='gm');
 assert.equal(chosen.seal,t.group==='gm'?'signing-firm-seal':'signing-manager-seal');
 assert.equal(sanitiseSigningSelection(t,{...chosen,seal:t.group==='gm'?'signing-manager-seal':'signing-proprietor-seal'}).seal,'');
 assert(!signingForBlock('{{owner}}',val,roleAssets,chosen,t).signature);
 assert(!signingForBlock('{{driverName}}',val,roleAssets,chosen,t).signature);
 assert(!signingForBlock('Witness 1',val,roleAssets,chosen,t).signature);
 assert(!signingForBlock('{{manager}}',{...val,manager:'Different person'},roleAssets,chosen,t).signature);
 const opts={template:t,values:val,reference:'TEST-PACK-'+t.id,date:'2026-12-19',logo,signingAssets:roleAssets,signingSelection:chosen,composedMarks:{'{{proprietor}}':testImage,'{{manager}}':testImage}};
 expectedPages+=buildDocumentPdf(opts).getNumberOfPages();
 combinedPdf=buildDocumentPdf({...opts,existingPdf:combinedPdf});
}
assert.equal(combinedPdf.getNumberOfPages(),expectedPages,'combined output includes all template pages');
writeFileSync(join(output,'combined-pack-test.pdf'),Buffer.from(combinedPdf.output('arraybuffer')));
console.log('PASS: saved role choices, correct seals, no third-party signatures, and 11-template combined PDF');

// Manual print deliberately ignores all supplied artwork, even when selected.
let manualPack=null,manualPages=0;
for(const t of templates){
 const opts={template:t,values:longValues,reference:'MANUAL-TEST-'+t.id,date:'2026-12-19',logo,signingAssets:roleAssets,signingSelection:defaultSigningSelection(t,longValues,roleAssets),composedMarks:{'{{proprietor}}':testImage,'{{manager}}':testImage},manualSigning:true};
 const pdf=buildDocumentPdf(opts);
 if(t.group==="gm")assert.equal(pdf.getNumberOfPages(),t.id==="gm-04"?2:1,"standard manual authority pack pagination: "+t.id);
 const withoutAssets=buildDocumentPdf({...opts,signingAssets:{},signingSelection:{},composedMarks:{}});
 assert.equal(pdf.getNumberOfPages(),withoutAssets.getNumberOfPages());
 const images=(pdf.output().match(/\/Subtype\s*\/Image/g)||[]).length;
 assert.equal(images,1,'manual copy contains only letterhead logo: '+t.id);
 manualPages+=pdf.getNumberOfPages();
 writeFileSync(join(output,'manual-'+t.id+'.pdf'),Buffer.from(pdf.output('arraybuffer')));
 manualPack=buildDocumentPdf({...opts,existingPdf:manualPack});
}
assert.equal(manualPack.getNumberOfPages(),manualPages);
assert.equal((manualPack.output().match(/\/Subtype\s*\/Image/g)||[]).length,1,'manual pack contains only logo');
writeFileSync(join(output,'manual-all.pdf'),Buffer.from(manualPack.output('arraybuffer')));
console.log('PASS: all 11 manual signing documents and combined PDF omit signature/seal artwork');
