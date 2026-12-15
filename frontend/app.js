const node=id=>document.getElementById(id);
node("ask").addEventListener("submit",async e=>{
 e.preventDefault();
 const button=node("submit"),result=node("result"), citations=node("citations");
 button.disabled=true;result.hidden=false;node("answer").textContent="Looking for evidence…";node("meta").textContent="";citations.replaceChildren();
 try{
  const r=await fetch("/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:node("question").value,mode:node("mode").value})});
  const a=await r.json(); if(!r.ok)throw new Error(a.error||"Request failed.");
  node("answer").textContent=a.answer;
  node("meta").textContent=[a.status,a.tender,a.mode,a.snapshot].filter(Boolean).join(" · ");
  for(const c of a.citations){
   const li=document.createElement("li"), link=document.createElement("a"), p=new URL(c.url);
   if(p.protocol!=="https:")continue;
   link.href=p.href;link.rel="noopener noreferrer";link.textContent=c.publisher_title;
   li.append(link,document.createTextNode(" · "+c.locator));citations.append(li);
  }
 }catch(error){node("answer").textContent=error.message;}finally{button.disabled=false;}
});
node("schema").addEventListener("toggle",async e=>{
 if(!e.target.open || e.target.dataset.loaded)return;
 try{
  const r=await fetch("/api/schema");if(!r.ok)throw new Error();
  const x=await r.json();node("repair").textContent=JSON.stringify(x.schema,null,2);e.target.dataset.loaded="true";
 }catch{node("repair").textContent="Could not load the reviewed schema."; }
});
