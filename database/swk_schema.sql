-- SWK Infra & Logistics: tenant-scoped operational database.
-- Apply once to an empty SWK project; no demo personal data or credentials.
begin;
create schema if not exists swk_private;
revoke all on schema swk_private from public, anon, authenticated;

create table public.swk_organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(btrim(name)) between 1 and 200),
 slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
 created_at timestamptz not null default now()
);
create table public.swk_memberships (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','admin','operations','finance','viewer')),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 primary key(organization_id,user_id)
);
create index swk_membership_user_idx on public.swk_memberships(user_id,organization_id) where active;

create table public.swk_vehicles (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 id text not null check (length(id) between 1 and 100),
 name text not null,
 type text not null check(type in ('Truck','Tipper','Trailer','Equipment')),
 status text not null check(status in ('Available','On Trip','Maintenance')),
 route text not null default '',
 registration text,
 payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,id)
);
create table public.swk_freight_quotes (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 id text not null check(length(id) between 1 and 100),
 origin text not null, destination text not null,
 vehicle_id text,
 freight numeric(14,2) not null check(freight>=0),
 estimated_cost numeric(14,2) not null check(estimated_cost>=0),
 estimated_profit numeric(14,2) generated always as (freight-estimated_cost) stored,
 tax_amount numeric(14,2) not null default 0 check(tax_amount>=0),
 inputs jsonb not null check(jsonb_typeof(inputs)='object'),
 calculation jsonb not null check(jsonb_typeof(calculation)='object'),
 is_example boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,id),
 foreign key(organization_id,vehicle_id) references public.swk_vehicles(organization_id,id) on delete restrict
);
create table public.swk_trips (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 id text not null check(length(id) between 1 and 100),
 route text not null,
 vehicle_id text,
 quote_id text,
 freight numeric(14,2) not null check(freight>=0),
 status text not null check(status in ('Booked','On Trip','Completed','Cancelled')),
 estimated_cost numeric(14,2) check(estimated_cost>=0),
 actual_cost numeric(14,2) check(actual_cost>=0),
 estimated_profit numeric(14,2) generated always as (freight-estimated_cost) stored,
 actual_profit numeric(14,2) generated always as (freight-actual_cost) stored,
 payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,id),
 foreign key(organization_id,vehicle_id) references public.swk_vehicles(organization_id,id) on delete restrict,
 foreign key(organization_id,quote_id) references public.swk_freight_quotes(organization_id,id) on delete restrict,
 unique(organization_id,quote_id)
);
create index swk_vehicle_status_idx on public.swk_vehicles(organization_id,status);
create index swk_trip_status_idx on public.swk_trips(organization_id,status,created_at desc);
create index swk_trip_vehicle_idx on public.swk_trips(organization_id,vehicle_id);
create index swk_quote_vehicle_idx on public.swk_freight_quotes(organization_id,vehicle_id);
create index swk_quote_time_idx on public.swk_freight_quotes(organization_id,created_at desc);

