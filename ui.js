(()=>{
"use strict";
const T=Threadleaf,$=id=>document.getElementById(id),key="threadleaf.notebook.v1";
let notes=[],tab="Explore",query="",ran=false,selected=null,highlight=0,mode="source",storageOk=true;
const mk=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,action,cls)=>{const b=mk("button",text,cls);b.type="button";b.addEventListener("click",action);return b;};
const box=(title,desc)=>{const p=mk("section",null,"panel");p.append(mk("h2",title));if(desc)p.append(mk("p",desc,"sub"));return p;};
const group=(...items)=>{const el=mk("div",null,"tools");el.append(...items);return el;};
const empty=s=>mk("p",s,"empty");
const flash=(t,error=false)=>{$("notice").textContent=t;$("notice").dataset.error=String(error);};
try{const s=localStorage.getItem(key);if(s)notes=T.importBackup(JSON.parse(s));else notes=T.demo.reduce((a,n)=>T.add(a,n),[]);}
catch(e){storageOk=false;flash("Saved notes could not be loaded. Changes will stay in memory in this tab; you can still export them.",true);}
function persist(v){if(!storageOk){notes=v;return " Changes are in memory only; export a backup.";}try{localStorage.setItem(key,JSON.stringify({schema:1,notes:v}));}catch(e){throw Error("Browser storage is full or unavailable. Existing saved notes were not replaced.");}notes=v;return "";}
function go(next){tab=next;flash("");render();}
function open(id,line=0){selected=id;highlight=line;go("Library");if(line){const el=$("note-line-"+line);if(el)el.scrollIntoView({block:"nearest"});}}
function noteLink(n){const link=btn(n.title,()=>open(n.id),"note-link");link.append(mk("small",n.date+" · "+(n.kind==="quick"?"Quick log":(n.tags.join(", ")||"No tags"))));return link;}
function copyFile(name,data,type){const u=URL.createObjectURL(new Blob([data],{type}));const a=mk("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);}
function input(form,id,label,tag="input",placeholder=""){const l=mk("label",label,"label");l.htmlFor=id;const x=mk(tag);x.id=id;x.placeholder=placeholder;form.append(l,x);return x;}
function render(){
 const stats=$("stats");stats.replaceChildren();
 for(const [s,n] of [["Notes",notes.length],["Topics",T.topics(notes).length],["Checks",T.health(notes).length]]){const m=mk("div",null,"metric");m.append(mk("b",n),document.createTextNode(s));stats.append(m);}
 const nav=$("nav");nav.replaceChildren();
 for(const name of ["Explore","Capture","Library","Topics","Health"]){const b=btn(name,()=>go(name));b.setAttribute("aria-pressed",String(tab===name));nav.append(b);}
 const el=$("view");el.replaceChildren();if(tab==="Explore")explore(el);else if(tab==="Capture")capture(el);else if(tab==="Library")library(el);else if(tab==="Topics")topics(el);else health(el);
}
let tag="";
function explore(el){
 const layout=mk("div",null,"layout"),p=box("Search your notes","Ask in your own words. Threadleaf returns matching passages and never invents an answer.");
 const form=mk("form",null,"search"), i=mk("input");i.setAttribute("aria-label","Question about your notes");i.id="query";i.placeholder="What did we decide about onboarding?";i.maxLength=240;i.value=query;
 const submit=mk("button","Find evidence","primary");submit.type="submit";form.append(i,submit);form.addEventListener("submit",e=>{e.preventDefault();query=i.value.trim();ran=true;render();$("query").focus();});const tags=[...new Set(notes.flatMap(n=>n.tags))].sort();
 if(!tags.includes(tag))tag="";
 const facet=mk('select');facet.id='topic';facet.setAttribute('aria-label','Search within topic');
 facet.add(new Option('All topics',''));tags.forEach(t=>facet.add(new Option('#'+t,t)));
 facet.value=tag;
 facet.onchange=()=>{tag=facet.value;query=i.value.trim();ran=!!query;render();$('topic').focus()};
 form.prepend(facet);p.append(form);
 p.append(group(...["What did we decide about onboarding?","What is the workshop budget?","What verification email risks should we test?"].map(q=>btn(q,()=>{query=q;ran=true;render();$("query").focus();},"quiet"))));
 if(ran){
  const results=T.search(notes,query,tag);
  if(!results.length)p.append(empty(query?"No matching evidence. Try a specific project name or phrase, or add a relevant source.":"Enter a question to search your notes."));
  else{const stack=mk("div",null,"stack");stack.append(mk("h3","Matching evidence · "+results.length));stack.append(btn('Save cited passages',()=>{
 const text=results.map(r=>r.title+" · line "+r.line+"\n"+r.quote).join("\n\n");
 copyFile('threadleaf-evidence.txt',query+"\n"+(tag?"Topic: "+tag:"All topics")+"\n\n"+text,"text/plain;charset=utf-8");
 },"quiet"));for(const r of results){const row=mk("article",null,"result");row.append(mk("h3",r.title),mk("blockquote",r.quote),btn("Open source · line "+r.line,()=>open(r.id,r.line),"citation"));stack.append(row);}p.append(stack);}
 }else p.append(empty("Try one of the sample questions. The starter notebook contains fictional notes."));
 const side=mk("aside"), about=box("Start here","Capture an idea or import Markdown. Add tags to build topic pages, and use [[Note title]] to connect notes.");
 about.append(group(btn("Capture a note",()=>go("Capture"),"primary"),btn("Open topic wiki",()=>go("Topics"))));
 const data=box("Backups & export","Notes are stored in this browser, not sent to a server. Export them to move to another device.");data.append(group(btn("Download JSON backup",()=>copyFile("threadleaf-backup.json",JSON.stringify({schema:1,notes},null,2),"application/json")),btn("Export Markdown wiki",()=>copyFile("threadleaf-wiki.md",T.wiki(notes),"text/markdown"))));
 const file=input(data,"restore","Restore a JSON backup");file.type="file";file.accept=".json,application/json";file.addEventListener("change",async()=>{try{const f=file.files?.[0];if(!f)return;if(f.size>7_000_000)throw Error("Backup is too large.");const imported=T.importBackup(JSON.parse(await f.text()));if(!window.confirm("Replace the current notebook with this backup ("+imported.length+" notes)?"))return;const msg=persist(imported);selected=null;render();flash("Backup restored."+msg);}catch(e){flash(e.message,true);}finally{file.value="";}});
 data.append(group(btn("Start with an empty notebook",()=>{if(!window.confirm("Remove all notes from this browser? Export a backup first if you want to keep them."))return;try{const msg=persist([]);selected=null;query="";ran=false;render();flash("Notebook cleared."+msg);}catch(e){flash(e.message,true);}},"quiet")));
 side.append(about,data);layout.append(p,side);el.append(layout);
}
function capture(el){
 const layout=mk("div",null,"layout"),p=box("Capture a note","Keep the original text intact. Topic pages and search results are generated from it.");
 const modes=group(...[["Source note","source"],["Quick log","quick"]].map(([label,k])=>{const b=btn(label,()=>{const fields=[$("title").value,$("body").value,$("tags").value];mode=k;render();["title","body","tags"].forEach((id,i)=>{$(id).value=fields[i];});$("title").focus();},mode===k?"primary":"");b.setAttribute("aria-pressed",String(mode===k));return b;}));
 const f=mk("form"),title=input(f,"title","Title","input","e.g. Prototype planning"),body=input(f,"body","Note text","textarea","Paste a note or record a decision"),tag=input(f,"tags","Tags (comma separated)","input","onboarding, product");
 title.required=true;title.maxLength=110;body.required=true;body.maxLength=T.CHARS;
 const save=mk("button",mode==="quick"?"Save quick log":"Save source note","primary");save.type="submit";f.append(group(save));
 f.addEventListener("submit",e=>{e.preventDefault();try{const next=T.add(notes,{title:title.value,body:body.value,tags:tag.value,kind:mode});const msg=persist(next);open(next.at(-1).id);flash("Note saved."+msg);}catch(err){flash(err.message,true);}});
 p.append(modes,f);
 const imp=box("Import text files","Choose .md or .txt files. They become source notes; the original files are not modified.");
 const x=input(imp,"import","Choose files");x.type="file";x.accept=".md,.txt,text/plain,text/markdown";x.multiple=true;
 const importTag=input(imp,"importtag","Tags for imported notes","input","Optional");
 x.addEventListener("change",async()=>{
  x.disabled=true;
  try{let next=notes,errors=[],done=0;for(const f of Array.from(x.files||[]).slice(0,20)){try{if(!/\.(md|txt)$/i.test(f.name)||f.size>100_000)throw Error("unsupported or oversized file");next=T.add(next,{title:f.name.replace(/\.(md|txt)$/i,""),body:await f.text(),tags:importTag.value});done++;}catch(e){errors.push(f.name+": "+e.message);}}
  const msg=done?persist(next):"";render();flash("Imported "+done+" file(s)."+msg+(errors.length?" Skipped: "+errors.join(" · "):""),!!errors.length);}catch(e){flash(e.message,true);}finally{x.disabled=false;x.value="";}
 });
 layout.append(p,imp);el.append(layout);
}
function library(el){
 const layout=mk("div",null,"layout"),p=box("Source library","Search results cite these saved originals line by line.");
 const n=notes.find(x=>x.id===selected)||notes[0];
 if(!n)p.append(empty("There are no notes yet."));else{
  p.append(mk("h3",n.title),mk("p",n.date+" · "+(n.kind==="quick"?"Quick log":"Source note"),"muted"));
  const chips=mk("div",null,"chips");for(const t of n.tags)chips.append(mk("span",t,"chip"));p.append(chips);
  const lines=mk("ol",null,"line-list");n.body.split("\n").forEach((s,i)=>{const line=mk("li",s,i+1===highlight?"active":"");line.id="note-line-"+(i+1);lines.append(line);});p.append(lines);
  const links=T.refs(n);if(links.length){p.append(mk("p","Links","label"));p.append(group(...links.map(r=>{const a=T.resolve(notes,r);return a?btn(a.title,()=>open(a.id)):mk("span","Unresolved: "+r,"chip warn");})));}
  const tf=mk("form"), tag=input(tf,"edit-tags","Set tags (original text stays unchanged)");tag.value=n.tags.join(", ");const save=mk("button","Save tags");save.type="submit";tf.append(group(save));p.append(tf);
  tf.addEventListener("submit",e=>{e.preventDefault();try{const clean=T.add([],{title:n.title,body:n.body,tags:tag.value})[0].tags;const msg=persist(notes.map(x=>x.id===n.id?{...x,tags:clean}:x));render();flash("Tags updated."+msg);}catch(err){flash(err.message,true);}});
  p.append(group(btn("Remove this note",()=>{if(!window.confirm("Remove \""+n.title+"\" from this notebook?"))return;try{const msg=persist(notes.filter(x=>x.id!==n.id));selected=null;highlight=0;render();flash("Note removed."+msg);}catch(e){flash(e.message,true);}},"quiet")));
 }
 const side=box("All notes",notes.length+" saved");const list=mk("div",null,"note-list");list.append(...notes.map(noteLink));side.append(list,group(btn("Add a note",()=>go("Capture"),"primary")));layout.append(p,side);el.append(layout);
}
function topics(el){
 const p=box("Topic wiki","Tag groups stay up to date when you capture a note or change its tags.");const groups=T.topics(notes);
 if(!groups.length)p.append(empty("Add tags to your notes to create topic pages."));
 const stack=mk("div",null,"stack");for(const g of groups){const card=mk("article",null,"item");card.append(mk("h3",g.tag+" · "+g.items.length));const list=mk("div",null,"note-list");list.append(...g.items.map(noteLink));card.append(list);stack.append(card);}p.append(stack);el.append(p);
}
function health(el){
 const p=box("Notebook health","Review unresolved [[links]], missing tags, and notes with no connection to the rest of the wiki.");
 const issues=T.health(notes), stack=mk("div",null,"stack");
 if(!issues.length)p.append(empty(notes.length?"No issues found by these checks.":"Add notes to run health checks."));
 for(const i of issues){const n=notes.find(x=>x.id===i.id),card=mk("article",null,"issue");card.append(mk("h3",i.kind),mk("p",i.detail,"muted"),group(btn(n.title,()=>open(n.id),"citation")));stack.append(card);}p.append(stack);el.append(p);
}
render();
})();