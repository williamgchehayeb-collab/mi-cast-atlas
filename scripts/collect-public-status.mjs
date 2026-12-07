import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='https://mi-cast-alpha.onrender.com';
const fields={health:['ok','signIn','email','emailProvider','emailVerified','guest','ai','aiModel','clipModel','footageModel','footageReviewModel','aiFallbackModel','voice','speechToText'],voice:['provider'],transcribe:['provider','speakers','voiceVerification','jointWordSpeakers'],version:['version','commit','revision','build','builtAt']};
const results=await Promise.all(Object.entries(fields).map(async([name,keys])=>{
  const url=`${base}/api/${name}`;
  try{
    const response=await fetch(url,{headers:{Accept:'application/json',Origin:base,Referer:base+'/app.html'},signal:AbortSignal.timeout(18000),redirect:'error'});
    if(!response.ok)throw Error();
    const json=await response.json(),data={};
    for(const key of keys)if(['boolean','number'].includes(typeof json[key])||typeof json[key]==='string'&&json[key].length<=160&&!/sk-|AIza|eyJ/.test(json[key]))data[key]=json[key];
    return {name,url,observed:true,data};
  }catch{return {name,url,observed:false,note:'Public endpoint could not be read in this check. Configuration is not inferred.'};}
}));
const data={checkedAt:new Date().toISOString(),scope:'GET public capability endpoints only. No credentials, generation, recordings or private account access.',limits:'A configured provider is not a successful end-to-end test. No balances, private environment values or billing data collected.',results};
await fs.writeFile(path.join(root,'data/public-status.json'),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify(data));
