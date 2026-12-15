import { readFileSync, writeFileSync } from "node:fs";
import { score } from "./scoring.mjs";
import schema from "../agent/reviewed-schema.mjs";
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"));
const results=score(read("../data/corpus.json"),read("../data/gold.json"),schema);
if(process.argv.includes("--write"))writeFileSync(new URL("results.json",import.meta.url),JSON.stringify(results,null,2)+"\n");
for(const [mode,{predictions,...metrics}] of Object.entries(results))console.log(mode,JSON.stringify(metrics));
