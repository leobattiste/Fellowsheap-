alter table public.bookings add column settlement text check (settlement in ('completed','refunded'));
alter table public.reports add column session_id uuid references public.bookings on delete set null;
create unique index booking_report_per_party on public.reports(session_id, reporter_id, reason) where session_id is not null;

create function public.report_session(p_booking uuid, p_details text) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  select * into strict b from public.bookings where id=p_booking for update;
  if auth.uid() is null or auth.uid() not in (b.client_id,b.student_id) then raise exception 'Booking unavailable'; end if;
  if length(trim(coalesce(p_details,''))) not between 1 and 2000 then raise exception 'Describe the issue in 1–2000 characters'; end if;
  insert into public.reports(reporter_id,subject_id,session_id,reason,details)
  values(auth.uid(),case when auth.uid()=b.client_id then b.student_id else b.client_id end,b.id,'Booking support',b.id::text || ': ' || trim(p_details));
end $$;

alter function public.my_bookings() rename to my_bookings_base;
create function public.my_bookings() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(item || jsonb_build_object('report_status',(select r.status from public.reports r where r.session_id=(item->>'id')::uuid and r.reporter_id=auth.uid() order by (r.reason='Booking support') desc limit 1)) order by ord),'[]')
 from jsonb_array_elements(public.my_bookings_base()) with ordinality as rows(item,ord)
$$;

create function public.claim_settlement(p_secret text,p_booking uuid,p_target text) returns void
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 perform private.check_secret(p_secret);
 select * into strict b from public.bookings where id=p_booking for update;
 if b.status <> 'paid' or p_target not in ('completed','refunded') or (b.settlement is not null and b.settlement <> p_target) then raise exception 'Booking has another payment operation'; end if;
 if b.settlement=p_target then return; end if;
 if p_target='completed' and now()<b.starts_at+b.hours*interval '1 hour' then raise exception 'Session has not ended'; end if;
 if p_target='completed' and exists(select from public.reports where session_id=b.id and reason<>'Completion overdue' and status in ('open','reviewing')) then raise exception 'Support is reviewing this session'; end if;
 if p_target='refunded' and now()>=b.starts_at then raise exception 'Contact support after the session starts'; end if;
 update public.bookings set settlement=p_target where id=b.id;
end $$;

create function private.check_booking_transition() returns trigger language plpgsql set search_path='' as $$
begin
 if old.status='paid' and new.status='paid' and old.stripe_payment_intent is distinct from new.stripe_payment_intent then raise exception 'Payment requires reconciliation'; end if;
 if new.status=old.status then return new; end if;
 if new.status='paid' and old.status in ('completed','refunded','disputed') and new.stripe_payment_intent=old.stripe_payment_intent then return null; end if;
 if new.status in ('completed','refunded') and (old.status<>'paid' or old.settlement is distinct from new.status) then raise exception 'Settlement has not been claimed'; end if;
 if new.status='paid' and old.status<>'accepted' then raise exception 'Payment requires reconciliation'; end if;
 if new.status='cancelled' and old.starts_at<=now() then raise exception 'Contact support after the session starts'; end if;
 if new.status='accepted' and old.status<>'requested' then raise exception 'Booking cannot be accepted'; end if;
 if new.status in ('accepted','paid') then
   perform pg_advisory_xact_lock(hashtextextended(new.student_id::text,0));
   if exists(select from public.bookings b where b.id<>new.id and b.student_id=new.student_id and b.status in ('accepted','paid','completed')
    and b.starts_at<new.starts_at+new.hours*interval '1 hour' and new.starts_at<b.starts_at+b.hours*interval '1 hour') then raise exception 'Time already booked'; end if;
 end if;
 return new;
end $$;
create trigger booking_transition before update of status on public.bookings for each row execute function private.check_booking_transition();

