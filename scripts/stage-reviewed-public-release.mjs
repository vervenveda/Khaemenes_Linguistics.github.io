/* Pure staging, no writes, no network, no runtime trust activation.
 * Approval metadata is an editorial assertion, not authentication.
 * Review only public source text; never pass a private/local library here. */
const LANGS=new Set(["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"]);
const WORD=/^[\p{L}\p{M}'’-]+$/u;
const unsafe=/(?:https?:\/\/|www\.|@|\b\d{5,}\b|[\u0000-\u001f\u007f])/i;
const privatePath=/(?:^|\/)(?:admin|private|account|accounts|profile|student-profile|learner-profile|parent-profile|family|vault|cloud|stos|enrollment|assessment|assessments)(?:[./_-]|$)/i;
const clean=(s,max)=>typeof s==="string"&&s.length>=2&&s.length<=max&&s===s.trim()&&s===s.normalize("NFC")&&!unsafe.test(s)&&/\p{L}/u.test(s);
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const repo=s=>typeof s==="string"&&/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s);
const pathOK=s=>typeof s==="string"&&s.length<=220&&/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(s)&&!privatePath.test(s)&&!s.split("/").some(x=>!x||x.startsWith("."));
const key=(source,to)=>JSON.stringify([source.normalize("NFC"),to]);
const foldedKey=(source,to)=>key(source.normalize("NFC").trim().toLowerCase(),to);
export function stageReviewedRelease({releaseId,baseBlobSha,candidates,existingPairs,sourceEvidence,ownerConfirmed=false}={}){
 if(ownerConfirmed!==true)throw Error("explicit_public_release_confirmation_required");
 if(!/^v[1-9][0-9]*\.[0-9]+\.[0-9]+$/.test(releaseId||"")||!sha(baseBlobSha))throw Error("invalid_release_identity");
 if(!Array.isArray(candidates)||!candidates.length||candidates.length>100||!Array.isArray(existingPairs)||existingPairs.length>50000||!Array.isArray(sourceEvidence)||sourceEvidence.length>1000)throw Error("invalid_release_input");
 const known=new Map(),evidence=new Set();
 for(const r of existingPairs){
  if(!r||typeof r.source!=="string"||!LANGS.has(r.to)||typeof r.translation!=="string")throw Error("invalid_existing_pair");
  const k=foldedKey(r.source,r.to),values=known.get(k)||new Set();values.add(r.translation.normalize("NFC"));known.set(k,values);
 }
 for(const e of sourceEvidence){
  if(!e||!repo(e.repository)||!pathOK(e.path)||!sha(e.blobSha)||!clean(e.source,1000))throw Error("invalid_public_source_evidence");
  evidence.add(JSON.stringify([e.repository,e.path,e.blobSha,e.source]));
 }
 const entries=[],seen=new Set(),alreadyPresent=[];
 for(const r of candidates){
  if(!r||r.from!=="en"||!LANGS.has(r.to)||!clean(r.source,1000)||!clean(r.translation,1000)||r.status!=="editorially-approved-public"||r.publicationApproved!==true||r.privateDataReviewed!==true||r.rightsReviewed!==true||r.accuracyReviewed!==true||r.contextReviewed!==true||!clean(r.context,280)||!clean(r.reviewNote,280)||typeof r.reviewedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T/.test(r.reviewedAt)||!Number.isFinite(Date.parse(r.reviewedAt)))throw Error("incomplete_editorial_approval");
  const identical=r.source===r.translation;
  if(identical&&(!WORD.test(r.source)||r.sameSpellingReviewed!==true||!clean(r.sameSpellingNote,280)))throw Error("same_spelling_requires_explicit_review");
  if(r.exactContextOnly!==true&&r.generalUseReviewed!==true)throw Error("runtime_scope_requires_review");
  if(r.exactContextOnly===true&&r.generalUseReviewed===true)throw Error("ambiguous_runtime_scope");
  const p=r.provenance;
  if(!p||!repo(p.repository)||!pathOK(p.path)||!sha(p.blobSha)||!evidence.has(JSON.stringify([p.repository,p.path,p.blobSha,r.source])))throw Error("public_source_evidence_missing");
  const kind=WORD.test(r.source)&&WORD.test(r.translation)?"word-pair":"exact-contextual-phrase";
  if(r.kind!==kind)throw Error("classification_mismatch");
  const k=foldedKey(r.source,r.to);
  if(seen.has(k))throw Error("duplicate_release_key");seen.add(k);
  const prior=known.get(k);
  if(prior&&(prior.size!==1||!prior.has(r.translation)))throw Error("existing_pair_requires_editorial_reconciliation");
  if(prior){alreadyPresent.push({source:r.source,to:r.to});continue;}
  entries.push({from:"en",to:r.to,source:r.source,translation:r.translation,kind,context:r.context,scope:r.exactContextOnly===true?"context-only":"general-exact-match",provenance:{repository:p.repository,path:p.path,blobSha:p.blobSha},editorial:{status:"approved-for-release-staging",reviewNote:r.reviewNote,reviewedAt:r.reviewedAt,...(identical?{sameSpellingReviewed:true,sameSpellingNote:r.sameSpellingNote}:{})}});
 }
 entries.sort((a,b)=>key(a.source,a.to)<key(b.source,b.to)?-1:key(a.source,a.to)>key(b.source,b.to)?1:0);
 return {schema:"khaemenes-reviewed-public-release-staging",version:1,releaseId,baseBlobSha,status:"staged-not-published",runtimeAuthority:false,entries,alreadyPresent};
}
