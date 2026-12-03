/* Read-only reconciliation: no publication, translation generation or runtime mutation. */
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {inventoryPublicPairs} from "./inventory-public-translation-pairs.mjs";
const root=new URL("../",import.meta.url);
const courses=["pre-algebra","algebra-1","geometry","algebra-2"];
const languages=["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"];
const drafts=["pilot","language-communication","advanced-i","advanced-ii"];
const norm=s=>s.normalize("NFC").trim().toLowerCase();
const value=s=>s.normalize("NFC").trim();
const key=(s,l)=>JSON.stringify([norm(s),l]);
const sort=(a,b)=>a<b?-1:a>b?1:0;
const blob=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
export function reconcileMathematicsVocabulary(){
 const sources=[],groups=new Map(),canonical=new Map(),academic=new Map();
 const read=(path)=>{
  const bytes=readFileSync(new URL(path,root));sources.push({path,blobSha:blob(bytes)});return JSON.parse(bytes);
 };
 const add=(map,k,row)=>{const a=map.get(k)||[];a.push(row);map.set(k,a)};
 for(const course of courses){
  const m=read("data/curriculum-vocabulary/"+course+"/manifest.v1.json");
  if(m.runtimeAuthority!==false||m.publicationApproved!==false)throw Error("unexpected_curriculum_authority");
  const sourceByUnit=new Map(m.sources.map(s=>[s.unit,s]));
  const seen=new Set();let total=0;
  for(const shard of m.shards){
   const s=read(shard.path);
   if(s.runtimeAuthority!==false||s.entries.length!==shard.headwords)throw Error("invalid_curriculum_shard");
   let n=0;
   for(const e of s.entries){
    if(seen.has(e.headword)||norm(e.headword)!==e.headword)throw Error("invalid_headword");
    seen.add(e.headword);
    for(const r of e.records){
     const p=sourceByUnit.get(r.unit);
     if(!p||norm(r.source)!==e.headword||typeof r.definition!=="string"||!r.definition.trim())throw Error("missing_source_context");
     for(const [l,v] of Object.entries(r.translations))if(!languages.includes(l)||typeof v!=="string"||!v.trim())throw Error("invalid_source_translation");
     add(groups,e.headword,{course,...r,provenance:{repository:m.sourceRepository,tree:m.sourceTree,path:p.path,blobSha:p.blobSha}});
     n++;total++;
    }
   }
   if(n!==shard.records)throw Error("shard_record_count_mismatch");
  }
  if(total!==m.counts.records||seen.size!==m.counts.headwords)throw Error("course_inventory_mismatch");
 }
 const publicInventory=inventoryPublicPairs();
 sources.push(...publicInventory.sources);
 for(const r of publicInventory.pairs)add(canonical,key(r.source,r.to),r);
 const supplement=read("data/reviewed-public-supplement.v1.json");
 // This version is intentionally limited to the inspected empty baseline.
 // Future nonempty published supplements require an explicit reconciliation upgrade.
 if(supplement.runtimeAuthority!==false||supplement.entries.length!==0)throw Error("supplement_requires_reconciliation_upgrade");
 for(const name of drafts){
  const path="data/academic-translation-draft-"+name+".v1.json",p=read(path);
  if(p.runtimeAuthority!==false||p.publicationApproved!==false||p.status!=="unreviewed-editorial-draft")throw Error("unexpected_draft_authority");
  for(const e of p.entries)for(const [l,v] of Object.entries(e.translations))add(academic,key(e.source,l),{source:e.source,to:l,translation:v,context:e.context,path,sourceId:e.sourceId,status:e.status});
 }
 const coverage=languages.map(language=>({language,math:0,canonicalOnly:0,draftOnly:0,gap:0}));
 const counts={headwords:groups.size,records:0,translationOccurrences:0,mathKeys:0,mathVariantKeys:0,definitionVariantHeadwords:0,canonicalOverlap:0,canonicalMatchingValueSets:0,canonicalOnly:0,academicRelevant:0,academicOverlap:0,academicMatchingAny:0,draftOnly:0,gap:0};
 const entries=[];
 for(const [headword,records] of [...groups].sort(([a],[b])=>sort(a,b))){
  counts.records+=records.length;
  counts.translationOccurrences+=records.reduce((n,r)=>n+Object.keys(r.translations).length,0);
  const definitions=[...new Set(records.map(r=>r.definition))].sort(sort);
  if(definitions.length>1)counts.definitionVariantHeadwords++;
  const pairs=[];
  for(const c of coverage){
   const l=c.language,k=key(headword,l),mathRows=records.filter(r=>r.translations[l]).map(r=>({translation:r.translations[l],course:r.course,unit:r.unit,source:r.source,definition:r.definition,id:r.id,sourceIndex:r.sourceIndex??null,provenance:r.provenance}));
   const canonicalRows=canonical.get(k)||[],draftRows=academic.get(k)||[];
   const forms=rows=>[...new Set(rows.map(r=>value(r.translation)))].sort(sort);
   const mv=forms(mathRows),cv=forms(canonicalRows),dv=forms(draftRows);
   if(mv.length>1)counts.mathVariantKeys++;
   if(mv.length&&cv.length){counts.canonicalOverlap++;if(JSON.stringify(mv)===JSON.stringify(cv))counts.canonicalMatchingValueSets++;}
   if(dv.length){counts.academicRelevant++;if(mv.length){counts.academicOverlap++;if(dv.some(v=>mv.includes(v)))counts.academicMatchingAny++;}}
   let bucket;
   if(mv.length){bucket="math";counts.mathKeys++;}
   else if(cv.length){bucket="canonicalOnly";counts.canonicalOnly++;}
   else if(dv.length){bucket="draftOnly";counts.draftOnly++;}
   else {bucket="gap";counts.gap++;}
   c[bucket]++;
   const reviewRequired=definitions.length>1||new Set([...mv,...cv,...dv]).size>1||bucket!=="gap";
   pairs.push({to:l,bucket,reviewRequired,mathForms:mv,canonicalForms:cv,draftForms:dv,mathRows,canonicalRows,draftRows});
  }
  entries.push({headword,definitions,records,pairs});
 }
 return {schema:"khaemenes-mathematics-reconciliation-v1",status:"review-index-only",runtimeAuthority:false,publicationApproved:false,scope:"four mathematics unit banks, four Linguistics public source packs, empty supplement baseline and four academic draft packs; excludes other repositories and lesson-embedded vocabulary",sources,counts,coverage,entries};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const result=reconcileMathematicsVocabulary();
 if(!process.argv.includes("--entries"))delete result.entries;
 console.log(JSON.stringify(result,null,2));
}
