do $$
declare t text;
begin
 foreach t in array array['projects','project_tasks','project_team','project_milestones','project_materials','project_measurements','project_documents','services','supplier_documents'] loop
  execute format('drop policy if exists %I on public.%I',t||'_manager_write',t);
  execute format('create policy %I on public.%I for insert to authenticated with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=%I.company_id and p.is_active=true and p.role in (''owner'',''admin'',''manager'')))',t||'_manager_insert',t,t);
  execute format('create policy %I on public.%I for update to authenticated using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=%I.company_id and p.is_active=true and p.role in (''owner'',''admin'',''manager''))) with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=%I.company_id and p.is_active=true and p.role in (''owner'',''admin'',''manager'')))',t||'_manager_update',t,t,t);
  execute format('create policy %I on public.%I for delete to authenticated using (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())::text and p.company_id=%I.company_id and p.is_active=true and p.role in (''owner'',''admin'',''manager'')))',t||'_manager_delete',t,t);
 end loop;
end $$;