create function private.validate_session() returns trigger language plpgsql set search_path='' as $$
declare av jsonb; local_start timestamp; local_end timestamp; day_key text;
begin
 select availability into av from public.companions where user_id=new.student_id;
 local_start:=new.starts_at at time zone coalesce(av->>'zone','America/New_York');
 local_end:=(new.starts_at+new.hours*interval '1 hour'-interval '1 microsecond') at time zone coalesce(av->>'zone','America/New_York');
 day_key:=lower(to_char(local_start,'Dy'));
 if new.method<>'in_person' or nullif(trim(new.location),'') is null then raise exception 'Choose a public meeting place'; end if;
 if (jsonb_array_length(coalesce(av->'days','[]'))>0 and not (av->'days' ? day_key)) or local_start::date<>local_end::date
 or local_start::time < coalesce(av->'hours'->day_key->>'from','06:00')::time or local_end::time >=coalesce(av->'hours'->day_key->>'to','24:00')::time then raise exception 'Outside partner availability'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.student_id::text,0));
 if exists(select from public.bookings b where b.student_id=new.student_id and b.status in ('accepted','paid','completed') and b.starts_at<new.starts_at+new.hours*interval '1 hour' and new.starts_at<b.starts_at+b.hours*interval '1 hour') then raise exception 'Time already booked'; end if;
 return new;
end $$;
create trigger validate_session before insert on public.bookings for each row execute function private.validate_session();

create table private.booking_mail(id uuid primary key default gen_random_uuid(), booking uuid references public.bookings on delete cascade, recipient uuid references auth.users on delete cascade, kind text not null, sent_at timestamptz, unique(booking,recipient,kind));
create function private.queue_booking_mail() returns trigger language plpgsql security definer set search_path='' as $$
declare event text:=new.status;
begin
 if tg_op='UPDATE' and new.charge_error is not null and new.charge_error is distinct from old.charge_error then event:='payment failed';
 elsif tg_op='UPDATE' and old.status=new.status then return new; end if;
 insert into private.booking_mail(booking,recipient,kind) values(new.id,new.student_id,event),(new.id,new.client_id,event) on conflict do nothing;
 return new;
end $$;
create trigger queue_booking_mail after insert or update on public.bookings for each row execute function private.queue_booking_mail();

