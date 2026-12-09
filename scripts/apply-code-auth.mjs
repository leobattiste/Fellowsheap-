import { readFile, writeFile } from 'node:fs/promises';
const token=process.env.SUPABASE_ACCESS_TOKEN;
if(!token) throw new Error('Set SUPABASE_ACCESS_TOKEN in your trusted shell or secret store. Do not paste it into chat.');
const project='rizfgfptsdeihozgwgee';
const endpoint=`https://api.supabase.com/v1/projects/${project}/config/auth`;
const payload=JSON.parse(await readFile(new URL('../supabase/auth-email-config.json',import.meta.url),'utf8'));
const headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
async function call(method,body){const response=await fetch(endpoint,{method,headers,body:body?JSON.stringify(body):undefined});if(!response.ok)throw Error(`Supabase Auth configuration ${method} failed (${response.status}). No credentials or configuration values were logged.`);return response.json()}
const previous=await call('GET');
const backup=Object.fromEntries(Object.keys(payload).filter(k=>Object.hasOwn(previous,k)).map(k=>[k,previous[k]]));
await writeFile(new URL('../supabase/auth-email-backup.local.json',import.meta.url),JSON.stringify(backup,null,2),{mode:0o600});
await call('PATCH',payload);
let differences=[];
for(let attempt=0;attempt<6;attempt++) {
  const current=await call('GET');
  differences=Object.entries(payload).filter(([key,value])=>current[key]!==value).map(([key,value])=>({key,expectedType:typeof value,actualType:typeof current[key],...(['mailer_otp_exp','mailer_otp_length'].includes(key)?{expected:value,actual:current[key]}:{})}));
  if(!differences.length)break;
  if(attempt<5)await new Promise(resolve=>setTimeout(resolve,2000));
}
if(differences.length) {
  console.error('Auth configuration did not match after read-back:',JSON.stringify(differences));
  throw Error('Supabase read-back verification failed. Do not deploy the code-only UI yet.');
}
console.log('Supabase code templates, six-digit OTPs, expiry and security notifications configured and verified. Existing SMTP configuration was preserved.');
