import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../",import.meta.url);
const json=JSON.parse(readFileSync(new URL("data/corpus.json",root),"utf8"));
const enc=v=>typeof v==="number"?String(v):"'"+String(v).replaceAll("'","''")+"'";
const all=[readFileSync(new URL("backend/schema.sql",root),"utf8").trim(),
 "DELETE FROM evidence;","DELETE FROM tenders;","DELETE FROM sources;"];
const insert=(table,row)=>all.push("INSERT INTO "+table+" VALUES ("+row.map(enc).join(", ")+");");
all.push("INSERT OR REPLACE INTO metadata VALUES ("+["snapshot",json.snapshot].map(enc).join(", ")+");");
for(const s of json.sources)insert("sources",[s.id,s.kind,s.url,s.title]);
for(const [i,t] of json.entities.entries())insert("tenders",[t.id,JSON.stringify(t.aliases),i]);
for(const [i,e] of json.evidence.entries())insert("evidence",[e.id,e.tender,e.source,e.slot,e.value,e.anchor,e.text,i]);
const script=all.join("\n")+"\n";
const out=new URL("backend/seed.sql",root);
if(process.argv.includes("--check")){if(readFileSync(out,"utf8")!==script)throw new Error("Regenerate backend/seed.sql.");}
else writeFileSync(out,script);
