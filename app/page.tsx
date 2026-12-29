"use client";
import {useState,useRef,useEffect,type ReactNode,type FormEvent} from "react";
import {Search,Plus,Star,Layers,Table2,CodeXml,ListChecks,ChartColumn,Orbit,Feather,KeyRound,LayoutGrid,List,ChevronDown,ArrowDownWideNarrow,X,Check,Download,Copy,RotateCcw,Menu,LockKeyhole,BookOpen,FileCode2,Folder,Trash2,LogOut,ChevronRight,Cloud,ArrowLeft,Play,Pause} from "lucide-react";
import {Preview,categoriesStyle,palette} from "./Preview";
import {categories,type Asset,type Item,type Category,type Input,filename} from "@/lib/model";
import {starters} from "@/lib/starters";

const icons=[Table2,CodeXml,ListChecks,ChartColumn,Orbit,Feather];
const colors=(item:Item)=>categoriesStyle[categories.indexOf(item.category)];
type Session={label:string;role:"owner"|"reader"|"writer"};
type Key={label:string;role:string;id:string};
type Panel="detail"|"editor"|"access"|"docs";
const base="/api/v1";
async function api<T>(path:string,method="GET",body?:unknown,version?:number):Promise<T>{
  const res=await fetch(base+path,{method,cache:"no-store",headers:{"Content-Type":"application/json",...(version?{"If-Match":'"'+version+'"'}:{})},body:body?JSON.stringify(body):undefined});
  const data=await res.json();
  if(!res.ok)throw Error(data.error||"Request failed");
  return data;
}
function Modal({title,children,close,busy}:{title:string;children:ReactNode;close:()=>void;busy:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[]);
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
   <section aria-busy={busy}><header><h2>{title}</h2><button disabled={busy} aria-label="Close" className="icon" onClick={close}><X/></button></header>{children}</section>
 </dialog>
}
function CategoryLine({item}:{item:Item}){
 const i=categories.indexOf(item.category),Icon=icons[i];
 return <span className="category"><Icon size={15} color={palette[i]}/>{item.category}<i/>v{item.version}.0</span>
}
function filterKey(id:string){return "chasse."+id}
const blank:Input={title:"",description:"",category:"Tables",source:""};
const emptyExample='export default function Example() {\n  return <h2>My slide</h2>;\n}';
export default function Home(){
 const [session,setSession]=useState<Session|null>(null);
 const [cloud,setCloud]=useState<Item[]>([]);
 const [saved,setSaved]=useState<string[]>([]);
 const [local,setLocal]=useState<Asset[]>([]);
 const [view,setView]=useState("All assets");
 const [query,setQuery]=useState("");
 const [sort,setSort]=useState("Featured");
 const [list,setList]=useState(false);
 const [menu,setMenu]=useState(false);
 const [panel,setPanel]=useState<Panel|null>(null);
 const [item,setItem]=useState<Asset|null>(null);
 const [editing,setEditing]=useState<Asset|null>(null);
 const [form,setForm]=useState<Input>(blank);
 const [versions,setVersions]=useState<Item[]>([]);
 const [keys,setKeys]=useState<Key[]>([]);
 const [issued,setIssued]=useState("");
 const [playing,setPlaying]=useState(true);
 const [replay,setReplay]=useState(0);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [toast,setToast]=useState("");
 const [link,setLink]=useState(base);
 const search=useRef<HTMLInputElement>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function notify(s:string){setToast(s);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(""),2600)}
 function copy(s:string){navigator.clipboard.writeText(s).then(()=>notify("Copied to clipboard"),()=>setError("Clipboard blocked. Select the text to copy it."))}
 function go(name:string){setView(name);setQuery("");setMenu(false);setError("")}
 function close(){if(busy)return;setPanel(null);setError("");setIssued("");setItem(null);setEditing(null)}
 async function run(work:()=>Promise<void>){if(busy)return;setBusy(true);setError("");try{await work()}catch(e){setError(e instanceof Error?e.message:"Unable to complete the request")}finally{setBusy(false)}}
 async function loadWorkspace(s:Session){
  let next:number|null=0;
  const items:Item[]=[];
  while(next!==null){
   const page:{items:Item[];next:number|null}=await api("/items?cursor="+next);
   items.push(...page.items.filter(i=>!i.builtin));next=page.next;
  }
  const active=s.role==="owner"?(await api<{keys:Key[]}>("/keys")).keys:[];
  setKeys(active);setCloud(items);setSession(s);
 }
 useEffect(()=>{
  setLink(location.origin+base);
  try{
   setSaved(JSON.parse(localStorage.getItem(filterKey("stars"))||"[]"));
   setLocal(JSON.parse(localStorage.getItem(filterKey("drafts"))||"[]"));
   setList(localStorage.getItem(filterKey("layout"))==="list");
  }catch{setError("Your browser could not read saved items.")}
  api<Session|null>("/session").then(s=>{if(s)loadWorkspace(s).catch(()=>setError("Could not load the private workspace. Please reconnect."))},()=>{});
 },[]);
 useEffect(()=>{
  function shortcut(e:KeyboardEvent){if(panel)return;if(e.key==="Escape")setMenu(false);
   if((e.key==="/"||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"))&&document.activeElement!==search.current){e.preventDefault();search.current?.focus()}}
  window.addEventListener("keydown",shortcut);return()=>window.removeEventListener("keydown",shortcut)
 },[panel]);
 function persist<T>(name:string,value:T){
  try{localStorage.setItem(filterKey(name),JSON.stringify(value));return true}catch{setError("Browser storage is full or unavailable. Download a copy first.");return false}
 }
 function star(id:string){
  const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
  if(persist("stars",next))setSaved(next);
 }
 function openPanel(p:Panel){setMenu(false);setPanel(p);setError("");setIssued("")}
 async function openItem(row:Item,v?:number){
  const available=[...local,...starters].find(a=>a.id===row.id);
  setPlaying(true);setVersions([]);
  openPanel("detail");setItem(available||null);
  if(!available)await run(async()=>{
    const [a,history]=await Promise.all([api<Asset>("/items/"+row.id+(v?"/versions/"+v:"")),api<{versions:Item[]}>("/items/"+row.id+"/versions")]);
    setItem(a);setVersions(history.versions)
  });
 }
 function edit(a:Asset|null,duplicate=false){
   setEditing(duplicate?null:a);setForm(a?{title:a.title+(duplicate?" copy":""),description:a.description,category:a.category,source:a.source}:blank);openPanel("editor")
 }
 function localSave(){
   const a:Asset={...form,id:editing?.id.startsWith("local-")?editing.id:"local-"+crypto.randomUUID(),createdAt:new Date().toISOString(),version:1};
   const next=[a,...local.filter(o=>o.id!==a.id)];
   if(!persist("drafts",next))return;
   setLocal(next);setPanel(null);go("My assets");notify("Draft saved in this browser")
 }
 function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   if(!form.title.trim()||!form.description.trim()||!form.source.trim()){setError("Fill in the title, description and source.");return}
   if(!canWrite||(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="local")return localSave();
   const current=editing&&!editing.id.startsWith("local-")?editing:null;
   run(async()=>{
    const asset=await api<Item>("/items"+(current?"/"+current.id:""),current?"PUT":"POST",form,current?.version);
    setCloud(prev=>[asset,...prev.filter(a=>a.id!==asset.id)]);
    if(editing?.id.startsWith("local-")){const next=local.filter(a=>a.id!==editing.id);if(persist("drafts",next))setLocal(next)}
    setPanel(null);go("My assets");notify(current?"New version published":"Saved to Supabase")
   })
 }
 function download(a:Asset){
   const url=URL.createObjectURL(new Blob([a.source],{type:"text/plain;charset=utf-8"}));
   const el=document.createElement("a");el.href=url;el.download=filename(a);el.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 const all:Item[]=[...starters,...local,...cloud];
 const tabItems=(name:string)=>all.filter(a=>name==="All assets"|| (name==="Favorites"?saved.includes(a.id):name==="My assets"?!a.builtin:a.category===name));
 const filtered=tabItems(view).filter(a=>(a.title+" "+a.description+" "+a.category).toLowerCase().includes(query.toLowerCase().trim()));
 if(sort==="Name")filtered.sort((a,b)=>a.title.localeCompare(b.title));
 if(sort==="Newest")filtered.sort((a,b)=>Number(!!a.builtin)-Number(!!b.builtin)||b.createdAt.localeCompare(a.createdAt));
 const canWrite=!!session&&session.role!=="reader";
 function nav(name:string,Icon:typeof Star,color?:string){
   return <button key={name} className={view===name?"selected":""} aria-current={view===name?"page":undefined} onClick={()=>go(name)}><Icon size={18} color={color}/>{name}<small>{tabItems(name).length}</small></button>
 }
 const isDraft=item?.id.startsWith("local-");
 const skill=form.category==="Writing skills";
 return <div className="shell">
  {menu&&<button className="scrim" aria-label="Close sidebar" onClick={()=>setMenu(false)}/>}
  <aside className={menu?"shown":""}>
    <button className="brand" onClick={()=>go("All assets")} aria-label="Chassé home">
      <svg width="34" height="35" viewBox="0 0 36 36" aria-hidden="true"><path d="M1 10 18 1 35 10 18 19Z" fill="#c0acff"/><path d="M1 18 6 15 18 21 30 15 35 18 18 27Z" fill="#a17bff"/><path d="M1 26 6 23 18 29 30 23 35 26 18 35Z" fill="#7945ff"/></svg>
      Chassé
    </button>
    <nav><h3>Library</h3>{nav("All assets",LayoutGrid)}{nav("Favorites",Star)}{nav("My assets",Folder)}
    <hr/><h3>Categories</h3>{categories.map((c,i)=>nav(c,icons[i],palette[i]))}</nav>
    <div className="sidebottom">
      <button onClick={()=>openPanel("docs")}><BookOpen/>Quick guide</button>
      <button onClick={()=>openPanel("access")}><KeyRound/>API access</button>
      <hr/>
      <button className="account" onClick={()=>openPanel("access")}><span><Cloud size={19}/></span><div>{session?session.label:"Connect library"}<small>{session?session.role+" · Connected":"Use an access key"}</small></div><ChevronRight size={16}/></button>
    </div>
  </aside>
  <main>
   <button className="mobile" onClick={()=>setMenu(true)}><Menu/> Chassé</button>
   <div className="page-title"><div><h1>{view==="All assets"?"Asset library":view}</h1>
   <p>{view==="Favorites"?"Assets you’ve starred in this browser.":view==="My assets"?"Local drafts and private workspace assets.":"Reusable components, animations, and writing skills for presentations."}</p></div>
   <button className="primary" onClick={()=>edit(null)}><Plus/>New asset</button></div>
   <div className="toolbar">
    <label className="search"><Search size={18}/><input aria-label="Search assets" ref={search} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search assets…"/>{query?<button aria-label="Clear search" onClick={()=>setQuery("")}><X size={16}/></button>:<kbd>/</kbd>}</label>
    <label className="sort"><ArrowDownWideNarrow/>{sort}<ChevronDown size={15}/><select aria-label="Sort assets" value={sort} onChange={e=>setSort(e.target.value)}><option>Featured</option><option>Newest</option><option>Name</option></select></label>
    <div className="switch">{[LayoutGrid,List].map((Icon,i)=><button key={i} className={list===!!i?"on":""} aria-pressed={list===!!i} aria-label={i?"List view":"Grid view"} onClick={()=>{setList(!!i);localStorage.setItem(filterKey("layout"),i?"list":"grid")}}><Icon size={18}/></button>)}</div>
   </div>
   {error&&!panel&&<p role="alert">{error}</p>}
   <div className={list?"grid rows":"grid"}>{filtered.map(a=><article key={a.id} className={colors(a)}>
    <button className="open" onClick={()=>openItem(a)}>
     <Preview item={a}/>
     <div className="caption"><div><h2>{a.title}</h2><CategoryLine item={a}/></div>
      <span className="tag">{a.id.startsWith("local-")?"Draft":a.category==="Writing skills"?"MD":"TSX"}</span></div>
    </button>
    <button className={"star "+(saved.includes(a.id)?"yellow":"")} onClick={()=>star(a.id)} aria-pressed={saved.includes(a.id)} aria-label={"Favorite "+a.title}><Star size={17} fill={saved.includes(a.id)?"currentColor":"none"}/></button>
   </article>)}</div>
   {!filtered.length&&<div className="empty"><Layers/><h2>{query?"No matching assets":view==="Favorites"?"No favorites yet":"No assets yet"}</h2><p>{query?"Try a different search.":view==="Favorites"?"Star an asset to keep it here.":"Create a new asset or connect your workspace."}</p><button className="secondary" onClick={()=>go("All assets")}>Browse all assets</button></div>}
  </main>
  {panel&&<Modal key={panel} close={close} busy={busy} title={panel==="access"?"API access":panel==="docs"?"Quick guide":panel==="editor"?(editing?"Edit asset":"New asset"):(item?.title||"Asset")}>
    {error&&<p role="alert">{error}</p>}
    {busy&&<p role="status">Working…</p>}
    {panel==="detail"&&item&&<div className={colors(item)}>
      <div className="detail-info"><CategoryLine item={item}/>{versions.length>1&&<select aria-label="Asset version" value={item.version} onChange={e=>openItem(item,+e.target.value)}>{versions.map(v=><option key={v.version} value={v.version}>Version {v.version}</option>)}</select>}</div>
      <p>{item.description}</p>
      {item.builtin&&item.category!=="Writing skills"&&<div className="stage">
        <Preview key={replay} item={item} play={playing}/>
        <div><button aria-label={playing?"Stop preview":"Play preview"} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button><button aria-label="Replay" onClick={()=>{setPlaying(true);setReplay(replay+1)}}><RotateCcw/></button></div>
      </div>}
      <div className="source-label">{item.category==="Writing skills"?"Skill guide":"TSX source"}<button onClick={()=>copy(item.source)}><Copy/>Copy</button></div>
      <pre tabIndex={0}>{item.source}</pre>
      <footer>
      {isDraft&&<button aria-label="Delete draft" className="secondary" onClick={()=>{if(confirm("Remove this local draft?")){const next=local.filter(a=>a.id!==item.id);if(persist("drafts",next)){setLocal(next);close()}}}}><Trash2/></button>}
      <button className="secondary" onClick={()=>edit(item,item.builtin||(!isDraft&&(!canWrite||versions[0]?.version!==item.version)))}>{isDraft?"Edit draft":item.builtin||!canWrite||versions[0]?.version!==item.version?"Make a copy":"Edit asset"}</button>
      <button className="primary" onClick={()=>download(item)}><Download/>Download {filename(item).split(".").pop()?.toUpperCase()}</button></footer>
    </div>}
    {panel==="editor"&&<form onSubmit={submit}>
     <label>Asset name<input required maxLength={70} placeholder="e.g. Release timeline" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
     <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value as Category})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
     <label>Description<textarea required rows={2} maxLength={300} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="When should this be used?"/></label>
     <label>{skill?"Markdown guide":"TSX source"}<textarea required className="mono" spellCheck="false" rows={8} maxLength={200000} placeholder={skill?"# Goal\n\n1. Identify your audience…":emptyExample} value={form.source} onChange={e=>setForm({...form,source:e.target.value})}/></label>
     <label className="import">Import {skill?".md":".tsx"} file<input type="file" accept={skill?".md":".tsx"} onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>800000)return setError("File too large");const source=await f.text();setForm(v=>({...v,source}))}}/></label>
     <p>{canWrite?"Publishing shares the source with your private workspace.":"Drafts stay in this browser. Connect a writer key in API access to publish."}</p>
     <footer><button type="button" className="secondary" onClick={close}>Cancel</button>{canWrite&&(!editing||editing.id.startsWith("local-"))&&<button disabled={busy} type="submit" value="local" className="secondary">Save draft</button>}<button className="primary" disabled={busy}>{canWrite?editing&&!editing.id.startsWith("local-")?"Publish revision":"Publish asset":"Save draft"}</button></footer>
    </form>}
    {panel==="access"&&<>
     <label>Library API URL<div className="token"><code>{link}</code><button aria-label="Copy API URL" onClick={()=>copy(link)}><Copy/></button></div></label>
     {session?<><p>Connected as <strong>{session.label}</strong> · {session.role}</p>
      <button className="secondary" onClick={()=>run(async()=>{await api("/session","DELETE");setSession(null);setKeys([]);setCloud([]);setIssued("");go("All assets")})}><LogOut/>Disconnect</button>
      {session.role==="owner"&&<>
       <h3>Workspace keys</h3>
       {keys.map(k=><div className="keyline" key={k.id}>{k.label}<span>{k.role}</span>{k.role!=="owner"&&<button onClick={()=>{if(confirm("Revoke this access key?"))run(async()=>{await api("/keys/"+k.id,"DELETE");setKeys(keys.filter(x=>x.id!==k.id));setIssued("")})}}>Revoke</button>}</div>)}
       <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form));run(async()=>{const r=await api<{key:string}>("/keys","POST",data);setIssued(r.key);form.reset();setKeys((await api<{keys:Key[]}>("/keys")).keys)})}}>
         <label>New key<input required name="label" placeholder="Device name" maxLength={60}/></label>
         <footer><select name="role" aria-label="Key permissions"><option value="reader">Read only</option><option value="writer">Read and write</option></select><button className="primary" disabled={busy}>Create key</button></footer>
       </form>
       {issued&&<><p>Copy this key now. It is shown only once.</p><div className="token"><code>{issued}</code><button aria-label="Copy access key" onClick={()=>copy(issued)}><Copy/></button></div></>}
      </>}
     </>:<form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const key=String(new FormData(form).get("key")).trim();run(async()=>{const s=await api<Session>("/session","POST",{key});form.reset();await loadWorkspace(s);notify("Library connected")})}}>
      <p>Connect to your private Supabase workspace with the library key issued by its owner. Sessions last eight hours.</p>
      <label>Access key<input required type="password" autoComplete="off" name="key" placeholder="chl_…"/></label>
      <footer><button className="primary" disabled={busy}><LockKeyhole/>Connect library</button></footer>
     </form>}
    </>}
    {panel==="docs"&&<div className="guide">
      <h3>Use a component</h3><p>Open a card to preview the motion and review its source. Download a TSX file into your deck’s shared folder and import the component from a slide. Edit the example data to match your presentation.</p>
      <pre>{'import Table from "@/shared/comparison-table";\n\nexport default function Slide() {\n  return <Table />;\n}'}</pre>
      <h3>Write a stronger presentation</h3><p>Open Writing skills to copy or download a Markdown checklist for your next talk.</p>
      <h3>Publish your work</h3><p>Save a draft in this browser, then connect with a writer key to share it in your workspace. Each edit creates a new version. Custom source is displayed as text and never executed by this website.</p>
      <h3>Desktop API</h3><p>Use the API base URL and a library key in your desktop configuration. Send the key as a Bearer token. GET /items lists assets and GET /items/&#123;id&#125; returns the source.</p>
      <footer><button className="primary" onClick={()=>openPanel("access")}><KeyRound/>API access</button></footer>
    </div>}
    {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
  </Modal>}
  {toast&&!panel&&<div className="toast" role="status"><Check/>{toast}</div>}
 </div>
}
