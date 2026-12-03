import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {reconcileMathematicsVocabulary} from "./reconcile-mathematics-vocabulary.mjs";
const root=new URL("../",import.meta.url),dir=new URL("data/mathematics-translation-drafts/",root);
const read=p=>readFileSync(new URL(p,root));
const hash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
const report=reconcileMathematicsVocabulary(),index=new Map(report.entries.map(e=>[e.headword,e]));
const packs=readdirSync(dir).filter(n=>n.endsWith(".v1.json")).sort().map(n=>JSON.parse(read("data/mathematics-translation-drafts/"+n)));
test("drafts fill only currently unrepresented keys and never gain runtime authority",()=>{
 const seen=new Set();
 for(const p of packs){
  assert.equal(p.schema,"khaemenes-mathematics-translation-draft-v1");assert.equal(p.status,"unreviewed-editorial-draft");assert.equal(p.runtimeAuthority,false);assert.equal(p.publicationApproved,false);
  assert.match(p.sourceTree,/^[a-f0-9]{40}$/);
  for(const e of p.entries){
   assert.equal(e.scope,"context-only");assert.ok(e.reviewNote);const original=index.get(e.headword);assert.ok(original,e.headword);
   assert.deepEqual(Object.keys(e.translations),p.languages);
   for(const [l,v] of Object.entries(e.translations)){
    assert.ok(typeof v==="string"&&v.trim());assert.equal(original.pairs.find(x=>x.to===l)?.bucket,"gap",e.headword+"/"+l);
    const k=JSON.stringify([e.headword,l]);assert.ok(!seen.has(k),"duplicate draft "+k);seen.add(k);
   }
   assert.equal(e.contexts.length,original.records.length);
   const expected=original.records.map(r=>JSON.stringify([r.course,r.unit,r.source,r.definition])).sort();
   const actual=e.contexts.map(c=>{
    assert.ok(report.sources.some(s=>s.path===c.path&&s.blobSha===c.blobSha));
    const bytes=read(c.path);assert.equal(hash(bytes),c.blobSha);
    const entry=JSON.parse(bytes).entries.find(x=>x.headword===e.headword);
    assert.ok(entry?.records.some(r=>r.unit===c.unit&&r.source===c.source&&r.definition===c.definition));
    return JSON.stringify([c.path.split("/")[2],c.unit,c.source,c.definition]);
   }).sort();
   assert.deepEqual(actual,expected);
  }
 }
});
test("number systems pilot: 12 terms, 30 source contexts, 96 draft pairs",()=>{
 const p=packs.find(p=>p.batch==="EF-TR08F.1");assert.ok(p);
 assert.deepEqual(p.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.equal(p.entries.length,12);assert.equal(p.entries.reduce((n,e)=>n+e.contexts.length,0),30);
 assert.equal(p.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),96);
});

test("fractions and ratios batch: 12 terms, 23 source contexts, 96 draft pairs",()=>{
 const p=packs.find(p=>p.batch==="EF-TR08F.2");assert.ok(p);
 assert.deepEqual(p.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.equal(p.entries.length,12);assert.equal(p.entries.reduce((n,e)=>n+e.contexts.length,0),23);
 assert.equal(p.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),96);
 const initial=packs.filter(p=>["EF-TR08F.1","EF-TR08F.2"].includes(p.batch));
 assert.equal(initial.flatMap(p=>p.entries).length,24);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+Object.keys(e.translations).length,0),192);
});

test("algebraic expressions batch: 12 terms, 52 source contexts, 96 draft pairs",()=>{
 const p=packs.find(p=>p.batch==="EF-TR08F.3");assert.ok(p);
 assert.deepEqual(p.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.equal(p.entries.length,12);assert.equal(p.entries.reduce((n,e)=>n+e.contexts.length,0),52);
 assert.equal(p.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),96);
 const initial=packs.filter(p=>["EF-TR08F.1","EF-TR08F.2","EF-TR08F.3"].includes(p.batch));
 assert.equal(initial.flatMap(p=>p.entries).length,36);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+Object.keys(e.translations).length,0),288);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+e.contexts.length,0),105);
});