-- The existing admin UI uses a,b,c,extra fields per module. Keep these as
-- named record attributes plus structured extension data for future migrations.
create table public.swk_module_records (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 module text not null check(module in ('drivers','equipment','customers','partners','projects','maintenance','finance','staff','enquiries','reports','settings')),
 id text not null check(length(id) between 1 and 100),
 label text not null,
 detail text not null default '',
 state text not null default '',
 extra text not null default '',
 followup_status text,
 amount numeric(14,2) check(amount>=0),
 payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,module,id)
);
create index swk_module_status_idx on public.swk_module_records(organization_id,module,state);
create table public.swk_document_profiles (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 id text not null check(length(id) between 1 and 100),
 name text not null,
 values_json jsonb not null default '{}'::jsonb check(jsonb_typeof(values_json)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,id)
);
create table public.swk_document_drafts (
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 id text not null check(length(id) between 1 and 100),
 profile_id text,
 template_id text not null,
 reference text not null default '',
 document_date date,
 clauses jsonb not null default '[]'::jsonb check(jsonb_typeof(clauses)='array'),
 values_snapshot jsonb not null default '{}'::jsonb check(jsonb_typeof(values_snapshot)='object'),
 status text not null default 'draft' check(status in ('draft','reviewed','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organization_id,id),
 foreign key(organization_id,profile_id) references public.swk_document_profiles(organization_id,id) on delete restrict
);
create index swk_draft_profile_idx on public.swk_document_drafts(organization_id,profile_id);
create table public.swk_audit_log (
 id bigint generated always as identity primary key,
 organization_id uuid not null references public.swk_organizations(id) on delete restrict,
 actor_user_id uuid,
 table_name text not null,
 record_id text,
 operation text not null check(operation in ('INSERT','UPDATE','DELETE')),
 occurred_at timestamptz not null default now()
);
create index swk_audit_org_time_idx on public.swk_audit_log(organization_id,occurred_at desc);

-- All Data API tables are opted in explicitly and all are RLS protected.
alter table public.swk_organizations enable row level security;
alter table public.swk_memberships enable row level security;
alter table public.swk_vehicles enable row level security;
alter table public.swk_freight_quotes enable row level security;
alter table public.swk_trips enable row level security;
alter table public.swk_module_records enable row level security;
alter table public.swk_document_profiles enable row level security;
alter table public.swk_document_drafts enable row level security;
alter table public.swk_audit_log enable row level security;

revoke all on public.swk_organizations,public.swk_memberships,public.swk_vehicles,public.swk_freight_quotes,public.swk_trips,public.swk_module_records,public.swk_document_profiles,public.swk_document_drafts,public.swk_audit_log from public,anon,authenticated;
grant select on public.swk_organizations,public.swk_memberships,public.swk_audit_log to authenticated;
grant select,insert,update,delete on public.swk_vehicles,public.swk_freight_quotes,public.swk_trips,public.swk_module_records,public.swk_document_profiles,public.swk_document_drafts to authenticated;
create policy swk_membership_read_self on public.swk_memberships for select to authenticated using(user_id=(select auth.uid()) and active);
create policy swk_organization_read_member on public.swk_organizations for select to authenticated using(exists(select 1 from public.swk_memberships m where m.organization_id=id and m.user_id=(select auth.uid()) and m.active));
-- Owner / admin only for now. Other roles are reserved, not automatically granted.
do $$
declare t text; p text;
begin
 foreach t in array array['swk_vehicles','swk_freight_quotes','swk_trips','swk_module_records','swk_document_profiles','swk_document_drafts'] loop
  p:=format('exists (select 1 from public.swk_memberships m where m.organization_id = %I.organization_id and m.user_id = (select auth.uid()) and m.active and m.role in (''owner'',''admin''))',t);
  execute format('create policy %I on public.%I for select to authenticated using (%s)',t||'_select',t,p);
  execute format('create policy %I on public.%I for insert to authenticated with check (%s)',t||'_insert',t,p);
  execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',t||'_update',t,p,p);
  execute format('create policy %I on public.%I for delete to authenticated using (%s)',t||'_delete',t,p);
 end loop;
end $$;
create policy swk_audit_owner_read on public.swk_audit_log for select to authenticated using(exists(select 1 from public.swk_memberships m where m.organization_id=swk_audit_log.organization_id and m.user_id=(select auth.uid()) and m.active and m.role in ('owner','admin')));

-- Server-managed mutation timestamps and append-only audit events, no sensitive row content in audit.
create function swk_private.set_updated_at() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.updated_at=now(); return new; end; $$;
revoke all on function swk_private.set_updated_at() from public,anon,authenticated;
create function swk_private.audit_mutation() returns trigger language plpgsql security definer set search_path='' as $$
declare rec jsonb;
begin
 if tg_op='DELETE' then rec=to_jsonb(old); else rec=to_jsonb(new); end if;
 insert into public.swk_audit_log(organization_id,actor_user_id,table_name,record_id,operation)
 values((rec->>'organization_id')::uuid,auth.uid(),tg_table_name,rec->>'id',tg_op);
 if tg_op='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function swk_private.audit_mutation() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['swk_vehicles','swk_freight_quotes','swk_trips','swk_module_records','swk_document_profiles','swk_document_drafts'] loop
 execute format('create trigger swk_touch before update on public.%I for each row execute function swk_private.set_updated_at()',t);
 execute format('create trigger swk_audit after insert or update or delete on public.%I for each row execute function swk_private.audit_mutation()',t);
 end loop;
end $$;
insert into public.swk_organizations(name,slug) values('SWK Infra & Logistics','swk-infra');
commit;
