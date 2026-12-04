import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
export const manifest=JSON.parse(fs.readFileSync(new URL('data/sovereign-dictionary-expansion-manifest.v1.json',root),'utf8'));
export function validateDictionary(source){
 const fail=m=>{throw Error('DICTIONARY_MANIFEST=FAIL '+m)};
 if(manifest.schema!=='khaemenes-dictionary-expansion-manifest-v1'||manifest.policy.automaticPromotion!==false||!manifest.policy.appendOnlyBaseline)fail('manifest policy');
 if(source.schema!=='khaemenes-sovereign-dictionary'||source.version!==manifest.policy.canonicalSchemaVersion||!Array.isArray(source.entries)||!Array.isArray(source.creativeVocabulary)||!Array.isArray(source.sources))fail('schema');
 const key=p=>JSON.stringify([p?.repository,p?.path,p?.sha]);
 const registered=new Map();
 for(const s of source.sources){
 if(!s.repository||!s.path||!/^[a-f0-9]{40}$/.test(s.sha)||!Number.isInteger(s.entries)||s.entries<0||registered.has(key(s)))fail('source registry');
 registered.set(key(s),0);
 }
 const ids=new Set(),surfaces=new Map(),langs=new Set(manifest.policy.allowedTranslationLanguages);
 let defined=0,bilingual=0,relatedLinks=0,entriesWithRelated=0;
 for(const e of source.entries){
 if(typeof e.id!=='string'||!e.id||ids.has(e.id)||typeof e.term!=='string'||!e.term.trim()||e.language!=='en'||!registered.has(key(e.provenance)))fail('entry identity/provenance');
 ids.add(e.id);registered.set(key(e.provenance),registered.get(key(e.provenance))+1);
 if(!e.editorial||!['source-imported-unreviewed','source-imported-translation-only'].includes(e.editorial.status))fail('unrecognized editorial authority');
 if(!e.translations||typeof e.translations!=='object'||Array.isArray(e.translations))fail('translation structure');
 for(const [lang,value] of Object.entries(e.translations))if(!langs.has(lang)||typeof value!=='string'||!value.trim())fail('translation pair');
 if(typeof e.definition==='string'&&e.definition.trim())defined++;
 else if(e.definition===null&&Object.keys(e.translations).length&&e.editorial.status==='source-imported-translation-only')bilingual++;
 else fail('definition or bilingual evidence');
 if(!Array.isArray(e.synonyms)||e.synonyms.some(x=>typeof x!=='string'||!x.trim()))fail('related terms');
 relatedLinks+=e.synonyms.length;if(e.synonyms.length)entriesWithRelated++;
 const surface=e.language+':'+e.term.toLowerCase().trim();if(!surfaces.has(surface))surfaces.set(surface,[]);surfaces.get(surface).push(e.id);
 }
 for(const s of source.sources)if(registered.get(key(s))!==s.entries)fail('source count mismatch');
 const creativeKeys=new Set();
 for(const e of source.creativeVocabulary){const k=JSON.stringify(e);if(creativeKeys.has(k)||!registered.has(key(e.provenance))||e.editorial?.status!=='creative-prompt-not-dictionary-entry'||typeof e.term!=='string'||!e.term.trim())fail('creative provenance/identity');creativeKeys.add(k)}
 if(source.entryCount!==source.entries.length||source.creativeCount!==source.creativeVocabulary.length)fail('declared counts');
 const canonicalDuplicates=[...surfaces].filter(([,v])=>v.length>1).map(([term,ids])=>[term,[...ids].sort()]).sort((a,b)=>a[0].localeCompare(b[0]));
 const declared=(source.duplicateSurfaceForms||[]).map(x=>[x.term,[...x.ids].sort()]).sort((a,b)=>a[0].localeCompare(b[0]));
 if(JSON.stringify(canonicalDuplicates)!==JSON.stringify(declared))fail('contextual duplicate registry');
 const counts={entries:source.entries.length,creative:source.creativeVocabulary.length,sources:source.sources.length,defined,bilingual,relatedLinks,entriesWithRelated};
 for(const [k,v] of Object.entries(manifest.baseline))if(counts[k]<v)fail('baseline floor '+k);
 // Immutable per-record digests, not just counts, preserve original data.
 const baseline=JSON.parse(fs.readFileSync(new URL('data/sovereign-dictionary-baseline-digests.v1.json',root),'utf8'));
 const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const current=new Map(source.entries.map(e=>[e.id,digest(e)]));
 if(Object.keys(baseline.entries).length!==manifest.baseline.entries||baseline.creative.length!==manifest.baseline.creative||baseline.sources.length!==manifest.baseline.sources)fail('baseline digest inventory');
 for(const [id,hash] of Object.entries(baseline.entries))if(current.get(id)!==hash)fail('baseline entry changed '+id);
 const creative=new Set(source.creativeVocabulary.map(digest));
 for(const hash of baseline.creative)if(!creative.has(hash))fail('baseline creative record changed');
 const sourceKeys=new Set(source.sources.map(s=>digest([s.repository,s.path,s.sha])));
 for(const hash of baseline.sources)if(!sourceKeys.has(hash))fail('baseline provenance changed');
 return counts;
}
