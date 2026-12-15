import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pairedByGroup, validate, validateFreeze } from "../evaluation/thesis-audit.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
test("pilot evidence IDs resolve, and wrong evidence is rejected",()=>{
 const corpus=read("../data/corpus.json"),gold=read("../data/gold.json");
 assert.deepEqual(validate(corpus,gold),{facts:48,questions:50});
 assert.throws(()=>validate(corpus,[{...gold[0],evidence:"unverified"}]),/mismatch/);
});
test("confirmatory freeze rejects pilot reuse, source-family overlap and hash tampering",()=>{
 const h=s=>createHash("sha256").update(s).digest("hex"),rev="a".repeat(40);
 const m={track:"confirmatory",known_pilot_used_for_confirmation:false,code_revision:rev,
  corpus_sha256:h("{}"),gold_sha256:h("[]"),primary_baseline:"lexical",
  development_families:["d"],confirmation_families:["f1","f2"],minimum_families:2};
 const g=[{tender:"1",family:"f1"},{tender:"2",family:"f2"}], starter=new Set(["x"]);
 assert.doesNotThrow(()=>validateFreeze(m,"{}","[]",g,starter,rev));
 assert.throws(()=>validateFreeze(m,"{}","[]",g,new Set(["1"]),rev),/reused/);
 assert.throws(()=>validateFreeze({...m,development_families:["f1"]},"{}","[]",g,starter,rev),/overlap/);
 assert.throws(()=>validateFreeze(m,"{}","[1]",g,starter,rev),/hash mismatch/);
});
test("paired estimate keeps language siblings in the same bootstrap cluster",()=>{
 const a=[{id:"ms",correct:true},{id:"en",correct:true},{id:"other",correct:false}];
 const b=a.map(o=>({...o,correct:false}));
 const x=pairedByGroup(a,b,new Map([["ms","1"],["en","1"],["other","2"]]));
 assert.equal(x.delta,2/3);assert.equal(x.groups,2);assert.deepEqual(x.interval95,[0,1]);
});