create function public.booking_mail_batch(p_secret text) returns table(id uuid,email text,booking uuid,kind text,starts_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform private.check_secret(p_secret);
 insert into private.booking_mail(booking,recipient,kind)
 select b.id,r.uid,'upcoming session' from public.bookings b cross join lateral (values(b.client_id),(b.student_id)) r(uid)
 where b.status='paid' and b.starts_at between now() and now()+interval '24 hours' on conflict do nothing;
 insert into private.booking_mail(booking,recipient,kind)
 select b.id,b.client_id,'please confirm completion or report an issue' from public.bookings b where b.status='paid' and b.starts_at+b.hours*interval '1 hour'<now() on conflict do nothing;
 insert into public.reports(reporter_id,subject_id,session_id,reason,details)
 select b.student_id,b.client_id,b.id,'Completion overdue','Review outstanding payout for booking '||b.id from public.bookings b
 where b.status='paid' and b.starts_at+b.hours*interval '1 hour'<now()-interval '72 hours' on conflict do nothing;
 return query select m.id,u.email::text,b.id,m.kind,b.starts_at from private.booking_mail m join auth.users u on u.id=m.recipient join public.bookings b on b.id=m.booking where m.sent_at is null order by b.created_at,m.id limit 100;
end $$;
create function public.booking_mail_sent(p_secret text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin perform private.check_secret(p_secret); update private.booking_mail set sent_at=now() where id=p_id; end $$;

alter policy "file reports" on public.reports with check (reporter_id=auth.uid() and session_id is null);
alter table public.bookings add column settlement_started_at timestamptz;
create function private.date_settlement() returns trigger language plpgsql as $$
begin new.settlement_started_at:=now(); return new; end $$;
create trigger date_settlement before update of settlement on public.bookings for each row when (old.settlement is null and new.settlement is not null) execute function private.date_settlement();

create function public.pending_settlements(p_secret text) returns table(booking uuid,target text,started timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform private.check_secret(p_secret);
 return query select b.id,b.settlement,b.settlement_started_at from public.bookings b where b.status='paid' and b.settlement is not null and b.settlement_started_at<now()-interval '1 minute' order by b.settlement_started_at limit 100;
end $$;

-- A reviewer records the decision under their own authenticated session. The
-- settlement worker executes that decision, with the same Stripe retry key.
create function public.resolve_booking_case(p_report uuid, p_target text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.reports; b public.bookings;
begin
 if auth.uid() is null or not public.is_admin(auth.uid()) then raise exception 'Review access required'; end if;
 select * into strict r from public.reports where id=p_report and session_id is not null for update;
 select * into strict b from public.bookings where id=r.session_id for update;
 if p_target not in ('completed','refunded') or b.status<>'paid' or b.settlement is not null then raise exception 'Booking unavailable for settlement'; end if;
 if p_target='completed' and now()<b.starts_at+b.hours*interval '1 hour' then raise exception 'Session has not ended'; end if;
 update public.bookings set settlement=p_target where id=b.id;
 update public.reports set status='actioned' where session_id=b.id and status in ('open','reviewing');
end $$;

create function public.unavailable_slots(p_partner uuid,p_date date)
returns table(starts_at timestamptz,ends_at timestamptz)
language sql stable security definer set search_path='' as $$
 select b.starts_at,b.starts_at+b.hours*interval '1 hour'
 from public.bookings b join public.companions c on c.user_id=b.student_id
 where c.status='active' and c.user_id=p_partner and b.status in ('accepted','paid','completed')
 and b.starts_at < ((p_date+1)::timestamp at time zone coalesce(c.availability->>'zone','America/New_York'))
 and b.starts_at+b.hours*interval '1 hour' > (p_date::timestamp at time zone coalesce(c.availability->>'zone','America/New_York'))
$$;

-- Keep weekly sessions at the original local time across daylight-saving changes.
alter table public.booking_series add column meeting_zone text;
update public.booking_series s set meeting_zone=coalesce(c.availability->>'zone','America/New_York') from public.companions c where c.user_id=s.student_id;
create function private.set_series_zone() returns trigger language plpgsql security definer set search_path='' as $$
begin select coalesce(c.availability->>'zone','America/New_York') into new.meeting_zone from public.companions c where c.user_id=new.student_id; return new; end $$;
create trigger set_series_zone before insert on public.booking_series for each row execute function private.set_series_zone();
create or replace function public.server_series_due(p_secret text) returns jsonb language plpgsql security definer set search_path to 'public', 'private' as $$
declare s record; nxt timestamptz;
begin
  perform private.check_secret(p_secret);
  for s in select * from public.booking_series where status = 'active' loop
    select ((max(starts_at) at time zone coalesce(s.meeting_zone,'America/New_York')) + interval '7 days') at time zone coalesce(s.meeting_zone,'America/New_York') into nxt from public.bookings where series_id = s.id;
    while nxt is not null and nxt < now() + interval '7 days' loop
      if nxt > now() then
        begin
        insert into public.bookings (client_id, student_id, series_id, activity, method, starts_at, hours, rate_cents, amount_cents, location, note, status)
        values (s.client_id, s.student_id, s.id, s.activity, s.method, nxt, s.hours, s.rate_cents, greatest(round(s.rate_cents * s.hours), 500), s.location, s.note, 'accepted')
        on conflict (series_id, starts_at) do nothing;
        exception when sqlstate 'P0001' then
          if sqlerrm not in ('Time already booked','Outside partner availability') then raise; end if;
        end;
      end if;
      nxt := ((nxt at time zone coalesce(s.meeting_zone,'America/New_York')) + interval '7 days') at time zone coalesce(s.meeting_zone,'America/New_York');
    end loop;
  end loop;
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'amount_cents', b.amount_cents, 'title', b.activity, 'customer', sp.customer, 'payment_method', sp.payment_method))
    from public.bookings b join public.booking_series s on s.id = b.series_id and s.status = 'active' join private.series_payment sp on sp.series_id = b.series_id
    where b.status = 'accepted' and b.charge_attempted_at is null and b.starts_at between now() and now() + interval '2 days'), '[]'::jsonb);
end $$;
