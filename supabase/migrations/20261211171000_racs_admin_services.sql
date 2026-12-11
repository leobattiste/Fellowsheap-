-- NOT YET APPLIED. Admin review of services listed under Other.
create or replace function public.admin_review_services()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_admin) then raise exception 'Admins only'; end if;
  return coalesce((select jsonb_agg(public.service_card(s) order by s.updated_at) from public.services s where s.status = 'review'), '[]'::jsonb);
end $$;

create or replace function public.admin_decide_service(p_service uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path to '' as $$
declare s public.services;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_admin) then raise exception 'Admins only'; end if;
  update public.services set status = case when p_approve then 'active' else 'removed' end, updated_at = now() where id = p_service and status = 'review' returning * into s;
  if not found then raise exception 'Service is not in review'; end if;
  insert into public.notifications (user_id, kind, body) values (s.student_id, case when p_approve then 'service_approved' else 'service_rejected' end, s.title || coalesce(': ' || nullif(trim(p_note), ''), ''));
end $$;
revoke all on function public.admin_review_services() from public, anon;
revoke all on function public.admin_decide_service(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review_services() to authenticated;
grant execute on function public.admin_decide_service(uuid, boolean, text) to authenticated;
