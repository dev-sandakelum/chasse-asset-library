import {readFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {parseEnv} from "node:util";
import {createHash,randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";

const config=parseEnv(readFileSync(join(homedir(),".chasse-studio",".env"),"utf8"));
const url=config.CHASSE_LIBRARY_API_URL.replace(/\/$/,"");
const owner=config.CHASSE_LIBRARY_ACCESS_KEY;
assert.equal(new URL(url).protocol,"https:");
async function request(path,status=200,token=owner,method="GET",body){
  const res=await fetch(url+path,{method,redirect:"error",headers:{
    ...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json"
  },body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
  assert.equal(res.status,status,method+" "+path+" returned "+res.status);
  return res.json();
}
await request("/items",401,null);
const session=await request("/session");
assert.ok(session.role);
const catalog=await request("/items");
const starters=catalog.items.filter(x=>x.builtin);
assert.equal(starters.length,12);
assert.ok(catalog.items.every(x=>!('source' in x)));
assert.ok((await request("/items?category=Tables")).items.every(x=>x.category==="Tables"));
for(const item of starters){
  const a=await request("/items/"+item.id);
  assert.equal(a.digest,createHash("sha256").update(a.source).digest("hex"));
  if(a.filename.endsWith(".md")){
    assert.ok(a.source.startsWith("# "));
  }else{
    const {diagnostics}=ts.transpileModule(a.source,{fileName:a.filename,
      compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
    assert.deepEqual(diagnostics.map(x=>x.messageText),[],a.title);
  }
}
console.log("Catalog, authorization, file hashes, 10 TSX components and 2 guides passed.");
if(process.argv.includes("--permissions")){
  assert.equal(session.role,"owner");
  const label="Test "+randomUUID();
  const {key}=await request("/keys",201,owner,"POST",{role:"reader",label});
  try{
    await request("/items",200,key);
    await request("/items",403,key,"POST",{});
    await request("/keys",403,key);
  }finally{
    const entry=(await request("/keys")).keys.find(x=>x.label===label);
    await request("/keys/"+entry.id,200,owner,"DELETE");
  }
  await request("/items",401,key);
  console.log("Reader permissions and revocation passed.");
}
