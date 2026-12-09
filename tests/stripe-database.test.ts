import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

let db: PGlite;
const secret = 'local-test-server-secret';
const baseline = `
create role anon; create role authenticated;
create schema auth; create schema private;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $$;
grant usage on schema auth,public to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create table public.profiles(id uuid primary key,display_name text default '',first_name text default '',username text,bio text default '',avatar_url text,college text,student_verified_at timestamptz,created_at timestamptz default now(),allow_requests boolean default true,is_admin boolean default false);
create function public.is_admin(uid uuid) returns boolean language sql stable security definer as $$ select coalesce((select is_admin from public.profiles where id=uid),false); $$;
create function public.blocked_between(a uuid,b uuid) returns boolean language sql stable as $$ select false; $$;
create table public.campaigns(id uuid primary key,student_id uuid not null references public.profiles(id) on delete cascade,title text,category text default 'books',description text default 'A real need for books for this semester.',goal_cents int default 10000,cover_url text,photos text[] default '{}',college text default 'Example College',location text default 'Orlando, FL',status text default 'active',review_note text,created_at timestamptz default now(),closed_at timestamptz);
create table public.campaign_updates(id uuid primary key,campaign_id uuid references public.campaigns(id) on delete cascade,body text,photo_url text,created_at timestamptz);
create table public.follows(follower_id uuid,followee_id uuid);
create table public.donations(id uuid primary key default gen_random_uuid(),campaign_id uuid not null references public.campaigns(id) on delete cascade,donor_id uuid references public.profiles(id) on delete set null,amount_cents int not null check(amount_cents>=100),tip_cents int default 0,anonymous bool not null default false,message text,stripe_session_id text unique,test bool not null default false,created_at timestamptz default now());
alter table public.donations enable row level security;
create policy "donations donor or owner read" on public.donations for select using(true);
grant select on public.donations to authenticated;
create table private.payout_accounts(user_id uuid primary key references public.profiles(id) on delete cascade,stripe_account_id text not null,charges_enabled bool not null default false,updated_at timestamptz default now());
create table private.secrets(name text primary key,value text not null);
insert into private.secrets values('server','${secret}');
grant select on private.secrets to anon,authenticated;
create function private.check_secret(p_secret text) returns void language plpgsql security definer set search_path='' as $$ begin if p_secret is null or p_secret is distinct from (select value from private.secrets where name='server') then raise exception 'not allowed'; end if; end $$;
create function public.test_donate(uuid,int,int,bool,text) returns uuid language sql as $$ select null::uuid; $$;
create function public.record_donation(text,text,uuid,uuid,int,int,bool,text) returns void language sql as $$ select; $$;
create function public.notify(uuid,text,text,uuid,uuid,uuid,int,text) returns void language sql as $$ select; $$;
`;

before(async () => {
  db = new PGlite();
  await db.exec(baseline);
  const migration = await readFile(new URL('../supabase/migrations/20261208205843_stripe_payments_and_payouts.sql', import.meta.url), 'utf8');
  await db.exec(migration);
});
after(async () => { await db.close(); });

