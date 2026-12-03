import test from "node:test";
import assert from "node:assert/strict";
import {inventoryPublicPairs} from "./inventory-public-translation-pairs.mjs";
test("four public source packs produce deterministic pinned inventory",()=>{
 const r=inventoryPublicPairs();
 assert.equal(r.sources.length,4);assert.ok(r.sources.every(s=>/^[a-f0-9]{40}$/.test(s.blobSha)));
 assert.equal(r.sourcePairOccurrences,1793);assert.equal(r.distinctPairKeys,1793);
 assert.equal(r.byLanguage.reduce((n,x)=>n+x.campus,0),1645);
 assert.equal(r.byLanguage.reduce((n,x)=>n+x.dictionary,0),148);
 assert.equal(r.byLanguage.reduce((n,x)=>n+x.variantKeys,0),0);
 assert.equal(r.academicSourceRecords,46);assert.equal(r.academicDistinctTerms,43);
 assert.equal(r.byLanguage.length,12);
 assert.ok(r.pairs.every(p=>p.blobSha&&p.path&&p.editorialStatus));
 assert.equal(JSON.stringify(r),JSON.stringify(inventoryPublicPairs()));
});
