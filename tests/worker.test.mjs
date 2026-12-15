import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../backend/worker.mjs";
import fixture from "../data/corpus.json" with { type: "json" };
const post=(question,opts={})=>new Request("https://worker.local/api/ask",{method:"POST",body:JSON.stringify({question,...opts})});
const q="Tarikh tutup jual dokumen JKR/CKUB/23568/2026?";
test("public Worker API returns correct fact and official citation",async()=>{
 const result=await worker.fetch(post(q),{});
 assert.equal(result.status,200);
 const data=await result.json();
 assert.equal(data.value,"2026-08-14");
 assert.equal(data.citations[0].url,"https://www.kkr.gov.my/ms/node/157946");
});
test("unknown questions and oversized requests are bounded",async()=>{
 const result=await worker.fetch(post("What was the final cost paid for FT15?"),{});
 assert.equal((await result.json()).status,"not_publicly_verified");
 assert.equal((await worker.fetch(post("x".repeat(5000)),{})).status,400);
 assert.equal((await worker.fetch(new Request("https://worker.local/api/other"),{})).status,404);
});
test("D1 adapter binds tender and preserves source/snapshot",async()=>{
 const stmt=(sql, arg=null)=>({sql,arg,bind(v){return stmt(sql,v);},async all(){assert.match(sql,/FROM tenders/);return {results:fixture.entities.map(e=>({id:e.id,aliases_json:JSON.stringify(e.aliases)}))};}});
 const DB={prepare:stmt,batch:async sq=>{
   assert.equal(sq[0].arg,"JKR/CKUB/23568/2026");
   return [{results:fixture.evidence.filter(e=>e.tender===sq[0].arg)},{results:fixture.sources},{results:[{value:fixture.snapshot}]}];
 }};
 const res=await worker.fetch(post(q),{DB});
 assert.equal((await res.json()).value,"2026-08-14");
});
