import test from "node:test";
import assert from "node:assert/strict";
import {reconcileMathematicsVocabulary} from "./reconcile-mathematics-vocabulary.mjs";
const report=reconcileMathematicsVocabulary();
test("baseline inventory and disjoint coverage buckets",()=>{
 assert.deepEqual(report.counts,{headwords:929,records:1300,translationOccurrences:4528,mathKeys:3388,mathVariantKeys:72,definitionVariantHeadwords:198,canonicalOverlap:8,canonicalMatchingValueSets:0,canonicalOnly:15,academicRelevant:60,academicOverlap:20,academicMatchingAny:15,draftOnly:40,gap:7705});
 assert.equal(report.entries.length,929);
 assert.equal(report.coverage.length,12);
 for(const r of report.coverage)assert.equal(r.math+r.canonicalOnly+r.draftOnly+r.gap,929);
 assert.equal(Object.values(report.counts).length,13);
 assert.equal(report.counts.mathKeys+report.counts.canonicalOnly+report.counts.draftOnly+report.counts.gap,11148);
});
test("source contexts and variants remain visible; no runtime approval",()=>{
 assert.equal(report.runtimeAuthority,false);assert.equal(report.publicationApproved,false);
 assert.equal(report.sources.length,27);
 for(const p of report.sources)assert.match(p.blobSha,/^[a-f0-9]{40}$/);
 for(const e of report.entries){
  assert.equal(e.pairs.length,12);
  for(const r of e.records){assert.ok(r.definition);assert.match(r.provenance.blobSha,/^[a-f0-9]{40}$/);assert.ok(r.provenance.repository);}
  for(const p of e.pairs){
   if(p.bucket==="gap")assert.equal(p.mathRows.length+p.canonicalRows.length+p.draftRows.length,0);
   else assert.equal(p.reviewRequired,true);
   if(p.bucket==="draftOnly"){assert.equal(p.mathRows.length+p.canonicalRows.length,0);assert.ok(p.draftRows.length);for(const r of p.draftRows)assert.equal(r.status,"unreviewed-editorial-draft");}
  }
 }
});
test("deterministic read-only report",()=>assert.deepEqual(reconcileMathematicsVocabulary(),report));
