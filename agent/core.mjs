// The agent selects evidence and can abstain. No facts come from a model.
const patterns = {
 effective_close:/verified revised|revised (submission )?(deadline|clos)|latest (submission )?deadline|deadline after|tarikh tutup pindaan|tarikh tutup terkini/,
 final_cost:/final cost|final amount paid|actual spend|kos akhir|bayaran sebenar/,
 bid_close_time:/closing time|what time.*(submit|clos)|waktu tutup tender|masa tutup tender/,
 sale_close:/sale deadline|sales clos|last day.*(sale|buy)|tutup jual|akhir dijual/,
 sale_open:/sales open|sale open|start.*sell|mula dijual|mula jual/,
 notice_date:/when was .*advertised|date .*was advertised|publication date|tarikh iklan|tarikh siaran/,
 site_date:/site visit|lawatan tapak/,
 finish_date:/completion date|project (finish|end)|tarikh siap/,
 start_date:/project start|start date|tarikh mula projek/,
 supplier:/winning (company|contractor|supplier)|who (won|was awarded)|kontraktor berjaya|siapa pemenang/,
 award_price:/award (price|amount|value)|harga tawaran|nilai tawaran/,
 addendum_date:/date.*addendum|stamp.*addendum|tarikh adendum/,
 amendment_flag:/addendum flagged|penanda adendum|ada adendum/,
 bid_close:/submission deadline|tender submission.*clos|bid submission.*clos|tender clos|tarikh tender ditutup|tarikh tutup tender/
};
const dates = ["notice_date","site_date","sale_open","sale_close","bid_close","bid_close_time","start_date","finish_date","addendum_date"];
const labels = {
 notice_date:["Notice publication date","Tarikh iklan"],
 site_date:["Site visit date","Tarikh lawatan tapak"],sale_open:["Document sales opened","Tarikh mula jual dokumen"],
 sale_close:["Document sale deadline","Tarikh tutup jual dokumen"],
 bid_close:["Advertised submission deadline","Tarikh tutup tender dalam iklan"],
 bid_close_time:["Advertised submission closing time","Waktu tutup tender dalam iklan"],
 start_date:["Published project start date","Tarikh mula projek"],
 finish_date:["Published planned completion date","Tarikh jangka siap projek"],
 supplier:["Published winning contractor","Kontraktor berjaya yang disiarkan"],
 award_price:["Published offer amount, not final cost","Harga tawaran yang disiarkan, bukan kos akhir"],
 amendment_flag:["An addendum is flagged; its effect is not implied","Adendum ditanda; kesannya belum disahkan"],
 addendum_date:["Date shown on the addendum","Tarikh pada adendum"],
 effective_close:["Verified revised submission deadline","Tarikh tutup pindaan yang disahkan"],
 final_cost:["Verified final amount paid","Bayaran akhir sebenar yang disahkan"]
};
const normalize = s => s.normalize("NFKC").toLowerCase();
const words = s => normalize(s).match(/[\p{L}\p{N}]+/gu) ?? [];
export const modeIds = ["lexical","hierarchical","static","repaired","typed-reference"];
export const intentIds = Object.keys(patterns);
export function route(question, catalog) {
 const q=normalize(question);
 const boundary=(c)=> !c || !/[a-z0-9/()]/.test(c);
 const exact=catalog.filter(e=>{const key=normalize(e.id), p=q.indexOf(key);return p>=0&&boundary(q[p-1])&&boundary(q[p+key.length]);});
 const plain=" "+words(q).join(" ")+" ";
 // An explicitly typed, unknown tender number takes priority over any alias.
 const looksLikeId=/\b(?:jkr[\w()-]*|kkm)[/-]\S*[/-](?:19|20)\d\d\b/i.test(q);
 const aliasMatches=catalog.filter(e=>e.aliases.some(a=>plain.includes(" "+words(a).join(" ")+" ")));
 const hits=exact.length?exact:looksLikeId?[]:aliasMatches;
 let slot=Object.keys(patterns).find(k=>patterns[k].test(q))??null;
 const explicitlyMixed=/\b(?:and|dan)\s+(?:when|what|who|bila|berapa|siapa|tarikh|harga|waktu)\b/.test(q);
 if(explicitlyMixed)slot=null;
 return {tender:hits.length===1?hits[0].id:null,slot,ambiguous:hits.length>1||explicitlyMixed,language:/tarikh|bila|berapa|siapa|pemenang|waktu|kontraktor berjaya|harga tawaran|kos akhir|penanda/.test(q)?"ms":"en"};
}
function group(slot) {return dates.includes(slot)?"unscoped_date":slot;}
export function proposeRepairs(pairs, rows) {
 const witnesses=[];
 for(const p of pairs) {
   const left=rows.find(r=>r.tender===p.tender&&r.slot===p.left);
   const right=rows.find(r=>r.tender===p.tender&&r.slot===p.right);
   if(left&&right&&left.value!==right.value&&group(left.slot)===group(right.slot)) witnesses.push({tender:p.tender,left:left.id,right:right.id});
 }
 // This hypothesis is drawn from an explicit edit library, not free-form ontology generation.
 return witnesses.length ? [{id:"event-role-v1",collapsedType:"unscoped_date",refineBy:"eventRole",roles:[...dates],witnesses,reviewStatus:"reviewable_candidate"}] : [];
}
export function choose(question, request, rows, mode, schema) {
 if(!request.tender || request.ambiguous) return null;
 const scoped=rows.filter(r=>r.tender===request.tender);
 if(!scoped.length) return null;
 if(mode==="lexical"||mode==="hierarchical") {
   const terms=words(normalize(question).replace(normalize(request.tender),""));
   const tokens=scoped.map(r=>words(r.text));
   const avg=tokens.reduce((x,y)=>x+y.length,0)/tokens.length||1;
   const score=tokens.map(doc=>[...new Set(terms)].reduce((acc,w)=>{
     const df=tokens.filter(t=>t.includes(w)).length;
     const tf=doc.filter(x=>x===w).length;
     return acc+(tf? Math.log(1+(tokens.length-df+0.5)/(df+0.5))*tf*2.2/(tf+1.2*(0.25+0.75*doc.length/avg)):0);
   },0));
   let allowed=scoped.map((_,i)=>i);
   if(mode==="hierarchical"){
     const sums=new Map;
     scoped.forEach((row,i)=>sums.set(row.source,(sums.get(row.source)??0)+score[i]));
     const branch=[...sums].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0][0];
     allowed=allowed.filter(i=>scoped[i].source===branch);
   }
   const i=allowed.sort((a,b)=>score[b]-score[a]||scoped[a].id.localeCompare(scoped[b].id))[0];
   return score[i]>0?scoped[i]:null;
 }
 if(!request.slot) return null;
 const key=(slot) => mode==="typed-reference"|| (mode==="repaired"&&schema.some(s=>s.id==="event-role-v1"&&s.roles.includes(slot)))?slot:group(slot);
 const eligible=scoped.filter(r=>key(r.slot)===key(request.slot));
 // A flat key deterministically keeps its earliest ingested value. Typed lookups never resolve conflicts by order.
 if(!eligible.length) return null;
 if(key(request.slot)===request.slot && eligible.some(r=>r.value!==eligible[0].value)) return null;
 return eligible[0];
}
export function render(request, row, sources, mode, snapshot) {
 const s=row&&sources.find(item=>item.id===row.source);
 const ms=request.language==="ms";
 const label=row&&(labels[row.slot]?.[ms?1:0]??row.slot);
 return {
   status:s?"supported":"not_publicly_verified", tender:request.tender, intent:request.slot,
   answer:s?label+": "+row.value:ms?"Tidak dapat disahkan daripada rekod awam dalam koleksi ini. Nyatakan satu nombor tender dan satu soalan khusus.":"Not verified in this public corpus. Use one tender ID and ask one specific question.",
   value:s?row.value:null, citations:s?[{evidence_id:row.id,publisher_title:s.title,url:s.url,locator:row.anchor}]:[],
   mode,snapshot, schema:mode==="repaired"?"event-role-v1":mode
 };
}
