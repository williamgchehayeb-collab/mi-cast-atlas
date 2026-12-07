// Explicit target only. Never creates a repository or changes its visibility.
import {execFileSync} from 'node:child_process';
const args=process.argv.slice(2),at=args.indexOf('--repo'),repo=args[at+1],enable=args.includes('--enable');
if(at<0||!repo||!/^[-a-zA-Z0-9]+\/[a-zA-Z0-9._-]+$/.test(repo)||args.some((a,i)=>!['--repo','--enable'].includes(a)&&i!==at+1))throw Error('Use --repo OWNER/REPOSITORY; add --enable only to enable reporting on an existing public repository.');
const gh=process.env.GH_PATH||'gh';
const call=(method,endpoint)=>execFileSync(gh,['api','--method',method,endpoint],{encoding:'utf8',windowsHide:true});
const metadata=JSON.parse(call('GET','repos/'+repo));
if(metadata.private){console.log(JSON.stringify({repository:metadata.full_name,private:true,eligible:false,enabled:false,changed:false,reason:'GitHub private vulnerability reporting requires a public repository. Visibility was not changed.'}));process.exitCode=2;}
else{
  if(enable&&!metadata.permissions?.admin)throw Error('Administrator access is required; no change was made.');
  const endpoint='repos/'+repo+'/private-vulnerability-reporting';
  let state=JSON.parse(call('GET',endpoint)),changed=false;
  if(enable&&!state.enabled){call('PUT',endpoint);state=JSON.parse(call('GET',endpoint));changed=true;if(!state.enabled)throw Error('GitHub did not verify reporting as enabled.');}
  console.log(JSON.stringify({repository:metadata.full_name,private:false,eligible:true,enabled:state.enabled,changed}));
}
