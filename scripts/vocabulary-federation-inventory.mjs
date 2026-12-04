import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
const discovery=read('data/vocabulary-federation-discovery.v1.json');
const fail=m=>{throw Error('VOCABULARY_FEDERATION=FAIL '+m)};
if(discovery.schema!=='khaemenes-public-vocabulary-discovery-v1'||discovery.runtimeAuthority!==false||discovery.publicationApproved!==false||discovery.status!=='discovered-not-content-reviewed'||!/^[a-f0-9]{40}$/.test(discovery.sourceTree))fail('discovery authority');
const files=new Set();
for(const g of discovery.groups)for(const f of g.files){
 if(!/^courses\/[a-z0-9-]+\/[a-z0-9-]+\/(?:[a-z0-9-]+\/)*vocabulary\.json$/.test(f.path)||!f.path.startsWith(g.path+'/')||files.has(f.path)||!/^[a-f0-9]{40}$/.test(f.blobSha))fail('source path');
 files.add(f.path);
}
const courses=[];
for(const course of ['pre-algebra','algebra-1','geometry','algebra-2']){
 const prefix='data/curriculum-vocabulary/'+course+'/';
 const m=read(prefix+'manifest.v1.json');
 if(m.runtimeAuthority!==false||m.publicationApproved!==false||m.status!=='source-attributed-unreviewed')fail('course authority');
 let records=0,headwords=0,pairs=0;const shards=[],heads=new Set();
 for(const s of m.shards){
  if(!s.path.startsWith(prefix)||!/^headwords-\d+\.v1\.json$/.test(s.path.slice(prefix.length)))fail('shard path');
  const bytes=fs.readFileSync(new URL(s.path,root)),j=JSON.parse(bytes);
  if(j.runtimeAuthority!==false||!Array.isArray(j.entries))fail('shard authority');
  let count=0;
  for(const e of j.entries){
   if(typeof e.headword!=='string'||!e.headword.trim()||heads.has(e.headword)||!Array.isArray(e.records))fail('headword');
   heads.add(e.headword);
   for(const r of e.records){if(typeof r.source!=='string'||!r.source.trim())fail('source record');count++;pairs+=Object.keys(r.translations||{}).length}
  }
  if(count!==s.records||j.entries.length!==s.headwords)fail('shard count');
  records+=count;headwords+=j.entries.length;shards.push({path:s.path,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 if(records!==m.counts.records||headwords!==m.counts.headwords||pairs!==m.counts.translationOccurrences)fail('course count '+course);
 courses.push({course,records,headwords,translationOccurrences:pairs,sourceTree:m.sourceTree,shards});
}
console.log(JSON.stringify({schema:'khaemenes-vocabulary-federation-inventory-v1',runtimeAuthority:false,publicationApproved:false,discovery:{repository:discovery.repository,sourceTree:discovery.sourceTree,paths:files.size,groups:discovery.groups.map(g=>({path:g.path,paths:g.files.length})),pendingDomains:discovery.pendingDomains},conservedCourses:courses,totals:{records:courses.reduce((n,c)=>n+c.records,0),courseHeadwordOccurrences:courses.reduce((n,c)=>n+c.headwords,0),translationOccurrences:courses.reduce((n,c)=>n+c.translationOccurrences,0)},limitations:['Discovered paths are not content-reviewed or approved.','Course snapshots are not verified current against upstream.','Counts overlap and are not canonical dictionary additions.']},null,2));
