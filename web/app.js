const seededDeals = [
  {id:"NC-2208", company:"Nordvik Cold Storage", stage:"Pilot", value:46500, closeDate:"2027-01-30", account:"nordvik-cold"},
  {id:"HF-7731", company:"Halvorsen Freight", stage:"Negotiation", value:184000, closeDate:"2027-02-14", account:"halvorsen-freight"},
  {id:"CP-1190", company:"Castellan Parts", stage:"Discovery", value:72000, closeDate:"2027-03-01", account:"castellan-parts"}
];
const stages = ["Discovery","Pilot","Negotiation","Closed won"];
let deals = [...seededDeals];
let selectedAccount = "nordvik-cold";
let pendingApprovals = 0;
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const money = value => new Intl.NumberFormat("en-GB",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(value);
const safe = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const accountNames = Object.fromEntries(seededDeals.map(d=>[d.account,[d.company, d.stage+" · "+d.id]]));
let activity = [];

function addActivity(label, detail) {
  activity.unshift({label,detail,time:new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})});
  renderActivity();
}
function renderActivity(){
  const html = activity.length ? activity.map(item=>`<div class="activity-item"><span class="activity-icon">✓</span><div><strong>${safe(item.label)}</strong><small>${safe(item.detail)} · ${item.time}</small></div></div>`).join("") : '<div class="empty-state">No actions yet. Use DealDesk to start a session.</div>';
  ["#activity-list"].forEach(sel=>{const el=$(sel);if(el)el.innerHTML=html;});
}
function renderMetrics(){
  $("#metric-deals").textContent=String(deals.filter(d=>d.stage!=="Closed won").length).padStart(2,"0");
  $("#metric-value").textContent=money(deals.reduce((sum,d)=>sum+d.value,0));
  $("#approval-count").textContent=String(pendingApprovals).padStart(2,"0");
}
function renderAccounts(filter=""){
  const list=$("#account-list"); if(!list)return;
  const query=filter.toLowerCase();
  const visible=deals.filter(d=>d.company.toLowerCase().includes(query)||d.id.toLowerCase().includes(query));
  list.innerHTML=visible.map(d=>`<button class="account-row ${d.account===selectedAccount?"selected":""}" data-account="${safe(d.account)}"><span class="company-icon">${safe(d.company[0])}</span><span class="account-info"><strong>${safe(d.company)}</strong><small>${safe(d.stage)} · ${safe(d.id)}</small></span><span class="deal-value">${money(d.value)}</span></button>`).join("") || '<div class="empty-state">No matching accounts.</div>';
  $$(".account-row",list).forEach(btn=>btn.addEventListener("click",()=>selectAccount(btn.dataset.account)));
}
function renderDirectory(){
  const query=($("#directory-search")?.value||"").toLowerCase(), stage=$("#directory-stage")?.value||"all";
  const rows=deals.filter(d=>(d.company+" "+d.id).toLowerCase().includes(query)&&(stage==="all"||d.stage===stage));
  $("#directory-list").innerHTML=rows.map(d=>`<button class="directory-row" data-account="${safe(d.account)}"><span class="company-icon">${safe(d.company[0])}</span><span class="account-info"><strong>${safe(d.company)}</strong><small>${safe(d.id)} · Closes ${safe(d.closeDate||"not set")}</small></span><span class="stage-tag">${safe(d.stage)}</span><strong class="deal-value">${money(d.value)}</strong><span class="row-arrow">→</span></button>`).join("")||'<div class="empty-state">No accounts match those filters.</div>';
  $$(".directory-row").forEach(btn=>btn.addEventListener("click",()=>{selectAccount(btn.dataset.account);showView("overview");}));
}
function renderPipeline(){
  const sort=$("#pipeline-sort")?.value||"value";
  $("#pipeline-board").innerHTML=stages.map(stage=>{
    const rows=deals.filter(d=>d.stage===stage).sort((a,b)=>sort==="name"?a.company.localeCompare(b.company):b.value-a.value);
    return `<section class="pipeline-column"><header><span>${stage}</span><span class="column-count">${rows.length}</span></header><div class="column-total">${money(rows.reduce((s,d)=>s+d.value,0))}</div><div class="deal-cards">${rows.map(d=>`<article class="deal-card"><div class="deal-card-top"><span class="stage-tag">${safe(d.id)}</span><button class="dots-button" data-deal-menu="${safe(d.id)}" aria-label="Deal actions">···</button></div><strong>${safe(d.company)}</strong><b>${money(d.value)}</b><small>Expected close · ${safe(d.closeDate||"Not set")}</small><label class="move-label">Move to<select data-move-deal="${safe(d.id)}">${stages.map(s=>`<option ${s===stage?"selected":""}>${s}</option>`).join("")}</select></label></article>`).join("")||'<div class="column-empty">No opportunities here</div>'}</div></section>`;
  }).join("");
  $$("[data-move-deal]").forEach(select=>select.addEventListener("change",()=>{const deal=deals.find(d=>d.id===select.dataset.moveDeal);if(!deal)return;const old=deal.stage;deal.stage=select.value;addActivity("Deal stage updated",deal.company+": "+old+" → "+deal.stage);renderAll();}));
  $$("[data-deal-menu]").forEach(btn=>btn.addEventListener("click",()=>{const d=deals.find(x=>x.id===btn.dataset.dealMenu);if(d){selectAccount(d.account);showView("overview");$("#account-output").textContent=d.company+" · "+d.stage+" · "+money(d.value);}}));
}
function renderMiniPipeline(){
  const counts=stages.map(s=>({stage:s,count:deals.filter(d=>d.stage===s).length}));
  $("#mini-pipeline").innerHTML=counts.map(x=>`<div class="mini-stage"><div><span>${x.stage}</span><strong>${x.count}</strong></div><div class="mini-track"><i style="width:${deals.length?x.count/deals.length*100:0}%"></i></div></div>`).join("");
}
function renderAll(){renderMetrics();renderAccounts($("#account-search")?.value||"");renderDirectory();renderPipeline();renderMiniPipeline();}
function selectAccount(id){
  selectedAccount=id;
  const d=deals.find(x=>x.account===id);if(!d)return;
  $("#selected-company").textContent=d.company;$("#selected-stage").textContent=d.stage+" · "+d.id;
  $("#account-output").textContent="Account selected. View details to run a verified CRM lookup.";
  $("#assistant-context").textContent=d.company+" · "+d.stage;
  renderAccounts($("#account-search")?.value||"");
}
function showView(name){
  $$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  const titles={overview:["Good evening.","A clear view of your accounts, deals and next steps."],pipeline:["Deal pipeline","Move opportunities through your sales process."],accounts:["Account directory","Search and inspect your demo CRM accounts."],assistant:["Assistant workspace","A copilot for product and account workflows."],activity:["Activity history","Review actions and workspace changes."]};
  $("#page-title").textContent=titles[name][0];$("#page-subtitle").textContent=titles[name][1];$("#view-label").textContent=name.toUpperCase();
}
async function runAction(tool,args,approved=false){
  const response=await fetch("/api/action",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tool,args,customer_id:selectedAccount,approved})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"The action could not be completed.");return data;
}
function addMessage(text,who="assistant",target="#chat-window"){
  const window=$(target);if(!window)return;
  const row=document.createElement("div");row.className=who==="user"?"message user-message":"message assistant-message";
  if(who==="user"){const p=document.createElement("p");p.textContent=text;row.append(p);}else{const avatar=document.createElement("span");avatar.className="message-avatar";avatar.textContent="D";const content=document.createElement("div");const title=document.createElement("strong");title.textContent="DealDesk assistant";const p=document.createElement("p");p.textContent=text;content.append(title,p);row.append(avatar,content);}
  window.append(row);window.scrollTop=window.scrollHeight;
}
function showApproval(target="#chat-window"){
  pendingApprovals++;renderMetrics();
  const window=$(target),card=document.createElement("div");card.className="approval-card";
  const p=document.createElement("p");p.textContent="A 15% discount exceeds the standard 10% limit. Manager approval is required before it can be applied.";
  const actions=document.createElement("div");actions.className="approval-actions";
  const yes=document.createElement("button");yes.className="button approve";yes.textContent="Approve discount";
  const no=document.createElement("button");no.className="button decline";no.textContent="Decline";
  yes.addEventListener("click",async()=>{yes.disabled=no.disabled=true;try{const result=await runAction("apply_discount",{account:selectedAccount,percent:15},true);addMessage(result.discounts.length?"Approved. The 15% discount has been recorded for this demo account.":"The discount was not applied.", "assistant",target);addActivity("Discount approved",result.log.join(" · "));}catch(e){addMessage(e.message,"assistant",target);}finally{pendingApprovals=Math.max(0,pendingApprovals-1);renderMetrics();card.remove();}});
  no.addEventListener("click",()=>{pendingApprovals=Math.max(0,pendingApprovals-1);renderMetrics();card.remove();addMessage("No discount was applied. The request was declined.","assistant",target);addActivity("Discount declined","No changes were made.");});
  actions.append(yes,no);card.append(p,actions);window.append(card);window.scrollTop=window.scrollHeight;
}
async function submitPrompt(prompt,target="#chat-window"){
  const text=prompt.trim();if(!text)return;addMessage(text,"user",target);const lower=text.toLowerCase();
  try{
    if(lower.includes("15%")||lower.includes("discount")){showApproval(target);return;}
    if(lower.includes("account")||lower.includes("deal")||lower.includes("summary")){
      const result=await runAction("lookup_account",{account:selectedAccount});
      if(result.lookups.length){const r=result.lookups[0],summary=`${r.company} — ${r.stage}. Deal ${r.deal_id}, ${r.deal_value}.`;addMessage(summary,"assistant",target);$("#account-output").textContent=summary;addActivity("Account viewed","Verified lookup for "+r.company);}
      else{addMessage("This account could not be accessed.","assistant",target);addActivity("Account lookup blocked",result.log.join(" · "));}return;
    }
    if(lower.includes("instana")){const r=await runAction("find_product",{name:"Instana"});addMessage(r.replies.join(" ")||"I couldn't find that product.","assistant",target);addActivity("Product searched","IBM Instana");return;}
    if(lower.includes("orchestrate")||lower.includes("watsonx")){const r=await runAction("find_product",{name:"watsonx Orchestrate"});addMessage(r.replies.join(" ")||"I couldn't find that product.","assistant",target);addActivity("Product searched","IBM watsonx Orchestrate");return;}
    addMessage("I can look up the selected account, explain IBM Instana or watsonx Orchestrate, or prepare a discount request for approval.","assistant",target);
  }catch(error){addMessage(error.message,"assistant",target);}
}
function sendFrom(inputSelector,target){const field=$(inputSelector),value=field.value;field.value="";submitPrompt(value,target);}
function openDealDialog(){$("#deal-dialog").showModal();}
function createDeal(form){
  const data=new FormData(form),company=String(data.get("company")).trim(),value=Number(data.get("value"));
  if(!company||!Number.isFinite(value)||value<=0)return;
  const id="DD-"+String(Date.now()).slice(-5),account="deal-"+id.toLowerCase();
  deals.push({id,company,stage:String(data.get("stage")),value,closeDate:String(data.get("closeDate")||""),account});
  accountNames[account]=[company,String(data.get("stage"))+" · "+id];selectAccount(account);$("#deal-dialog").close();form.reset();addActivity("Opportunity created",company+" · "+money(value));renderAll();showView("pipeline");
}
$$(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
$$("[data-goto]").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.goto)));
$("#new-deal").addEventListener("click",openDealDialog);$("#pipeline-new").addEventListener("click",openDealDialog);
$("#close-dialog").addEventListener("click",()=>$("#deal-dialog").close());$("#cancel-deal").addEventListener("click",()=>$("#deal-dialog").close());
$("#deal-form").addEventListener("submit",e=>{e.preventDefault();createDeal(e.currentTarget);});
$("#account-search").addEventListener("input",e=>renderAccounts(e.target.value));
$("#account-filter").addEventListener("change",e=>{const stage=e.target.value;renderAccounts($("#account-search").value);if(stage!=="all")$$(".account-row").forEach(row=>{const d=deals.find(x=>x.account===row.dataset.account);row.hidden=d?.stage!==stage;});});
$("#directory-search").addEventListener("input",renderDirectory);$("#directory-stage").addEventListener("change",renderDirectory);$("#pipeline-sort").addEventListener("change",renderPipeline);
$("#lookup-button").addEventListener("click",()=>submitPrompt("Show this account"));
$("#chat-form").addEventListener("submit",e=>{e.preventDefault();sendFrom("#chat-input");});
$("#chat-form-expanded").addEventListener("submit",e=>{e.preventDefault();sendFrom("#chat-input-expanded","#chat-window-expanded");});
$$("[data-prompt]").forEach(btn=>btn.addEventListener("click",()=>{showView("assistant");submitPrompt(btn.dataset.prompt,"#chat-window-expanded");}));
$("#clear-activity").addEventListener("click",()=>{activity=[];renderActivity();});
$("#global-search").addEventListener("input",e=>{const value=e.target.value.trim();if(value){showView("accounts");$("#directory-search").value=value;renderDirectory();}});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#global-search").focus();}if(e.key==="Escape"&&$("#deal-dialog").open)$("#deal-dialog").close();});
renderAll();
