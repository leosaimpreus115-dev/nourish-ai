const $ = id => document.getElementById(id);
const today = new Date().toISOString().slice(0,10);
let meals = JSON.parse(localStorage.getItem("nourish.meals") || "[]").filter(m => m.date === today);
let profile = JSON.parse(localStorage.getItem("nourish.profile") || "{}");
let pendingScan = null;
$("todayLabel").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();

function persist(){localStorage.setItem("nourish.meals",JSON.stringify(meals));render();}
function totals(){return meals.reduce((a,m)=>{for(const k of ["protein","carbs","fat","fiber"])a[k]+=Number(m[k]||0);return a;},{protein:0,carbs:0,fat:0,fiber:0});}
function render(){
  const list=$("mealList");
  if(!meals.length) list.innerHTML='<div class="empty"><span>🍽️</span><b>Your journal starts here</b><p>Scan a meal or add one manually to keep a simple food record.</p></div>';
  else list.innerHTML=meals.map((m,i)=>`<article class="meal-item"><div class="meal-emoji">🥗</div><div class="meal-info"><b>${esc(m.name)}</b><small>${m.source==="ai"?"AI estimate · ":""}P ${m.protein}g · C ${m.carbs}g · F ${m.fat}g</small></div><div class="meal-actions"><button class="mini-btn" data-edit="${i}">Edit</button><button class="mini-btn" data-delete="${i}">×</button></div></article>`).join("");
  const t=totals();
  for(const k of ["protein","carbs","fat","fiber"]){$(k+"Total").textContent=t[k].toFixed(1).replace(/\.0$/,"")+" g";$(k+"Bar").style.width=Math.min(100,t[k]/80*100)+"%";}
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function openMeal(){ $("mealForm").reset(); $("mealDialog").showModal(); }
$("addMealBtn").onclick=openMeal;
$("mealForm").addEventListener("submit",e=>{if(e.submitter?.id!=="saveMeal")return;e.preventDefault();meals.unshift({name:$("mealName").value.trim(),protein:+$("mealProtein").value,carbs:+$("mealCarbs").value,fat:+$("mealFat").value,fiber:+$("mealFiber").value,date:today});persist();$("mealDialog").close();});
$("mealList").addEventListener("click",e=>{
 const d=e.target.dataset;
 if(d.delete!==undefined){meals.splice(+d.delete,1);persist();}
 if(d.edit!==undefined){const m=meals[+d.edit];$("mealName").value=m.name;$("mealProtein").value=m.protein;$("mealCarbs").value=m.carbs;$("mealFat").value=m.fat;$("mealFiber").value=m.fiber;meals.splice(+d.edit,1);$("mealDialog").showModal();}
});
function choose(fileInput){fileInput.click();}
$("cameraBtn").onclick=()=>choose($("cameraInput"));$("uploadBtn").onclick=()=>choose($("galleryInput"));
$("navScan").onclick=()=>choose($("cameraInput"));
for(const id of ["cameraInput","galleryInput"])$(id).addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;await scan(file);e.target.value="";});
async function scan(file){
 $("scanStatus").textContent="Preparing your photo…";
 const form=new FormData();form.append("photo",file);
 $("scanStatus").textContent="AI is reviewing the meal…";
 try{
  const r=await fetch("/api/scan",{method:"POST",body:form});const data=await r.json();
  if(!r.ok)throw new Error(data.error||"Scan failed");
  pendingScan=data;showResult(data);$("scanStatus").textContent="";
 }catch(err){$("scanStatus").textContent=err.message+" You can still add the meal manually."; }
}
function showResult(data){
 const items=Array.isArray(data.items)?data.items:[];
 const sum=items.reduce((a,x)=>{for(const k of ["calories","protein_g","carbs_g","fat_g","fiber_g"])a[k]+=Number(x[k]||0);return a;},{calories:0,protein_g:0,carbs_g:0,fat_g:0,fiber_g:0});
 $("resultContent").innerHTML=items.map((x,i)=>`<div class="food-row"><div><b>${esc(x.name||"Food item")}</b><small>${esc(x.portion||"Portion estimate")} · ${esc(x.confidence||"estimated")} confidence</small></div><div style="text-align:right">${Math.round(x.calories||0)} kcal<small>P ${(+x.protein_g||0).toFixed(1)}g · C ${(+x.carbs_g||0).toFixed(1)}g</small></div></div>`).join("")+`<div class="totals"><b>Estimated meal total</b><br>${Math.round(sum.calories)} kcal · Protein ${sum.protein_g.toFixed(1)}g · Carbs ${sum.carbs_g.toFixed(1)}g · Fat ${sum.fat_g.toFixed(1)}g · Fiber ${sum.fiber_g.toFixed(1)}g<br><small>AI estimates can be inaccurate. Check ingredients and portions before saving.</small></div>`;
 $("resultDialog").showModal();
}
$("closeResult").onclick=()=>$("resultDialog").close();
$("saveScan").onclick=()=>{if(!pendingScan)return;const a=pendingScan.items||[];const sum=a.reduce((t,x)=>({protein:t.protein+(+x.protein_g||0),carbs:t.carbs+(+x.carbs_g||0),fat:t.fat+(+x.fat_g||0),fiber:t.fiber+(+x.fiber_g||0)}),{protein:0,carbs:0,fat:0,fiber:0});meals.unshift({name:a.map(x=>x.name).join(", ")||"Scanned meal",...Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,+v.toFixed(1)])),source:"ai",date:today});persist();$("resultDialog").close();pendingScan=null;};
$("profileShortcut").onclick=()=>$("profileDialog").showModal();
$("profileForm").addEventListener("submit",e=>{if(e.submitter?.id!=="saveProfile")return;e.preventDefault();profile={name:$("displayName").value,age:$("ageRange").value,activity:$("activity").value,diet:$("diet").value};localStorage.setItem("nourish.profile",JSON.stringify(profile));$("profileDialog").close();$("profileShortcut").textContent=(profile.name||"L").slice(0,1).toUpperCase();});
$("displayName").value=profile.name||"";$("ageRange").value=profile.age||"under18";$("activity").value=profile.activity||"Moderate";$("diet").value=profile.diet||"None";if(profile.name)$("profileShortcut").textContent=profile.name.slice(0,1).toUpperCase();
$("assistantBtn").onclick=()=>$("assistantDialog").showModal();
$("askBtn").onclick=e=>{e.preventDefault();const q=$("assistantQuestion").value.trim();if(!q)return;$("assistantAnswer").textContent="For general nutrition learning, try building meals around a mix of vegetables or fruit, a protein food, a grain or starchy food, and satisfying fats. Your needs are individual, and food choices don't need to be perfect. For personal medical or growth-related advice, ask a qualified health professional.";};
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");if(b.dataset.tab==="profile")$("profileDialog").showModal();if(b.dataset.tab==="scan")choose($("cameraInput"));if(b.dataset.tab==="diary")$("mealList").scrollIntoView({behavior:"smooth"});if(b.dataset.tab==="progress")document.querySelector(".nutrition-head").scrollIntoView({behavior:"smooth"});if(b.dataset.tab==="home")window.scrollTo({top:0,behavior:"smooth"});}));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
render();
