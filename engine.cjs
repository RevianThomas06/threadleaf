(function(root){
"use strict";
const MAX=120, CHARS=24000;
const STOP=new Set("a an am and are as at be by can did do does for from had has have how i in into is it its me my of on or our so that the their this to was we were what when where which who will with would you your all tell about find show".split(" "));
const ALIAS={decide:"decision",decided:"decision",decisions:"decision",chose:"decision",chosen:"decision",costs:"cost",prices:"cost",price:"cost",priced:"cost",budget:"cost",blocked:"blocker",blockers:"blocker",risks:"risk",tests:"test",tested:"test"};
const clean=s=>String(s??"").replace(/\r\n?/g,"\n");
const norm=s=>clean(s).normalize("NFKC").toLowerCase();
const words=s=>Array.from(norm(s).matchAll(/[\p{L}\p{N}]+/gu),m=>m[0]).filter(x=>x.length>1&&!STOP.has(x)).map(x=>Object.prototype.hasOwnProperty.call(ALIAS,x)?ALIAS[x]:x);
const tags=s=>Array.from(new Set((Array.isArray(s)?s:clean(s).split(",")).map(x=>norm(x).trim().replace(/\s+/g,"-")).filter(x=>/^[\p{L}\p{N}_-]{1,28}$/u.test(x)))).slice(0,8);
const slug=s=>norm(s).replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"").slice(0,65)||"untitled";
const fold=s=>norm(s).trim().replace(/\s+/g," ");
function add(notes,input) {
 if(notes.length>=MAX)throw Error("This notebook has reached 120 notes. Export a backup before removing anything.");
 const title=clean(input.title).trim().slice(0,110), body=clean(input.body);
 if(!title||!body.trim())throw Error("Add a title and some note text.");
 if(body.length>CHARS)throw Error("This note exceeds the 24,000-character limit.");
 const key=fold(body);
 if(notes.some(n=>fold(n.body)===key))throw Error("A note with the same text already exists.");
 let id=slug(title),i=2; while(notes.some(n=>n.id===id))id=slug(title)+"-"+i++;
 return [...notes,{id,title,body,tags:tags(input.tags),kind:input.kind==="quick"?"quick":"source",date:/^\d{4}-\d{2}-\d{2}$/.test(input.date||"")?input.date:new Date().toISOString().slice(0,10)}];
}
function importBackup(raw){
 if(!raw||raw.schema!==1||!Array.isArray(raw.notes)||raw.notes.length>MAX)throw Error("This is not a valid Threadleaf backup.");
 const ids=new Set();
 return raw.notes.reduce((acc,n)=>{
  if(!n||typeof n.id!=="string"||n.id.length>75||!/^[\p{L}\p{N}-]+$/u.test(n.id)||ids.has(n.id)||typeof n.title!=="string"||typeof n.body!=="string")throw Error("This backup contains an invalid note.");
  const next=add(acc,n); next[next.length-1].id=n.id;ids.add(n.id);return next;
 },[]);
}
function refs(n){return Array.from(new Set(Array.from(n.body.matchAll(/\[\[([^\]\n]+)\]\]/g),m=>m[1].trim()).filter(Boolean)));}
function resolve(notes,name){const key=fold(name), exact=notes.filter(n=>fold(n.title)===key);if(exact.length===1)return exact[0];if(exact.length>1)return null;return notes.find(n=>n.id===name)||null;}
function topics(notes){
 const groups=new Map();
 notes.forEach(n=>n.tags.forEach(t=>{if(!groups.has(t))groups.set(t,[]);groups.get(t).push(n);}));
 return [...groups].map(([tag,items])=>({tag,items})).sort((a,b)=>b.items.length-a.items.length||a.tag.localeCompare(b.tag));
}
function health(notes){
 const connected=new Set(), issues=[];
 for(const n of notes){
  if(!n.tags.length)issues.push({id:n.id,kind:"Missing tags",detail:"Add tags to surface this note in the topic wiki."});
  for(const ref of refs(n)){const target=resolve(notes,ref);if(!target)issues.push({id:n.id,kind:"Unresolved link",detail:ref});else if(target.id!==n.id){connected.add(n.id);connected.add(target.id);}}
 }
 for(const n of notes){if(!connected.has(n.id)&&!n.tags.some(t=>notes.some(m=>m.id!==n.id&&m.tags.includes(t))))issues.push({id:n.id,kind:"Isolated note",detail:"No shared topic or resolved link to another note."});}
 return issues;
}
function search(notes,query,tag=""){
 // Apply the facet before term weighting and top-k selection.
 if(tag) notes=notes.filter(note=>note.tags.includes(tag));
 const qs=[...new Set(words(query))].slice(0,18);
 if(!qs.length||!notes.length)return [];
 const docs=notes.map(n=>({n,meta:new Set(words(n.title+" "+n.tags.join(" "))),all:new Set(words(n.title+" "+n.tags.join(" ")+" "+n.body))}));
 let weights=new Map(qs.map(w=>[w,1+Math.log((docs.length+1)/(1+docs.filter(d=>d.all.has(w)).length))]));
 let candidates=[];
 for(const d of docs){
  const lines=d.n.body.split("\n");
  lines.forEach((content,i)=>{
   if(!content.trim()||/^\s*#{1,6}\s/.test(content))return;
   const line=new Set(words(content)), near=new Set(words([lines[i-1],content,lines[i+1]].filter(Boolean).join(" ")));
   const direct=qs.filter(w=>line.has(w)), around=qs.filter(w=>near.has(w)), meta=qs.filter(w=>d.meta.has(w));
   if(!direct.length)return;
   const full=new Set([...direct,...around,...meta]);
   if(qs.length>=3&&full.size<2)return;
   const score=direct.reduce((s,w)=>s+2*weights.get(w),0)+around.length*.55+meta.length*.75+(full.size/qs.length)*2;
   candidates.push({id:d.n.id,title:d.n.title,line:i+1,quote:content.trim(),matched:direct,score});
  });
 }
 candidates.sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)||a.line-b.line);
 const selected=[];let count=new Map();
 for(const c of candidates){if((count.get(c.id)||0)>=2)continue;selected.push(c);count.set(c.id,(count.get(c.id)||0)+1);if(selected.length===5)break;}
 return selected;
}
function wiki(notes){
 let out="# Threadleaf topic wiki\n\nGenerated from "+notes.length+" notes. Original note files are not changed.\n";
 for(const g of topics(notes)){out+="\n## "+g.tag+"\n\n";for(const n of g.items)out+="- "+n.title.replace(/\n/g," ")+" ("+n.id+", "+n.date+")\n";}
 out+="\n## Sources\n";for(const n of notes)out+="\n### "+n.title.replace(/\n/g," ")+"\n\n"+n.body.split("\n").map(l=>"> "+l).join("\n")+"\n";
 return out;
}
const demo=[
{title:"Onboarding pilot decision",date:"2026-12-10",tags:"onboarding, product",body:"Decision: pilot a shorter sign-up flow with a 20-person test group before changing production.\nSuccess criteria: at least 70% of testers complete account setup without help.\nOpen risk: users may miss the verification email; test resending and expired links.\nRelated: [[Prototype test plan]]."},
{title:"Prototype test plan",date:"2026-12-11",tags:"onboarding, research",body:"Recruit 20 testers: half on phones, half on laptops.\nOnboarding tests cover delayed verification emails and incomplete profiles.\nLog each failed step and the recovery action taken. Do not record real customer data.\nRelated: [[Onboarding pilot decision]]."},
{title:"Analytics workshop budget",date:"2026-12-09",tags:"budget, operations",body:"Decision: cap the analytics workshop budget at INR 12,000.\nCost estimate: INR 7,500 for the room and INR 3,000 for snacks.\nAsk for written quotes before booking a venue."},
{title:"Portfolio release checklist",date:"2026-12-12",tags:"product, portfolio",body:"Run the demo with fictional data. Check the mobile layout and the setup commands.\nBefore publishing, clear secrets and confirm exactly who can view the project.\nDraft reference: [[Demo image checklist]]."}
];
const api={MAX,CHARS,add,importBackup,refs,resolve,topics,health,search,wiki,demo};
if(typeof module==="object"&&module.exports)module.exports=api;else root.Threadleaf=api;
})(typeof globalThis==="object"?globalThis:this);
