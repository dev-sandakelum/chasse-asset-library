import {Check, FileCode2, ArrowUpRight, Feather, Play, Braces} from "lucide-react";
import type {Item} from "@/lib/model";
import type {CSSProperties} from "react";
export const palette=["#ad93ff","#71baff","#52d3b1","#ffb56a","#e495ff","#ffa39a"];
export const categoriesStyle=["violet","sky","mint","amber","lilac","coral"];
const delay=(i:number)=>({"--i":i} as CSSProperties);
export function Preview({item,play}:{item:Item;play?:boolean}){
  const id=item.id;
  const alt=["feature-matrix","numbered-list","type-inference","slide-in","code-walkthrough","progress-tracks"].includes(id);
  const skill=item.category==="Writing skills";
  return <div className={"art "+(play?"playing ":"")+(alt?"alt ":"")}>
    <div className="artboard">
    {!item.builtin?<div className="custom-icon">{skill?<Feather/>:<FileCode2/>}<span>{skill?"MD":"TSX"}</span></div>:
    item.category==="Tables"?<div className="mini-table">
      {(alt?[["Feature","Free","Pro"],["Export","PDF","All"],["Themes","Basic","Custom"],["Support","Forum","Priority"]]:[["Plan","Storage","Price"],["Basic","5 GB","Free"],["Plus","25 GB","$12"],["Pro","100 GB","$29"]]).map((row,i)=>
      <div key={i} style={delay(i)} className="reveal">{row.map((x,j)=><span key={j}>{x}</span>)}</div>)}
    </div>:
    item.category==="Code blocks"?<div className="mini-code">
      <div><i/><i/><i/></div>
      {alt?<><p className="reveal"><b>let</b> editor = <em>"VS Code"</em>;</p><p className="reveal" style={delay(1)}><b>let</b> retries = <strong>3</strong>;</p><p className="reveal" style={delay(2)}><b>let</b> strict = <em>true</em>;</p></>:
      <><p className="reveal"><b>function</b> <strong>greet</strong>(name: <em>string</em>) {"{"}</p><p className="reveal focus" style={delay(1)}>  <b>return</b> <em>"Hello, "</em> + name;</p><p className="reveal" style={delay(2)}>{"}"}</p></>}
    </div>:
    item.category==="Lists"?<div className="mini-list">{(alt?["Introduce the problem","Compare the options","Recommend a solution"]:["Define the goal","Build a prototype","Test and refine"]).map((t,i)=><div className="reveal" style={delay(i)} key={t}><span>{alt?i+1:<Check size={14} strokeWidth={3}/>}</span>{t}</div>)}</div>:
    item.category==="Charts"?<div className={"mini-chart "+(alt?"horizontal":"")}>
      {[23,38,30,54,47,72].map((v,i)=><div key={i}><span className="bar" style={{height:v*1.45+"px",...delay(i)}}/><small>{"Jan Feb Mar Apr May Jun".split(" ")[i]}</small></div>)}
    </div>:
    item.category==="Animations"?<div className={"motion "+(alt?"arrows":"")}>{play!==undefined?
      ["Think.","Build.","Share."].map((word,i)=><div key={word} style={delay(i)}>{word}</div>):
      [0,1,2,3].map(i=><div key={i} style={delay(i)}>{i===3&&(alt?<ArrowUpRight size={46}/>:<Play size={33} fill="currentColor" strokeWidth={1}/>)}</div>)}</div>:
    <div className="mini-skill"><div>{alt?<Braces size={78}/>:"Aa"}</div><span/><span/><span/><Feather className="feather" size={39} strokeWidth={1.7}/></div>}
    </div>
  </div>
}
