import fs from 'node:fs';
import {createHash} from 'node:crypto';
const bytes=fs.readFileSync(new URL('../data/vocabulary-federation-expanded-discovery.v1.json',import.meta.url));
const m=JSON.parse(bytes);
if(m.schema!=='khaemenes-expanded-vocabulary-discovery-v1'||m.runtimeAuthority!==false||m.publicationApproved!==false||m.status!=='discovered-not-content-reviewed'||!Array.isArray(m.repositories))throw Error('Discovery authority/schema');
const allowed=new Set(['vervenveda/Khaemenes_Higher_Learning.github.io','vervenveda/Khaemenes_Middle.github.io','vervenveda/bazaarart.github.io','vervenveda/the_refrain.github.io','vervenveda/myartgallery.github.io']);
const seen=new Set(),summary=[];
for(const r of m.repositories){
 if(!allowed.has(r.repository)||seen.has(r.repository)||!/^[a-f0-9]{40}$/.test(r.sourceTree)||!Array.isArray(r.files))throw Error('Repository identity');
 seen.add(r.repository);
 const paths=new Set(),formats={};
 for(const f of r.files){
  if(typeof f.path!=='string'||f.path.startsWith('/')||f.path.split('/').some(x=>x==='..'||x==='.')||paths.has(f.path)||!/(?:vocab|lexicon|glossar|dictionary|terminolog)/i.test(f.path)||!['json','js','mjs','csv','html'].includes(f.format)||!f.path.endsWith('.'+f.format)||!/^[a-f0-9]{40}$/.test(f.blobSha)||f.reviewStatus!=='discovered-not-content-reviewed')throw Error('Invalid discovery path');
  paths.add(f.path);formats[f.format]=(formats[f.format]||0)+1;
 }
 summary.push({repository:r.repository,sourceTree:r.sourceTree,files:paths.size,formats});
}
if(seen.size!==allowed.size)throw Error('Repository inventory incomplete');
console.log(JSON.stringify({schema:'khaemenes-expanded-vocabulary-discovery-report-v1',manifestSha256:createHash('sha256').update(bytes).digest('hex'),runtimeAuthority:false,publicationApproved:false,repositories:summary,totals:{repositories:seen.size,files:summary.reduce((n,r)=>n+r.files,0),json:summary.reduce((n,r)=>n+(r.formats.json||0),0)},limitations:['Filename discovery only, not source content review or upstream freshness validation in CI.','Zero filename matches do not establish absence of vocabulary in lessons, tools or embedded assets.','No ingestion or promotion.']},null,2));
