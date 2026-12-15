import { choose, modeIds, render, route } from "../agent/core.mjs";
export function score(corpus,gold,schema) {
 const cases=gold.filter(g=>g.split==="test");
 return Object.fromEntries(modeIds.map(mode=>{
  const predictions=cases.map(g=>{
   const routed=route(g.question,corpus.entities);
   const a=render(routed,choose(g.question,routed,corpus.evidence,mode,schema),corpus.sources,mode,corpus.snapshot);
   const correct=a.status===g.status && a.value===g.expected && (g.status!=="supported"||a.citations.some(c=>c.evidence_id===g.evidence));
   return {id:g.id,tender:g.tender,language:g.lang,correct,predicted_status:a.status,predicted_value:a.value,predicted_evidence:a.citations[0]?.evidence_id??null,expected_status:g.status};
  });
  return [mode,{total:cases.length,correct:predictions.filter(p=>p.correct).length,
   answered:predictions.filter(p=>p.predicted_status==="supported").length,
   correct_supported:predictions.filter(p=>p.correct&&p.expected_status==="supported").length,
   correct_abstentions:predictions.filter(p=>p.correct&&p.expected_status==="not_publicly_verified").length,predictions}];
 }));
}
