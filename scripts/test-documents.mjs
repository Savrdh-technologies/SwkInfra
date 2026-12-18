import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildDocumentPdf,fieldTokens,substitute,documentBlocks} from '../app/admin/document-pdf.mjs';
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
