import { NextRequest, NextResponse } from "next/server";
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {z} from "zod";
import {inputSchema,kind,filename,type Item} from "@/lib/model";
import {starters} from "@/lib/starters";

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{path:string[]}>};
const cookie='chasse_session';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie, Authorization'}});
const fail=(error:string,status:number)=>json({error},status);
const missing=()=>fail("Asset or version not found",404);
const denied=()=>fail("Your key does not have this permission",403);
const uuid=z.string().uuid();
const columns="id,version,title,description,category,createdAt:created_at";
const sessionSchema=z.object({key:z.string().regex(/^chl_[A-Za-z0-9_-]{43}$/)});
const keySchema=z.object({label:z.string().trim().min(1).max(60),role:z.enum(["reader","writer"])});
async function handler(req:NextRequest,ctx:Context){
  const {path}=await ctx.params;
  const [resource,id,sub,version]=path;
  const method=req.method;
  const write=method!=="GET";
  if(write && req.headers.get("origin") && req.headers.get("origin")!==req.nextUrl.origin)
    return fail("Cross-origin request denied",403);
  if(method==="DELETE" && resource==="session"){
    const res=json({ok:true});res.cookies.delete(cookie);return res;
  }
  let body:unknown;
  if(write && method!=="DELETE"){
    if(!req.headers.get("content-type")?.startsWith("application/json"))return fail("Expected application/json",415);
    if(Number(req.headers.get('content-length'))>1000000)return fail("Request too large",413);
    try{body=await req.json()}catch{return fail("Invalid JSON",400)}
  }
  const login=method==="POST"&&resource==="session";
  const auth=req.headers.get("authorization");
  if(!write&&resource==="session"&&!auth&&!req.cookies.has(cookie))return json(null);
  const token=login?sessionSchema.safeParse(body).data?.key:auth?auth.match(/^Bearer (\S+)$/)?.[1]:req.cookies.get(cookie)?.value;
  if(!token||!sessionSchema.safeParse({key:token}).success)return fail("A valid library access key is required",401);
  const url=process.env.SUPABASE_URL;
  const secret=process.env.SUPABASE_SECRET_KEY;
  if(!url||!secret)return fail("Supabase is not configured",503);
  const db=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});
  const {data:user,error}=await db.from('library_keys').select('id,label,role').eq('digest',hash(token)).eq('revoked',false).maybeSingle();
  if(error)throw error;
  if(!user)return fail("Invalid or revoked key",401);
  if(resource==="session" && (login||!write)){
    const res=json({label:user.label,role:user.role});
    if(login)res.cookies.set(cookie,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:"strict",path:"/",maxAge:28800});
    return res;
  }
  if(resource==="keys"){
    if(user.role!=="owner")return denied();
    if(method==="GET"){
      const {data,error}=await db.from("library_keys").select("id,label,role,created_at").eq("revoked",false).order("created_at");
      if(error)throw error;
      return json({keys:data});
    }
    if(method==="POST"&&!id){
      const result=keySchema.safeParse(body);
      if(!result.success)return fail("Name the key and choose reader or writer",400);
      const key="chl_"+randomBytes(32).toString("base64url");
      const {error}=await db.from('library_keys').insert({...result.data,digest:hash(key)});
      if(error)throw error;
      return json({key},201);
    }
    if(method==="DELETE"&&uuid.safeParse(id).success){
      const {data,error}=await db.from("library_keys").update({revoked:true}).eq("id",id).neq("role","owner").select("id");
      if(error)throw error;
      return data?.length?json({ok:true}):fail("Managed key not found",404);
    }
    return missing();
  }
  if(resource!=="items")return missing();
  const bucket=db.storage.from("library-files");
  const builtin=starters.find(s=>s.id===id);
  if(method==="GET"){
    if(!id){
      const q=req.nextUrl.searchParams;
      const search=(q.get("q")||"").toLowerCase().trim();
      const category=q.get("category");
      const all:Item[]=starters.map(({source,...item})=>item);
      for(let start=0;start<10000;start+=500){
        const {data,error}=await db.from("library_latest").select(columns).order('created_at',{ascending:false}).order('id').range(start,start+499);
        if(error)throw error;
        all.push(...data as Item[]);
        if(data.length<500)break;
      }
      const result=all.filter(a=>(!category||category===a.category)&&(!q.get('kind')||q.get('kind')===kind(a.category))&&[a.title,a.description,a.category].join(' ').toLowerCase().includes(search));
      const offset=Math.max(0,parseInt(q.get("cursor")||'0',10)||0);
      return json({items:result.slice(offset,offset+100),next:offset+100<result.length?offset+100:null,total:result.length});
    }
    if((sub&&sub!=="versions")||path.length>4||(version&&!/^[1-9]\d{0,7}$/.test(version)))return missing();
    if(builtin){
      if(version&&version!=="1")return missing();
      if(sub&&!version){const {source,...meta}=builtin;return json({versions:[meta]})}
      return json({...builtin,filename:filename(builtin),digest:hash(builtin.source)});
    }
    if(!uuid.safeParse(id).success)return missing();
    if(sub&&!version){
      const {data,error}=await db.from('library_versions').select(columns).eq("id",id).order("version",{ascending:false});
      if(error)throw error;
      return data?.length?json({versions:data}):missing();
    }
    let query=db.from('library_versions').select(`${columns},object_key,digest` as const).eq("id",id);
    if(version)query=query.eq("version",Number(version));
    const {data:record,error}=await query.order("version",{ascending:false}).limit(1).maybeSingle();
    if(error)throw error;
    if(!record)return missing();
    const {object_key,...metadata}=record;
    const {data:blob,error:readError}=await bucket.download(object_key);
    if(readError||!blob)throw readError;
    const source=new TextDecoder("utf-8",{ignoreBOM:true}).decode(await blob.arrayBuffer());
    if(hash(source)!==record.digest)return fail("Stored file failed verification",502);
    return json({...metadata,source,filename:filename(metadata as unknown as Item)});
  }
  if(user.role==="reader")return denied();
  if(!((method==="POST"&&!id)||(method==="PUT"&&uuid.safeParse(id).success&&!sub)))return missing();
  const parsed=inputSchema.safeParse(body);
  if(!parsed.success)return fail("Supply a title, description, valid category and source (up to 200,000 characters)",400);
  const {source,...meta}=parsed.data;
  const itemId=id||randomUUID();
  let next=1;
  if(id){
    const {data,error}=await db.from("library_latest").select("version,category").eq("id",id).maybeSingle();
    if(error)throw error;
    if(!data)return missing();
    if(req.headers.get("if-match")!=='"'+data.version+'"')return fail("Version changed. Reopen this item before editing.",412);
    if(kind(data.category)==="skill" !== (kind(meta.category)==="skill"))return fail("Keep the original file format",400);
    next=data.version+1;
  }
  const objectKey=itemId+"/"+next+"/"+randomUUID()+".txt";
  const digest=hash(source);
  const {error:uploadError}=await bucket.upload(objectKey,Buffer.from(source),{contentType:"text/plain",upsert:false});
  if(uploadError)throw uploadError;
  const {data:created,error:insertError}=await db.from("library_versions").insert({...meta,version:next,id:itemId,object_key:objectKey,digest,author:user.id}).select(columns).single();
  if(insertError){
    if(insertError.code==="23505"){
      await bucket.remove([objectKey]);
      return fail("Someone saved another revision. Reopen the latest version.",409);
    }
    throw insertError;
  }
  return json(created,201);
}
async function route(req:NextRequest,ctx:Context){
  try{return await handler(req,ctx)}catch{return fail("Library storage is unavailable. Try again shortly.",503)}
}
export {route as GET,route as POST,route as PUT,route as DELETE};
