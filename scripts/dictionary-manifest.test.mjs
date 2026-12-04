import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateDictionary} from './validate-dictionary-manifest.mjs';
const baseline=JSON.parse(fs.readFileSync(new URL('../data/sovereign-dictionary.v1.json',import.meta.url),'utf8'));
const before=validateDictionary(baseline);
const expanded=structuredClone(baseline);
const source=expanded.sources[0];
const entry={...structuredClone(expanded.entries[0]),id:'synthetic-expansion-test',term:'synthetic test vocabulary',synonyms:[]};
expanded.entries.push(entry);expanded.entryCount++;source.entries++;
assert.equal(validateDictionary(expanded).entries,before.entries+1);
for(const mutate of [s=>s.entries[0].definition='changed',s=>s.entries.pop(),s=>s.creativeVocabulary.pop(),s=>s.sources[0].entries++,s=>s.entries[0].editorial.status='approved',s=>s.duplicateSurfaceForms.pop()]){
 const copy=structuredClone(baseline);mutate(copy);assert.throws(()=>validateDictionary(copy));
}
console.log('DICTIONARY_MANIFEST_EXPANSION=PASS; synthetic addition only, no records changed');
