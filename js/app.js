import { SUPABASE_URL, SUPABASE_ANON_KEY, APP_CONFIG } from "./config.js";
const CATEGORIES=APP_CONFIG.categorias;
const FIELDS={
 campo:[["dirigente","Dirigente","fa-user"],["local_saida","Local de saída","fa-location-dot"],["territorio","Território","fa-map"],["publicadores_dupla","Publicadores / Dupla","fa-people-group"],["ponto_carrinho","Ponto / Local do Carrinho","fa-location-dot"],["observacao","Observação","fa-note-sticky"]],
 reuniao_meio_semana:[["presidente","Presidente","fa-user-tie"],["tesouros","Tesouros","fa-gem"],["ministerio","Ministério","fa-book-open"],["vida_crista","Vida Cristã","fa-heart"],["estudo_dirigente","Estudo bíblico — Dirigente","fa-user"],["estudo_leitor","Estudo bíblico — Leitor","fa-book"]],
 fim_de_semana:[["presidente","Presidente","fa-user-tie"],["orador","Orador","fa-microphone"],["congregacao_orador","Congregação do orador","fa-people-group"],["tema","Tema","fa-comment"],["sentinela_dirigente","A Sentinela — Dirigente","fa-user"],["sentinela_leitor","A Sentinela — Leitor","fa-book-open"]],
 designacoes_mecanicas:[["presidencia","Presidência","fa-user-tie"],["suporte_video","Suporte de Vídeo / JW Library","fa-video"],["indicador_auditorio","Indicador — Auditório","fa-door-open"],["indicador_entrada","Indicador — Entrada","fa-right-to-bracket"],["camera","Câmera","fa-camera"],["extras","Extras (Microfone / Som)","fa-volume-high"]],
 escalas:[["periodo","Período","fa-clock"],["equipe","Equipe / Grupo","fa-people-group"],["tarefa","Tarefa","fa-list-check"],["observacao","Observação","fa-note-sticky"]]
};
const $=(s,root=document)=>root.querySelector(s);
const supabase=window.supabase?.createClient&&SUPABASE_URL.startsWith("https://")&&SUPABASE_ANON_KEY.startsWith("ey")?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
let congregation=null,items=[],activeCategory=null,activeGroup=null,activeSubcategory=null,weekOffset=0,allWeeks=false;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const localDate=v=>{const a=String(v).split("-").map(Number);return new Date(a[0],a[1]-1,a[2]);};
const dateText=v=>new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).format(localDate(v));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
function notify(m){const e=$("#app-message");e.textContent=m;e.hidden=false;setTimeout(()=>e.hidden=true,3500);}
function loading(v){$("#loading-state").hidden=!v;}
function withTimeout(request,label,ms=15000){
 let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+" não respondeu em 15 segundos. Verifique a conexão com o Supabase e tente novamente.")),ms);});
 return Promise.race([Promise.resolve(request),timeout]).finally(()=>clearTimeout(timer));
}
function getCode(){return new URLSearchParams(location.search).get("c")?.trim().toLowerCase()||localStorage.getItem("quadrocong_codigo")||"";}
function showEntry(){$("#entry-screen").hidden=false;$("#public-screen").hidden=true;loading(false);}
function fieldType(i){return i.categoria==="campo"&&i.detalhes?.tipo_campo==="carrinho"?"carrinho":"campo";}
function fieldLabel(i,key){
 if(i.categoria==="campo"&&fieldType(i)==="carrinho"){
  const labels={dirigente:"Publicadores / Dupla",publicadores_dupla:"Publicadores / Dupla",local_saida:"Ponto / Local do Carrinho",ponto_carrinho:"Ponto / Local do Carrinho"};
  if(labels[key])return labels[key];
 }
 const f=FIELDS[i.categoria].find(x=>x[0]===key);return f?f[1]:key;
}
function groupTitle(i){return fieldType(i)==="carrinho"?"Testemunho Público — Carrinhos":"Arranjos de Campo";}
function cardText(i){const d=i.detalhes||{};const p=[CATEGORIES[i.categoria],i.categoria==="campo"?groupTitle(i):"",dateText(i.data_evento),i.hora_evento?(i.categoria==="campo"&&fieldType(i)==="carrinho"?"Horário / Turno: ":"")+i.hora_evento:"",i.titulo];Object.entries(d).forEach(([k,v])=>{if(v&&k!=="tipo_campo")p.push(fieldLabel(i,k)+": "+v);});if(i.observacao)p.push(i.observacao);return p.filter(Boolean).join("\n");}
function isoDate(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function weekRange(offset=weekOffset,anchor=new Date()){
 const start=new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()),day=(start.getDay()+6)%7;
 start.setDate(start.getDate()-day+offset*7);const end=new Date(start);end.setDate(start.getDate()+6);
 return {start:isoDate(start),end:isoDate(end)};
}
function shortDate(v){const d=localDate(v);return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");}
function inCurrentWeek(i){if(allWeeks)return true;const w=weekRange();return i.data_evento>=w.start&&i.data_evento<=w.end;}
function filteredForCount(category,subKey=null){
 const q=$("#search-input").value.trim().toLocaleLowerCase("pt-BR");
 return items.filter(i=>i.categoria===category&&inCurrentWeek(i)&&(!subKey||(subKey==="carrinho"?fieldType(i)==="carrinho":fieldType(i)!=="carrinho"))&&cardText(i).toLocaleLowerCase("pt-BR").includes(q)).length;
}
function groupCount(group){if(group.id==="pregacao"){const enabled=congregation?.abas_ativas||{};return (enabled.campo===true?subCount("campo"):0)+((enabled.testemunho_publico===true||(enabled.testemunho_publico===undefined&&enabled.campo===true))?subCount("carrinho"):0);}return group.categories.reduce((n,k)=>n+filteredForCount(k),0);}
function subCount(key){if(key==="carrinho")return filteredForCount("campo","carrinho");if(key==="campo")return filteredForCount("campo","campo");return filteredForCount(key);}
function updateWeekNavigation(){
 const nav=$("#week-navigation");if(!nav)return;const w=weekRange();
 $("#week-label").textContent=allWeeks?"Todas as semanas":"Sem. "+shortDate(w.start)+" – "+shortDate(w.end);
 $("#week-current").hidden=weekOffset!==0||allWeeks;$("#week-prev").disabled=allWeeks;$("#week-next").disabled=allWeeks;
 $("#week-toggle").textContent=allWeeks?"Por semana":"Ver todas";nav.classList.toggle("all-weeks",allWeeks);
}
function seal(date,id){if(date===today())return '<span class="date-seal">HOJE</span>';const next=items.filter(x=>x.categoria===activeCategory&&x.data_evento>today()).sort((a,b)=>a.data_evento.localeCompare(b.data_evento))[0];if(next&&next.id===id)return '<span class="date-seal next">PRÓXIMO</span>';return "";}
function renderS140Card(i){
 const d=i.detalhes||{},date=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"2-digit"}).format(localDate(i.data_evento));
 const dateLabel=date.charAt(0).toLocaleUpperCase("pt-BR")+date.slice(1);
 const tech=[["Vídeo",d.video],["Câmera",d.camera],["Indicador Entrada",d.indicador_entrada],["Indicador Auditório",d.indicador_auditorio]];
 const techHtml=tech.map(([label,value])=>'<div class="s140-tech-item"><span>'+label+'</span><strong>'+esc(value||"—")+'</strong></div>').join("");
 const sections=[["tesouros","TESOUROS DA PALAVRA DE DEUS"],["ministerio","FAÇA SEU MELHOR NO MINISTÉRIO"],["vida_crista","NOSSA VIDA CRISTÃ"]];
 const partsHtml=sections.map(([key,label])=>{const parts=(d.partes||[]).filter(p=>p.secao===key);return parts.length?'<section class="s140-section s140-'+key+'"><h4>'+label+'</h4>'+parts.map(p=>'<div class="s140-part"><span class="s140-number">'+p.numero+'</span><span class="s140-part-title">'+esc(p.titulo)+'</span><span class="s140-duration">'+esc(p.duracao)+' min.</span><strong class="s140-assignee">'+esc(p.designado||"A definir")+'</strong></div>').join("")+'</section>':"";}).join("");
 const songLine=[d.cantico_inicial?"Cântico inicial "+d.cantico_inicial:"",d.cantico_meio?"Cântico intermediário "+d.cantico_meio:"",d.cantico_final?"Cântico final "+d.cantico_final:""].filter(Boolean).join(" · ");
 return '<article class="program-card card s140-card"><div class="s140-band"><div><strong>'+esc(dateLabel)+'</strong><span>Leitura da Bíblia: '+esc(d.leitura_biblica||"Não informada")+'</span></div><b>'+esc(i.hora_evento||"19:00")+'h</b></div><div class="s140-tech-grid">'+techHtml+'</div><div class="s140-opening"><div><span>Oração inicial</span><strong>'+esc(d.oracao_inicial||"—")+'</strong></div><div><span>Presidente</span><strong>'+esc(d.presidente||"—")+'</strong></div></div>'+partsHtml+'<div class="s140-closing"><div><span>Comentários finais</span><strong>'+esc(d.comentarios_finais_duracao||"3")+' min.</strong></div><div><span>Oração final</span><strong>'+esc(d.oracao_final||"—")+'</strong></div></div>'+(songLine?'<p class="s140-songs">'+esc(songLine)+'</p>':"")+'<div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar programação da semana</button></div></article>';
}
function renderCard(i){
 const d=i.detalhes||{};
 if(i.categoria==="reuniao_meio_semana"&&Array.isArray(d.partes)&&d.partes.length)return renderS140Card(i);
 const mechanical=i.categoria==="designacoes_mecanicas";
 let body="";
 if(mechanical){body='<div class="mechanical-grid">'+Object.entries(d).filter(([k,v])=>v&&k!=="tipo_campo").map(([k,v])=>{const f=FIELDS[i.categoria].find(x=>x[0]===k);return '<div class="mechanical-item"><i class="fa-solid '+(f?f[2]:"fa-circle-info")+'"></i><span><strong>'+esc(fieldLabel(i,k))+'</strong>'+esc(v)+'</span></div>';}).join("")+'</div>';}
 else {const rows=Object.entries(d).filter(([k,v])=>v&&k!=="tipo_campo"&&k!=="partes"&&typeof v!=="object").map(([k,v])=>{const f=FIELDS[i.categoria].find(x=>x[0]===k);return '<div class="detail-row"><i class="fa-solid '+(f?f[2]:"fa-circle-info")+'"></i><span><strong>'+esc(fieldLabel(i,k))+':</strong> '+esc(v)+'</span></div>';}).join("");body='<div class="detail-list">'+rows+(i.observacao?'<div class="detail-row"><i class="fa-solid fa-note-sticky"></i><span><strong>Observação:</strong> '+esc(i.observacao)+'</span></div>':"")+'</div>';}
 const timeLabel=i.categoria==="campo"&&fieldType(i)==="carrinho"?"Horário / Turno":"";
 return '<article class="program-card card"><div class="program-date"><span class="date-main">'+esc(dateText(i.data_evento))+(i.hora_evento?" · "+(timeLabel?'<span class="time-context">'+timeLabel+': </span>':"")+esc(i.hora_evento):"")+'</span>'+seal(i.data_evento,i.id)+'</div>'+(i.titulo?'<h3>'+esc(i.titulo)+'</h3>':"")+body+'<div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar no WhatsApp</button></div></article>';
}
function render(){
 const q=$("#search-input").value.trim().toLocaleLowerCase("pt-BR");
 const shown=items.filter(i=>i.categoria===activeCategory&&inCurrentWeek(i)&&
  (activeGroup!=="pregacao"||(activeSubcategory==="carrinho"?fieldType(i)==="carrinho":fieldType(i)!=="carrinho"))&&
  cardText(i).toLocaleLowerCase("pt-BR").includes(q));
 if(activeCategory!=="campo"){$("#program-list").innerHTML='<div class="program-grid">'+shown.map(renderCard).join("")+'</div>';}
 else {
  const regular=shown.filter(i=>fieldType(i)!=="carrinho"),carts=shown.filter(i=>fieldType(i)==="carrinho"),both=regular.length>0&&carts.length>0;
  const section=(title,icon,list)=>list.length?'<section class="field-group"><h2 class="field-group-title"><i class="fa-solid '+icon+'"></i>'+title+'</h2><div class="program-grid">'+list.map(renderCard).join("")+'</div></section>':"";
  $("#program-list").innerHTML='<div class="field-groups '+(both?'two-groups':'single-group')+'">'+section("Arranjos de Campo","fa-person-walking",regular)+section("Testemunho Público — Carrinhos","fa-cart-shopping",carts)+'</div>';
 }
 $("#empty-state").hidden=shown.length>0;updateWeekNavigation();
}
function renderTabs(){
 const enabled=congregation.abas_ativas||{};
 const groups=[
  {id:"mwb",label:"MWB",categories:["reuniao_meio_semana"]},
  {id:"pregacao",label:"PREGAÇÃO",categories:(enabled.campo===true||enabled.testemunho_publico===true)?["campo"]:[],sub:[["campo","Considerações de Campo"],["carrinho","Testemunho Público"]]},
  {id:"fim",label:"FIM DE SEMANA",categories:["fim_de_semana","designacoes_mecanicas"],sub:[["fim_de_semana","Discursos"],["designacoes_mecanicas","Partes Mecânicas"]]},
  {id:"geral",label:"GERAL",categories:["escalas"]}
 ].map(g=>({...g,categories:g.id==="pregacao"?g.categories:g.categories.filter(k=>enabled[k]===true)})).filter(g=>g.categories.length);
 if(!groups.some(g=>g.id===activeGroup))activeGroup=groups[0]?.id||null;
 const current=groups.find(g=>g.id===activeGroup);
 if(current){
  if(activeGroup==="pregacao"){activeCategory="campo";const allowed=current.sub.filter(([key])=>key==="campo"?enabled.campo===true:(enabled.testemunho_publico===true||(enabled.testemunho_publico===undefined&&enabled.campo===true))).map(([key])=>key);if(!allowed.includes(activeSubcategory))activeSubcategory=allowed[0];}
  else if(activeGroup==="fim"){
   const allowed=current.categories;
   if(!allowed.includes(activeCategory))activeCategory=allowed[0];
   activeSubcategory=activeCategory;
  }else{activeCategory=current.categories[0];activeSubcategory=null;}
 }
 const main=groups.map(g=>'<button type="button" class="tab-button main-tab '+(g.id===activeGroup?"active":"")+'" data-group="'+g.id+'">'+g.label+' <span class="tab-count">'+groupCount(g)+'</span></button>').join("");
 let sub="";
 if(current?.sub){
  const options=activeGroup==="pregacao"?current.sub.filter(([key])=>key==="campo"?enabled.campo===true:(enabled.testemunho_publico===true||(enabled.testemunho_publico===undefined&&enabled.campo===true))):current.sub.filter(([key])=>current.categories.includes(key));
  sub='<div class="sub-tabs" aria-label="Opções de '+current.label+'">'+options.map(([key,label])=>'<button type="button" class="sub-tab '+(key===activeSubcategory?"active":"")+'" data-subcategory="'+key+'">'+label+' <span class="tab-count">'+subCount(key)+'</span></button>').join("")+'</div>';
 }
 $("#category-tabs").innerHTML='<div class="main-tabs">'+main+'</div>'+sub;
 $("#category-tabs").querySelectorAll("[data-group]").forEach(b=>b.addEventListener("click",()=>{activeGroup=b.dataset.group;activeSubcategory=null;renderTabs();render();}));
 $("#category-tabs").querySelectorAll("[data-subcategory]").forEach(b=>b.addEventListener("click",()=>{activeSubcategory=b.dataset.subcategory;if(activeGroup==="fim")activeCategory=activeSubcategory;renderTabs();render();}));
}
async function loadItems(){const r=await withTimeout(supabase.rpc("quadrocong_listar_itens",{p_codigo:congregation.codigo_acesso,p_categoria:null}),"A consulta dos itens");if(r.error)throw r.error;items=r.data||[];renderTabs();render();}
async function openCongregation(code){
 if(!supabase){showEntry();notify("Configure URL e chave anon do Supabase em js/config.js.");return;}
 loading(true);$("#entry-screen").hidden=true;
 try{const r=await withTimeout(supabase.rpc("quadrocong_obter_publica",{p_codigo:code}),"A consulta da congregação");if(r.error)throw r.error;congregation=Array.isArray(r.data)?r.data[0]:r.data;if(!congregation){showEntry();notify("Código não encontrado ou congregação inativa.");return;}
 localStorage.setItem("quadrocong_codigo",congregation.codigo_acesso);const publicUrl=new URL(location.href);publicUrl.searchParams.set("c",congregation.codigo_acesso);history.replaceState({},"",publicUrl);$("#congregation-name").textContent=congregation.nome;$("#congregation-location").textContent=congregation.cidade_uf||"";$("#public-screen").hidden=false;await loadItems();
 }catch(e){showEntry();notify(e.message||"Não foi possível carregar a programação.");}finally{loading(false);}
}
function shareText(i){
 if(i.categoria!=="reuniao_meio_semana")return cardText(i);
 const w=weekRange(0,localDate(i.data_evento));
 const meetings=items.filter(x=>x.categoria==="reuniao_meio_semana"&&x.data_evento>=w.start&&x.data_evento<=w.end).sort((a,b)=>a.data_evento.localeCompare(b.data_evento));
 return meetings.map(formatMeetingShare).join("\n\n");
}
function formatMeetingShare(i){
 const d=i.detalhes||{},out=[dateText(i.data_evento)+" — "+(d.leitura_biblica||"Leitura bíblica não informada"),"Horário: "+(i.hora_evento||"19:00")+" | Presidente: "+(d.presidente||"—"),"Vídeo: "+(d.video||"—")+" | Câmera: "+(d.camera||"—"),"Indicador Entrada: "+(d.indicador_entrada||"—")+" | Auditório: "+(d.indicador_auditorio||"—"),"Oração inicial: "+(d.oracao_inicial||"—")+" | Cântico inicial: "+(d.cantico_inicial||"—"),"Comentários iniciais: "+(d.comentarios_iniciais_duracao||"1")+" min.","Cântico intermediário: "+(d.cantico_meio||"—")];
 const labels={tesouros:"TESOUROS DA PALAVRA DE DEUS",ministerio:"FAÇA SEU MELHOR NO MINISTÉRIO",vida_crista:"NOSSA VIDA CRISTÃ"};
 ["tesouros","ministerio","vida_crista"].forEach(sec=>{const parts=(d.partes||[]).filter(p=>p.secao===sec);if(parts.length){out.push("",labels[sec]);parts.forEach(p=>out.push(p.numero+". "+p.titulo+" ("+p.duracao+" min.) — "+(p.designado||"—")));}});
 out.push("Comentários finais: "+(d.comentarios_finais_duracao||"3")+" min.","Cântico final: "+(d.cantico_final||"—")+" | Oração final: "+(d.oracao_final||"—"));
 return out.join("\n");
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-share]");if(!b)return;const i=items.find(x=>x.id===b.dataset.share);if(i)window.open("https://wa.me/?text="+encodeURIComponent(congregation.nome+"\n"+shareText(i)),"_blank","noopener,noreferrer");});
$("#search-input").addEventListener("input",()=>{renderTabs();render();});
$("#week-prev").addEventListener("click",()=>{weekOffset--;renderTabs();render();});
$("#week-next").addEventListener("click",()=>{weekOffset++;renderTabs();render();});
$("#week-today").addEventListener("click",()=>{weekOffset=0;allWeeks=false;renderTabs();render();});
$("#week-toggle").addEventListener("click",()=>{allWeeks=!allWeeks;weekOffset=0;renderTabs();render();});
$("#code-form").addEventListener("submit",e=>{e.preventDefault();const c=$("#congregation-code").value.trim().toLowerCase();if(c){const url=new URL(location.href);url.searchParams.set("c",c);history.replaceState({},"",url);openCongregation(c);}});
$("#open-admin").addEventListener("click",()=>{$("#admin-code").value=getCode();$("#admin-dialog").showModal();});
$("#close-admin").addEventListener("click",()=>$("#admin-dialog").close());
window.QuadroCong={get supabase(){return supabase;},get congregation(){return congregation;},get items(){return items;},categories:CATEGORIES,fields:FIELDS,get activeCategory(){return activeCategory;},set activeCategory(v){activeCategory=v;},get activeGroup(){return activeGroup;},reload:loadItems,render,notify,escapeHtml:esc,dateText,openCongregation};
if(window.__quadroCongBootTimer)clearTimeout(window.__quadroCongBootTimer);
const code=new URLSearchParams(location.search).get("c")?.trim().toLowerCase();if(code){$("#congregation-code").value=code;openCongregation(code);}else showEntry();
