import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const m=read("data/curriculum-vocabulary/algebra-1/manifest.v1.json");
const langs=["es","fr","ar","pt"],norm=s=>s.normalize("NFC").trim().toLowerCase();
test("thirteen source pins and every conserved occurrence with no fabricated translations",()=>{
 assert.equal(m.sources.length,13);assert.equal(m.shards.length,2);
 assert.equal(m.runtimeAuthority,false);assert.equal(m.publicationApproved,false);
 assert.equal(m.sourceRepository,"vervenveda/Khaemenes_High.github.io");assert.match(m.sourceTree,/^[a-f0-9]{40}$/);
 const heads=new Set(),occurrences=new Set(),units=new Map(),languageCounts=Object.fromEntries(langs.map(l=>[l,0]));
 let records=0,translationOccurrences=0,distinctPairKeys=0,variantPairKeys=0,definitionVariantHeadwords=0,missingDefinitionOccurrences=0;
 for(const shard of m.shards){
  const s=read(shard.path);assert.equal(s.runtimeAuthority,false);assert.equal(s.status,"source-attributed-unreviewed");assert.equal(s.entries.length,shard.headwords);
  let n=0;
  for(const e of s.entries){
   assert.ok(!heads.has(e.headword));heads.add(e.headword);assert.ok(e.records.length);
   if(new Set(e.records.map(r=>r.definition)).size>1)definitionVariantHeadwords++;
   for(const l of langs){
    const v=new Set(e.records.map(r=>r.translations[l]).filter(Boolean).map(x=>x.normalize("NFC").trim()));
    if(v.size){distinctPairKeys++;languageCounts[l]++;}if(v.size>1)variantPairKeys++;
   }
   for(const r of e.records){
    assert.equal(norm(r.source),e.headword);assert.ok(m.sources.some(s=>s.unit===r.unit));
    assert.ok(Number.isInteger(r.sourceIndex)&&r.sourceIndex>=0);const k=JSON.stringify([r.unit,r.sourceIndex]);assert.ok(!occurrences.has(k));occurrences.add(k);
    if(typeof r.definition!=="string")missingDefinitionOccurrences++;
    for(const [l,v] of Object.entries(r.translations)){assert.ok(langs.includes(l));assert.ok(typeof v==="string"&&v.trim());translationOccurrences++;}
    units.set(r.unit,(units.get(r.unit)||0)+1);records++;n++;
   }
  }
  assert.equal(n,shard.records);
 }
 for(const s of m.sources){assert.match(s.blobSha,/^[a-f0-9]{40}$/);assert.equal(s.records,units.get(s.unit));assert.equal(s.path,"courses/mathematics/algebra-1/units/unit-"+s.unit+"/vocabulary.json");}
 assert.deepEqual(m.counts,{records,headwords:heads.size,translationOccurrences,distinctPairKeys,variantPairKeys,definitionVariantHeadwords,missingDefinitionOccurrences});
 assert.deepEqual(languageCounts,m.languageCounts);
 assert.equal(records,138);assert.equal(heads.size,127);assert.equal(translationOccurrences,364);assert.equal(distinctPairKeys,344);assert.equal(variantPairKeys,0);assert.equal(definitionVariantHeadwords,10);assert.equal(missingDefinitionOccurrences,0);
});
