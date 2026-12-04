import fs from 'node:fs';
import {inventoryConservedSources} from './conserved-vocabulary-inventory.mjs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const digest=x=>createHash('sha256').update(x).digest('hex');
const read=p=>{const bytes=fs.readFileSync(new URL(p,root));return {data:JSON.parse(bytes),sha256:digest(bytes)}};
const languages=new Set(['es','fr','ar','zh','de','ru','pt','hi','ja','ko','it','bn']);
// Retain editorial notes and exact source definitions separately; never infer missing text.
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
export function resolveEditorialContext(entry,math){
 if(!math){
  if(!nonempty(entry.context))throw Error('Missing academic source context');
  return {context:entry.context,contextOrigin:'academic-source-context',contextReferences:entry.relatedSourceRecords??[]};
 }
 if(!Array.isArray(entry.contexts)||!entry.contexts.length)throw Error('Missing mathematics source references');
 for(const ref of entry.contexts){
  if(!ref||typeof ref.path!=='string'||!/^data\/curriculum-vocabulary\/[a-z0-9-]+\/headwords-\d+\.v1\.json$/.test(ref.path)||!/^[a-f0-9]{40}$/.test(ref.blobSha)||!nonempty(ref.unit)||!nonempty(ref.source)||!nonempty(ref.definition))throw Error('Invalid mathematics source context');
 }
 const definitions=[...new Set(entry.contexts.map(ref=>ref.definition))];
 if(nonempty(entry.reviewNote))return {context:entry.reviewNote,contextOrigin:'editorial-review-note',sourceDefinitions:definitions,contextReferences:entry.contexts};
 if(definitions.length!==1)throw Error('Ambiguous mathematics context without review note');
 return {context:definitions[0],contextOrigin:'source-definition',sourceDefinitions:definitions,contextReferences:entry.contexts};
}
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
   let resolved;
   try{resolved=resolveEditorialContext(e,math)}catch(error){throw Error(path+' entry '+i+': '+error.message)}
   add({term:math?e.headword:e.source,...resolved,subject:math?'mathematics':'academic-language',kind:'editorial-translation-proposal',translations:e.translations,scope:e.scope??null,senseRestriction:e.senseRestriction??null,provenance:{repository,path,sha256,locator:[i],originalSources:[...(j.sources??(j.source?[j.source]:[])),...(j.relatedSource?[j.relatedSource]:[])],sourceId:e.sourceId??null,sourcePath:e.sourcePath??null,sourceTree:j.sourceTree??null}});
  }
 }
 // Only ingest source packs after the shared discovery/provenance validator passes.
 const inventory=inventoryConservedSources();
 for(const course of inventory.courses){
  const {data:pack,sha256}=read(course.packPath);
  if(sha256!==course.packSha256)throw Error('Conservation pack changed after validation');
  for(const f of pack.files)for(const [i,e] of f.source.terms.entries()){
   add({term:e.term,context:e.definition,contextOrigin:'source-definition',subject:course.subject,course:course.course,kind:'conserved-curriculum-record',translations:e.translations??{},instructionalContext:e.context??null,sourceRecord:e,sourceTitle:f.source.title??null,sourceStatus:f.source.status??null,provenance:{repository,path:course.packPath,sha256,locator:[f.path,i],originalRepository:pack.repository,originalPath:f.path,originalBlobSha:f.blobSha,sourceTree:pack.sourceTree,unit:f.source.unit??null,sourceId:e.id??null}});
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
  return {headword,candidateIds:v.map(r=>r.id),contextVariants:new Set(v.map(r=>r.context)).size,subjects:[...new Set(v.map(r=>r.subject))].sort(),courses:[...new Set(v.map(r=>r.course).filter(Boolean))].sort(),translationVariantLanguages:[...byLanguage].filter(([,s])=>s.size>1).map(([k])=>k).sort(),disposition:'review-context-before-merging'};
 });
 return {schema:'khaemenes-linguistic-candidate-registry-v1',runtimeAuthority:false,publicationApproved:false,counts:{candidates:rows.length,conserved:rows.filter(r=>r.kind==='conserved-curriculum-record').length,editorial:rows.filter(r=>r.kind==='editorial-translation-proposal').length,translationOccurrences:rows.reduce((n,r)=>n+Object.keys(r.translations).length,0),repeatedHeadwordGroups:reviewGroups.length,crossSubjectGroups:reviewGroups.filter(g=>g.subjects.length>1).length,contextVariantGroups:reviewGroups.filter(g=>g.contextVariants>1).length,conservedFederationRecords:rows.filter(r=>r.provenance.path.startsWith('data/vocabulary-federation/')).length,withoutTranslation:rows.filter(r=>!Object.keys(r.translations).length).length},rows,reviewGroups,limitations:['Candidate identity locates a snapshot record, not a universal word sense.','Variant flags do not establish errors or equivalence.','No canonical additions or runtime authority.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(buildRegistry(),null,2));