async function value<T = unknown>(sql: string, args: unknown[] = []): Promise<T> {
  const result = await db.query<{ value: T }>(sql, args);
  return result.rows[0]?.value;
}
async function fixture(livemode = true) {
  const student = randomUUID(), donor = randomUUID(), campaign = randomUUID(), request = randomUUID();
  const account = `acct_${randomUUID().replaceAll('-', '')}`;
  await db.query("insert into public.profiles(id,display_name,username,student_verified_at) values($1,'Student',$2,now()),($3,'Donor',$4,null)", [student,`student_${student}`,donor,`donor_${donor}`]);
  await db.query("insert into public.campaigns(id,student_id,title) values($1,$2,'Help with study books')", [campaign, student]);
  await db.query('select public.server_set_payout_account($1,$2,$3,true,$4)', [secret,student,account,livemode]);
  return {student,donor,campaign,request,account,livemode};
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function prepare(f: Fixture, opts: { request?: string; amount?: number; tip?: number; donor?: string | null; anonymous?: boolean; livemode?: boolean; message?: string | null } = {}) {
  return value<Record<string, unknown>>('select public.server_prepare_checkout($1,$2,$3,$4,$5,$6,$7,$8,$9) as value', [secret,opts.request??f.request,f.campaign,opts.donor===undefined?f.donor:opts.donor,opts.amount??1000,opts.tip??100,opts.anonymous??false,opts.message??'Good luck',opts.livemode??f.livemode]);
}
async function settle(f: Fixture, event = 'evt_' + randomUUID()) {
  const session = `cs_${f.request}`, pi = `pi_${f.request}`;
  await db.query('select public.server_record_checkout($1,$2,$3,$4,$5)', [secret,f.request,session,pi,event]);
  return {session,pi,event};
}
async function lifecycle(f: Fixture, kind: string, amount: number, status: string, event = 'evt_' + randomUUID()) {
  await db.query('select public.server_payment_lifecycle($1,$2,$3,$4,$5,$6,$7,$8)', [secret,f.account,`pi_${f.request}`,event,kind,`${kind}_${f.request}`,status,amount]);
  return event;
}

// These exercise actual PostgreSQL grants, row locks, constraints, definer
// wrappers and transactions; no production database or Stripe calls are made.
test('server RPC guards work as anon while private data and fake donation RPCs are inaccessible', async () => {
  const f = await fixture();
  await db.exec('set role anon');
  try {
    await assert.rejects(db.query('select public.server_prepare_checkout($1,$2,$3,$4,1000,0,false,null,true)', ['wrong-secret',f.request,f.campaign,f.donor]), /not allowed/);
    await assert.rejects(db.query('select * from private.checkout_intents'), /permission denied/);
    await assert.rejects(db.query('select * from private.secrets'), /permission denied/);
    await assert.rejects(db.query('select public.test_donate($1,1000,0,false,null)', [f.campaign]), /permission denied/);
    const prepared = await prepare(f);
    assert.equal(prepared.stripe_account_id, f.account);
    assert.equal(prepared.status, 'pending');
  } finally { await db.exec('reset role'); }
});

test('checkout idempotency accepts only the original payload, with explicit mode isolation', async () => {
  const f = await fixture();
  const first = await prepare(f), retry = await prepare(f);
  assert.deepEqual(first, retry);
  await assert.rejects(prepare(f, { amount: 2000 }), /already used/);
  await assert.rejects(prepare(f, { livemode: false }), /already used/);
  await assert.rejects(prepare(f, { request: randomUUID(), donor: f.student }), /own campaign/);
  await assert.rejects(db.query('select public.server_get_checkout($1,null,null,null)',[secret]), /Exactly one/);
  await assert.rejects(db.query('select public.server_get_checkout($1,$2,$3,null)',[secret,f.request,'cs_x']), /Exactly one/);
  await assert.rejects(db.query('select public.server_set_payout_account($1,$2,$3,true,true)',[secret,f.student,'acct_replacement']), /immutable/);
  const testAccount='acct_sandbox_'+randomUUID();
  await db.query('select public.server_set_payout_account($1,$2,$3,true,false)',[secret,f.student,testAccount]);
  const sandbox=await prepare(f,{request:randomUUID(),livemode:false});
  assert.equal(sandbox.stripe_account_id,testAccount);
  assert.equal(sandbox.livemode,false);
  const live = await value<Record<string, unknown>>('select public.server_payout_account($1,$2,true) as value',[secret,f.student]);
  assert.equal(live.account,f.account);
});

test('settlement races link safely, deduplicates receipts and preserves immutable Stripe identifiers', async () => {
  const f = await fixture(); await prepare(f);
  const ids = await settle(f);
  await settle(f,ids.event);
  await db.query('select public.server_link_checkout($1,$2,$3,null)',[secret,f.request,ids.session]);
  assert.equal(await value<number>('select count(*)::int as value from public.donations where stripe_session_id=$1',[ids.session]),1);
  assert.equal(await value<number>('select count(*)::int as value from private.payment_events where request_id=$1',[f.request]),1);
  await assert.rejects(db.query('select public.server_link_checkout($1,$2,$3,null)',[secret,f.request,'cs_replaced']),/cannot be replaced/);
  const row = await value<Record<string, unknown>>('select public.server_get_checkout($1,null,$2,null) as value',[secret,ids.session]);
  assert.equal(row.payment_intent_id,ids.pi); assert.equal(row.status,'paid');
});

test('partial/full refunds are cumulative, replay-safe and cannot be resurrected by later settlement', async () => {
  const f = await fixture(); await prepare(f); await settle(f);
  const event=await lifecycle(f,'refund',400,'partially_refunded');
  await lifecycle(f,'refund',400,'partially_refunded',event);
  await lifecycle(f,'refund',200,'partially_refunded');
  let card=await value<{raised_cents:number}>('select public.campaign_card(c) as value from public.campaigns c where id=$1',[f.campaign]);
  assert.equal(card.raised_cents,600);
  await lifecycle(f,'refund',1100,'refunded');
  await settle(f);
  const receipt=await value<{net_amount_cents:number;payment_status:string;refunded_cents:number}>('select to_jsonb(d) as value from public.donations d where stripe_session_id=$1',[`cs_${f.request}`]);
  assert.equal(receipt.net_amount_cents,0); assert.equal(receipt.refunded_cents,1000); assert.equal(receipt.payment_status,'refunded');
  card=await value('select public.campaign_card(c) as value from public.campaigns c where id=$1',[f.campaign]);
  assert.equal(card.raised_cents,0);
});

test('disputes remove net proceeds and a canonical won resolution restores only unrefunded proceeds', async () => {
  const f = await fixture(); await prepare(f); await settle(f);
  await lifecycle(f,'dispute',1100,'under_review');
  assert.equal(await value<number>('select net_amount_cents as value from public.donations where stripe_session_id=$1',[`cs_${f.request}`]),0);
  await lifecycle(f,'refund',200,'partially_refunded');
  await lifecycle(f,'dispute',1100,'won');
  const row=await value<{net_amount_cents:number;payment_status:string}>('select to_jsonb(d) as value from public.donations d where stripe_session_id=$1',[`cs_${f.request}`]);
  assert.equal(row.net_amount_cents,800); assert.equal(row.payment_status,'partially_refunded');
  await lifecycle(f,'failed',0,'failed');
  assert.equal(await value<string>('select status as value from private.checkout_intents where request_id=$1',[f.request]),'partially_refunded');
});

test('anonymous recipient access stays masked and sandbox donations never count as live fundraising', async () => {
  const f = await fixture(); await prepare(f,{anonymous:true}); await settle(f);
  const sandbox=await fixture(false); await prepare(sandbox); await settle(sandbox);
  const testReceipt=await value<boolean>('select test as value from public.donations where stripe_session_id=$1',[`cs_${sandbox.request}`]);
  assert.equal(testReceipt,true);
  const testCard=await value<{raised_cents:number;supporters:number}>('select public.campaign_card(c) as value from public.campaigns c where id=$1',[sandbox.campaign]);
  assert.equal(testCard.raised_cents,0); assert.equal(testCard.supporters,0);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[f.student]);
  await db.exec('set role authenticated');
  try {
    assert.equal(await value<number>('select count(*)::int as value from public.donations where campaign_id=$1',[f.campaign]),0);
    const supporters=await db.query<{value:Record<string,unknown>}>('select public.my_supporters() as value');
    assert.equal(supporters.rows.length,1); assert.equal(supporters.rows[0].value.name,null); assert.equal(supporters.rows[0].value.id,'anonymous');
    const detail=await value<{recent:Record<string,unknown>[]}>('select public.campaign_detail($1) as value',[f.campaign]);
    assert.equal(detail.recent[0].name,null); assert.equal(detail.recent[0].username,null); assert.equal('donor_id' in detail.recent[0],false);
  } finally { await db.exec('reset role'); }
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[f.donor]);
  await db.exec('set role authenticated');
  try { assert.equal(await value<number>('select count(*)::int as value from public.donations where campaign_id=$1',[f.campaign]),1); }
  finally { await db.exec('reset role'); await db.exec("select set_config('request.jwt.claim.sub','',false)"); }
});

