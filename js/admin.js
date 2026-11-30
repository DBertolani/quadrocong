import "./app.js?v=settings-popover-mwb-finish-20261130";
const $=s=>document.querySelector(s), app=()=>window.QuadroCong;
let adminPin="",adminCode="",importerReady=false;
const esc=v=>app().escapeHtml(v);
async function rpc(name,args){const r=await app().supabase.rpc(name,args);if(r.error)throw r.error;return r.data;}
function error(id,msg){const e=$(id);e.textContent=msg;e.hidden=false;}
function clear(id){$(id).hidden=true;}
function category(){return $("#admin-category").value;}
function renderTabs(){
 const active=app().congregation.abas_ativas||{};
 const rows=Object.entries(app().categories).map(([k,v])=>{
  const label=k==="campo"?"Considerações de Campo":v;
  return '<label class="tab-check"><input type="checkbox" data-tab="'+k+'" '+(active[k]===true?"checked":"")+'> '+esc(label)+'</label>';
 });
 const cartEnabled=active.testemunho_publico===true||(active.testemunho_publico===undefined&&active.campo===true);
 rows.splice(1,0,'<label class="tab-check"><input type="checkbox" data-tab="testemunho_publico" '+(cartEnabled?"checked":"")+'> Testemunho Público</label>');
 $("#tab-settings").innerHTML=rows.join("");
}
function renderItems(){const list=app().items.filter(x=>x.categoria===category());$("#admin-items").innerHTML=list.length?list.map(i=>'<div class="admin-item"><span><strong>'+esc(app().dateText(i.data_evento))+'</strong>'+(i.titulo?" · "+esc(i.titulo):"")+'</span><span class="admin-item-actions"><button class="small-action" data-edit="'+i.id+'" type="button" aria-label="Editar"><i class="fa-solid fa-pen"></i></button><button class="small-action" data-delete="'+i.id+'" type="button" aria-label="Excluir"><i class="fa-solid fa-trash"></i></button></span></div>').join(""):"<p class='muted'>Nenhum item cadastrado nesta categoria.</p>";}
function todayISO(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function input(label,key,value,type="text",full=false){return '<div class="field-wrap '+(full?"full":"")+'"><label for="field-'+key+'">'+label+'</label><input id="field-'+key+'" data-field="'+key+'" type="'+type+'" value="'+esc(value||"")+'" '+(key==="data_evento"?"required":"")+'></div>';}
function buildForm(item){
 const cat=item?.categoria||category(),d=item?.detalhes||{};$("#item-id").value=item?.id||"";$("#item-form-title").textContent=item?"Editar item":"Novo item";
 const type=cat==="campo"?(d.tipo_campo==="carrinho"?"carrinho":"campo"):"campo";
 let html="";
 if(cat==="campo")html+='<div class="field-wrap full"><label for="field-tipo_campo">Tipo de Arranjo</label><select id="field-tipo_campo" data-field="tipo_campo"><option value="campo" '+(type==="campo"?"selected":"")+'>Arranjo de Campo (Presencial / Zoom)</option><option value="carrinho" '+(type==="carrinho"?"selected":"")+'>Testemunho Público (Carrinhos)</option></select></div>';
 const dateLabel=cat==="escalas"?"Data / início do período":"Data";
 const timeLabel=cat==="campo"&&type==="carrinho"?"Horário / Turno (opcional)":"Horário (opcional)";
 html+=input(dateLabel,"data_evento",item?.data_evento||todayISO(),"date")+input(timeLabel,"hora_evento",item?.hora_evento);
 html+=input("Título (opcional)","titulo",item?.titulo,"text",true);
 if(cat==="campo"){
  if(type==="carrinho"){
   html+=input("Publicadores / Dupla","dirigente",d.publicadores_dupla||d.dirigente,"text",true);
   html+=input("Ponto / Local do Carrinho","local_saida",d.ponto_carrinho||d.local_saida,"text",true);
  }else{
   html+=input("Dirigente","dirigente",d.dirigente);
   html+=input("Local de Saída","local_saida",d.local_saida,"text",true);
   html+=input("Território / Observação","territorio",d.territorio,"text",true);
  }
 }else app().fields[cat].forEach(f=>{if(f[0]!=="observacao")html+=input(f[1],f[0],d[f[0]],"text",cat==="designacoes_mecanicas");});
 html+='<div class="field-wrap full"><label for="field-observacao">Observação</label><textarea id="field-observacao" data-field="observacao" rows="2">'+esc(item?.observacao||"")+'</textarea></div>';
 $("#dynamic-fields").innerHTML=html;$("#item-form").hidden=false;
 if(cat==="campo")$("#field-tipo_campo").addEventListener("change",()=>{const values={data_evento:$("#field-data_evento").value,hora_evento:$("#field-hora_evento").value,titulo:$("#field-titulo").value,observacao:$("#field-observacao").value,dirigente:$("#field-dirigente")?.value||"",local_saida:$("#field-local_saida")?.value||"",territorio:$("#field-territorio")?.value||""};buildForm({...item,categoria:cat,data_evento:values.data_evento,hora_evento:values.hora_evento,titulo:values.titulo,observacao:values.observacao,detalhes:{...d,...values,tipo_campo:$("#field-tipo_campo")?.value}});});
}
async function login(e){
 e.preventDefault();clear("#login-error");adminCode=$("#admin-code").value.trim().toLowerCase();adminPin=$("#admin-pin").value;
 try{const r=await rpc("quadrocong_autenticar_admin",{p_codigo:adminCode,p_pin:adminPin});const a=Array.isArray(r)?r[0]:r;if(!a?.autenticado)throw new Error("Código ou PIN inválido.");
 $("#admin-login-form").hidden=true;$("#admin-panel").hidden=false;$("#admin-congregation-name").textContent=a.nome;$("#open-admin").innerHTML='<i class="fa-solid fa-lock-open" aria-hidden="true"></i><span>Painel Administrativo</span>';$("#open-admin").setAttribute("aria-label","Painel Administrativo");$("#open-admin").setAttribute("title","Painel Administrativo");app().congregation.abas_ativas=a.abas_ativas||{};renderTabs();
 $("#admin-category").innerHTML=Object.keys(app().categories).map(k=>'<option value="'+k+'">'+esc(app().categories[k])+'</option>').join("");await app().reload();renderItems();if(!importerReady){const mod=await import("./importer.js?v=settings-popover-mwb-finish-20261130");mod.initImporter({rpc,getCredentials:()=>({codigo:adminCode,pin:adminPin}),getCategory:category,app});importerReady=true;}
 }catch(e){error("#login-error",e.message||"Falha ao autenticar.");}
}
async function saveTabs(){
 try{const a={};$("#tab-settings").querySelectorAll("[data-tab]").forEach(x=>a[x.dataset.tab]=x.checked);const saved=await rpc("quadrocong_atualizar_abas",{p_codigo:adminCode,p_pin:adminPin,p_abas:a});app().congregation.abas_ativas=saved;await app().reload();renderTabs();app().notify("Abas públicas atualizadas.");}
 catch(e){app().notify(e.message||"Não foi possível salvar as abas.");}
}
async function saveItem(e){
 e.preventDefault();clear("#item-error");
 try{
  const v={};$("#dynamic-fields").querySelectorAll("[data-field]").forEach(x=>v[x.dataset.field]=x.value.trim());
  const cat=category(),d={};
  if(cat==="campo"){
   d.tipo_campo=v.tipo_campo==="carrinho"?"carrinho":"campo";
   if(d.tipo_campo==="carrinho"){
    if(v.dirigente)d.publicadores_dupla=v.dirigente;
    if(v.local_saida)d.ponto_carrinho=v.local_saida;
   }else{
    if(v.dirigente)d.dirigente=v.dirigente;
    if(v.local_saida)d.local_saida=v.local_saida;
    if(v.territorio)d.territorio=v.territorio;
   }
  }else app().fields[cat].forEach(f=>{if(f[0]!=="observacao"&&v[f[0]])d[f[0]]=v[f[0]];});
  const item={categoria:cat,data_evento:v.data_evento,hora_evento:v.hora_evento||null,titulo:v.titulo||null,detalhes:d,observacao:v.observacao||null};
  if($("#item-id").value)item.id=$("#item-id").value;
  await rpc("quadrocong_salvar_item",{p_codigo:adminCode,p_pin:adminPin,p_item:item});$("#item-form").hidden=true;await app().reload();renderItems();app().notify("Item salvo com sucesso.");
 }catch(e){error("#item-error",e.message||"Não foi possível salvar o item.");}
}
$("#admin-login-form").addEventListener("submit",login);
$("#save-tabs").addEventListener("click",saveTabs);
$("#admin-category").addEventListener("change",()=>{$("#item-form").hidden=true;renderItems();});
$("#new-item").addEventListener("click",()=>buildForm(null));
$("#cancel-item").addEventListener("click",()=>$("#item-form").hidden=true);
$("#item-form").addEventListener("submit",saveItem);
$("#admin-items").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
 if(edit){const item=app().items.find(x=>x.id===edit.dataset.edit);$("#admin-category").value=item.categoria;buildForm(item);}
 if(del&&confirm("Excluir este item da programação?")){try{await rpc("quadrocong_excluir_item",{p_codigo:adminCode,p_pin:adminPin,p_item_id:del.dataset.delete});await app().reload();renderItems();app().notify("Item excluído.");}catch(err){app().notify(err.message||"Falha ao excluir.");}}
});

$("#admin-logout").addEventListener("click",()=>{adminPin="";adminCode="";$("#open-admin").innerHTML='<i class="fa-solid fa-lock" aria-hidden="true"></i><span>Área do Editor</span>';$("#open-admin").setAttribute("aria-label","Área do Editor");$("#open-admin").setAttribute("title","Área do Editor");$("#admin-panel").hidden=true;$("#admin-login-form").hidden=false;$("#admin-login-form").reset();$("#admin-dialog").close();});
