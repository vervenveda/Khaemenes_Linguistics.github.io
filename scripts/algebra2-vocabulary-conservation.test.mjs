import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const m=read("data/curriculum-vocabulary/algebra-2/manifest.v1.json");
const langs=["es","fr","ar","pt"],norm=s=>s.normalize("NFC").trim().toLowerCase();
test("Algebra II conservation retains all thirteen source units and multilingual occurrences",()=>{
 assert.equal(m.course,"Algebra II");assert.equal(m.sources.length,13);assert.equal(m.shards.length,3);
 assert.equal(m.sourceRepository,"vervenveda/Khaemenes_High.github.io");assert.match(m.sourceTree,/^[a-f0-9]{40}$/);
 assert.equal(m.status,"source-attributed-unreviewed");assert.equal(m.runtimeAuthority,false);assert.equal(m.publicationApproved,false);
 assert.deepEqual(m.sourceLanguages,["en",...langs]);
 const heads=new Set(),seen=new Set(),units=new Map(),languageCounts=Object.fromEntries(langs.map(l=>[l,0]));
 let records=0,translationOccurrences=0,distinctPairKeys=0,variantPairKeys=0,definitionVariantHeadwords=0;
 for(const shard of m.shards){
  const s=read(shard.path);assert.equal(s.schema,"khaemenes-curriculum-vocabulary-shard");assert.equal(s.status,m.status);assert.equal(s.runtimeAuthority,false);assert.equal(s.entries.length,shard.headwords);
  let n=0;
  for(const e of s.entries){
   assert.ok(!heads.has(e.headword));heads.add(e.headword);assert.ok(e.records.length);
   if(new Set(e.records.map(r=>r.definition)).size>1)definitionVariantHeadwords++;
   for(const l of langs){const v=new Set(e.records.map(r=>r.translations[l].normalize("NFC").trim()));if(v.size){distinctPairKeys++;languageCounts[l]++;}if(v.size>1)variantPairKeys++;}
   for(const r of e.records){
    assert.equal(norm(r.source),e.headword);assert.ok(typeof r.definition==="string"&&r.definition.trim());assert.equal(r.id,null);
    assert.ok(m.sources.some(s=>s.unit===r.unit));assert.ok(Number.isInteger(r.sourceIndex)&&r.sourceIndex>=0);
    const k=JSON.stringify([r.unit,r.sourceIndex]);assert.ok(!seen.has(k));seen.add(k);
    assert.deepEqual(Object.keys(r.translations),langs);
    for(const l of langs){assert.ok(typeof r.translations[l]==="string"&&r.translations[l].trim());translationOccurrences++;}
    units.set(r.unit,(units.get(r.unit)||0)+1);records++;n++;
   }
  }
  assert.equal(n,shard.records);
 }
 for(const [i,s] of m.sources.entries()){assert.equal(s.unit,String(i+1).padStart(2,"0"));assert.match(s.blobSha,/^[a-f0-9]{40}$/);assert.equal(s.path,"courses/mathematics/algebra-2/units/unit-"+s.unit+"/vocabulary.json");assert.equal(s.records,units.get(s.unit));for(let j=0;j<s.records;j++)assert.ok(seen.has(JSON.stringify([s.unit,j])));}
 assert.deepEqual(m.counts,{records,headwords:heads.size,translationOccurrences,distinctPairKeys,variantPairKeys,definitionVariantHeadwords,missingDefinitionOccurrences:0});
 assert.deepEqual(m.languageCounts,languageCounts);
 assert.equal(records,238);assert.equal(heads.size,236);assert.equal(translationOccurrences,952);assert.equal(distinctPairKeys,944);assert.equal(variantPairKeys,1);assert.equal(definitionVariantHeadwords,2);
});