test('deleting a student profile does not destroy immutable reconciliation records', async () => {
  const f = await fixture(); await prepare(f); await settle(f);
  await db.query('delete from public.profiles where id=$1',[f.student]);
  assert.equal(await value<number>('select count(*)::int as value from public.donations where stripe_session_id=$1',[`cs_${f.request}`]),0);
  const ledger=await value<Record<string,unknown>>('select public.server_get_checkout($1,$2,null,null) as value',[secret,f.request]);
  assert.equal(ledger.student_id,f.student); assert.equal(ledger.amount_cents,1000);
  await lifecycle(f,'refund',1100,'refunded');
  const reconciled=await value<Record<string,unknown>>('select public.server_get_checkout($1,$2,null,null) as value',[secret,f.request]);
  assert.equal(reconciled.status,'refunded');
  assert.equal(await value<number>('select count(*)::int as value from private.payment_events where request_id=$1',[f.request]),2);
  const owner=await value<{user_id:string}>('select public.server_payout_owner($1,$2,true) as value',[secret,f.account]);
  assert.equal(owner.user_id,f.student);
});

test('cached pending attempts recheck current campaign, student, donor and payout eligibility without blocking late settlement', async () => {
  const f = await fixture(); await prepare(f);
  await db.query("update public.campaigns set status='closed' where id=$1",[f.campaign]);
  await assert.rejects(prepare(f), /not accepting donations/);
  // The donor may have paid before the campaign was closed: persist that
  // financial fact even though resuming a new Checkout is no longer allowed.
  await settle(f);
  assert.equal((await prepare(f)).status,'paid');
  assert.equal(await value<number>('select count(*)::int as value from public.donations where stripe_session_id=$1',[`cs_${f.request}`]),1);

  const revoked = await fixture(); await prepare(revoked);
  await db.query('update public.profiles set student_verified_at=null where id=$1',[revoked.student]);
  await assert.rejects(prepare(revoked), /verification is required/);
  await db.query('update public.profiles set student_verified_at=now() where id=$1',[revoked.student]);
  await db.query('select public.server_update_account_status($1,$2,true,false)',[secret,revoked.account]);
  await assert.rejects(prepare(revoked), /finish payout setup/);
  await db.query('select public.server_update_account_status($1,$2,true,true)',[secret,revoked.account]);
  await db.query('delete from public.profiles where id=$1',[revoked.donor]);
  await assert.rejects(prepare(revoked), /Donor account not found/);
  await settle(revoked);
  assert.equal(await value('select donor_id as value from public.donations where stripe_session_id=$1',[`cs_${revoked.request}`]),null);

  const failed = await fixture(); await prepare(failed);
  await db.query('select public.server_link_checkout($1,$2,$3,$4)',[secret,failed.request,`cs_${failed.request}`,`pi_${failed.request}`]);
  await lifecycle(failed,'failed',0,'failed');
  await db.query("update public.campaigns set status='closed' where id=$1",[failed.campaign]);
  await assert.rejects(prepare(failed), /not accepting donations/);
  await settle(failed);
  assert.equal(await value('select status as value from private.checkout_intents where request_id=$1',[failed.request]),'paid');
});
