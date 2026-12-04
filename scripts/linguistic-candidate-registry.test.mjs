import assert from 'node:assert/strict';
import {buildRegistry,resolveEditorialContext} from './linguistic-candidate-registry.mjs';
const r=buildRegistry();
assert.equal(r.runtimeAuthority,false);assert.equal(r.publicationApproved,false);
assert.ok(r.counts.conserved>=1300);assert.ok(r.counts.editorial>=115);
assert.equal(new Set(r.rows.map(x=>x.id)).size,r.rows.length);
assert.ok(r.rows.every(x=>x.reviewStatus==='unreviewed'&&!x.runtimeAuthority&&!x.publicationApproved&&x.provenance.sha256.length===64));
assert.ok(r.reviewGroups.some(x=>x.headword==='range'&&x.contextVariants>1));
assert.deepEqual(buildRegistry(),r);
console.log('CANDIDATE_REGISTRY=PASS',r.counts);

const recovered=r.rows.find(x=>x.kind==='editorial-translation-proposal'&&x.term==='quadratic function'&&x.provenance.path.endsWith('advanced-algebra-01.v1.json'));
assert.ok(recovered);
assert.equal(recovered.context,'A degree-two polynomial function.');
assert.equal(recovered.contextOrigin,'source-definition');
assert.equal(recovered.contextReferences.length,1);
assert.equal(Object.keys(recovered.translations).length,8);
assert.equal(recovered.publicationApproved,false);
const ref=recovered.contextReferences[0];
assert.throws(()=>resolveEditorialContext({contexts:[]},true),/Missing mathematics/);
assert.throws(()=>resolveEditorialContext({contexts:[{...ref,definition:''}]},true),/Invalid mathematics/);
assert.throws(()=>resolveEditorialContext({contexts:[ref,{...ref,definition:'Distinct sense'}]},true),/Ambiguous mathematics/);
assert.equal(resolveEditorialContext({contexts:[ref,ref]},true).context,ref.definition);
assert.equal(resolveEditorialContext({contexts:[ref],reviewNote:'Explicit note'},true).contextOrigin,'editorial-review-note');
assert.throws(()=>resolveEditorialContext({context:''},false),/Missing academic/);
assert.ok(r.rows.filter(x=>x.kind==='editorial-translation-proposal').every(x=>x.contextOrigin));
assert.ok(r.counts.translationOccurrences>=5648);
console.log('CANDIDATE_CONTEXT_RECONCILIATION=PASS');

import {inventoryConservedSources} from './conserved-vocabulary-inventory.mjs';
const inventory=inventoryConservedSources();
const federated=r.rows.filter(x=>x.provenance.path.startsWith('data/vocabulary-federation/'));
assert.equal(federated.length,inventory.totals.records);
assert.equal(r.counts.conservedFederationRecords,inventory.totals.records);
assert.ok(federated.length>=1446);
assert.ok(r.counts.candidates>=2861);
for(const x of federated){
 assert.equal(x.term,x.sourceRecord.term);
 assert.equal(x.context,x.sourceRecord.definition);
 assert.equal(x.contextOrigin,'source-definition');
 assert.equal(x.instructionalContext,x.sourceRecord.context??null);
 assert.deepEqual(x.translations,x.sourceRecord.translations??{});
 assert.match(x.provenance.originalBlobSha,/^[a-f0-9]{40}$/);
 assert.equal(x.provenance.originalPath,x.provenance.locator[0]);
}
assert.ok(r.counts.crossSubjectGroups>0);
assert.ok(r.counts.contextVariantGroups>0);
assert.ok(r.counts.withoutTranslation>=1446);
console.log('FEDERATED_REGISTRY=PASS',r.counts);
