import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const pack=JSON.parse(read("data/academic-translation-draft-pilot.v1.json"));
const bytes=read(pack.source.path),window={};
vm.runInNewContext(bytes.toString("utf8"),{window},{timeout:1000});
const entries=window.KhaemenesLexiconExpansion.entries;
test("pilot preserves exact source definitions and pinned blob",()=>{
 assert.equal(pack.source.blobSha,createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"));
 assert.equal(pack.entries.length,12);
 assert.equal(new Set(pack.entries.map(e=>e.source)).size,12);
 for(const e of pack.entries){const source=entries.find(r=>r.id===e.sourceId);assert.equal(e.source,source.term);assert.equal(e.context,source.definition);}
});
test("all twelve languages represented, proposals cannot claim approval",()=>{
 assert.deepEqual(pack.languages,["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"]);
 assert.equal(pack.runtimeAuthority,false);assert.equal(pack.publicationApproved,false);
 assert.equal(pack.status,"unreviewed-editorial-draft");
 for(const e of pack.entries){assert.equal(e.status,pack.status);assert.deepEqual(Object.keys(e.translations),pack.languages);for(const v of Object.values(e.translations)){assert.ok(typeof v==="string"&&v.trim()&&v!==e.source);}}
 assert.equal(pack.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),144);
});
test("no overlap with existing canonical dictionary or campus pairs, including case variants",()=>{
 const dictionary=JSON.parse(read("data/sovereign-dictionary.v1.json")),scope={window:{}};
 vm.runInNewContext(read("assets/khaemenes-campus-phrases.js").toString("utf8"),scope,{timeout:1000});
 for(const e of pack.entries)for(const l of pack.languages){
  assert.ok(!dictionary.entries.some(x=>x.term.toLowerCase()===e.source.toLowerCase()&&x.translations?.[l]));
  assert.ok(!Object.keys(scope.window.KhaemenesSovereignSeeds.phrases[l]).some(k=>k.toLowerCase()===e.source.toLowerCase()));
 }
});
