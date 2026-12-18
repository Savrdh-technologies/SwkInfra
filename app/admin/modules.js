export const moduleRoutes={'Overview':'','Bookings & Trips':'bookings','Freight Calculator':'freight','Documents & Agreements':'documents','Fleet Management':'fleet','Driver Management':'drivers','Equipment & JCB':'equipment','Customers':'customers','Vehicle Partners':'partners','Materials & Projects':'projects','Fuel & Maintenance':'maintenance','Finance & Billing':'finance','Staff & Roles':'staff','Website Enquiries':'enquiries','Reports':'reports','Settings':'settings'};
export const configs={
'Documents & Agreements':{description:'Generate editable SWK letterhead document drafts.',singular:'Document'},
'Freight Calculator':{description:'Calculate trip economics and customer quotations.',singular:'Quotation'},
'Bookings & Trips':{description:'Create and coordinate freight bookings, assigned vehicles and trip status.',singular:'Booking',statuses:['Booked','On Trip','Completed','Cancelled']},
'Fleet Management':{description:'Track vehicle type, assignment, availability and service requirements.',singular:'Vehicle',statuses:['Available','On Trip','Maintenance']},
'Driver Management':{description:'Maintain driver references and duty assignments.',singular:'Driver',statuses:['Available','On Duty','Off Duty'],extra:'Licence / document reference'},
'Equipment & JCB':{description:'Record equipment, indicative hourly rates and availability.',singular:'Equipment',statuses:['Available','Booked','Maintenance'],numeric:true,extra:'Equipment owner / reference'},
'Customers':{description:'Organize customer contact references and relationship status.',singular:'Customer',statuses:['Lead','Active','Inactive'],extra:'Company / location'},
'Vehicle Partners':{description:'Manage partner vehicle references and agreement status.',singular:'Partner',statuses:['Draft','Active','Expired'],extra:'Settlement terms / reference'},
'Materials & Projects':{description:'Track construction material and project requirements.',singular:'Project',statuses:['Enquiry','In Progress','Completed'],extra:'Quantity / schedule'},
'Fuel & Maintenance':{description:'Record operating costs, service items and payment status.',singular:'Expense',statuses:['Pending','Paid','Scheduled'],numeric:true,extra:'Vehicle / invoice reference'},
'Finance & Billing':{description:'Record demo payable items and payment status. Not a statutory ledger.',singular:'Payable',statuses:['Pending','Paid','Overdue'],numeric:true,extra:'Invoice / voucher reference'},
'Staff & Roles':{description:'Maintain staff role labels as demo records. No access permissions are enforced.',singular:'Staff member',statuses:['Active','Inactive','Demo'],extra:'Department / reference'},
'Website Enquiries':{description:'Review locally saved website requirements and update follow-up status.',singular:'Enquiry',statuses:['New','Contacted','Quotation Sent','Closed'],extra:'Follow-up note'},
'Reports':{description:'Maintain report references and export live demo table summaries.',singular:'Report',statuses:['Draft','Ready','Archived'],extra:'Report notes'},
'Settings':{description:'Manage browser-local configuration notes. These are not security settings.',singular:'Setting',extra:'Category'}
};
