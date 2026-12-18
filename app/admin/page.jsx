'use client';
import {useEffect,useState,useMemo} from 'react';
import {Home,Truck,Route,Users,Construction,Handshake,Layers,Fuel,Wallet,UserCog,Mail,BarChart3,Settings,Search,Bell,Plus,Menu,X,ChevronDown,ArrowRight,MapPin,Maximize2,CalendarDays,TrendingUp,Coins,Download,CheckCircle2,Clock,Wrench,Activity,PanelLeftClose,Globe} from 'lucide-react';
const nav=[['Overview',Home],['Bookings & Trips',Route],['Fleet Management',Truck],['Driver Management',Users],['Equipment & JCB',Construction],['Customers',Users],['Vehicle Partners',Handshake],['Materials & Projects',Layers],['Fuel & Maintenance',Fuel],['Finance & Billing',Wallet],['Staff & Roles',UserCog],['Website Enquiries',Mail],['Reports',BarChart3],['Settings',Settings]];
const initialTrips=[
{id:'TRP-1058',route:'Bhopal → Bareli',vehicle:'SWK-001',amount:72000,status:'On Trip'},
{id:'TRP-1057',route:'Mandideep → Raisen',vehicle:'SWK-002',amount:58500,status:'On Trip'},
{id:'TRP-1056',route:'Bhopal → Mandideep',vehicle:'SWK-003',amount:36000,status:'Completed'},
{id:'TRP-1055',route:'Bareli → Bhopal',vehicle:'SWK-004',amount:81500,status:'Completed'},
{id:'TRP-1054',route:'Bhopal → Raisen',vehicle:'SWK-001',amount:62000,status:'Booked'}];
const initialFleet=[
{id:'SWK-001',name:'Heavy cargo truck',type:'Tipper',status:'On Trip',route:'Bhopal → Bareli'},
{id:'SWK-002',name:'Cargo vehicle',type:'Truck',status:'On Trip',route:'Mandideep → Raisen'},
{id:'SWK-003',name:'Medium duty vehicle',type:'Truck',status:'Available',route:'—'},
{id:'SWK-004',name:'Material carrier',type:'Trailer',status:'Available',route:'—'},
{id:'SWK-005',name:'Backhoe loader',type:'Equipment',status:'Maintenance',route:'Service due'},
{id:'SWK-006',name:'Construction tipper',type:'Tipper',status:'Available',route:'—'},
{id:'SWK-007',name:'Cargo truck',type:'Truck',status:'Available',route:'—'},
{id:'SWK-008',name:'Project equipment',type:'Equipment',status:'Available',route:'—'}];
const templates={
'Driver Management':['Driver','Assigned vehicle','Duty status'],
'Equipment & JCB':['Equipment','Hourly rate','Availability'],
'Customers':['Customer','Phone / contact','Status'],
'Vehicle Partners':['Partner','Vehicle reference','Agreement status'],
'Materials & Projects':['Project / material','Location','Status'],
'Fuel & Maintenance':['Description','Amount (₹)','Status'],
'Finance & Billing':['Description','Amount (₹)','Status'],
'Staff & Roles':['Staff name','Role','Status'],
'Website Enquiries':['Name','Contact','Requirement'],
'Reports':['Report name','Period','Status'],
'Settings':['Setting','Value','Notes']};
const initialRecords={'Fuel & Maintenance':[{id:'DEMO-01',a:'Fuel supplier',b:'125000',c:'Pending'},{id:'DEMO-02',a:'Workshop service',b:'68400',c:'Pending'}],'Finance & Billing':[{id:'DEMO-03',a:'Material supplier',b:'110000',c:'Pending'}],'Staff & Roles':[{id:'DEMO-04',a:'Preview administrator',b:'Super Admin',c:'Demo'}]};
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const lakhs=n=>'₹'+(n/100000).toFixed(2)+'L';
function Brand(){return <div className="brand"><div className="wordmark">SW<span>K</span><i/></div><div>INFRA &amp; LOGISTICS</div></div>}
function Badge({value}){return <span className={'status '+(['On Trip','Completed','Available','Paid'].includes(value)?'green':['Maintenance','Pending','Booked'].includes(value)?'amber':'neutral')}><span/>{value}</span>}
function useStored(key,fallback){const [v,setV]=useState(fallback);const [ready,setReady]=useState(false);useEffect(()=>{try{const x=localStorage.getItem(key);if(x){const saved=JSON.parse(x);setV(Array.isArray(fallback)?saved:{...fallback,...saved});}}catch{}setReady(true)},[key]);useEffect(()=>{if(ready)localStorage.setItem(key,JSON.stringify(v))},[key,v,ready]);return [v,setV]}
function exportCsv(rows,filename){if(!rows.length)return;const keys=Object.keys(rows[0]);const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';const blob=new Blob([keys.join(',')+'\n'+rows.map(r=>keys.map(k=>esc(r[k])).join(',')).join('\n')],{type:'text/csv'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename+'.csv';a.click();URL.revokeObjectURL(url)}
export default function Admin(){
const [page,setPage]=useState('Overview'),[trips,setTrips]=useStored('swk-trips-v1',initialTrips),[fleet,setFleet]=useStored('swk-fleet-v1',initialFleet),[records,setRecords]=useStored('swk-records-v1',initialRecords);
const [query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[mobile,setMobile]=useState(false),[modal,setModal]=useState(null),[notify,setNotify]=useState(false),[expanded,setExpanded]=useState(false),[toast,setToast]=useState('');
const [form,setForm]=useState({});
const navigate=p=>{setPage(p);setQuery('');setFilter('All');setMobile(false)};
const showToast=t=>{setToast(t);setTimeout(()=>setToast(''),2800)};
const start=(kind,row=null)=>{setModal({kind,row});setForm(row?{...row}:kind==='trip'?{route:'',vehicle:fleet[0]?.id||'',amount:'',status:'Booked'}:kind==='fleet'?{name:'',type:'Truck',route:'—',status:'Available'}:{a:'',b:'',c:''})};
const update=(k,v)=>setForm(f=>({...f,[k]:v}));
const save=e=>{e.preventDefault();const {kind,row}=modal;const id=row?.id||((kind==='trip'?'TRP-':kind==='fleet'?'SWK-':'REC-')+Date.now().toString().slice(-7));const next={...form,id};if(kind==='trip'){next.amount=Number(next.amount);setTrips(old=>row?old.map(x=>x.id===id?next:x):[next,...old])}else if(kind==='fleet'){setFleet(old=>row?old.map(x=>x.id===id?next:x):[...old,next])}else{setRecords(old=>({...old,[kind]:row?(old[kind]||[]).map(x=>x.id===id?next:x):[next,...(old[kind]||[])]}))}setModal(null);showToast('Saved in this demo workspace')};
const match=r=>Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase())&&(filter==='All'||r.status===filter);
const filteredTrips=trips.filter(match),filteredFleet=fleet.filter(match);
const active=trips.filter(x=>x.status==='On Trip').length, pending=trips.filter(x=>x.status==='Booked').length;
const revenue=trips.filter(x=>x.status==='Completed').reduce((n,x)=>n+x.amount,0);
const expenses=(records['Fuel & Maintenance']||[]).reduce((n,x)=>n+(Number(x.b)||0),0)+(records['Finance & Billing']||[]).reduce((n,x)=>n+(Number(x.b)||0),0);
const margin=revenue-expenses;
const metrics=[['Total Vehicles',fleet.length,Truck],['Active Trips',active,Route],['Pending Bookings',pending,CalendarDays],['Completed Freight',lakhs(revenue),Coins],['Demo Net Balance',lakhs(margin),TrendingUp]];
function TripTable({rows}){return <div className="table-scroll"><table><thead><tr>{['Trip ID','Route','Vehicle','Freight','Status'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} onClick={()=>start('trip',r)} tabIndex={0} onKeyDown={e=>e.key==='Enter'&&start('trip',r)}><td className="strong">{r.id}</td><td>{r.route}</td><td>{r.vehicle}</td><td className="strong">{money(r.amount)}</td><td><Badge value={r.status}/></td></tr>)}</tbody></table>{!rows.length&&<p className="empty">No matching trips.</p>}</div>}
function FleetList({rows}){return <div className="fleet-list">{rows.map(r=><button key={r.id} className="fleet-row" onClick={()=>start('fleet',r)}><span className="vehicle-icon">{r.type==='Equipment'?<Construction/>:<Truck/>}</span><span className="vehicle-name"><strong>{r.id}</strong><small>{r.name}</small></span><Badge value={r.status}/><span className="fleet-route"><MapPin size={13}/>{r.route}</span></button>)}{!rows.length&&<p className="empty">No matching vehicles.</p>}</div>}
const monthLabel='Demo · all records';
const max=Math.max(revenue,expenses,1);
return <div className="admin-shell">
{mobile&&<div className="mobile-overlay" onClick={()=>setMobile(false)}/>}
<aside className={'sidebar '+(mobile?'open':'')}><Brand/><div className="workspace-label">OPERATIONS CONSOLE</div><nav>{nav.map(([name,Icon])=><button className={page===name?'selected':''} key={name} onClick={()=>navigate(name)}><Icon size={19}/><span>{name}</span></button>)}</nav><a className="site-link" href="/"><Globe size={18}/> Public website <ArrowRight size={15}/></a><div className="sidebar-foot"><span className="online-dot"/> Demo workspace</div></aside>
<main className="admin-main"><header className="topbar"><button className="icon-btn mobile-menu" aria-label="Open menu" onClick={()=>setMobile(true)}><Menu/></button><h1>{page==='Overview'?'Operations Overview':page}</h1><span className="demo-label">Demo data</span><div className="toolbar-spacer"/><label className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search records…" /></label><span className="period-label"><CalendarDays size={15}/> All demo records</span><div className="bell-wrap"><button className="icon-btn" aria-label="Notifications" onClick={()=>setNotify(!notify)}><Bell size={20}/><i/></button>{notify&&<div className="notifications"><strong>Notifications</strong><p>Demo workspace — no live notifications.</p><button onClick={()=>setNotify(false)}>Close</button></div>}</div><span className="admin-profile"><span className="avatar">SA</span><b>Super Admin</b></span><button className="primary" onClick={()=>start('trip')}><Plus size={17}/> New Booking</button></header>
<div className="dashboard-content" key={page}>
{page==='Overview'?<>
<div className="metric-grid">{metrics.map(([label,value,Icon],i)=><article className="metric card" style={{'--delay':i*70+'ms'}} key={label}><div className="metric-label"><Icon size={20}/>{label}</div><strong>{value}</strong><Icon className="metric-watermark" size={42}/></article>)}</div>
<div className="upper-grid"><section className={'map-panel '+(expanded?'expanded':'')}><img src="/route-demo.webp" alt="Illustrative route map connecting Bhopal, Bareli, Mandideep and Raisen"/><div className="map-caption"><span className="live-dot"/> Simulated route preview</div><button className="map-expand" aria-label={expanded?'Close expanded map':'Expand map'} onClick={()=>setExpanded(!expanded)}>{expanded?<X size={18}/>:<Maximize2 size={18}/>}</button><div className="map-marker marker-one"><Truck size={17}/></div><div className="map-marker marker-two"><Truck size={17}/></div></section>
<section className="card fleet-card"><div className="card-head"><h2><Truck size={21}/> Fleet Status</h2><button className="link-btn" onClick={()=>navigate('Fleet Management')}>View Fleet <ArrowRight size={14}/></button></div><FleetList rows={filteredFleet.slice(0,5)}/></section></div>
<div className="bottom-grid"><section className="card trip-card"><div className="card-head"><h2><Route size={20}/> Recent Trip Bookings</h2><button className="link-btn" onClick={()=>navigate('Bookings & Trips')}>View All <ArrowRight size={14}/></button></div><TripTable rows={filteredTrips.slice(0,5)}/></section>
<section className="card chart-card"><div className="card-head"><h2><BarChart3 size={20}/> Freight vs Expenses</h2></div><small className="muted">{monthLabel}</small><div className="chart"><div className="chart-grid"/><div className="bar-group"><div className="bar green-bar" style={{height:(revenue/max*80+5)+'%'}}><b>{lakhs(revenue)}</b></div><span>Freight</span></div><div className="bar-group"><div className="bar yellow-bar" style={{height:(expenses/max*80+5)+'%'}}><b>{lakhs(expenses)}</b></div><span>Expenses</span></div></div><div className="chart-total"><span>Demo net balance</span><strong className={margin<0?'negative':''}>{lakhs(margin)}</strong></div></section>
<section className="card reminders"><div className="card-head"><h2><Bell size={20}/> Payment Reminders</h2></div>{[...(records['Fuel & Maintenance']||[]),...(records['Finance & Billing']||[])].slice(0,4).map(r=><div className="reminder" key={r.id}><Clock size={20}/><div><b>{r.a}</b><small>Demo payable</small></div><strong>{money(r.b)}</strong></div>)}<button className="link-btn reminder-link" onClick={()=>navigate('Finance & Billing')}>Manage finance <ArrowRight size={14}/></button></section></div>
</>:<section className="card module-card"><div className="card-head"><h2>{page}</h2><div className="module-actions"><button className="secondary" onClick={()=>exportCsv(page==='Bookings & Trips'?filteredTrips:page==='Fleet Management'?filteredFleet:(records[page]||[]).filter(match),page)}><Download size={16}/> Export CSV</button><button className="primary" onClick={()=>start(page==='Bookings & Trips'?'trip':page==='Fleet Management'?'fleet':page)}><Plus size={16}/> Add record</button></div></div>
{(page==='Bookings & Trips'||page==='Fleet Management')&&<div className="filters"><span>Filter status</span><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All',...(page==='Bookings & Trips'?['Booked','On Trip','Completed']:['Available','On Trip','Maintenance'])].map(s=><option key={s}>{s}</option>)}</select></div>}
{page==='Bookings & Trips'?<TripTable rows={filteredTrips}/>:page==='Fleet Management'?<FleetList rows={filteredFleet}/>:<><div className="module-note">Preview records are stored locally on this browser. No live services are connected.</div><div className="table-scroll"><table><thead><tr><th>ID</th>{(templates[page]||[]).map(x=><th key={x}>{x}</th>)}<th>Action</th></tr></thead><tbody>{(records[page]||[]).filter(match).map(r=><tr key={r.id}><td>{r.id}</td><td>{r.a}</td><td>{r.b}</td><td>{r.c}</td><td><button className="link-btn" onClick={()=>start(page,r)}>Edit</button></td></tr>)}</tbody></table></div>{!(records[page]||[]).filter(match).length&&<div className="empty"><b>No records yet</b><p>Add a record to explore this module.</p></div>}</>}</section>}
</div><footer className="admin-footer"><strong>SWK Operations Console</strong><span>Super Admin · Demonstration only</span></footer></main>
{modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><form className="dialog" onClick={e=>e.stopPropagation()} onSubmit={save}><div className="card-head"><h2>{modal.row?'Edit':'New'} {modal.kind==='trip'?'Booking':modal.kind==='fleet'?'Vehicle':'Record'}</h2><button type="button" className="icon-btn" aria-label="Close dialog" onClick={()=>setModal(null)}><X/></button></div>
{modal.kind==='trip'?<><label>Route<input required value={form.route} onChange={e=>update('route',e.target.value)} placeholder="Bhopal → Bareli"/></label><label>Assigned vehicle<select value={form.vehicle} onChange={e=>update('vehicle',e.target.value)}>{fleet.map(x=><option key={x.id} value={x.id}>{x.id} — {x.name}</option>)}</select></label><label>Freight (₹)<input type="number" min="0" required value={form.amount} onChange={e=>update('amount',e.target.value)}/></label><label>Status<select value={form.status} onChange={e=>update('status',e.target.value)}>{['Booked','On Trip','Completed','Cancelled'].map(s=><option key={s}>{s}</option>)}</select></label></>:modal.kind==='fleet'?<><label>Vehicle name<input required value={form.name} onChange={e=>update('name',e.target.value)}/></label><label>Type<select value={form.type} onChange={e=>update('type',e.target.value)}>{['Truck','Tipper','Trailer','Equipment'].map(s=><option key={s}>{s}</option>)}</select></label><label>Route / location<input value={form.route} onChange={e=>update('route',e.target.value)}/></label><label>Status<select value={form.status} onChange={e=>update('status',e.target.value)}>{['Available','On Trip','Maintenance'].map(s=><option key={s}>{s}</option>)}</select></label></>:(templates[modal.kind]||[]).map((name,i)=><label key={name}>{name}<input required value={form['abc'[i]]} onChange={e=>update('abc'[i],e.target.value)}/></label>)}
<div className="dialog-actions"><button type="button" className="secondary" onClick={()=>setModal(null)}>Cancel</button><button className="primary" type="submit">Save record</button></div></form></div>}
{toast&&<div role="status" className="toast"><CheckCircle2 size={19}/>{toast}</div>}
</div>
}
