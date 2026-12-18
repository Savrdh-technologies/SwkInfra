-- Existing hosted Supabase RLS event-trigger helper is not an RPC.
do $$ begin
 if to_regprocedure('public.rls_auto_enable()') is not null then
  execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
 end if;
end $$;
revoke all on sequence public.swk_audit_log_id_seq from public, anon, authenticated;
