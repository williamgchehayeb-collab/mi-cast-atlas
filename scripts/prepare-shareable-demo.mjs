// Optional local media preparation; no provider call. The voiced original is never changed.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),file=path.join(root,'data/briefing-evidence.json');
const e=JSON.parse(await fs.readFile(file,'utf8')),original=path.join(root,'assets/qa-export.mp4'),target=path.join(root,'assets/qa-export-silent.mp4');
const digest=b=>createHash('sha256').update(b).digest('hex'),source=await fs.readFile(original),sourceHash=digest(source);
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg',ffprobe=process.env.FFPROBE_PATH||'ffprobe';
const run=(exe,args)=>execFileSync(exe,args,{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
const packetHash=p=>run(ffmpeg,['-v','error','-i',p,'-map','0:v:0','-c:v','copy','-an','-f','hash','-hash','sha256','-']).trim().replace(/^SHA256=/,'');
const expected=e.retainedDemo||e.demo;assert.equal(sourceHash,expected.sha256,'Unexpected original fixture');
run(ffmpeg,['-v','error','-y','-i',original,'-map','0:v:0','-c:v','copy','-an','-map_metadata','-1','-movflags','+faststart',target]);
const probe=JSON.parse(run(ffprobe,['-v','error','-show_entries','stream=codec_type,codec_name,width,height','-show_entries','format=duration','-of','json',target]));
assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_type,'video');assert.equal(probe.streams[0].codec_name,'h264');
const sourceVideoHash=packetHash(original),silentVideoHash=packetHash(target);assert.equal(silentVideoHash,sourceVideoHash,'Video stream changed');
assert.equal(digest(await fs.readFile(original)),sourceHash,'Original fixture changed');
const silent=await fs.readFile(target);
e.retainedDemo={sha256:sourceHash,bytes:source.length,format:expected.format,durationSeconds:expected.durationSeconds,label:'Original voiced synthetic QA export retained locally'};
e.demo={path:'assets/qa-export-silent.mp4',poster:'assets/qa-export-poster.jpg',sha256:digest(silent),bytes:silent.length,format:'16:9',durationSeconds:Number(probe.format.duration),hasAudio:false,label:'Silent shareable QA preview',scope:'Silent derivative of the retained synthetic QA export. Video packets are unchanged; the Windows Zira audio track is excluded because public redistribution permission was not established. The full voiced original is preserved locally. Historical audio metrics below refer to that original, not this silent preview.',derivation:{operation:'Video stream copied; audio and source container metadata omitted',sourceSha256:sourceHash,videoPacketSha256:silentVideoHash,sourceVideoPacketSha256:sourceVideoHash,originalUnchanged:true}};
await fs.writeFile(file,JSON.stringify(e,null,2)+'\n');
const bundlePath=path.join(root,'data/review-bundle.json');
try{
  const bundle=JSON.parse(await fs.readFile(bundlePath,'utf8'));
  bundle.rights='Evaluation-only authored UI, synthetic visuals and source evidence. The shareable video has no audio; the voiced QA original is excluded from the site and repository file sets.';
  bundle.rightsReview={checkedDate:'2026-12-07',disposition:'Unverified voice redistribution avoided by exclusion, not asserted as legally cleared.',publicVideo:{path:e.demo.path,hasAudio:false,videoPacketsUnchanged:true,originalUnchanged:true},excluded:['assets/qa-export.mp4'],otherAssets:'Authored atlas/UI screenshots, fictional QA text/shapes and selected project source excerpts. No customer recordings, stock footage, model weights, font software or speech engine are bundled.',references:['https://learn.microsoft.com/en-us/uwp/api/windows.media.speechsynthesis.speechsynthesizer','https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository']};
  await fs.writeFile(bundlePath,JSON.stringify(bundle,null,2)+'\n');
}catch(error){if(error.code!=='ENOENT')throw error;}
console.log(JSON.stringify({ok:true,audioStreams:0,videoUnchanged:true,originalUnchanged:true,bytes:silent.length,sha256:e.demo.sha256}));
