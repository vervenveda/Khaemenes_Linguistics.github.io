#!/usr/bin/env node
// TR-FA01B.2: public repository data only, no network or browser storage.
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inventoryPublicPairs} from './inventory-public-translation-pairs.mjs';
const root=new URL('../',import.meta.url);
const publicInventory=inventoryPublicPairs();
const files=[...readdirSync(new URL('data/',root)).filter(x=>/^academic-translation-draft.*\.json$/.test(x)).map(x=>'data/'+x),...readdirSync(new URL('data/mathematics-translation-drafts/',root)).filter(x=>x.endsWith('.json')).map(x=>'data/mathematics-translation-drafts/'+x)].sort();
const languages=['es','fr','ar','zh','de','ru','pt','hi','ja','ko','it','bn'];
const counts=Object.fromEntries(languages.map(x=>[x,0]));
const groups={academic:{records:0,pairs:0},mathematics:{records:0,pairs:0}};
const batches=files.map(path=>{
 const bytes=readFileSync(new URL(path,root)),j=JSON.parse(bytes);
 if(j.runtimeAuthority!==false||j.publicationApproved!==false)throw Error('draft authority violation: '+path);
 if(!Array.isArray(j.entries)||!j.entries.length)throw Error('missing records: '+path);
 let pairs=0;
 for(const entry of j.entries){
  const translations=Object.entries(entry.translations||{});
  if(!translations.length)throw Error('missing proposals: '+path);
  for(const [language,value] of translations){
   if(!languages.includes(language)||typeof value!=='string'||!value.trim())throw Error('invalid pair: '+path);
   counts[language]++;pairs++;
  }
 }
 const group=path.includes('/mathematics-')?'mathematics':'academic';
 groups[group].records+=j.entries.length;groups[group].pairs+=pairs;
 return {path,sha256:createHash('sha256').update(bytes).digest('hex'),records:j.entries.length,pairs,runtimeAuthority:false,publicationApproved:false};
});
const {pairs:publicRows,...summary}=publicInventory;
const draftPairs=Object.values(counts).reduce((a,b)=>a+b,0);
const report={schema:'khaemenes-translation-inventory-report-v1',scope:'canonical public packs and repository academic/mathematics draft JSON only',public:summary,drafts:{groups,byLanguage:counts,batches,pairs:draftPairs},totalPairOccurrences:summary.sourcePairOccurrences+draftPairs,limitations:['Occurrences are not certified translations or rendered coverage.','Draft contextual conflicts and browser-local memory are outside this report.','No promotion or publication authority is granted.']};
console.log(JSON.stringify(report,null,2));
