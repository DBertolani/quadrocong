import "./app.js?v=etapa2-config-publicadores-20261130";
const $=s=>document.querySelector(s), app=()=>window.QuadroCong;
let adminPin="",adminCode="",importerReady=false,publishers=[],fieldGroups=[],fieldTimeRows=[],fieldGeneration=[];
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
const DAY_NAMES=["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
const SKILLS=[["leitura_biblia","Leitura da Bíblia"],["demonstracao_ajudante","Demonstrações / Ajudante"],["discurso_estudante","Discurso de Estudante"],["testemunho_publico","Testemunho Público"],["mecanicas_video_camera","Vídeo / Câmera"],["mecanicas_indicador","Indicador Entrada / Auditório"],["tesouros_vida_crista","Tesouros / Vida Cristã"],["oracao","Oração"],["leitor_sentinela","Leitor de A Sentinela / EBC"],["dirigente_campo","Dirigente de Campo"],["discurso_publico","Discurso Público"],["presidencia","Presidência"],["estudo_biblico","Estudo Bíblico de Congregação"]];
function defaultSkills(gender,privilege){if(gender==="F")return ["demonstracao_ajudante","testemunho_publico"];const base=["leitura_biblia","demonstracao_ajudante","discurso_estudante","testemunho_publico","mecanicas_video_camera","mecanicas_indicador"];if(privilege==="servo_ministerial")base.push("tesouros_vida_crista","oracao","leitor_sentinela","dirigente_campo","discurso_publico");if(privilege==="anciao")base.push("tesouros_vida_crista","oracao","leitor_sentinela","dirigente_campo","discurso_publico","presidencia","estudo_biblico");return base;}
function nextWeekday(day){const d=new Date();d.setHours(12,0,0,0);const delta=(Number(day)-d.getDay()+7)%7;d.setDate(d.getDate()+(delta===0?7:delta));return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function defaultDateTime(cat){const c=app().config||{};if(cat==="reuniao_meio_semana"||cat==="designacoes_mecanicas")return {date:nextWeekday(c.mwb_dia??3),time:c.mwb_hora||"19:00"};if(cat==="fim_de_semana")return {date:nextWeekday(c.fds_dia??6),time:c.fds_hora||"18:00"};if(cat==="campo"){const slots=(c.campo_horarios||[]).filter(x=>x&&x.dia!==undefined).sort((a,b)=>((Number(a.dia)-new Date().getDay()+7)%7)-((Number(b.dia)-new Date().getDay()+7)%7));if(slots.length)return {date:nextWeekday(slots[0].dia),time:slots[0].hora||""};}return {date:todayISO(),time:""};}
function aptitudeFor(key,label=""){const k=String(key||"").toLowerCase(),l=String(label||"").toLowerCase();if(l.includes("publicadores")||l.includes("dupla"))return "testemunho_publico";if(k==="ministerio")return "ministerio_dupla";if(["presidente","presidencia"].includes(k))return "presidencia";if(k==="oracao_inicial"||k==="oracao_final"||k==="oracao")return "oracao";if(k==="leitura_biblica"||k==="leitura")return "leitura_biblia";if(k==="video"||k==="camera"||k==="suporte_video")return "mecanicas_video_camera";if(k==="indicador_entrada"||k==="indicador_auditorio")return "mecanicas_indicador";if(k==="estudante"||k==="discurso_estudante"||l.includes("estudante"))return "discurso_estudante";if(k==="ajudante"||k==="demonstracao_ajudante"||l.includes("ajudante"))return "demonstracao_ajudante";if(k==="testemunho_publico"||k==="nomes_manha"||k==="nomes_tarde"||k==="nomes_tardinha")return "testemunho_publico";if(k==="dirigente_campo"||k==="dirigente")return "dirigente_campo";if(k==="orador"||k==="orador_sai"||k==="discurso_publico")return "discurso_publico";if(k==="sentinela_leitor"||k==="estudo_biblico_leitor"||k==="estudo_leitor")return "leitor_sentinela";if(k==="sentinela_dirigente"||k==="estudo_dirigente"||k==="estudo_biblico_dirigente")return "estudo_biblico";if(k==="tesouros"||k==="vida_crista")return "tesouros_vida_crista";if(k==="presidencia")return "presidencia";return null;}
function datalistAttr(key,label){const skill=aptitudeFor(key,label);if(!skill)return "";return ' list="publisher-list-'+skill+'"';}
function datalistMarkup(){return SKILLS.map(([key])=>'<datalist id="publisher-list-'+key+'">'+publishers.filter(p=>p.ativo&&p.aptidoes?.[key]===true).map(p=>'<option value="'+esc(p.nome)+'"></option>').join("")+'</datalist>').join("")+'<datalist id="publisher-list-ministerio_dupla">'+publishers.filter(p=>p.ativo&&(p.aptidoes?.discurso_estudante===true||p.aptidoes?.demonstracao_ajudante===true)).map(p=>'<option value="'+esc(p.nome)+'"></option>').join("")+'</datalist>';}
function publisherInput(key,label,value,type="text",full=false){return '<div class="field-wrap '+(full?"full":"")+'"><label for="field-'+key+'">'+label+'</label><input id="field-'+key+'" data-field="'+key+'" type="'+type+'" value="'+esc(value||"")+'" '+datalistAttr(key,label)+' '+(key==="data_evento"?"required":"")+'></div>';}
async function loadPublishers(){publishers=await rpc("quadrocong_listar_publicadores",{p_codigo_acesso:adminCode,p_pin:adminPin})||[];app().publicadores=publishers;renderPublisherGroupOptions();renderPublisherList();}
function input(label,key,value,type="text",full=false){return publisherInput(key,label,value,type,full);}
function buildForm(item){
 const cat=item?.categoria||category(),d=item?.detalhes||{};$("#item-id").value=item?.id||"";$("#item-form-title").textContent=item?"Editar item":"Novo item";
 const type=cat==="campo"?(d.tipo_campo==="carrinho"?"carrinho":"campo"):"campo";
 let html="";
 if(cat==="campo")html+='<div class="field-wrap full"><label for="field-tipo_campo">Tipo de Arranjo</label><select id="field-tipo_campo" data-field="tipo_campo"><option value="campo" '+(type==="campo"?"selected":"")+'>Arranjo de Campo (Presencial / Zoom)</option><option value="carrinho" '+(type==="carrinho"?"selected":"")+'>Testemunho Público (Carrinhos)</option></select></div>';
 const dateLabel=cat==="escalas"?"Data / início do período":"Data";
 const timeLabel=cat==="campo"&&type==="carrinho"?"Horário / Turno (opcional)":"Horário (opcional)";
 const defaults=item?{date:item.data_evento,time:item.hora_evento||""}:defaultDateTime(cat);html+=input(dateLabel,"data_evento",defaults.date,"date")+input(timeLabel,"hora_evento",item?.hora_evento||defaults.time,"time");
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
 $("#dynamic-fields").innerHTML=html+datalistMarkup();$("#item-form").hidden=false;
 if(cat==="campo")$("#field-tipo_campo").addEventListener("change",()=>{const values={data_evento:$("#field-data_evento").value,hora_evento:$("#field-hora_evento").value,titulo:$("#field-titulo").value,observacao:$("#field-observacao").value,dirigente:$("#field-dirigente")?.value||"",local_saida:$("#field-local_saida")?.value||"",territorio:$("#field-territorio")?.value||""};buildForm({...item,categoria:cat,data_evento:values.data_evento,hora_evento:values.hora_evento,titulo:values.titulo,observacao:values.observacao,detalhes:{...d,...values,tipo_campo:$("#field-tipo_campo")?.value}});});
}
async function login(e){
 e.preventDefault();clear("#login-error");adminCode=$("#admin-code").value.trim().toLowerCase();adminPin=$("#admin-pin").value;
 try{const r=await rpc("quadrocong_autenticar_admin",{p_codigo:adminCode,p_pin:adminPin});const a=Array.isArray(r)?r[0]:r;if(!a?.autenticado)throw new Error("Código ou PIN inválido.");
 $("#admin-login-form").hidden=true;$("#admin-panel").hidden=false;$("#admin-congregation-name").textContent=a.nome;$("#open-admin").innerHTML='<i class="fa-solid fa-lock-open" aria-hidden="true"></i><span>Painel Administrativo</span>';$("#open-admin").setAttribute("aria-label","Painel Administrativo");$("#open-admin").setAttribute("title","Painel Administrativo");app().congregation.abas_ativas=a.abas_ativas||{};renderTabs();
 $("#admin-category").innerHTML=Object.keys(app().categories).map(k=>'<option value="'+k+'">'+esc(app().categories[k])+'</option>').join("");await app().reload();await loadFieldGroups();await loadPublishers();loadCongregationConfig();renderItems();if(!importerReady){const mod=await import("./importer.js?v=etapa2-config-publicadores-20261130");mod.initImporter({rpc,getCredentials:()=>({codigo:adminCode,pin:adminPin}),getCategory:category,app,getPublishers:()=>publishers,aptitudeFor});importerReady=true;}else window.dispatchEvent(new CustomEvent("quadrocong:publishers-updated"));showSection(window.QuadroCongRequestedSection||"programacao");window.QuadroCongRequestedSection="programacao";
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

$("#admin-logout").addEventListener("click",()=>{adminPin="";adminCode="";publishers=[];app().publicadores=[];$("#open-admin").innerHTML='<i class="fa-solid fa-lock" aria-hidden="true"></i><span>Área do Editor</span>';$("#open-admin").setAttribute("aria-label","Área do Editor");$("#open-admin").setAttribute("title","Área do Editor");$("#admin-panel").hidden=true;$("#admin-login-form").hidden=false;$("#admin-login-form").reset();$("#admin-dialog").close();});

function showSection(name){document.querySelectorAll("[data-admin-view]").forEach(v=>v.hidden=v.dataset.adminView!==name);document.querySelectorAll("[data-admin-section]").forEach(b=>b.classList.toggle("active",b.dataset.adminSection===name));}
function isAuthenticated(){return Boolean(adminCode&&adminPin&&!$("#admin-panel").hidden);}
function renderFieldTimeRows(){const box=$("#field-times-list");if(!box)return;box.innerHTML=fieldTimeRows.map((x,i)=>'<div class="field-time-row"><select data-field-day="'+i+'" aria-label="Dia da saída">'+DAY_NAMES.map((n,d)=>'<option value="'+d+'" '+(Number(x.dia)===d?"selected":"")+'>'+n+'</option>').join("")+'</select><input type="time" data-field-time="'+i+'" value="'+esc(x.hora||"09:00")+'" aria-label="Horário da saída"><button type="button" class="small-action" data-remove-field-time="'+i+'" aria-label="Remover horário"><i class="fa-solid fa-trash"></i></button></div>').join("");}
async function loadCongregationConfig(){try{const c=app().config||{};$("#config-mwb-day").value=String(c.mwb_dia??3);$("#config-mwb-time").value=c.mwb_hora||"19:00";$("#config-fds-day").value=String(c.fds_dia??6);$("#config-fds-time").value=c.fds_hora||"18:00";fieldTimeRows=(c.campo_horarios||[]).map(x=>({dia:Number(x.dia),hora:x.hora||"09:00",turno:x.turno||((Number(x.hora?.slice(0,2))||9)>=16?"tarde":"manha"),grupo_campo_id:x.grupo_campo_id||"",local_saida:x.local_saida||x.local||""}));renderFieldTimeRows();}catch(e){error("#settings-error",e.message||"Falha ao carregar configurações.");}}
async function saveCongregationConfig(e){e.preventDefault();clear("#settings-error");try{const config={mwb_dia:Number($("#config-mwb-day").value),mwb_hora:$("#config-mwb-time").value,fds_dia:Number($("#config-fds-day").value),fds_hora:$("#config-fds-time").value,campo_horarios:[...$("#field-times-list").querySelectorAll(".field-time-row")].map(row=>({dia:Number(row.querySelector("[data-field-day]").value),hora:row.querySelector("[data-field-time]").value||"09:00",turno:row.querySelector("[data-field-turn]").value,grupo_campo_id:row.querySelector("[data-field-group]").value||null,local_saida:row.querySelector("[data-field-location]").value.trim()}))};await rpc("quadrocong_salvar_config_horarios",{p_codigo_acesso:adminCode,p_pin:adminPin,p_config_horarios:config});app().config=config;app().notify("Configurações da congregação salvas.");}catch(e){error("#settings-error",e.message||"Não foi possível salvar as configurações.");}}
function renderSkillChecks(selected){$("#publisher-skills").innerHTML=SKILLS.map(([k,l])=>'<label class="skill-check"><input type="checkbox" data-skill="'+k+'" '+(selected.includes(k)?"checked":"")+'> '+esc(l)+'</label>').join("");}
function updatePublisherDefaults(){const gender=$("#publisher-gender").value,priv=$("#publisher-privilege").value;$("#publisher-privilege-wrap").hidden=gender==="F";renderSkillChecks(defaultSkills(gender,priv));}
function renderPublisherList(){const q=$("#publisher-search").value.trim().toLocaleLowerCase("pt-BR"),filter=$("#publisher-filter").value,groupFilter=$("#publisher-group-filter").value;const list=publishers.filter(p=>(filter==="todos"||p.genero===filter)&&(groupFilter==="todos"||String(p.grupo_campo_id||"")===groupFilter)&&p.nome.toLocaleLowerCase("pt-BR").includes(q));$("#publisher-list").innerHTML=list.length?list.map(p=>'<article class="publisher-row"><div><strong>'+esc(p.nome)+'</strong><div class="publisher-badges"><span>'+ (p.genero==="F"?"Irmã":"Irmão")+'</span>'+ (p.genero==="M"?'<span>'+({publicador:"Publicador",servo_ministerial:"Servo Ministerial",anciao:"Ancião"}[p.privilegio]||"")+'</span>':"")+(p.grupo_campo_nome?'<span class="group-badge">'+esc(p.grupo_campo_nome)+'</span>':"")+SKILLS.filter(([k])=>p.aptidoes?.[k]===true).slice(0,3).map(([k,label])=>'<span>'+esc(label)+'</span>').join("")+(SKILLS.filter(([k])=>p.aptidoes?.[k]===true).length>3?'<span>+'+(SKILLS.filter(([k])=>p.aptidoes?.[k]===true).length-3)+'</span>':"")+(!p.ativo?'<span class="inactive-badge">Inativo</span>':"")+'</div></div><div class="publisher-actions"><button class="small-action" type="button" data-publisher-edit="'+p.id+'">Editar</button><button class="small-action" type="button" data-publisher-delete="'+p.id+'">Excluir</button></div></article>').join(""):"<p class='muted'>Nenhum publicador encontrado.</p>";}
function openPublisherForm(p=null){$("#publisher-form").hidden=false;$("#publisher-id").value=p?.id||"";$("#publisher-name").value=p?.nome||"";$("#publisher-gender").value=p?.genero||"M";$("#publisher-privilege").value=p?.privilegio||"publicador";$("#publisher-form-title").textContent=p?"Editar cadastro":"Novo cadastro";const skills=p?SKILLS.filter(([k])=>p.aptidoes?.[k]===true).map(([k])=>k):defaultSkills("M","publicador");$("#publisher-privilege-wrap").hidden=$("#publisher-gender").value==="F";renderSkillChecks(skills);$("#publisher-group").value=p?.grupo_campo_id||"";renderAvailabilityChecks(p?.disponibilidade_campo||{});toggleAvailabilityBlock();}
async function savePublisher(e){e.preventDefault();clear("#publisher-error");try{const aptidoes={};$("#publisher-skills").querySelectorAll("[data-skill]").forEach(x=>aptidoes[x.dataset.skill]=x.checked);await rpc("quadrocong_salvar_publicador",{p_codigo_acesso:adminCode,p_pin:adminPin,p_id:$("#publisher-id").value||null,p_nome:$("#publisher-name").value.trim(),p_genero:$("#publisher-gender").value,p_privilegio:$("#publisher-gender").value==="F"?"publicador":$("#publisher-privilege").value,p_aptidoes:aptidoes,p_ativo:true,p_grupo_campo_id:$("#publisher-group").value||null,p_disponibilidade_campo:readPublisherAvailability()});$("#publisher-form").hidden=true;await loadPublishers();window.dispatchEvent(new CustomEvent("quadrocong:publishers-updated"));app().notify("Cadastro salvo.");}catch(e){error("#publisher-error",e.message||"Não foi possível salvar.");}}
async function savePublisherBatch(){const names=[...new Set($("#publisher-batch-names").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];if(!names.length)return app().notify("Informe pelo menos um nome.");const gender=$("#publisher-batch-gender").value,priv=gender==="F"?"publicador":$("#publisher-batch-privilege").value,aptidoes=Object.fromEntries(SKILLS.map(([k])=>[k,defaultSkills(gender,priv).includes(k)]));try{for(const nome of names)await rpc("quadrocong_salvar_publicador",{p_codigo_acesso:adminCode,p_pin:adminPin,p_id:null,p_nome:nome,p_genero:gender,p_privilegio:priv,p_aptidoes:aptidoes,p_ativo:true,p_grupo_campo_id:null,p_disponibilidade_campo:{}});$("#publisher-batch-names").value="";await loadPublishers();window.dispatchEvent(new CustomEvent("quadrocong:publishers-updated"));app().notify(names.length+" publicador(es) cadastrado(s).");}catch(e){app().notify(e.message||"Falha no cadastro em lote.");}}
document.querySelectorAll("[data-admin-section]").forEach(b=>b.addEventListener("click",()=>showSection(b.dataset.adminSection)));
$("#open-congregation-settings").addEventListener("click",()=>{if(isAuthenticated())showSection("configuracoes");});
$("#congregation-settings-form").addEventListener("submit",saveCongregationConfig);
$("#add-field-time").addEventListener("click",()=>{fieldTimeRows.push({dia:6,hora:"09:00",turno:"manha",grupo_campo_id:"",local_saida:""});renderFieldTimeRows();});
$("#field-times-list").addEventListener("change",e=>{const d=e.target.dataset.fieldDay,t=e.target.dataset.fieldTime;if(d!==undefined)fieldTimeRows[Number(d)].dia=Number(e.target.value);if(t!==undefined)fieldTimeRows[Number(t)].hora=e.target.value;const turn=e.target.dataset.fieldTurn,group=e.target.dataset.fieldGroup,loc=e.target.dataset.fieldLocation;if(turn!==undefined)fieldTimeRows[Number(turn)].turno=e.target.value;if(group!==undefined)fieldTimeRows[Number(group)].grupo_campo_id=e.target.value;if(loc!==undefined)fieldTimeRows[Number(loc)].local_saida=e.target.value;});
$("#field-times-list").addEventListener("click",e=>{const b=e.target.closest("[data-remove-field-time]");if(b){fieldTimeRows.splice(Number(b.dataset.removeFieldTime),1);renderFieldTimeRows();}});
$("#publisher-gender").addEventListener("change",updatePublisherDefaults);$("#publisher-privilege").addEventListener("change",updatePublisherDefaults);$("#publisher-skills").addEventListener("change",toggleAvailabilityBlock);$("#publisher-group-filter").addEventListener("change",renderPublisherList);
$("#new-publisher").addEventListener("click",()=>openPublisherForm());$("#cancel-publisher").addEventListener("click",()=>$("#publisher-form").hidden=true);$("#publisher-form").addEventListener("submit",savePublisher);
$("#publisher-search").addEventListener("input",renderPublisherList);$("#publisher-filter").addEventListener("change",renderPublisherList);
$("#publisher-list").addEventListener("click",async e=>{const edit=e.target.closest("[data-publisher-edit]"),del=e.target.closest("[data-publisher-delete]");if(edit)openPublisherForm(publishers.find(p=>p.id===edit.dataset.publisherEdit));if(del&&confirm("Excluir este cadastro de publicador?")){try{await rpc("quadrocong_excluir_publicador",{p_codigo_acesso:adminCode,p_pin:adminPin,p_id:del.dataset.publisherDelete});await loadPublishers();window.dispatchEvent(new CustomEvent("quadrocong:publishers-updated"));}catch(err){app().notify(err.message||"Falha ao excluir.");}}});
$("#toggle-publisher-batch").addEventListener("click",()=>{$("#publisher-batch-panel").hidden=!$("#publisher-batch-panel").hidden;});
$("#publisher-batch-gender").addEventListener("change",()=>$("#publisher-batch-privilege-wrap").hidden=$("#publisher-batch-gender").value==="F");
$("#save-publisher-batch").addEventListener("click",savePublisherBatch);
window.QuadroCongAdmin={isAuthenticated,showSection,getCredentials:()=>({codigo:adminCode,pin:adminPin})};
