import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {hasCampusAnchor,principalRouteReachable} from "./principal-route-reachability.mjs";
const root=new URL("../",import.meta.url),read=p=>readFileSync(new URL(p,root),"utf8"),exists=p=>existsSync(new URL(p,root));
const topology=JSON.parse(read("data/course-topology.json")),home=read("index.html");
test("all actual principal routes reachable from homepage via direct or registered entrance",()=>{
 for(const route of topology.principal_routes)assert.ok(principalRouteReachable({home,route,read,exists}),route.id);
});
test("all three repaired routes actually traverse registered language directories",()=>{
 for(const id of ["german","arabic","russian"]){const r=topology.principal_routes.find(x=>x.id===id);assert.ok(hasCampusAnchor(home,"index.html",r.public_entrance));assert.ok(hasCampusAnchor(read(r.public_entrance),r.public_entrance,r.learner_experience));}
});
test("missing second hop or unregistered path cannot pass",()=>{
 const route={learner_experience:"course/index.html",public_entrance:"world/index.html"};
 const input={home:'<a href="./world/">World</a>',route,exists:()=>true,read:()=>'<a href="../course/">Course</a>'};
 assert.ok(principalRouteReachable(input));assert.ok(!principalRouteReachable({...input,read:()=>'<a href="../other/">Other</a>'}));
 assert.ok(!principalRouteReachable({...input,home:'<a href="./other/">Other</a>'}));
 assert.ok(!principalRouteReachable({...input,exists:p=>p!=="course/index.html"}));
});
test("comments, script strings, data-href, external hosts, query and fragment links do not pass",()=>{
 for(const markup of ['<!-- <a href="./course/">x</a> -->','<script>const s=\'<a href="./course/">x</a>\'</script>','<a data-href="./course/">x</a>','<a href="https://example.test/Khaemenes_Linguistics.github.io/course/">x</a>','<a href="./course/?wrong=1">x</a>','<a href="./course/#wrong">x</a>','<base href="https://example.test/"><a href="./course/">x</a>'])assert.ok(!hasCampusAnchor(markup,"index.html","course/index.html"),markup);
 assert.ok(hasCampusAnchor("<a href='./course/index.html'>x</a>","index.html","course/index.html"));
});
