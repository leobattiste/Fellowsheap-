import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { readEmailLink, confirmEmailLink } = require('../lib/email-confirmation.ts');
const token = 'a'.repeat(56);
const query = (type='email', extra='') => `?token_hash=${token}&type=${type}${extra}`;
function fixture({error=null, session=true, user=true, student=false}={}) {
  const calls=[];
  return { calls, auth: {verifyOtp:async(params)=>{calls.push(params);return {error,data:{session:session?{}:null,user:user?{user_metadata:{student}}:null}}}} };
}

test('reading a link does not consume it; only explicit confirmation verifies',async()=>{
  const f=fixture(); const link=readEmailLink(query('recovery'));
  assert.deepEqual(f.calls,[]);
  const result=await confirmEmailLink(f.auth,link);
  assert.equal(result.destination,'/reset-password');
  assert.deepEqual(f.calls,[{token_hash:token,type:'recovery'}]);
});
test('malformed, duplicate, unknown and external redirect parameters never call auth',async()=>{
  for(const search of ['', '?type=email', query('sms'), query('email','&type=recovery'), query('email','&next=https://evil.example'),query('email','&redirect_to=//evil.example'),query('email','&token_hash=another'), '?token_hash=short&type=email']){
    const f=fixture(); const link=readEmailLink(search);
    assert.equal(link,null); assert.equal((await confirmEmailLink(f.auth,link)).destination,null); assert.deepEqual(f.calls,[]);
  }
});
test('expired/used links never navigate even if the browser has another session',async()=>{
  const f=fixture({error:{status:403,message:`Token ${token} expired`}});
  const result=await confirmEmailLink(f.auth,readEmailLink(query('recovery')));
  assert.equal(result.destination,null);assert.match(result.message,/new link/);assert.ok(!result.message.includes(token));
});
test('a successful response must contain both session and user before navigating',async()=>{
  for(const options of [{session:false},{user:false}]){
    const result=await confirmEmailLink(fixture(options).auth,readEmailLink(query()));
    assert.equal(result.destination,null);
  }
});
test('signup preserves student onboarding preference; sign-in has a fixed explore destination',async()=>{
  assert.equal((await confirmEmailLink(fixture({student:true}).auth,readEmailLink(query('email','&next=account')))).destination,'/profile/account?setup=1&student=1');
  assert.equal((await confirmEmailLink(fixture().auth,readEmailLink(query('email','&next=account')))).destination,'/profile/account?setup=1');
  assert.equal((await confirmEmailLink(fixture().auth,readEmailLink(query()))).destination,'/explore');
  assert.equal((await confirmEmailLink(fixture().auth,readEmailLink(query('invite')))).destination,'/reset-password');
});
test('email changes handle confirmation from both inboxes',async()=>{
  const link=readEmailLink(query('email_change'));
  assert.match((await confirmEmailLink(fixture({session:false}).auth,link)).message,/other email inbox/);
  assert.equal((await confirmEmailLink(fixture().auth,link)).destination,'/profile/account');
});
test('rate limits and network failure remain actionable without leaking token details',async()=>{
  assert.match((await confirmEmailLink(fixture({error:{status:429}}).auth,readEmailLink(query()))).message,/wait a few minutes/);
  await assert.rejects(confirmEmailLink({verifyOtp:async()=>{throw Error('offline')}},readEmailLink(query())),/offline/);
});
test('every template opens Fellowsheap with a supported token-hash verification type',()=>{
  for(const name of ['confirmation','recovery','magic_link','invite','email_change']){
    const html=readFileSync(new URL(`../supabase/templates/${name}.html`,import.meta.url),'utf8');
    assert.ok(!html.includes('.ConfirmationURL'));
    const href=html.match(/href="([^"]+)"/)[1].replaceAll('&amp;','&').replace('{{ .SiteURL }}','https://www.fellowsheap.com').replace('{{ .TokenHash }}',token);
    const url=new URL(href);assert.equal(url.origin,'https://www.fellowsheap.com');assert.equal(url.pathname,'/auth/confirm');assert.ok(readEmailLink(url.search));
  }
});