test("functions and coordinates: 12 terms, 40 contexts, 96 missing-language drafts",()=>{
 const p=packs.find(p=>p.batch==="EF-TR08F.4");assert.ok(p);
 assert.deepEqual(p.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.equal(p.entries.length,12);assert.equal(p.entries.reduce((n,e)=>n+e.contexts.length,0),40);
 assert.equal(p.entries.reduce((n,e)=>n+Object.keys(e.translations).length,0),96);
 const range=p.entries.find(e=>e.headword==="range");
 assert.deepEqual(range.senseRestriction,{included:"function output set",excludedDefinitions:["Maximum minus minimum."]});
 assert.ok(range.contexts.some(c=>c.definition==="Maximum minus minimum."));
 assert.match(range.reviewNote,/excluded/);
 const initial=packs.filter(p=>["EF-TR08F.1","EF-TR08F.2","EF-TR08F.3","EF-TR08F.4"].includes(p.batch));
 assert.equal(initial.flatMap(p=>p.entries).length,48);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+Object.keys(e.translations).length,0),384);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+e.contexts.length,0),145);
});

test("geometry and measurement: 12 terms, 23 source contexts, 104 missing-language drafts",()=>{
 const a=packs.find(p=>p.batch==="EF-TR08F.5"),b=packs.find(p=>p.batch==="EF-TR08F.5B");assert.ok(a&&b);
 assert.deepEqual(a.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.deepEqual(b.languages,[...a.languages,"es","fr","ar","pt"]);
 assert.equal(a.entries.length,10);assert.equal(b.entries.length,2);
 assert.deepEqual(b.entries.map(e=>e.headword),["parallel","perpendicular"]);
 const combined=[...a.entries,...b.entries];
 assert.equal(combined.reduce((n,e)=>n+e.contexts.length,0),23);
 assert.equal(combined.reduce((n,e)=>n+Object.keys(e.translations).length,0),104);
 const initial=packs.filter(p=>["EF-TR08F.1","EF-TR08F.2","EF-TR08F.3","EF-TR08F.4","EF-TR08F.5","EF-TR08F.5B"].includes(p.batch));
 assert.equal(initial.flatMap(p=>p.entries).length,60);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+Object.keys(e.translations).length,0),488);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+e.contexts.length,0),168);
});

test("advanced algebra and trigonometry: 12 terms, 15 source contexts, 116 missing-language drafts",()=>{
 const a=packs.find(p=>p.batch==="EF-TR08F.6"),b=packs.find(p=>p.batch==="EF-TR08F.6B");assert.ok(a&&b);
 assert.deepEqual(a.languages,["zh","de","ru","hi","ja","ko","it","bn"]);
 assert.deepEqual(b.languages,[...a.languages,"es","fr","ar","pt"]);
 assert.equal(a.entries.length,7);assert.equal(b.entries.length,5);
 const combined=[...a.entries,...b.entries];
 assert.equal(combined.reduce((n,e)=>n+e.contexts.length,0),15);
 assert.equal(combined.reduce((n,e)=>n+Object.keys(e.translations).length,0),116);
 const tangent=b.entries.find(e=>e.headword==="tangent");
 assert.equal(tangent.senseRestriction.included,"trigonometric ratio");
 assert.equal(tangent.senseRestriction.excludedDefinitions.length,2);
 for(const definition of tangent.senseRestriction.excludedDefinitions)assert.ok(tangent.contexts.some(c=>c.definition===definition));
 const initial=packs.filter(p=>["EF-TR08F.1","EF-TR08F.2","EF-TR08F.3","EF-TR08F.4","EF-TR08F.5","EF-TR08F.5B","EF-TR08F.6","EF-TR08F.6B"].includes(p.batch));
 assert.equal(initial.flatMap(p=>p.entries).length,72);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+Object.keys(e.translations).length,0),604);
 assert.equal(initial.flatMap(p=>p.entries).reduce((n,e)=>n+e.contexts.length,0),183);
});
