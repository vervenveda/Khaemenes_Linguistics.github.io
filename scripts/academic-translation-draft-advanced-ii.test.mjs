import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const names=["pilot","language-communication","advanced-i","advanced-ii"];
const packs=names.map(n=>JSON.parse(read("data/academic-translation-draft-"+n+".v1.json")));
const pack=packs[3],scope={window:{}};
const paths=["assets/khaemenes-lexicon-expansion.js","assets/khaemenes-higher-learning-lexicon.js"];
for(const path of paths)vm.runInNewContext(read(path).toString("utf8"),scope,{timeout:1000});
const records=[...scope.window.KhaemenesLexiconExpansion.entries,...scope.window.KhaemenesHigherLearningLexicon.entries];
const norm=s=>s.normalize("NFC").trim().toLowerCase();
const hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
const languages=["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"];
test("final seven Higher Learning records retain exact definition and source pin",()=>{
 assert.equal(pack.entries.length,7);
 assert.equal(pack.sources.length,1);assert.equal(pack.sources[0].path,paths[1]);assert.equal(pack.sources[0].blobSha,hash(read(paths[1])));
 for(const e of pack.entries){const s=records.find(r=>r.id===e.sourceId);assert.ok(s);assert.equal(e.source,s.term);assert.equal(e.context,s.definition);assert.equal(e.sourcePath,paths[1]);}
});
test("all four packs cover the complete academic inventory, with 516 unique draft pairs",()=>{
 const expected=new Set(records.map(r=>norm(r.term))),seen=new Set(),pairs=new Set();
 assert.equal(records.length,46);assert.equal(expected.size,43);
 for(const p of packs){
  assert.deepEqual(p.languages,languages);assert.equal(p.status,"unreviewed-editorial-draft");assert.equal(p.runtimeAuthority,false);assert.equal(p.publicationApproved,false);
  for(const e of p.entries){
   const source=norm(e.source);assert.ok(!seen.has(source));seen.add(source);assert.ok(expected.has(source));assert.equal(e.status,"unreviewed-editorial-draft");assert.deepEqual(Object.keys(e.translations),languages);
   for(const l of languages){assert.ok(typeof e.translations[l]==="string"&&e.translations[l].trim());const key=JSON.stringify([source,l]);assert.ok(!pairs.has(key));pairs.add(key);}
  }
 }
 assert.equal(seen.size,43);assert.deepEqual([...seen].sort(),[...expected].sort());assert.equal(pairs.size,516);
 assert.equal(pack.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),84);
});
test("academic draft keys do not duplicate current canonical or campus pairs",()=>{
 const dictionary=JSON.parse(read("data/sovereign-dictionary.v1.json"));
 vm.runInNewContext(read("assets/khaemenes-campus-phrases.js").toString("utf8"),scope,{timeout:1000});
 const seed=scope.window.KhaemenesSovereignSeeds;
 for(const p of packs)for(const e of p.entries)for(const l of languages){
  assert.ok(![...dictionary.entries,...records].some(r=>norm(r.term)===norm(e.source)&&r.translations?.[l]));
  assert.ok(!Object.keys(seed.phrases[l]).some(k=>norm(k)===norm(e.source)));
 }
 assert.deepEqual(pack.overlapReview,[]);
});
