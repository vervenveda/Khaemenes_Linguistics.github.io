/* Read-only offline inventory. Executes only repository-owned static seed modules in an isolated VM.
 * No localStorage, private exports, network, release approval or publication. */
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
const LANGS=["es","fr","ar","zh","de","ru","pt","hi","ja","ko","it","bn"];
const root=new URL("../",import.meta.url);
const paths=["data/sovereign-dictionary.v1.json","assets/khaemenes-campus-phrases.js","assets/khaemenes-lexicon-expansion.js","assets/khaemenes-higher-learning-lexicon.js"];
export function inventoryPublicPairs(){
 const files=paths.map(path=>{const bytes=readFileSync(new URL(path,root));return {path,bytes,blobSha:createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")}});
 const dictionary=JSON.parse(files[0].bytes.toString("utf8")),window=Object.create(null);
 const context=vm.createContext({window},{codeGeneration:{strings:false,wasm:false}});
 for(const file of files.slice(1))vm.runInContext(file.bytes.toString("utf8"),context,{timeout:1000,filename:file.path});
 const seed=window.KhaemenesSovereignSeeds,academic=window.KhaemenesLexiconExpansion.entries,higher=window.KhaemenesHigherLearningLexicon.entries;
 const pairs=[],add=(source,to,translation,path,editorialStatus)=>{
  if(typeof source!=="string"||!source.trim()||typeof translation!=="string"||!translation.trim()||!LANGS.includes(to))throw Error("invalid_public_pair");
  pairs.push({source:source.normalize("NFC").trim(),to,translation:translation.normalize("NFC").trim(),path,editorialStatus,blobSha:files.find(f=>f.path===path).blobSha});
 };
 for(const [i,entries] of [[0,dictionary.entries],[2,academic],[3,higher]])for(const e of entries)for(const [to,value] of Object.entries(e.translations||{}))add(e.term,to,value,paths[i],e.editorial?.translationStatus||"unreviewed");
 for(const to of LANGS)for(const [source,row] of Object.entries(seed.phrases[to]||{}))add(source,to,row.text,paths[1],row.status);
 const byLanguage=LANGS.map(to=>{
  const rows=pairs.filter(r=>r.to===to),keys=new Map();
  for(const r of rows){const forms=keys.get(r.source)||new Set();forms.add(r.translation);keys.set(r.source,forms);}
  return {to,campus:rows.filter(r=>r.path===paths[1]).length,dictionary:rows.filter(r=>r.path===paths[0]).length,academic:rows.filter(r=>r.path===paths[2]||r.path===paths[3]).length,unique:keys.size,variantKeys:[...keys.values()].filter(v=>v.size>1).length};
 });
 const terms=[...new Set([...academic,...higher].map(e=>e.term.normalize("NFC").trim()))].sort();
 return {schema:"khaemenes-public-translation-inventory-v1",scope:"four canonical Linguistics public source packs only",sources:files.map(({path,blobSha})=>({path,blobSha})),sourcePairOccurrences:pairs.length,distinctPairKeys:byLanguage.reduce((n,r)=>n+r.unique,0),byLanguage,academicSourceRecords:academic.length+higher.length,academicDistinctTerms:terms.length,academicTerms:terms,editorialNotice:"Source availability only; not independent verification or live coverage.",pairs};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const result=inventoryPublicPairs();if(!process.argv.includes("--pairs"))delete result.pairs;console.log(JSON.stringify(result,null,2));}
