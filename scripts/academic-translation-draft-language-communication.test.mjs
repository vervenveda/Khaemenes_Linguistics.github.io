import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const pack=JSON.parse(read("data/academic-translation-draft-language-communication.v1.json"));
const pilot=JSON.parse(read("data/academic-translation-draft-pilot.v1.json"));
const scope={window:{}};
const hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
for(const ref of [pack.source,pack.relatedSource]){const bytes=read(ref.path);assert.equal(hash(bytes),ref.blobSha);vm.runInNewContext(bytes.toString("utf8"),scope,{timeout:1000});}
const academic=scope.window.KhaemenesLexiconExpansion.entries,higher=scope.window.KhaemenesHigherLearningLexicon.entries;
const norm=s=>s.normalize("NFC").trim().toLowerCase();
test("12 source-pinned terms preserve both academic contexts",()=>{
 assert.equal(pack.entries.length,12);assert.equal(new Set(pack.entries.map(e=>e.source)).size,12);
 for(const e of pack.entries){const source=academic.find(r=>r.id===e.sourceId);assert.equal(e.source,source.term);assert.equal(e.context,source.definition);const related=higher.filter(r=>norm(r.term)===norm(e.source)).map(r=>({id:r.id,context:r.definition}));assert.equal(JSON.stringify(e.relatedSourceRecords),JSON.stringify(related));}
 assert.deepEqual(pack.entries.filter(e=>e.relatedSourceRecords.length).map(e=>e.source),["register","morphology","cognate"]);
});
test("144 draft proposals across twelve target languages; no publication authority",()=>{
 assert.deepEqual(pack.languages,["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"]);assert.equal(pack.runtimeAuthority,false);assert.equal(pack.publicationApproved,false);assert.equal(pack.status,"unreviewed-editorial-draft");
 for(const e of pack.entries){assert.equal(e.status,pack.status);assert.deepEqual(Object.keys(e.translations),pack.languages);for(const v of Object.values(e.translations)){assert.ok(typeof v==="string"&&v.trim()&&v!==e.source);}}
 assert.equal(pack.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),144);
});
test("no duplicate case-normalized keys across public source packs or first pilot",()=>{
 const dict=JSON.parse(read("data/sovereign-dictionary.v1.json"));
 vm.runInNewContext(read("assets/khaemenes-campus-phrases.js").toString("utf8"),scope,{timeout:1000});
 const seed=scope.window.KhaemenesSovereignSeeds;
 for(const e of pack.entries)for(const l of pack.languages){
  assert.ok(![...dict.entries,...academic,...higher].some(x=>norm(x.term)===norm(e.source)&&x.translations?.[l]));
  assert.ok(!Object.keys(seed.phrases[l]).some(k=>norm(k)===norm(e.source)));
  assert.ok(!pilot.entries.some(x=>norm(x.source)===norm(e.source)&&x.translations?.[l]));
 }
 assert.deepEqual(pack.overlapReview,[]);
});
