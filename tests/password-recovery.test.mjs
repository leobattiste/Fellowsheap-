import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { checkPasswordSession, savePassword, authFeedback } = require('../lib/password-recovery.ts');
function fixture({ initializedError=null, session=true, user=true, saveError=null }={}) {
 const calls=[];
 return { calls, auth: {
  initialize:async()=>{calls.push('initialize');return {error:initializedError}},
  getSession:async()=>{calls.push('session');return {data:{session:session?{}:null},error:null}},
  getUser:async()=>{calls.push('user');return {data:{user:user?{}:null},error:user?null:{message:'Auth session missing!'}}},
  updateUser:async()=>{calls.push('save');return {error:saveError}}
 }};
}
test('missing session never attempts a password update',async()=>{const f=fixture({session:false});const r=await savePassword(f.auth,'newPassword');assert.equal(r.saved,false);assert.equal(r.sessionMissing,true);assert.deepEqual(f.calls,['initialize','session'])});
test('failed PKCE exchange cannot change an existing signed-in account',async()=>{const f=fixture({initializedError:{code:'bad_code_verifier',message:'secret internals'}});const r=await savePassword(f.auth,'newPassword');assert.equal(r.saved,false);assert.deepEqual(f.calls,['initialize']);assert.match(r.message,/same browser/);assert.ok(!r.message.includes('secret internals'))});
test('valid initialized and server-verified session can save a password',async()=>{const f=fixture();const r=await savePassword(f.auth,'newPassword');assert.equal(r.saved,true);assert.deepEqual(f.calls,['initialize','session','user','save'])});
test('invalid server user blocks updates even if cached session exists',async()=>{const f=fixture({user:false});assert.equal((await savePassword(f.auth,'newPassword')).saved,false);assert.ok(!f.calls.includes('save'))});
test('session expiration during save returns recovery instructions',async()=>{const f=fixture({saveError:{message:'Auth session missing!',code:'session_not_found'}});const r=await savePassword(f.auth,'newPassword');assert.equal(r.sessionMissing,true);assert.match(r.message,/Request a new link/)});
test('rate limits are distinguished from session errors',()=>{assert.match(authFeedback({status:429,message:'rate limit exceeded'}),/wait a few minutes/);assert.match(authFeedback({message:'Auth session missing!'}),/reset link/)});
test('network failures propagate so UI can release busy state and offer retry',async()=>{const f=fixture();f.auth.getSession=async()=>{throw new Error('offline')};await assert.rejects(checkPasswordSession(f.auth),/offline/);assert.ok(!f.calls.includes('save'))});
