import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../assets/khaemenes-translator-loader.js',import.meta.url),'utf8');
function fixture({missing,existing=false}={}){
 const names=['KhaemenesSovereignSeeds','KhaemenesSovereignDictionary','KhaemenesLexiconExpansion','KhaemenesHigherLearningLexicon','KhaemenesTransliteration','KhaemenesSovereignTranslate','KhaemenesReviewPolicy'];
 const files=['khaemenes-campus-phrases.js','sovereign-dictionary.generated.js','khaemenes-lexicon-expansion.js','khaemenes-higher-learning-lexicon.js','khaemenes-transliteration.js','khaemenes-interlingual-core.js','khaemenes-review-policy.js'];
 const loaded=[],window={dispatchEvent(){}};
 if(existing)window.KhaemenesSovereignTranslate={listLocalEntries(){},old:true};
 const document={currentScript:{src:'https://example.test/assets/loader.js'},createElement(){return {handlers:{},addEventListener(n,f){this.handlers[n]=f}}},head:{appendChild(tag){const file=new URL(tag.src).pathname.split('/').pop();loaded.push(file);queueMicrotask(()=>{if(file===missing)return tag.handlers.error();window[names[files.indexOf(file)]]=file===files[5]?{listLocalEntries(){},dictionary:window.KhaemenesSovereignDictionary}:{};tag.handlers.load()})}}};
 vm.runInNewContext(code,{window,document,URL,CustomEvent:class {}});
 return {window,loaded,files};
}
test('default loads all resources in dependency order',async()=>{const f=fixture();const r=await f.window.KhaemenesTranslatorLoader.ensure();assert.equal(r.mode,'complete');assert.deepEqual(f.loaded,f.files);assert.equal(r.canonicalCore,true)});
test('explicit base mode remains available',async()=>{const f=fixture();const r=await f.window.KhaemenesTranslatorLoader.ensure({full:false});assert.equal(r.mode,'base');assert.equal(f.loaded.length,3)});
test('existing core rebuilds after vocabulary loads',async()=>{const f=fixture({existing:true});await f.window.KhaemenesTranslatorLoader.ensure();assert.equal(f.window.KhaemenesSovereignTranslate.old,undefined);assert.equal(f.window.KhaemenesSovereignTranslate.dictionary,f.window.KhaemenesSovereignDictionary)});
test('missing full resource preserves existing core',async()=>{const f=fixture({existing:true,missing:'sovereign-dictionary.generated.js'});const r=await f.window.KhaemenesTranslatorLoader.ensure();assert.equal(f.window.KhaemenesSovereignTranslate.old,true);assert.ok(r.records.some(x=>x.state==='skipped-incomplete-resources'))});
test('concurrent full request follows base request',async()=>{const f=fixture();const a=f.window.KhaemenesTranslatorLoader.ensure({full:false});const b=f.window.KhaemenesTranslatorLoader.ensure();await a;assert.equal((await b).mode,'complete');assert.ok(f.window.KhaemenesSovereignTranslate.dictionary)});
