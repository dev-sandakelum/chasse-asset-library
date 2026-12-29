import type {Asset,Category} from "./model";

function component(name:string,body:string,css:string,vars="",animation="translateY(15px)"){
 const scope="cs"+name;
 return `import React from "react";

${vars}
export default function ${name}() {
  return (
    <section className="${scope}">
      <style>{\`
        .${scope}{font: 24px/1.5 var(--fb,system-ui);color:var(--ink,#15213c);padding:32px}
        ${css.replaceAll('&','.'+scope)}
        @media (prefers-reduced-motion:no-preference) {
          .${scope} [data-reveal]{animation:${scope}In .48s cubic-bezier(.2,.75,.3,1) both;animation-delay:var(--delay,0ms)}
          @keyframes ${scope}In{from{opacity:0;transform:${animation}}}
        }
      \`}</style>
      ${body}
    </section>
  );
}
`;
}
const delay='style={{"--delay": i * 155 + "ms"} as React.CSSProperties}';
const table=(second=false)=>component(second?"FeatureMatrix":"ComparisonTable",
`<table>
        <thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i} data-reveal ${delay}>
          {row.map((value,j)=><td key={j}>{value}</td>)}
        </tr>)}</tbody>
      </table>`,
"& table{width:100%;border-collapse:collapse;text-align:left}& th,& td{padding:14px 20px;border-bottom:1px solid #9193ad55}& th{background:#8465f42b}& td:last-child{font-weight:bold;color:var(--ts-deep,#855deb)}",
second?'const columns = ["Feature","Free","Pro"];\\nconst rows = [["Export","PDF","All formats"],["Themes","Basic","Custom"],["Support","Community","Priority"]];':'const columns = ["Plan","Storage","Price"];\\nconst rows = [["Basic","5 GB","Free"],["Plus","25 GB","$12"],["Pro","100 GB","$29"]];');
const code=(second=false)=>component(second?"TypeInference":"SyntaxSpotlight",
`<pre>{lines.map((line,i)=><code key={i} data-reveal ${delay}><span>{i+1}</span>{line}</code>)}</pre>`,
'& pre{background:#10182d;color:#c7e5ff;border-radius:20px;padding:30px;font:24px/1.8 var(--fm,monospace)}& code{display:block;white-space:pre-wrap}& span{color:#8692b5;margin-right:22px}& code:nth-child(2){background:#659efa24;color:#83ccff}',
second?'const lines = [\'let editor = "VS Code";   // string\', "let retries = 3;          // number", "let strict = true;        // boolean"];':'const lines = ["function greet(name: string) {", \'  return "Hello, " + name;\', "}"];',
"translateX(-14px)");
const list=(second=false)=>component(second?"NumberedList":"StepReveal",
`<ol>{steps.map((step,i)=><li data-reveal key={i} ${delay}>
        <b>{${second?'i+1':'"✓"'}}</b>{step}
      </li>)}</ol>`,
'& ol{list-style:none;padding:0}& li{display:flex;align-items:center;gap:20px;margin:20px 0;font-size:30px}& b{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#137862;color:white}',
second?'const steps = ["Introduce the problem", "Compare the options", "Recommend a solution"];':'const steps = ["Define the goal", "Build a prototype", "Test and refine"];');
const bars=(second=false)=>component(second?"ProgressTracks":"GrowthChart",
`<div>{data.map(([label,value],i)=><article key={label}>
          <b>{label}</b><span data-reveal ${delay} styleX /><strong>{value}%</strong>
        </article>)}</div>`.replace('styleX','').replace('style={{','style={{'+(second?'width':'height')+':value+"%",'),
second?'& article{display:grid;align-items:center;grid-template-columns:110px 1fr 80px;margin-bottom:26px}& span{display:block;background:#29ac99;height:28px;border-radius:8px;transform-origin:left}':'& div{display:flex;height:380px;align-items:end;gap:20px}& article{display:flex;height:100%;flex-direction:column-reverse;align-items:center;gap:6px;flex:1}& span{width:100%;background:linear-gradient(#ffcc75,#ed8137);border-radius:12px 12px 0 0;transform-origin:bottom}',
'const data = [["Jan",23],["Feb",38],["Mar",30],["Apr",54],["May",47],["Jun",72]] as const;',second?'scaleX(0)':'scaleY(0)');
const motion=(second=false)=>component(second?"SlideIn":"StaggeredFade",
`<div>{words.map((word,i)=><span key={i} data-reveal ${delay}>{word}</span>)}</div>`,
'& div{display:flex;gap:24px;justify-content:center}& span{font:700 60px var(--fd,system-ui);letter-spacing:-.04em}',
'const words = ["Think.", "Build.", "Share."];',second?'translateX(-52px)':'translateY(35px) scale(.95)');
const rows:[string,string,Category,string,string][]=[
["comparison-table","Comparison table","Tables","Compare options with staggered rows and an emphasized final column.",table()],
["syntax-spotlight","Syntax spotlight","Code blocks","Walk through a TypeScript function and draw attention to the return statement.",code()],
["step-reveal","Step reveal","Lists","Introduce checklist items one at a time with a soft upward entrance.",list()],
["growth-chart","Growth chart","Charts","Show a trend across six time periods with rising columns.",bars()],
["staggered-fade","Staggered fade","Animations","Bring in a short headline one word at a time.",motion()],
["story-structure","Story structure","Writing skills","Turn a rough idea into a clear presentation with a beginning, middle and end.",`# Story structure

## Inputs
Audience, decision, time available and evidence.

## Method
1. Open with a situation your audience recognizes.
2. Name one obstacle and explain its cost with a specific example.
3. Show your proposed change. Pair it with evidence.
4. Close with one decision or next action.

## Example
A debugging talk can start with a failed release, trace the missing type check and finish with a small change the audience can try today.

## Review
Can a reader follow the argument from the slide titles alone? Cut slides that repeat a point. Move supporting details into speaker notes.`],
["type-inference","Type inference","Code blocks","Explain inferred types with three small TypeScript examples.",code(true)],
["feature-matrix","Feature matrix","Tables","Line up features across two plans for a quick decision.",table(true)],
["numbered-list","Numbered sequence","Lists","Guide the audience through an ordered process.",list(true)],
["slide-in","Slide in","Animations","Move a phrase into place in three beats.",motion(true)],
["progress-tracks","Progress tracks","Charts","Compare completion percentages with animated horizontal bars.",bars(true)],
["code-walkthrough","Code walkthrough","Writing skills","Teach a code change with a prediction, a reveal and a takeaway.",`# Code walkthrough

## Inputs
The audience's prior knowledge, the example and one intended takeaway.

1. Strip the example down to one concept and a few readable lines.
2. Ask what the code will do before revealing the result.
3. Highlight the expression responsible for the behavior.
4. Connect the result to a real debugging decision.

## Example
Show let retries = 3, ask which assignments TypeScript accepts and reveal number. Explain why assigning a string fails.

## Review
Check the code, keep text large, and make the final state readable without animation.`],
];
export const starters:Asset[]=rows.map(([id,title,category,description,source],i)=>({id,title,category,description,source:source.replaceAll("\\n","\n"),version:1,builtin:true,createdAt:new Date(Date.UTC(2026,0,15-i)).toISOString()}));
