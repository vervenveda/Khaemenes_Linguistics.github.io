import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const digest=x=>createHash('sha256').update(x).digest('hex');
const read=p=>{const bytes=fs.readFileSync(new URL(p,root));return {data:JSON.parse(bytes),sha256:digest(bytes)}};
const languages=new Set(['es','fr','ar','zh','de','ru','pt','hi','ja','ko','it','bn']);
export function buildRegistry(){
 const rows=[],ids=new Set();
 const add=(row)=>{
  if(typeof row.term!=='string'||!row.term.trim()||typeof row.context!=='string'||!row.context.trim()||!row.provenance.repository||!row.provenance.path)throw Error('Missing candidate context/provenance');
  const translations=row.translations;
  if(!translations||typeof translations!=='object'||Array.isArray(translations))throw Error('Missing translation map');
  for(const [k,v] of Object.entries(translations))if(!languages.has(k)||typeof v!=='string'||!v.trim())throw Error('Invalid candidate pair');
  const identity=JSON.stringify([row.provenance.path,row.provenance.locator]);
  const id='candidate-'+digest(identity);
  if(ids.has(id))throw Error('Duplicate candidate identity');
  ids.add(id);rows.push({id,...row,sourceLanguage:'en',reviewStatus:'unreviewed',runtimeAuthority:false,publicationApproved:false});
 };
 const repository='vervenveda/Khaemenes_Linguistics.github.io';
 for(const course of ['pre-algebra','algebra-1','geometry','algebra-2']){
  const prefix='data/curriculum-vocabulary/'+course+'/';
  const {data:m}=read(prefix+'manifest.v1.json');
  if(m.runtimeAuthority!==false||m.publicationApproved!==false)throw Error('Course authority');
  for(const shard of m.shards){
   if(!shard.path.startsWith(prefix)||!/^headwords-\d+\.v1\.json$/.test(shard.path.slice(prefix.length)))throw Error('Invalid shard path');
   const {data:j,sha256}=read(shard.path);
   if(j.runtimeAuthority!==false||j.status!=='source-attributed-unreviewed')throw Error('Shard authority');
   for(const e of j.entries)for(const [i,r] of e.records.entries()){
    const original=m.sources.find(s=>s.unit===r.unit);
    if(!original)throw Error('Unmapped source unit');
    add({term:r.source,headword:e.headword,context:r.definition,subject:'mathematics',course,kind:'conserved-curriculum-record',translations:r.translations||{},provenance:{repository,path:shard.path,sha256,locator:[e.headword,i],originalRepository:m.sourceRepository,originalPath:original.path,originalBlobSha:original.blobSha,unit:r.unit,sourceId:r.id??null}});
   }
  }
 }
 const paths=[...fs.readdirSync(new URL('data/',root)).filter(p=>/^academic-translation-draft.*\.v1\.json$/.test(p)).map(p=>'data/'+p),...fs.readdirSync(new URL('data/mathematics-translation-drafts/',root)).filter(p=>p.endsWith('.v1.json')).map(p=>'data/mathematics-translation-drafts/'+p)].sort();
 for(const path of paths){
  const {data:j,sha256}=read(path);
  if(j.runtimeAuthority!==false||j.publicationApproved!==false||j.status!=='unreviewed-editorial-draft')throw Error('Draft authority');
  for(const [i,e] of j.entries.entries()){
   const math=path.includes('/mathematics-');
   add({term:math?e.headword:e.source,context:math?e.reviewNote:e.context,subject:math?'mathematics':'academic-language',kind:'editorial-translation-proposal',translations:e.translations,contextReferences:math?e.contexts:undefined,provenance:{repository,path,sha256,locator:[i],originalSources:j.sources??(j.source?[j.source]:[]),sourceId:e.sourceId??null,sourcePath:e.sourcePath??null,sourceTree:j.sourceTree??null}});
  }
 }
 const groups=new Map();
 for(const r of rows){
  const key=r.term.normalize('NFC').trim().toLowerCase();
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(r);
 }
 const reviewGroups=[...groups].filter(([,v])=>v.length>1).map(([headword,v])=>{
  const byLanguage=new Map();
  for(const r of v)for(const [lang,value] of Object.entries(r.translations)){
   if(!byLanguage.has(lang))byLanguage.set(lang,new Set());
   byLanguage.get(lang).add(value.normalize('NFC').trim());
  }
  return {headword,candidateIds:v.map(r=>r.id),contextVariants:new Set(v.map(r=>r.context)).size,translationVariantLanguages:[...byLanguage].filter(([,s])=>s.size>1).map(([k])=>k).sort(),disposition:'review-context-before-merging'};
 });
 return {schema:'khaemenes-linguistic-candidate-registry-v1',runtimeAuthority:false,publicationApproved:false,counts:{candidates:rows.length,conserved:rows.filter(r=>r.kind==='conserved-curriculum-record').length,editorial:rows.filter(r=>r.kind==='editorial-translation-proposal').length,translationOccurrences:rows.reduce((n,r)=>n+Object.keys(r.translations).length,0),repeatedHeadwordGroups:reviewGroups.length},rows,reviewGroups,limitations:['Candidate identity locates a snapshot record, not a universal word sense.','Variant flags do not establish errors or equivalence.','No canonical additions or runtime authority.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(buildRegistry(),null,2));
