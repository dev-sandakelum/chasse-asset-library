// First-time setup only. Run on the desktop, outside the deployment.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createHash, randomBytes} from "node:crypto";
import postgres from "postgres";

const url=process.argv[2];
if(!url || !/^https:\/\/[a-zA-Z0-9.-]+\/api\/v1$/.test(url)) throw Error("Pass an HTTPS API base ending in /api/v1");
const home=join(homedir(),".chasse-studio");
const file=join(home,".env");
const config=existsSync(file)?readFileSync(file,"utf8"):"";
if(/^CHASSE_LIBRARY_(API_URL|ACCESS_KEY)=.+$/m.test(config)) throw Error("Library is already configured. Refusing to replace existing credentials.");
const sql=postgres(process.env.POSTGRES_URL.split("?")[0],{
  ssl:{ca:readFileSync(process.env.SUPABASE_CA_FILE)},prepare:false,connect_timeout:15,max:1,onnotice:()=>{}
});
try{
  await sql.unsafe(readFileSync("supabase/001_library.sql","utf8"));
  const token="chl_"+randomBytes(32).toString("base64url");
  const digest=createHash("sha256").update(token).digest("hex");
  await sql.begin(async tx=>{
    await tx.unsafe("lock table public.library_keys in share row exclusive mode");
    const keys=await tx`select id from public.library_keys where role='owner' and not revoked`;
    if(keys.length)throw Error("Workspace already has an owner");
    await tx`insert into public.library_keys (label,role,digest) values ('Desktop owner','owner',${digest})`;
    mkdirSync(home,{recursive:true});
    const prior=config.split(/\r?\n/).filter(x=>!/^CHASSE_LIBRARY_(API_URL|ACCESS_KEY)=/.test(x)).join("\n").trimEnd();
    writeFileSync(file,prior+"\nCHASSE_LIBRARY_API_URL="+url+"\nCHASSE_LIBRARY_ACCESS_KEY="+token+"\n",{mode:0o600});
  });
  console.log("Workspace initialized. Owner key saved only to the desktop user file.");
}finally{await sql.end()}
