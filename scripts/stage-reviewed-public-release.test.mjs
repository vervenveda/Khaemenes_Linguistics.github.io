import test from "node:test";
import assert from "node:assert/strict";
import {stageReviewedRelease} from "./stage-reviewed-public-release.mjs";
const blobSha="a".repeat(40);
const provenance={repository:"vervenveda/example",path:"index.html",blobSha};
const row={from:"en",to:"fr",source:"Learn",translation:"Apprendre",kind:"word-pair",status:"editorially-approved-public",publicationApproved:true,privateDataReviewed:true,rightsReviewed:true,accuracyReviewed:true,contextReviewed:true,exactContextOnly:true,context:"Public navigation verb",reviewNote:"Checked meaning and context",reviewedAt:"2026-12-03T12:00:00Z",provenance};
const input={releaseId:"v1.1.0",baseBlobSha:blobSha,candidates:[row],existingPairs:[],ownerConfirmed:true,sourceEvidence:[{...provenance,source:row.source}]};
test("approved input stages only, preserves provenance and does not mutate sources",()=>{const before=JSON.stringify(input),out=stageReviewedRelease(input);assert.equal(out.entries.length,1);assert.equal(out.entries[0].provenance.blobSha,blobSha);assert.equal(out.runtimeAuthority,false);assert.equal(out.status,"staged-not-published");assert.equal(JSON.stringify(input),before)});
test("explicit owner and editorial confirmations required",()=>{assert.throws(()=>stageReviewedRelease({...input,ownerConfirmed:false}),/confirmation/);for(const flag of ["publicationApproved","privateDataReviewed","rightsReviewed","accuracyReviewed","contextReviewed"])assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,[flag]:false}]}),/approval/);assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,status:"unreviewed-page-translation"}]}),/approval/)});
test("exact source evidence and public path required",()=>{assert.throws(()=>stageReviewedRelease({...input,sourceEvidence:[]}),/evidence/);const p={...provenance,path:"family/index.html"};assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,provenance:p}],sourceEvidence:[{...p,source:row.source}]}),/evidence/);assert.throws(()=>stageReviewedRelease({...input,sourceEvidence:[{...provenance,source:"Different"}]}),/evidence/)});
test("existing exact pair is reported but not duplicated; variants stop staging",()=>{const prior={source:row.source,to:row.to,translation:row.translation};const out=stageReviewedRelease({...input,existingPairs:[prior]});assert.equal(out.entries.length,0);assert.equal(out.alreadyPresent.length,1);assert.throws(()=>stageReviewedRelease({...input,existingPairs:[{...prior,translation:"Étudier"}]}),/reconciliation/);assert.throws(()=>stageReviewedRelease({...input,candidates:[row,row]}),/duplicate/)});
test("phrases are exact units, never inferred as words",()=>{const phrase={...row,source:"Begin learning",translation:"Commencer à apprendre",kind:"exact-contextual-phrase"};const args={...input,candidates:[phrase],sourceEvidence:[{...provenance,source:phrase.source}]};assert.equal(stageReviewedRelease(args).entries[0].kind,"exact-contextual-phrase");assert.throws(()=>stageReviewedRelease({...args,candidates:[{...phrase,kind:"word-pair"}]}),/classification/)});
test("sensitive identifiers and invalid release identity rejected",()=>{assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,translation:"Contact 12345678"}]}),/approval/);assert.throws(()=>stageReviewedRelease({...input,baseBlobSha:"unknown"}),/identity/)});

test("same spelling needs explicit word-level linguistic review, not machine identity",()=>{
 const same={...row,source:"literal",translation:"literal",to:"es",context:"Literal rather than figurative"};
 const args={...input,candidates:[same],sourceEvidence:[{...provenance,source:same.source}]};
 assert.throws(()=>stageReviewedRelease(args),/same_spelling/);
 const approved={...same,sameSpellingReviewed:true,sameSpellingNote:"Spanish adjective has the same spelling and meaning in this context"};
 const staged=stageReviewedRelease({...args,candidates:[approved]});
 assert.equal(staged.entries[0].editorial.sameSpellingReviewed,true);
 assert.equal(staged.entries[0].scope,"context-only");
 assert.throws(()=>stageReviewedRelease({...args,candidates:[{...approved,sameSpellingNote:""}]}),/same_spelling/);
 const phrase={...approved,source:"literal meaning",translation:"literal meaning",kind:"exact-contextual-phrase"};
 assert.throws(()=>stageReviewedRelease({...args,candidates:[phrase],sourceEvidence:[{...provenance,source:phrase.source}]}),/same_spelling/);
});
test("scope is explicit and mutually exclusive",()=>{
 assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,exactContextOnly:false}]}),/scope/);
 assert.throws(()=>stageReviewedRelease({...input,candidates:[{...row,generalUseReviewed:true}]}),/scope/);
 const general=stageReviewedRelease({...input,candidates:[{...row,exactContextOnly:false,generalUseReviewed:true}]});
 assert.equal(general.entries[0].scope,"general-exact-match");
 assert.equal(general.runtimeAuthority,false);
});
test("missing inventory and case-folded variant conflicts fail closed",()=>{
 assert.throws(()=>stageReviewedRelease({...input,existingPairs:undefined}),/invalid_release_input/);
 assert.throws(()=>stageReviewedRelease({...input,existingPairs:[{source:"learn",to:"fr",translation:"Étudier"}]}),/reconciliation/);
 assert.throws(()=>stageReviewedRelease({...input,candidates:[row,{...row,source:"learn"}],sourceEvidence:[...input.sourceEvidence,{...provenance,source:"learn"}]}),/duplicate/);
});
