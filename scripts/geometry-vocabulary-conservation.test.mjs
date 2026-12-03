import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const m=read("data/curriculum-vocabulary/geometry/manifest.v1.json");
const norm=s=>s.normalize("NFC").trim().toLowerCase();
test("thirteen Geometry units, exact occurrence identities and English-only source status",()=>{
 assert.equal(m.course,"Geometry");assert.equal(m.sources.length,13);assert.equal(m.shards.length,2);
 assert.equal(m.sourceRepository,"vervenveda/Khaemenes_High.github.io");assert.match(m.sourceTree,/^[a-f0-9]{40}$/);
 assert.deepEqual(m.sourceLanguages,["en"]);assert.equal(m.runtimeAuthority,false);assert.equal(m.publicationApproved,false);assert.equal(m.status,"source-attributed-unreviewed");
 const heads=new Set(),seen=new Set(),units=new Map();let records=0,definitionVariantHeadwords=0;
 for(const shard of m.shards){
  const s=read(shard.path);assert.equal(s.schema,"khaemenes-curriculum-vocabulary-shard");assert.equal(s.runtimeAuthority,false);assert.equal(s.status,m.status);assert.equal(s.entries.length,shard.headwords);
  let n=0;
  for(const e of s.entries){
   assert.ok(!heads.has(e.headword));heads.add(e.headword);assert.ok(e.records.length);
   if(new Set(e.records.map(r=>r.definition)).size>1)definitionVariantHeadwords++;
   for(const r of e.records){assert.equal(norm(r.source),e.headword);assert.ok(typeof r.definition==="string"&&r.definition.trim());assert.equal(r.id,null);
    assert.deepEqual(r.translations,{});assert.ok(m.sources.some(s=>s.unit===r.unit));assert.ok(Number.isInteger(r.sourceIndex)&&r.sourceIndex>=0);
    const k=JSON.stringify([r.unit,r.sourceIndex]);assert.ok(!seen.has(k));seen.add(k);units.set(r.unit,(units.get(r.unit)||0)+1);records++;n++;}
  }
  assert.equal(n,shard.records);
 }
 for(const [i,s] of m.sources.entries()){assert.equal(s.unit,String(i+1).padStart(2,"0"));assert.match(s.blobSha,/^[a-f0-9]{40}$/);assert.equal(s.records,units.get(s.unit));assert.equal(s.path,"courses/mathematics/geometry/units/unit-"+s.unit+"/vocabulary.json");for(let j=0;j<s.records;j++)assert.ok(seen.has(JSON.stringify([s.unit,j])));}
 assert.deepEqual(m.counts,{records,headwords:heads.size,translationOccurrences:0,distinctPairKeys:0,variantPairKeys:0,definitionVariantHeadwords,missingDefinitionOccurrences:0});
 assert.equal(records,121);assert.equal(heads.size,115);assert.equal(definitionVariantHeadwords,5);
});
