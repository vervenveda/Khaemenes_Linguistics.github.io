import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
export function inventoryConservedSources(subjects=['language-arts','science','social-studies']){
 const discovery=read('data/vocabulary-federation-discovery.v1.json');
 const result=[],seen=new Set();
 for(const g of discovery.groups){
  const [,subject,course]=g.path.split('/');
  if(!subjects.includes(subject))continue;
  const packPath='data/vocabulary-federation/'+course+'.v1.json';
  if(!fs.existsSync(new URL(packPath,root)))throw Error('Missing conservation pack '+packPath);
  const bytes=fs.readFileSync(new URL(packPath,root)),pack=JSON.parse(bytes);
  if(pack.schema!=='khaemenes-curriculum-source-conservation-v1'||pack.repository!==discovery.repository||pack.sourceTree!==discovery.sourceTree||pack.subject!==subject||pack.course!==course||pack.runtimeAuthority!==false||pack.publicationApproved!==false||pack.status!=='source-attributed-unreviewed'||!Array.isArray(pack.files)||pack.files.length!==g.files.length)throw Error('Conservation identity/authority '+course);
  const files=[],heads=new Set();let records=0;
  for(const f of pack.files){
   const expected=g.files.find(x=>x.path===f.path);
   if(!expected||expected.blobSha!==f.blobSha||seen.has(f.path)||!Array.isArray(f.source?.terms)||!f.source.terms.length)throw Error('Source identity '+f.path);
   seen.add(f.path);
   if(f.source.course!==undefined&&f.source.course!==course)throw Error('Source course '+f.path);
   const ids=new Set();
   for(const e of f.source.terms){
    if(typeof e.term!=='string'||!e.term.trim()||typeof e.definition!=='string'||!e.definition.trim())throw Error('Invalid term/definition '+f.path);
    if(e.id!==undefined&&e.id!==null){if(ids.has(e.id))throw Error('Duplicate source ID '+f.path);ids.add(e.id)}
    heads.add(e.term.normalize('NFC').trim().toLowerCase());records++;
   }
   files.push({path:f.path,blobSha:f.blobSha,records:f.source.terms.length});
  }
  result.push({subject,course,records,headwords:heads.size,files,packPath,packSha256:createHash('sha256').update(bytes).digest('hex')});
 }
 return {schema:'khaemenes-conserved-source-inventory-v1',runtimeAuthority:false,publicationApproved:false,sourceTree:discovery.sourceTree,courses:result,totals:{files:seen.size,records:result.reduce((n,c)=>n+c.records,0),courseHeadwords:result.reduce((n,c)=>n+c.headwords,0)},limitations:['Source JSON objects preserved, not byte-identical source files.','Blob IDs checked against discovery snapshot; no live upstream verification in CI.','Not linguistic approval or registry ingestion.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const subjects=process.argv.slice(2);if(!subjects.length||subjects.some(x=>!['language-arts','science','social-studies'].includes(x)))throw Error('Specify subject groups');
 console.log(JSON.stringify(inventoryConservedSources(subjects),null,2));
}
