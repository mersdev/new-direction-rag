import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { score } from "./scoring.mjs";
import reviewedSchema from "../agent/reviewed-schema.mjs";

const root = fileURLToPath(new URL("../",import.meta.url));
const hash = raw => createHash("sha256").update(raw).digest("hex");
const fail = msg => { throw new Error(msg); };
const ok = (condition,msg) => { if(!condition)fail(msg); };
const nonempty = x=>typeof x==="string"&&x.trim().length>0;
export function validate(corpus, gold) {
 const index=(items,type)=>{
  ok(Array.isArray(items)&&items.length, "No "+type+" records.");
  const entries=new Map(items.map(x=>[x.id,x]));
  ok(entries.size===items.length && items.every(x=>nonempty(x.id)), "Duplicate or missing "+type+" ID.");
  return entries;
 };
 const tenders=index(corpus.entities,"tender"),sources=index(corpus.sources,"source"),facts=index(corpus.evidence,"evidence");
 index(gold,"question");
 ok(tenders.size<=250&&sources.size<=250,"Bundle exceeds the Worker catalog cap; change the runtime before expanding it.");
 ok(nonempty(corpus.snapshot),"Missing corpus snapshot ID.");
 for(const s of sources.values()){
  const url=new URL(s.url);
  ok(url.protocol==="https:"&&url.username===""&&url.password===""&&nonempty(s.title),"Invalid public source "+s.id);
 }
 const counted=new Map();
 for(const e of facts.values()){
   ok(tenders.has(e.tender)&&sources.has(e.source)&&[e.slot,e.value,e.anchor,e.text].every(nonempty),"Invalid evidence "+e.id);
   counted.set(e.tender,(counted.get(e.tender)??0)+1);
 }
 ok([...counted.values()].every(n=>n<=80),"Corpus would be truncated by the Worker evidence scope cap.");
 for(const g of gold){
  ok(g.split==="test"&&["en","ms"].includes(g.lang)&&nonempty(g.question)&&tenders.has(g.tender)&&nonempty(g.slot),"Invalid question "+g.id);
  if(g.status==="supported"){
   const e=facts.get(g.evidence);
   ok(e&&e.tender===g.tender&&e.slot===g.slot&&e.value===g.expected,"Gold/corpus mismatch "+g.id);
  }else ok(g.status==="not_publicly_verified"&&g.evidence===null&&g.expected===null,"Invalid abstention "+g.id);
 }
 return {facts:facts.size,questions:gold.length};
}
export function validateFreeze(manifest, corpusRaw, goldRaw, gold, starter, revision) {
 ok(manifest.track==="confirmatory"&&manifest.known_pilot_used_for_confirmation===false,"Confirmatory freeze must explicitly exclude pilot data.");
 ok(/^[0-9a-f]{40}$/.test(revision)&&manifest.code_revision===revision,"Manifest does not match current Git revision.");
 ok(manifest.corpus_sha256===hash(corpusRaw)&&manifest.gold_sha256===hash(goldRaw),"Manifest hash mismatch.");
 ok(["lexical","hierarchical","static","typed-reference"].includes(manifest.primary_baseline),"Pick a supported primary baseline before scoring.");
 const development=manifest.development_families, confirmation=manifest.confirmation_families;
 ok(Array.isArray(development)&&development.length&&development.every(nonempty)&&Array.isArray(confirmation)&&confirmation.every(nonempty),"Declare development and confirmation source families.");
 const confirms=new Set(confirmation);
 ok(confirms.size===confirmation.length&&confirms.size>=2&&!development.some(x=>confirms.has(x)),"Source-family overlap or insufficient independent groups.");
 ok(Number.isInteger(manifest.minimum_families)&&manifest.minimum_families>=2&&confirms.size>=manifest.minimum_families,
    "Confirmation does not meet the locked minimum number of groups.");
 ok(!gold.some(g=>starter.has(g.tender)||!confirms.has(g.family))&&new Set(gold.map(g=>g.family)).size===confirms.size,"Pilot tender reused or confirmation family missing/undeclared.");
 const owners=new Map();
 for(const g of gold){
  ok(!owners.has(g.tender)||owners.get(g.tender)===g.family,"A tender cannot span source-family groups.");
  owners.set(g.tender,g.family);
 }
}
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
export function pairedByGroup(a, b, groupById, samples=5000) {
 ok(a.length===b.length&&a.length&&Number.isInteger(samples)&&samples>0,"Mismatched paired sample.");
 const bs=new Map(b.map(x=>[x.id,x.correct])), groups=new Map();
 for(const p of a){
  ok(bs.has(p.id)&&groupById.has(p.id),"Unpaired prediction "+p.id);
  const k=groupById.get(p.id), g=groups.get(k)??{n:0,d:0};
  g.n++;g.d+=Number(p.correct)-Number(bs.get(p.id));groups.set(k,g);
 }
 const g=[...groups.values()],delta=g.reduce((p,x)=>p+x.d,0)/a.length;
 if(g.length<2)return {delta,groups:g.length,interval95:null};
 const rand=rng(531401),vals=[];
 for(let i=0;i<samples;i++){
  let n=0,d=0;
  for(let j=0;j<g.length;j++){const x=g[Math.floor(rand()*g.length)];n+=x.n;d+=x.d;}
  vals.push(d/n);
 }
 vals.sort((x,y)=>x-y);
 return {delta,groups:g.length,interval95:[vals[Math.floor((samples-1)*0.025)],vals[Math.ceil((samples-1)*0.975)]],resamples:samples};
}
function main(args){
 const read=p=>readFileSync(p,"utf8");
 const ownCorpus=JSON.parse(read(resolve(root,"data/corpus.json")));
 const mode=args[0]??"--pilot";
 ok(mode==="--pilot"||mode==="--confirmatory","Use --pilot or --confirmatory DATA_DIRECTORY.");
 if(mode==="--confirmatory")ok(args.length===2,"Provide the locked confirmation directory.");
 const dir=mode==="--pilot"?resolve(root,"data"):resolve(args[1]);
 const corpusRaw=read(resolve(dir,"corpus.json")),goldRaw=read(resolve(dir,"gold.json"));
 const corpus=JSON.parse(corpusRaw),gold=JSON.parse(goldRaw),counts=validate(corpus,gold);
 let baseline="lexical";
 if(mode==="--confirmatory"){
  const manifest=JSON.parse(read(resolve(dir,"manifest.json")));
  const revision=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
  const dirty=execFileSync("git",["status","--porcelain","--","agent","backend","evaluation","data"],{cwd:root,encoding:"utf8"}).trim();
  ok(!dirty,"Tracked research inputs or code differ from the frozen revision.");
  validateFreeze(manifest,corpusRaw,goldRaw,gold,new Set(ownCorpus.entities.map(t=>t.id)),revision);
  baseline=manifest.primary_baseline;
 }
 const results=score(corpus,gold,reviewedSchema),p=results.repaired,b=results[baseline];
 console.log(JSON.stringify({track:mode==="--pilot"?"pilot_only_not_confirmatory":"declared_confirmatory",
  snapshot:corpus.snapshot,...counts,corpus_sha256:hash(corpusRaw),gold_sha256:hash(goldRaw),baseline,
  methods:Object.fromEntries(Object.entries(results).map(([k,{predictions,...m}])=>[k,m])),
  comparison:mode==="--pilot"?{delta:(p.correct-b.correct)/p.total,interval95:null}:
   pairedByGroup(p.predictions,b.predictions,new Map(gold.map(x=>[x.id,x.family])))},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2));
