-- NOT YET APPLIED (the apply step timed out waiting for a confirmation). Apply after approval.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('donation','approved','rejected','request','follow','update','booking','review','service_approved','service_rejected'));

create or replace function private.notify_booking() returns trigger language plpgsql security definer set search_path to '' as $$
declare target uuid; actor uuid; title text;
begin
  if tg_op = 'UPDATE' and new.status = old.status then return new; end if;
  select s.title into title from public.services s where s.id = new.service_id;
  if new.status in ('requested', 'paid') then target := new.student_id; actor := new.client_id;
  elsif new.status = 'completed' then target := new.student_id; actor := new.client_id;
  elsif new.status in ('accepted','declined','refunded') then target := new.client_id; actor := new.student_id;
  elsif new.status = 'cancelled' then
    target := case when auth.uid() = new.client_id then new.student_id else new.client_id end;
    actor := case when auth.uid() = new.client_id then new.client_id else new.student_id end;
  else return new; end if;
  insert into public.notifications (user_id, kind, actor_id, amount_cents, body)
  values (target, 'booking', actor, new.amount_cents, new.status || '|' || coalesce(title, '') || '|' || new.id);
  return new;
end $$;
drop trigger if exists service_bookings_notify on public.service_bookings;
create trigger service_bookings_notify after insert or update of status on public.service_bookings for each row execute function private.notify_booking();

create or replace function private.notify_review() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notifications (user_id, kind, actor_id, body) values (new.student_id, 'review', new.author_id, new.rating::text || '|' || new.service_id);
  return new;
end $$;
drop trigger if exists service_reviews_notify on public.service_reviews;
create trigger service_reviews_notify after insert on public.service_reviews for each row execute function private.notify_review();
