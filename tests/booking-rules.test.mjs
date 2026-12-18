import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";

test("booking migration enforces settlement timing, prevents conflicting payments, queues reminders and escalates overdue payouts", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create schema private; create schema auth;
      create table auth.users(id uuid primary key, email text);
      create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
      create function public.is_admin(uuid) returns boolean language sql as $$select false$$;
      create function private.check_secret(text) returns void language plpgsql as $$begin if $1<>'test' then raise exception 'Forbidden'; end if; end$$;
      create table public.companions(user_id uuid, status text, availability jsonb);
      create table public.bookings(id uuid primary key default gen_random_uuid(),student_id uuid,client_id uuid,status text,method text,location text,starts_at timestamptz,hours numeric,charge_error text,stripe_payment_intent text,created_at timestamptz default now());
      create table public.booking_series(id uuid primary key,student_id uuid);
      create table public.reports(id uuid primary key default gen_random_uuid(),subject_id uuid,reporter_id uuid,reason text,details text,status text default 'open');
      create policy "file reports" on reports for insert with check(true);
      create function public.my_bookings() returns jsonb language sql as $$select '[]'::jsonb$$;
    `);
    await db.exec(readFileSync(new URL("../supabase/migrations/20261219000000_booking_reliability.sql",import.meta.url),"utf8"));
    const [client,partner,booking] = [1,2,3].map(i=>"00000000-0000-0000-0000-00000000000"+i);
    await db.query("insert into auth.users values ($1,'a@example.test'),($2,'b@example.test')",[client,partner]);
    await db.query("insert into companions values ($1,'active', '{\"zone\":\"UTC\"}')",[partner]);
    await db.query("insert into bookings(id,student_id,client_id,status,method,location,starts_at,hours) values ($1,$2,$3,'requested','in_person','Park',date_trunc('day',now())+interval '1 day 10 hours',1)",[booking,partner,client]);
    await db.query("update bookings set status='accepted' where id=$1",[booking]);
    await db.query("update bookings set status='paid',stripe_payment_intent='pi_1' where id=$1",[booking]);
    const claim = t=>db.query("select claim_settlement('test',$1,$2)",[booking,t]);
    await assert.rejects(claim("completed"),/has not ended/);
    await db.query("update bookings set starts_at=now()-interval '4 days'");
    await assert.rejects(claim("refunded"),/after the session starts/);
    const batch=await db.query("select * from booking_mail_batch('test')");
    assert.ok(batch.rows.some(r=>r.kind.includes("confirm completion")));
    assert.equal((await db.query("select reason from reports")).rows[0].reason,"Completion overdue");
    await claim("completed");
    await assert.rejects(claim("refunded"),/another payment operation/);
    await db.query("update bookings set status='completed'");
    await db.query("update bookings set status='paid'");
    assert.equal((await db.query("select status from bookings")).rows[0].status,"completed");
  } finally { await db.close(); }
});
