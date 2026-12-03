/* Verify explicit static anchor routes within the canonical campus. */
const base=new URL("https://vervenveda.com/Khaemenes_Linguistics.github.io/");
function canonical(url){
 if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname)||url.username||url.password||url.search||url.hash)return null;
 const path=url.pathname.slice(base.pathname.length);
 return path.endsWith("/")?path+"index.html":path;
}
export function hasCampusAnchor(html,from,target){
 const source=new URL(from,base);
 // Do not count comments, script strings, templates or inert markup as navigation.
 const markup=html.replace(/<!--[\s\S]*?-->/g,"").replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"");
 if(/<base\b/i.test(markup))return false;
 for(const anchor of markup.matchAll(/<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)){
  const href=anchor[0].match(/\s+href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  if(!href)continue;
  try{if(canonical(new URL(href[1]??href[2],source))===target)return true;}catch{}
 }
 return false;
}
export function principalRouteReachable({home,route,read,exists}){
 const learner=String(route.learner_experience||"").split(/[?#]/)[0];
 if(!learner||!exists(learner))return false;
 if(hasCampusAnchor(home,"index.html",learner))return true;
 const entrance=route.public_entrance;
 if(typeof entrance!=="string"||!entrance||entrance===learner||!exists(entrance))return false;
 return hasCampusAnchor(home,"index.html",entrance)&&hasCampusAnchor(read(entrance),entrance,learner);
}
