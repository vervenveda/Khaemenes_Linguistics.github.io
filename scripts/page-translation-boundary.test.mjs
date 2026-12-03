import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
const source=readFileSync("assets/vnv-language.js","utf8");
new vm.Script(source);
assert.match(source,/publicSources\.get\(el\)/);
assert.match(source,/generation!==translationGeneration/);
// Historical machine-cache storage remains prohibited; only the approved public candidate store is allowed.
assert.doesNotMatch(source,/localStorage\.(?:getItem|setItem)\(LANG_CACHE_KEY/);
assert.match(source,/if\(lang==="en"\|\|!eligiblePublicSource\(element,source,field\)\)return/);
assert.match(source,/sourceType:"public-rendered-text"/);
assert.match(source,/status:"unreviewed-page-translation"/);
assert.equal((source.match(/localStorage\.setItem\(PAGE_PAIRS_KEY/g)||[]).length,1);
const slice=source.slice(source.indexOf("const publicSources=new WeakMap()"),source.indexOf("function vocabularyCaptureStatus()"));
const stored=new Map(),elements=[];
const document={querySelectorAll(){return elements}};
const localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
const ctx=vm.createContext({document,localStorage,lang:"fr",location:{pathname:"/public/"},normalize:s=>String(s).trim(),ignored:()=>false,importedPublicDraft:()=>null,retainedPublicDraft:()=>null,translationEvidence:()=>"curated-public-copy",queueMicrotask:()=>{}});
vm.runInContext(slice,ctx);
function element(text,{marked=true,privateNode=false}={}){
 return {isConnected:true,children:[],textContent:text,closest:()=>privateNode?{}:null,hasAttribute:key=>key==="data-i18n-public"&&marked,getAttribute:()=>null};
}
const approved=element("Public phrase"),unmarked=element("Synthetic unmarked",{marked:false}),privateNode=element("Synthetic private",{privateNode:true}),changed=element("Original public text"),sensitive=element("12345678");
elements.push(approved,unmarked,privateNode,changed,sensitive);
Object.assign(ctx,{approved,unmarked,privateNode,changed,sensitive});
vm.runInContext('capturePublicSources(); changed.textContent="Synthetic changed text"; rememberPagePair("Public phrase","Phrase publique",approved); rememberPagePair("Synthetic unmarked","Unmarked translation",unmarked); rememberPagePair("Synthetic private","Private translation",privateNode); rememberPagePair("Synthetic changed text","Changed translation",changed); rememberPagePair("12345678","Sensitive translation",sensitive); flushPageCandidates();',ctx);
const rows=JSON.parse(stored.get("vnv_page_dictionary_candidates_v1"));
assert.deepEqual(Object.keys(rows),["fr|Public phrase"]);
assert.equal(rows["fr|Public phrase"].status,"unreviewed-page-translation");
assert.equal(rows["fr|Public phrase"].sourceType,"public-rendered-text");
assert.match(source,/if\(eligible\)missing\.add\(source\)/);
const worker=readFileSync("service-worker.js","utf8");
new vm.Script(worker);
assert.match(worker,/RUNTIME_LIMIT=400/);
assert.match(worker,/request\.headers\.has\('Authorization'\)/);
assert.match(worker,/self\.registration\.scope/);
console.log("PAGE_TRANSLATION_BOUNDARY=PASS (source contract only)");
