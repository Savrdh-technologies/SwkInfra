import {readFileSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const pages={
'index':'BUILT TO MOVE.','about':'BUILT ON PURPOSE.','solutions':'SOLUTIONS THAT KEEP','fleet':'THE RIGHT EQUIPMENT','contact':"LET'S MOVE",'website':'BUILT TO MOVE.',
'services/transportation':'MOVE YOUR CARGO','services/equipment':'THE RIGHT EQUIPMENT','services/materials':'MATERIALS THAT MOVE',
'admin':'Operations Overview','admin/bookings':'Bookings &amp; Trips','admin/freight':'Freight Calculator','admin/documents':'Documents &amp; Agreements','admin/fleet':'Fleet Management','admin/drivers':'Driver Management','admin/equipment':'Equipment &amp; JCB','admin/customers':'Customers','admin/partners':'Vehicle Partners','admin/projects':'Materials &amp; Projects','admin/maintenance':'Fuel &amp; Maintenance','admin/finance':'Finance &amp; Billing','admin/staff':'Staff &amp; Roles','admin/enquiries':'Website Enquiries','admin/reports':'Reports','admin/settings':'Settings'
};
for(const [route,heading] of Object.entries(pages)){
 const file='.next/server/app/'+route+'.html';
 assert(existsSync(file),'Missing generated page: '+route);
 const html=readFileSync(file,'utf8');
 const h1=html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g,'').replace(/&#x27;/g,"'")||'';
 assert(h1.includes(route==='admin'||route.startsWith('admin/')?'Super Admin Login':heading),'Unexpected heading for '+route+': '+h1);
}
console.log('PASS: '+Object.keys(pages).length+' generated routes and page headings');
