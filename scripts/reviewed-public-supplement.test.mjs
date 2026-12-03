import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const code=read("assets/khaemenes-interlingual-core.js").toString("utf8");
const manifest=JSON.parse(read("data/reviewed-public-supplement.v1.json"));
const hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
function fixture(source=code,extra={}){
 const window={localStorage:{getItem:()=>null},KhaemenesSovereignSeeds:{phrases:{fr:{Learn:{text:"Apprendre",status:"curated-draft"}}}},...extra};
 vm.runInNewContext(source,{window},{timeout:1000});
 return window.KhaemenesSovereignTranslate;
}
test("empty baseline matches embedded core and canonical source pin",()=>{
 assert.equal(manifest.schema,"khaemenes-reviewed-public-supplement");assert.equal(manifest.runtimeAuthority,false);assert.deepEqual(manifest.entries,[]);
 assert.equal(manifest.baseBlobSha,hash(read("data/sovereign-dictionary.v1.json")));
 assert.ok(code.includes("const RELEASED_SUPPLEMENT=Object.freeze([]);"));
 assert.ok(code.includes('const SUPPLEMENT_RELEASE="'+manifest.releaseId+'";'));
 const api=fixture();assert.equal(api.stats().publicSupplementPairs,0);assert.equal(api.stats().publicSupplementRelease,manifest.releaseId);
});
test("unapproved browser globals and draft packs cannot register runtime vocabulary",()=>{
 const api=fixture(code,{KhaemenesReviewedPublicSupplement:{entries:[{source:"analyze",to:"fr",translation:"analyser",scope:"general-exact-match"}]}});
 assert.equal(api.lookupLocal({from:"en",to:"fr",text:"analyze"}),null);
 assert.equal(api.lookupLocal({from:"en",to:"fr",text:"Learn"}).translation,"Apprendre");
 assert.equal(api.stats().network,"never");
});
test("synthetic build-time fixtures prove exact scope, precedence and ambiguity fallback",()=>{
 const rows=[{source:"Learn",to:"fr",translation:"other",scope:"general-exact-match"},{source:"analyze",to:"fr",translation:"analyser",scope:"general-exact-match"},{source:"register",to:"fr",translation:"registre linguistique",scope:"context-only"},{source:"compare",to:"fr",translation:"comparer",scope:"general-exact-match"},{source:"compare",to:"fr",translation:"contraster",scope:"general-exact-match"}];
 const api=fixture(code.replace("Object.freeze([]);","Object.freeze("+JSON.stringify(rows)+");"));
 const lookup=(text,to="fr",from="en")=>api.lookupLocal({from,to,text});
 assert.equal(lookup("Learn").translation,"Apprendre");assert.equal(lookup("analyze").translation,"analyser");assert.equal(lookup("analyze").source,"sovereign-public-supplement");assert.equal(lookup("Analyze"),null);assert.equal(lookup("register"),null);assert.equal(lookup("compare"),null);assert.equal(lookup("analyser","en","fr"),null);
});
test("updated service worker still precaches core, not draft data",()=>{
 const sw=read("service-worker.js").toString("utf8");
 assert.match(sw,/polyglot-v1\.5\.17-supplement-baseline-20261203/);
 assert.ok(sw.includes("'./assets/khaemenes-interlingual-core.js'"));
 assert.ok(!sw.includes("academic-translation-draft-"));
});
