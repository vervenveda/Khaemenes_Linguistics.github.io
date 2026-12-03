import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const m=read("data/curriculum-vocabulary/pre-algebra/manifest.v1.json");
const langs=["es","fr","ar","pt"],norm=s=>s.normalize("NFC").trim().toLowerCase();
test("all fourteen source units and seven shards retain source provenance and original records",()=>{
 assert.equal(m.sources.length,14);assert.equal(m.shards.length,7);
 assert.equal(m.sourceRepository,"vervenveda/Khaemenes_High.github.io");
 assert.match(m.sourceTree,/^[a-f0-9]{40}$/);
 assert.equal(m.runtimeAuthority,false);assert.equal(m.publicationApproved,false);
 const counts=new Map(),heads=new Set();let records=0,pairs=0,variants=0,definitions=0;
 for(const shard of m.shards){
  const s=read(shard.path);assert.equal(s.runtimeAuthority,false);assert.equal(s.status,"source-attributed-unreviewed");assert.equal(s.entries.length,shard.headwords);
  let n=0;
  for(const e of s.entries){
   assert.ok(!heads.has(e.headword));heads.add(e.headword);assert.ok(e.records.length);
   if(new Set(e.records.map(r=>r.definition)).size>1)definitions++;
   for(const l of langs){const v=new Set(e.records.map(r=>r.translations[l].normalize("NFC").trim()));if(v.size>1)variants++;}
   for(const r of e.records){assert.equal(norm(r.source),e.headword);assert.ok(r.id&&r.definition);assert.ok(m.sources.some(s=>s.unit===r.unit));assert.deepEqual(Object.keys(r.translations),langs);
    for(const l of langs){assert.ok(typeof r.translations[l]==="string"&&r.translations[l].trim());pairs++;}
    counts.set(r.unit,(counts.get(r.unit)||0)+1);records++;n++;
   }
  }
  assert.equal(n,shard.records);
 }
 for(const s of m.sources){assert.match(s.blobSha,/^[a-f0-9]{40}$/);assert.equal(s.records,counts.get(s.unit));assert.equal(s.path,"courses/mathematics/pre-algebra/units/unit-"+s.unit+"/vocabulary.json");}
 assert.deepEqual(m.counts,{records,headwords:heads.size,translationOccurrences:pairs,distinctPairKeys:heads.size*langs.length,variantPairKeys:variants,definitionVariantHeadwords:definitions});
 assert.equal(records,803);assert.equal(heads.size,626);assert.equal(pairs,3212);assert.equal(variants,33);assert.equal(definitions,88);
});
