import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { choose,render,route,proposeRepairs } from "../agent/core.mjs";
import schema from "../agent/reviewed-schema.mjs";
import { score } from "../evaluation/scoring.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const corpus=read("../data/corpus.json"),gold=read("../data/gold.json"),pairs=read("../data/development-pairs.json");
const run=(q,rows=corpus.evidence,mode="repaired")=>{const i=route(q,corpus.entities);return render(i,choose(q,i,rows,mode,schema),corpus.sources,mode,corpus.snapshot);};
test("reviewed schema is reproducible from development witnesses only",()=>{assert.deepEqual(proposeRepairs(pairs,corpus.evidence),schema);assert.ok(gold.every(g=>pairs.every(p=>p.tender!==g.tender)));});
test("BM/English labels refer to the same fact",()=>{
 assert.equal(run("Tarikh tutup jual dokumen JKR/CKUB/23568/2026?").value,"2026-08-14");
 assert.equal(run("Document sale deadline JKR/CKUB/23568/2026?").value,"2026-08-14");
 assert.equal(run("Advertised submission deadline JKR/CKUB/23568/2026?").value,"2026-08-28");
});
test("award does not imply amount paid, addendum flag does not settle deadline",()=>{
 for(const q of ["verified final cost paid","verified revised submission deadline"]) {
  const a=run(q+" JKR/CKUB/23568/2026?"); assert.equal(a.status,"not_publicly_verified"); assert.deepEqual(a.citations,[]);
 }
});
test("unknown ID must not fall back to nearby alias",()=>assert.equal(run("Award price JKR/CKUB/11111/2026 Jengka?").tender,null));
test("incomplete or multi-intent prompts abstain",()=>{
 assert.equal(run("When did JKR/CKUB/23568/2026 happen?").status,"not_publicly_verified");
 assert.equal(run("Document sale deadline and when did the project start JKR/CKUB/23568/2026?").status,"not_publicly_verified");
});
test("contradictory typed evidence abstains",()=>{
 const e=corpus.evidence.find(r=>r.slot==="sale_close"&&r.tender==="JKR/CKUB/23568/2026");
 assert.equal(run("Document sale deadline "+e.tender+"?",[e,{...e,id:"conflict",value:"2026-08-13"}]).status,"not_publicly_verified");
});
test("frozen benchmark results reproduce",()=>assert.deepEqual(score(corpus,gold,schema),read("../evaluation/results.json")));
