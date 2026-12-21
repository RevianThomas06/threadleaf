const test=require("node:test"),a=require("node:assert/strict"),T=require("./engine.cjs");
const demo=()=>T.demo.reduce((ns,n)=>T.add(ns,n),[]);
test("captures note without rewriting text and normalizes tags",()=>{const [n]=T.add([],{title:"Decision Log",body:"A decision.\n  Follow-up.",tags:" Alpha, alpha, Data Ops",kind:"quick"});a.equal(n.body,"A decision.\n  Follow-up.");a.deepEqual(n.tags,["alpha","data-ops"]);a.equal(n.kind,"quick");});
test("rejects duplicates across spacing and case",()=>a.throws(()=>T.add(T.add([],{title:"A",body:"Some text"}),{title:"B",body:" SOME  text "}),/same text/));
test("keeps separate IDs for repeated titles",()=>{const n=T.add(T.add([],{title:"Plan",body:"One page"}),{title:"Plan",body:"Another page"});a.deepEqual(n.map(x=>x.id),["plan","plan-2"]);a.equal(T.resolve(n,"Plan"),null);});
test("includes original evidence line for onboarding",()=>{const n=demo();const hits=T.search(n,"What did we decide about onboarding?");a.ok(hits.some(x=>x.id==="onboarding-pilot-decision"&&x.line===1&&x.quote.includes("20-person")));});
test("ranks budget evidence first",()=>{const hit=T.search(demo(),"What is the workshop budget?")[0];a.equal(hit.id,"analytics-workshop-budget");a.equal(hit.line,1);a.match(hit.quote,/12,000/);});
test("unmatched or stop-word queries do not fabricate an answer",()=>{a.deepEqual(T.search(demo(),"orbital propulsion"),[]);a.deepEqual(T.search(demo(),"what is it"),[]);});
test("flags unresolved links and truly isolated notes",()=>{const n=demo();const issues=T.health(n);a.ok(issues.some(x=>x.kind==="Unresolved link"&&x.detail==="Demo image checklist"));a.ok(issues.some(x=>x.kind==="Isolated note"&&x.id==="analytics-workshop-budget"));a.ok(!issues.some(x=>x.kind==="Isolated note"&&x.id==="prototype-test-plan"));});
test("topic groups and wiki export are generated from tags",()=>{const g=T.topics(demo()).find(g=>g.tag==="onboarding");a.equal(g.items.length,2);a.match(T.wiki(demo()),/## onboarding[\s\S]+Onboarding pilot decision/);});
test("backup round trip retains IDs and note text",()=>{const notes=demo();a.deepEqual(T.importBackup(JSON.parse(JSON.stringify({schema:1,notes}))),notes);});
test("rejects malformed backups and duplicate IDs",()=>{a.throws(()=>T.importBackup({schema:0,notes:[]}));const notes=demo();notes[1].id=notes[0].id;a.throws(()=>T.importBackup({schema:1,notes}));});
test("enforces capture bounds",()=>{a.throws(()=>T.add([],{title:"Bad",body:" ".repeat(10)}));a.throws(()=>T.add([],{title:"Big",body:"x".repeat(T.CHARS+1)}));});


test("topic-scoped citations preserve line provenance",()=>{
 const notes=demo(),res=T.search(notes,"onboarding","research");
 a.ok(res.length>0);
 for(const r of res){const n=notes.find(x=>x.id===r.id);a.ok(n.tags.includes("research"));a.ok(n.body.split("\n")[r.line-1].includes(r.quote))}
 a.deepEqual(T.search(notes,"onboarding","missing"),[]);
});
