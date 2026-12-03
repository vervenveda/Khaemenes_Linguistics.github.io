import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const pack=JSON.parse(read("data/academic-translation-draft-advanced-i.v1.json"));
const scope={window:{}},hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
for(const ref of pack.sources){const bytes=read(ref.path);assert.equal(hash(bytes),ref.blobSha);vm.runInNewContext(bytes.toString("utf8"),scope,{timeout:1000});}
const academic=scope.window.KhaemenesLexiconExpansion.entries,higher=scope.window.KhaemenesHigherLearningLexicon.entries;
const norm=s=>s.normalize("NFC").trim().toLowerCase();
test("12 exact source terms, six from each lexicon, preserve definition and provenance",()=>{
 assert.equal(pack.entries.length,12);
 assert.equal(new Set(pack.entries.map(e=>e.source)).size,12);
 for(const ref of pack.sources)assert.equal(pack.entries.filter(e=>e.sourcePath===ref.path).length,6);
 for(const e of pack.entries){const records=e.sourcePath===pack.sources[0].path?academic:higher;const s=records.find(r=>r.id===e.sourceId);assert.equal(e.source,s.term);assert.equal(e.context,s.definition);}
});
test("144 proposals across twelve languages remain draft-only; legitimate identical spellings allowed",()=>{
 assert.deepEqual(pack.languages,["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"]);assert.equal(pack.runtimeAuthority,false);assert.equal(pack.publicationApproved,false);assert.equal(pack.status,"unreviewed-editorial-draft");
 for(const e of pack.entries){assert.equal(e.status,pack.status);assert.deepEqual(Object.keys(e.translations),pack.languages);for(const [l,v] of Object.entries(e.translations)){assert.ok(typeof v==="string"&&v.trim());if(v===e.source)assert.ok(e.source==="literal"&&["es","pt"].includes(l));}}
 assert.equal(pack.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),144);
});
test("no overlapping keys in public sources or preceding drafts",()=>{
 const dictionary=JSON.parse(read("data/sovereign-dictionary.v1.json"));
 vm.runInNewContext(read("assets/khaemenes-campus-phrases.js").toString("utf8"),scope,{timeout:1000});
 const prior=["pilot","language-communication"].flatMap(p=>JSON.parse(read("data/academic-translation-draft-"+p+".v1.json")).entries);
 for(const e of pack.entries)for(const l of pack.languages){
 assert.ok(![...dictionary.entries,...academic,...higher].some(x=>norm(x.term)===norm(e.source)&&x.translations?.[l]));
 assert.ok(!Object.keys(scope.window.KhaemenesSovereignSeeds.phrases[l]).some(k=>norm(k)===norm(e.source)));
 assert.ok(!prior.some(x=>norm(x.source)===norm(e.source)&&x.translations?.[l]));
 }
 assert.deepEqual(pack.overlapReview,[]);
 assert.equal(new Set([...prior,...pack.entries].map(e=>norm(e.source))).size,36);
});
