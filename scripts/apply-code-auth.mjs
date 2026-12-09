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
const current=await call('GET');
for(const [key,value] of Object.entries(payload))if(current[key]!==value)throw Error(`Read-back verification failed for ${key}. Do not deploy the code-only UI yet.`);
console.log('Supabase code templates, six-digit OTPs, expiry and security notifications configured and verified. Existing SMTP configuration was preserved.');
