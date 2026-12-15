import fixture from "../data/corpus.json" with { type: "json" };
import schema from "../agent/reviewed-schema.mjs";
import { route, choose, render, modeIds, intentIds } from "../agent/core.mjs";

const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const response=(data,status=200)=>Response.json(data,{status,headers});
const queries={
 catalog:"SELECT id, aliases_json FROM tenders ORDER BY sort_order LIMIT 250",
 evidence:"SELECT id,tender,source,slot,value,anchor,text FROM evidence WHERE tender=? ORDER BY sort_order LIMIT 80",
 sources:"SELECT id,kind,url,title FROM sources ORDER BY id LIMIT 250",
 snapshot:"SELECT value FROM metadata WHERE key='snapshot'"
};
async function readCatalog(env) {
 if(!env.DB)return fixture.entities;
 return (await env.DB.prepare(queries.catalog).all()).results.map(e=>({id:e.id,aliases:JSON.parse(e.aliases_json)}));
}
async function readInput(req) {
 if(!req.body)return null;
 const reader=req.body.getReader();
 let size=0,text="";const decoder=new TextDecoder();
 try {
   while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;
     if(size>4096){await reader.cancel();return null;}
     text+=decoder.decode(x.value,{stream:true});
   }
   return JSON.parse(text+decoder.decode());
 }catch{return null;}finally{reader.releaseLock();}
}
export async function answer(body,env) {
 const q=body?.question;
 const mode=body?.mode??"repaired";
 if(typeof q!=="string"||!q.trim()||q.length>400||!modeIds.includes(mode))return response({error:"Provide a question of 1–400 characters and a known mode."},400);
 const catalog=await readCatalog(env);
 const request=route(q,catalog);
 const mayUseAI=env.AI && env.ENABLE_AI==="true" && body.allow_ai===true && mode==="repaired";
 if(mayUseAI && request.tender && !request.slot && !request.ambiguous){
   try{
     const a=await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fp8-fast",{
       messages:[{role:"system",content:"Classify one procurement question. Return exactly one allowed intent, or unknown. Do not answer. Allowed intents: "+intentIds.join(", ")},
         {role:"user",content:q}],max_tokens:12,temperature:0
     });
     const v=typeof a?.response==="string"?a.response.trim():"";
     // Model output is a non-binding suggestion only. Never silently answer a changed intent.
     if(intentIds.includes(v))return response({...render(request,null,[],mode,fixture.snapshot),suggested_intent:v});
   }catch{/* Free-tier exhaustion or unavailable AI leaves the deterministic path available. */}
 }
 let rows=[],sources=[],snapshot=fixture.snapshot;
 if(request.tender&&!request.ambiguous){
  if(!env.DB){rows=fixture.evidence.filter(e=>e.tender===request.tender);sources=fixture.sources;}
  else {
    const [e,s,m]=await env.DB.batch([env.DB.prepare(queries.evidence).bind(request.tender),env.DB.prepare(queries.sources),env.DB.prepare(queries.snapshot)]);
    rows=e.results;sources=s.results;snapshot=m.results[0]?.value??"unknown";
  }
 }
 return response(render(request,choose(q,request,rows,mode,schema),sources,mode,snapshot));
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 try{
  if(path==="/api/ask")return req.method==="POST"?await answer(await readInput(req),env):response({error:"Use POST."},405);
  if(path==="/api/sources"){
    if(req.method!=="GET")return response({error:"Use GET."},405);
    const src=env.DB?(await env.DB.prepare(queries.sources).all()).results:fixture.sources;
    return response({sources:src});
  }
  if(path==="/api/schema")return req.method==="GET"?response({schema,read_only:true}):response({error:"Use GET."},405);
  if(path==="/api/health")return req.method==="GET"?response({ok:true,storage:env.DB?"D1":"Cloudflare-bundled snapshot",snapshot:fixture.snapshot}):response({error:"Use GET."},405);
  if(path==="/api"||path.startsWith("/api/"))return response({error:"Not found"},404);
  return env.ASSETS?env.ASSETS.fetch(req):new Response("Not found",{status:404});
 }catch{return response({error:"The data service is unavailable. Try again after checking Worker and D1 status."},503);}
}};
