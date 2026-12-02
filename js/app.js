import { SUPABASE_URL, SUPABASE_ANON_KEY, APP_CONFIG } from "./config.js";
const CATEGORIES=APP_CONFIG.categorias;
const FIELDS={
 campo:[["dirigente","Dirigente","fa-user"],["local_saida","Local de saída","fa-location-dot"],["territorio","Território","fa-map"],["publicadores_dupla","Publicadores / Dupla","fa-people-group"],["ponto_carrinho","Ponto / Local do Carrinho","fa-location-dot"],["observacao","Observação","fa-note-sticky"]],
 reuniao_meio_semana:[["presidente","Presidente","fa-user-tie"],["oracao_inicial","Oração inicial","fa-hands-praying"],["leitura_biblica","Leitura da Bíblia","fa-book-open"],["video","Vídeo","fa-video"],["camera","Câmera","fa-camera"],["indicador_entrada","Indicador — Entrada","fa-door-open"],["indicador_auditorio","Indicador — Auditório","fa-chair"],["tesouros","Tesouros","fa-gem"],["ministerio","Ministério","fa-book-open"],["vida_crista","Vida Cristã","fa-heart"],["estudo_dirigente","Estudo bíblico — Dirigente","fa-user"],["estudo_leitor","Estudo bíblico — Leitor","fa-book"],["oracao_final","Oração final","fa-hands-praying"]],
 fim_de_semana:[["presidente","Presidente","fa-user-tie"],["orador","Orador que vem","fa-microphone"],["congregacao_orador","Congregação do orador","fa-people-group"],["tema_numero","Nº do tema","fa-hashtag"],["tema","Tema do discurso","fa-comment"],["orador_sai","Orador que vai","fa-microphone-lines"],["congregacao_destino","Congregação de destino","fa-people-group"],["tema_sai_numero","Nº do tema de destino","fa-hashtag"],["tema_sai","Tema de destino","fa-comment-dots"],["evento_especial","Evento especial","fa-calendar-star"],["sentinela_dirigente","A Sentinela — Dirigente","fa-user"],["sentinela_leitor","A Sentinela — Leitor","fa-book-open"]],
 designacoes_mecanicas:[["presidencia","Presidência","fa-user-tie"],["suporte_video","Suporte de Vídeo / JW Library","fa-video"],["indicador_auditorio","Indicador — Auditório","fa-chair"],["indicador_entrada","Indicador — Entrada","fa-door-open"],["camera","Câmera","fa-camera"],["extras","Extras (Microfone / Som)","fa-volume-high"]],
 escalas:[["periodo","Período","fa-clock"],["equipe","Equipe / Grupo","fa-people-group"],["tarefa","Tarefa","fa-list-check"],["observacao","Observação","fa-note-sticky"]]
};
const $=(s,root=document)=>root.querySelector(s);
function mechanicalIcon(key,fallback="fa-circle-info"){
 const aliases={video:"fa-video",suporte_video:"fa-video",camera:"fa-camera",indicador_entrada:"fa-door-open",entrada:"fa-door-open",indicador_auditorio:"auditorium",auditorio:"auditorium"};
 const name=aliases[key]||fallback;
 if(name==="auditorium")return '<svg class="icon-auditorio" viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="currentColor" aria-hidden="true"><rect x="2" y="4" width="8" height="9" rx="2"/><rect x="1" y="14" width="10" height="4" rx="1.5"/><rect x="3" y="18" width="2" height="3" rx="0.8"/><rect x="7" y="18" width="2" height="3" rx="0.8"/><rect x="14" y="4" width="8" height="9" rx="2"/><rect x="13" y="14" width="10" height="4" rx="1.5"/><rect x="15" y="18" width="2" height="3" rx="0.8"/><rect x="19" y="18" width="2" height="3" rx="0.8"/></svg>';
 return '<i class="fa-solid '+name+'" aria-hidden="true"></i>';
}

const supabase=window.supabase?.createClient&&SUPABASE_URL.startsWith("https://")&&SUPABASE_ANON_KEY.startsWith("ey")?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
let congregation=null,items=[],congregationConfig={mwb_dia:3,mwb_hora:"",fds_dia:6,fds_hora:"",campo_horarios:[{dia:6,hora:"09:00"},{dia:0,hora:"09:00"}]},publicadores=[],fieldGroups=[],activeCategory=null,activeGroup=null,activeSubcategory=null,activeDirectionFilter="vem",periodOffset=0,periodMode="week";
const state={congregacao:null,configuracoes:congregationConfig,publicadores,gruposCampo:fieldGroups,programacao:items};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function normalizeISODate(value){
 const raw=String(value??"").trim();
 let m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
 if(m){const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]),date=new Date(y,mo-1,d);return date.getFullYear()===y&&date.getMonth()===mo-1&&date.getDate()===d?y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"):"";}
 m=raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
 if(m){const d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]),date=new Date(y,mo-1,d);return date.getFullYear()===y&&date.getMonth()===mo-1&&date.getDate()===d?y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"):"";}
 return "";
}
const localDate=v=>{const iso=normalizeISODate(v)||String(v).slice(0,10),a=iso.split("-").map(Number);return new Date(a[0],a[1]-1,a[2]);};
const dateText=v=>normalizeISODate(v)?new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).format(localDate(v)):String(v??"");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
function notify(m){const e=$("#app-message");e.textContent=m;e.hidden=false;setTimeout(()=>e.hidden=true,3500);}
function loading(v){$("#loading-state").hidden=!v;}
function withTimeout(request,label,ms=15000){
 let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+" não respondeu em 15 segundos. Verifique a conexão com o Supabase e tente novamente.")),ms);});
 return Promise.race([Promise.resolve(request),timeout]).finally(()=>clearTimeout(timer));
}
const SUB_SLUGS={campo:"campo",testemunho:"testemunho_publico",discursos:"fim_de_semana",sentinela:"fim_de_semana"};
function readInitialRoute(){
 const query=new URLSearchParams(location.search),pathParts=location.pathname.split("/").filter(Boolean);
 if(pathParts[0]==="quadrocong")pathParts.shift();
 const hashParts=decodeURIComponent(location.hash.replace(/^#/,"")).split("/").filter(Boolean);
 const validTabs=["mwb","pregacao","fim-de-semana","mecanicas","escalas"],validSubs=["campo","testemunho","discursos","sentinela"];
 const hashIsRoute=Boolean(hashParts[0]&&/^[a-z0-9-]+$/i.test(hashParts[0])&&(hashParts.length===1||validTabs.includes(hashParts[1])||validSubs.includes(hashParts[1])));
 const routeParts=hashIsRoute?hashParts:pathParts,pathCode=routeParts[0]||"";
 const code=(query.get("c")||query.get("codigo")||pathCode||localStorage.getItem("quadrocong_codigo")||"").trim().toLowerCase();
 return {code,tab:query.get("aba")||routeParts[1]||"",sub:query.get("sub")||routeParts[2]||"",fromPath:Boolean(pathCode),fromHash:hashIsRoute};
}
function applyRouteState(route){const tab=String(route?.tab||"").toLowerCase(),sub=String(route?.sub||"").toLowerCase();if(tab==="mwb"){activeGroup="mwb";activeCategory="reuniao_meio_semana";activeSubcategory=null;}else if(tab==="pregacao"||sub==="campo"||sub==="testemunho"){activeGroup="pregacao";activeCategory="campo";activeSubcategory=SUB_SLUGS[sub]||"campo";}else if(tab==="fim-de-semana"||tab==="mecanicas"||sub==="discursos"||sub==="sentinela"){activeGroup="fim";activeCategory=tab==="mecanicas"?"designacoes_mecanicas":"fim_de_semana";activeSubcategory=activeCategory;activeDirectionFilter="vem";}else if(tab==="escalas"){activeGroup="geral";activeCategory="escalas";activeSubcategory=null;}}
function currentTabSlug(){if(activeGroup==="mwb")return "mwb";if(activeGroup==="pregacao")return "pregacao";if(activeGroup==="fim")return activeCategory==="designacoes_mecanicas"?"mecanicas":"fim-de-semana";if(activeGroup==="geral")return "escalas";return "mwb";}
function currentSubSlug(){if(activeGroup==="pregacao")return activeSubcategory==="testemunho_publico"?"testemunho":activeSubcategory==="campo"?"campo":"";if(activeGroup==="fim"&&activeCategory==="fim_de_semana")return "discursos";return "";}
function syncShareableUrl(){
 if(!congregation)return;
 const code=encodeURIComponent(congregation.codigo_acesso),tab=currentTabSlug(),sub=currentSubSlug(),url=new URL(location.href);
 url.searchParams.delete("c");url.searchParams.delete("codigo");url.searchParams.delete("aba");url.searchParams.delete("sub");
 if(location.hostname.endsWith("github.io")){
  url.hash="#"+code+(tab!=="mwb"?"/"+tab+(sub?"/"+sub:""):"");
 }else{
  const prefix=url.pathname.split("/").filter(Boolean)[0]==="quadrocong"?"/quadrocong":"";
  url.pathname=prefix+"/"+code+(tab!=="mwb"?"/"+tab+(sub?"/"+sub:""):"");
  url.hash="";
 }
 history.replaceState({},"",url);
}
function getCode(){return readInitialRoute().code;}
function showEntry(){$("#entry-screen").hidden=false;$("#public-screen").hidden=true;loading(false);}
function fieldType(i){return i.categoria==="campo"&&String(i.detalhes?.tipo_campo||"").toLowerCase()==="carrinho"?"carrinho":"campo";}
function normalizeSubcategory(value){return String(value??"").trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\s-]+/g,"_");}
function fieldSubcategory(i){
 const d=i.detalhes||{},sub=normalizeSubcategory(d.subcategoria),type=normalizeSubcategory(d.tipo_campo);
 if(sub==="testemunho_publico"||type==="testemunho_publico"||fieldType(i)==="carrinho")return "testemunho_publico";
 // "consideracoes_campo", vazio e formatos legados pertencem à sub-aba padrão.
 return "campo";
}
function fieldLabel(i,key){
 if(i.categoria==="campo"&&fieldType(i)==="carrinho"){
  const labels={dirigente:"Publicadores / Dupla",publicadores_dupla:"Publicadores / Dupla",local_saida:"Ponto / Local do Carrinho",ponto_carrinho:"Ponto / Local do Carrinho"};
  if(labels[key])return labels[key];
 }
 const f=FIELDS[i.categoria].find(x=>x[0]===key);return f?f[1]:key;
}
function groupTitle(i){return fieldSubcategory(i)==="testemunho_publico"?"Testemunho Público":fieldType(i)==="carrinho"?"Testemunho Público — Carrinhos":"Arranjos de Campo";}
function cardText(i){const d=i.detalhes||{};const p=[CATEGORIES[i.categoria],i.categoria==="campo"?groupTitle(i):"",dateText(i.data_evento),configuredMeetingTime(i)?(i.categoria==="campo"&&fieldType(i)==="carrinho"?"Horário / Turno: ":"")+configuredMeetingTime(i):"",i.titulo];Object.entries(d).forEach(([k,v])=>{if(v&&k!=="tipo_campo"&&k!=="subcategoria"&&k!=="direcao"&&k!=="sentido"&&!(i.categoria==="campo"&&fieldSubcategory(i)==="campo"&&k==="turno"))p.push(fieldLabel(i,k)+": "+(typeof v==="object"?JSON.stringify(v):v));});if(i.observacao)p.push(i.observacao);return p.filter(Boolean).join("\n");}
function isoDate(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function weekRange(offset=periodOffset,anchor=new Date()){
 const start=new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()),day=(start.getDay()+6)%7;
 start.setDate(start.getDate()-day+offset*7);const end=new Date(start);end.setDate(start.getDate()+6);
 return {start:isoDate(start),end:isoDate(end)};
}
function monthRange(offset=periodOffset,anchor=new Date()){
 const start=new Date(anchor.getFullYear(),anchor.getMonth()+offset,1),end=new Date(start.getFullYear(),start.getMonth()+1,0);
 return {start:isoDate(start),end:isoDate(end)};
}
function currentRange(){return periodMode==="month"?monthRange():weekRange();}
function shortDate(v){const d=localDate(v);return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0");}
function itemISODate(i){return normalizeISODate(i?.data_evento);}
function inCurrentWeek(i){const date=itemISODate(i),r=currentRange();return Boolean(date&&date>=r.start&&date<=r.end);}
function isMidweekMechanical(i){
 if(i?.categoria!=="designacoes_mecanicas")return false;
 const date=itemISODate(i),d=i.detalhes||{};
 const text=[i.titulo,d.titulo,d.reuniao,d.tipo_reuniao,d.contexto,d.origem,d.evento_especial].filter(Boolean).map(v=>typeof v==="object"?JSON.stringify(v):String(v)).join(" ");
 const day=date?localDate(date).getDay():-1;
 if(day===0||day===6)return false;
 if(/\b(stream|assembleia|congresso|visita|discurso especial|celebra[cç][aã]o|transmiss[aã]o)\b/i.test(text))return false;
 if(/meio\s+de\s+semana/i.test(text))return true;
 return day===3;
}
function visibleInCategory(i,category){
 return i.categoria===category&&(category!=="designacoes_mecanicas"||!isMidweekMechanical(i));
}
function filteredForCount(category,subKey=null){
 const q=$("#search-input").value.trim().toLocaleLowerCase("pt-BR");
 return items.filter(i=>visibleInCategory(i,category)&&inCurrentWeek(i)&&(!subKey||fieldSubcategory(i)===subKey)&&cardText(i).toLocaleLowerCase("pt-BR").includes(q)).length;
}
function groupCount(group){if(group.id==="pregacao"){const enabled=congregation?.abas_ativas||{};return (enabled.campo===true?subCount("campo"):0)+(enabled.testemunho_publico===true?subCount("testemunho_publico"):0)+(enabled.grupos_campo===true?subCount("grupos_campo"):0);}return group.categories.reduce((n,k)=>n+filteredForCount(k),0);}
function subCount(key){if(key==="grupos_campo")return fieldGroups.length;if(["campo","carrinho","testemunho_publico"].includes(key))return filteredForCount("campo",key);return filteredForCount(key);}
function updateWeekNavigation(){
 const nav=$("#week-navigation");if(!nav)return;
 const range=currentRange(),now=new Date(),currentStart=periodMode==="month"?isoDate(new Date(now.getFullYear(),now.getMonth(),1)):weekRange(0).start;
 const selectedStart=range.start;
 const isCurrent=selectedStart===currentStart;
 $("#week-label").textContent=periodMode==="month"
  ?new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric"}).format(localDate(range.start)).replace(/^./,c=>c.toLocaleUpperCase("pt-BR"))
  :"Sem. "+shortDate(range.start)+" – "+shortDate(range.end);
 $("#week-current").textContent=isCurrent?(periodMode==="month"?"este mês":"esta semana"):(periodMode==="month"?(range.start<currentStart?"mês passado":"próximo mês"):(range.start<currentStart?"semana passada":"próxima semana"));
 $("#week-current").hidden=false;
 $("#period-week").classList.toggle("active",periodMode==="week");
 $("#period-month").classList.toggle("active",periodMode==="month");
 $("#period-week").setAttribute("aria-pressed",String(periodMode==="week"));
 $("#period-month").setAttribute("aria-pressed",String(periodMode==="month"));
 nav.classList.toggle("month-mode",periodMode==="month");
}
function cardPastClass(date){const iso=normalizeISODate(date);return iso&&iso<today()?" card-passado":"";}
function seal(date,id){const iso=normalizeISODate(date);if(!iso)return "";if(iso<today())return '<span class="date-seal realized">REALIZADO</span>';if(iso===today())return '<span class="date-seal">HOJE</span>';const next=items.filter(x=>x.categoria===activeCategory&&itemISODate(x)>today()).sort((a,b)=>itemISODate(a).localeCompare(itemISODate(b)))[0];if(next&&next.id===id)return '<span class="date-seal next">PRÓXIMO</span>';return "";}
function meetingValue(value,preferredKeys=["nome","designado","titular","estudante","orador","dirigente","irmao","responsavel","valor","texto","name","label"]){
 if(value===undefined||value===null)return "";
 if(typeof value==="string"||typeof value==="number")return String(value).trim();
 if(Array.isArray(value))return value.map(v=>meetingValue(v,preferredKeys)).filter(Boolean).join(" / ");
 if(typeof value==="object"){
  for(const key of preferredKeys)if(value[key]!==undefined&&value[key]!==null&&String(value[key]).trim()!==""){const found=meetingValue(value[key],preferredKeys);if(found)return found;}
  const primitives=Object.values(value).filter(v=>typeof v==="string"||typeof v==="number").map(v=>String(v).trim()).filter(Boolean);
  return primitives.join(" / ");
 }
 return "";
}
function firstMeetingValue(...values){for(const value of values){const text=meetingValue(value);if(text)return text;}return "";}
function meetingParts(...values){
 for(const value of values){
  if(Array.isArray(value)){
   const list=value.map((part,index)=>part&&typeof part==="object"&&!Array.isArray(part)?part:typeof part==="string"&&part.trim()?{numero:index+1,tema:part.trim()}:null).filter(Boolean);
   if(list.length)return list;
  }
  if(value&&typeof value==="object")return [value];
  if(typeof value==="string"&&value.trim())return value.split(/\r?\n|\s*;\s*/).filter(Boolean).map((tema,idx)=>({numero:idx+1,tema}));
 }
 return [];
}
function isFinalCommentsPart(part){
 const title=normalizeSubcategory(firstMeetingValue(part?.tema,part?.titulo,part?.parte,part?.nome_parte));
 return title.includes("comentarios_finais")||title==="comentarios";
}
function indicatorFromDetails(details,key){
 const direct=key==="entrada"?["indicador_entrada","entrada"]:["indicador_auditorio","auditorio","auditório"];
 const raw=firstMeetingValue(...direct.map(k=>details[k]));
 if(raw)return raw;
 const source=details.indicadores;
 if(Array.isArray(source)){
  const found=source.find(entry=>{
   const label=normalizeSubcategory(typeof entry==="string"?entry:firstMeetingValue(entry?.tipo,entry?.indicador,entry?.funcao,entry?.cargo,entry?.label));
   return label.includes(key==="entrada"?"entrada":"auditorio");
  });
  if(found){
   if(typeof found==="string"){const match=found.match(/[:=-]\s*(.+)$/);return match?match[1].trim():"";}
   return firstMeetingValue(found.nome,found.designado,found.titular,found.estudante,found.responsavel,found.valor);
  }
  return "";
 }
 if(source&&typeof source==="object"){
  const wanted=key==="auditorio"?"auditorio":"entrada";
  const entry=Object.entries(source).find(([name])=>normalizeSubcategory(name)===wanted);
  return entry?firstMeetingValue(entry[1]):"";
 }
 if(typeof source==="string"){
  const label=key==="entrada"?"entrada":"(?:auditorio|audit[oó]rio)";
  const match=source.match(new RegExp(label+"\\s*[:=-]\\s*([^;|\\n]+)","i"));
  return match?match[1].trim():"";
 }
 return "";
}
function normalizeMeetingItem(item){
 const d={...(item.detalhes||{})};
 d.presidente=firstMeetingValue(d.presidente);
 d.oracao_inicial=firstMeetingValue(d.oracao_inicial,d.oracao);
 d.oracao_final=firstMeetingValue(d.oracao_final,d.oracaoFinal);
 d.leitura_biblica=firstMeetingValue(d.leitura_biblica,d.leituraBiblia);
 d.video=firstMeetingValue(d.video,d.videos);
 d.camera=firstMeetingValue(d.camera,d.cameras);
 d.indicador_entrada=indicatorFromDetails(d,"entrada");
 d.indicador_auditorio=indicatorFromDetails(d,"auditorio");
 d.tesouros=meetingParts(d.tesouros);
 d.ministerio=meetingParts(d.ministerio,d.faca_melhor);
 d.vida_crista=meetingParts(d.vida_crista,d.vidaCrista);
 const comments=[...d.vida_crista,...(Array.isArray(d.partes)?d.partes.filter(p=>p?.secao==="vida_crista"):[])].find(isFinalCommentsPart);
 if(comments){
  const duration=firstMeetingValue(comments.tempo,comments.duracao);
  if(duration)d.comentarios_finais_duracao=duration;
  d.vida_crista=d.vida_crista.filter(part=>!isFinalCommentsPart(part));
 }
 d.comentarios_finais_duracao=firstMeetingValue(d.comentarios_finais_duracao,"3").replace(/\s*min(?:utos?)?\.?$/i,"").trim()||"3";
 d.canticos=firstMeetingValue(d.canticos);
 return {...item,detalhes:d};
}
function renderMeetingPart(part,index){
 const title=firstMeetingValue(part.tema,part.titulo,part.parte,part.nome_parte);
 const number=firstMeetingValue(part.numero,String(index+1));
 const rawTime=firstMeetingValue(part.tempo,part.duracao);
 const time=rawTime?(/\bmin(?:utos?)?\b/i.test(rawTime)?rawTime:rawTime+" min"):"";
 const rawName=firstMeetingValue(part.nome,part.designado,part.titular,part.estudante,part.orador,part.dirigente,part.irmao,part.responsavel),helper=firstMeetingValue(part.ajudante);
 const assigned=rawName.split("/").map(x=>x.trim()).filter(Boolean),name=assigned.shift()||"",extra=[...assigned,helper].filter(Boolean).join(" / ");
 return '<div class="s140-part"><span class="s140-number">'+esc(number)+'</span><span class="s140-part-title" title="'+esc(title)+'">'+esc(title||"Parte")+'</span><span class="s140-part-meta">'+(time?'<span class="s140-duration">'+esc(time)+'</span>':"")+(name?'<strong class="s140-assignee">'+esc(name)+'</strong>':"")+(extra?'<span class="s140-assignee-extra"> / '+esc(extra)+'</span>':"")+'</span></div>';
}
function meetingCompleteness(item){
 const d=item.detalhes||{};
 const keys=["presidente","oracao_inicial","oracao_final","leitura_biblica","video","camera","indicador_entrada","indicador_auditorio","tesouros","ministerio","vida_crista","canticos"];
 return keys.reduce((n,k)=>n+(firstMeetingValue(d[k])?1:0),0)+(Array.isArray(d.partes)?d.partes.reduce((n,p)=>n+(p?.titulo?1:0),0):0);
}
function dedupeMeetingItems(list){
 const other=list.filter(x=>x.categoria!=="reuniao_meio_semana"),groups=new Map();
 list.filter(x=>x.categoria==="reuniao_meio_semana").forEach(raw=>{
  const item=normalizeMeetingItem(raw),key=item.data_evento;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 });
 const meetings=[...groups.values()].map(group=>{
  group.sort((a,b)=>meetingCompleteness(b)-meetingCompleteness(a)||Date.parse(b.atualizado_em||b.criado_em||0)-Date.parse(a.atualizado_em||a.criado_em||0));
  const winner={...group[0],detalhes:{...group[0].detalhes}};
  group.slice(1).forEach(item=>{
   Object.entries(item.detalhes||{}).forEach(([key,value])=>{
    if(!firstMeetingValue(winner.detalhes[key])&&firstMeetingValue(value))winner.detalhes[key]=value;
   });
   if(!winner.hora_evento&&item.hora_evento)winner.hora_evento=item.hora_evento;
   if(!winner.titulo&&item.titulo)winner.titulo=item.titulo;
  });
  return winner;
 });
 return [...other,...meetings];
}
function configuredMeetingTime(i){
 const d=i?.detalhes||{};
 let configured="";
 if(i?.categoria==="reuniao_meio_semana")configured=congregationConfig.mwb_hora;
 else if(i?.categoria==="fim_de_semana")configured=congregationConfig.fds_hora;
 else if(i?.categoria==="designacoes_mecanicas"){
  const day=localDate(i.data_evento).getDay();
  configured=day>=1&&day<=5?congregationConfig.mwb_hora:congregationConfig.fds_hora;
 }
 return String(configured||i?.hora_evento||d.hora_evento||d.hora||d.horario||"").trim();
}
function renderS140Card(i){
 const d=i.detalhes||{},date=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"2-digit"}).format(localDate(i.data_evento));
 const dateLabel=date.charAt(0).toLocaleUpperCase("pt-BR")+date.slice(1),icon=n=>'<i class="fa-solid '+n+'" aria-hidden="true"></i>';
 const techLeft=[["Vídeo",d.video,"video"],["Câmera",d.camera,"camera"]];
 const indicators=[["Entrada",d.indicador_entrada,"indicador_entrada"],["Auditório",d.indicador_auditorio,"indicador_auditorio"]];
 const techContent=techLeft.some(x=>x[1])||indicators.some(x=>x[1]);
 const tech=techContent?'<div class="s140-tech-layout"><div class="s140-tech-left">'+techLeft.filter(x=>x[1]).map(([l,v,ic])=>'<span class="s140-tech-chip">'+mechanicalIcon(ic)+' <span>'+l+':</span> <strong>'+esc(v)+'</strong></span>').join("")+'</div><div class="s140-tech-right">'+(indicators.some(x=>x[1])?'<span class="s140-tech-heading">INDICADORES:</span>':'')+indicators.filter(x=>x[1]).map(([l,v,ic])=>'<span class="s140-tech-chip">'+mechanicalIcon(ic)+' <span>'+l+':</span> <strong>'+esc(v)+'</strong></span>').join("")+'</div></div>':"";
 const sections=[["tesouros","fa-gem","TESOUROS DA PALAVRA DE DEUS"],["ministerio","fa-wheat-awn","FAÇA SEU MELHOR NO MINISTÉRIO"],["vida_crista","sheep","NOSSA VIDA CRISTÃ"]];
 const assignee=v=>{const a=String(v||"A definir").split("/").map(x=>x.trim()).filter(Boolean);return a.length>1?'<strong class="s140-assignee">'+esc(a[0])+'</strong><span class="s140-assignee-extra"> / '+esc(a.slice(1).join(" / "))+'</span>':'<strong class="s140-assignee">'+esc(a[0]||"A definir")+'</strong>';};
 const parts=sections.map(([key,ic,label])=>{
  const list=Array.isArray(d.partes)?d.partes.filter(x=>x.secao===key&&!(key==="vida_crista"&&isFinalCommentsPart(x))):[];
  const direct=meetingParts(d[key]);
  const symbol=ic==="sheep"?"🐑":icon(ic);
  if(list.length||direct.length)return '<section class="s140-section s140-'+key+'"><h4><span>'+symbol+'</span>'+label+'</h4>'+(list.length?list.map((x,n)=>renderMeetingPart(x,n)).join(""):direct.map((x,n)=>renderMeetingPart(x,n)).join(""))+'</section>';
  return "";
 }).join("");
 const duration=esc(d.comentarios_finais_duracao||"3").replace(/\s*min(?:utos?)?\.?$/i,"");
 const time=configuredMeetingTime(i);
 return '<article class="program-card card s140-card'+cardPastClass(i.data_evento)+'"><div class="s140-band"><div><strong>'+icon("fa-calendar-days")+' '+esc(dateLabel)+'</strong></div><b>'+icon("fa-clock")+' '+esc(/h$/i.test(time)?time:time+"h")+'</b></div>'+tech+
 '<div class="s140-opening"><div class="s140-prayer"><span>'+icon("fa-hands-praying")+' ORAÇÃO INICIAL:</span><strong>'+esc(d.oracao_inicial||"—")+'</strong></div><div class="s140-president"><span>'+icon("fa-user-tie")+' PRESIDENTE</span><strong>'+esc(d.presidente||"—")+'</strong></div></div><div class="s140-sections">'+parts+'</div>'+
 '<div class="s140-closing"><div class="s140-comments"><span>Comentários Finais</span><strong>'+duration+' min</strong></div><div class="s140-final-prayer"><span>'+icon("fa-hands-praying")+' ORAÇÃO FINAL:</span><strong>'+esc(d.oracao_final||"—")+'</strong></div>'+'</div><div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar programação da semana</button></div></article>';
}
function renderPublicWitnessCard(i){
 const d=i.detalhes||{},value=(...keys)=>firstMeetingValue(...keys.map(k=>d[k]));
 const rows=[["Manhã",value("local_manha"),value("nomes_manha")],["Tarde",value("local_tarde"),value("nomes_tarde")],["Tardinha",value("local_tardinha"),value("nomes_tardinha")]].filter(([,place,names])=>place||names);
 return '<article class="program-card card witness-card'+cardPastClass(i.data_evento)+'"><div class="program-date"><span class="date-main">'+esc(dateText(i.data_evento))+'</span>'+seal(i.data_evento,i.id)+'</div>'+(d.dia_semana?'<h3>'+esc(d.dia_semana)+'</h3>':"")+'<div class="witness-turns">'+rows.map(([label,place,names])=>'<section class="witness-turn"><h4>'+label+'</h4>'+(place?'<p><strong>Local:</strong> '+esc(place)+'</p>':"")+(names?'<p><strong>Designados:</strong> '+esc(names)+'</p>':"")+'</section>').join("")+'</div>'+(i.observacao?'<p class="witness-observation">'+esc(i.observacao)+'</p>':"")+'<div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar no WhatsApp</button></div></article>';
}
function speechDirection(i){
 const d=i.detalhes||{},raw=normalizeSubcategory(firstMeetingValue(i.direcao,d.direcao,i.sentido,d.sentido));
 return /^(vai|fora|saida|envia|externo)(_|$)/.test(raw)?"vai":"vem";
}
function isLocalSpecialEvent(i){
 const d=i.detalhes||{},raw=firstMeetingValue(d.evento_especial,i.titulo,d.titulo);
 return Boolean(raw)&&/\b(stream|assembleia|congresso|visita|discurso especial|celebra[cç][aã]o|transmiss[aã]o)\b/i.test(raw);
}
function speechMatchesDirection(i,filter=activeDirectionFilter){
 if(filter==="todos")return true;
 if(isLocalSpecialEvent(i))return filter==="vem";
 return speechDirection(i)===filter;
}
function speechDirectionCount(filter){
 const q=$("#search-input").value.trim().toLocaleLowerCase("pt-BR");
 return items.filter(i=>i.categoria==="fim_de_semana"&&inCurrentWeek(i)&&speechMatchesDirection(i,filter)&&cardText(i).toLocaleLowerCase("pt-BR").includes(q)).length;
}
function renderWeekendSpeechCard(i){
 const d=i.detalhes||{},isVai=speechDirection(i)==="vai",time=configuredMeetingTime(i);
 const speaker=firstMeetingValue(isVai?d.orador_sai:d.orador,isVai?d.orador:d.orador_sai,i.orador);
 const congregationName=firstMeetingValue(isVai?d.congregacao_destino:d.congregacao_orador,isVai?d.congregacao_orador:d.congregacao_destino);
 const theme=firstMeetingValue(isVai?d.tema_sai:d.tema,isVai?d.tema:d.tema_sai,i.titulo);
 const number=firstMeetingValue(isVai?d.tema_sai_numero:d.tema_numero,isVai?d.tema_numero:d.tema_sai_numero);
 const observation=firstMeetingValue(i.observacao,d.observacao,d.observacoes);
 const localLabel=/^(local|local\s*\(.*\))$/i.test(congregationName)?"Local":congregationName;
 const badge=isVai?'<span class="speech-direction-badge going">↑ Vai fora</span>':'<span class="speech-direction-badge coming">↓ Vêm aqui</span>';
 const main=[speaker?'<span class="speech-main-pill speech-speaker"><i class="fa-solid fa-user" aria-hidden="true"></i> '+esc(speaker)+'</span>':"",localLabel?'<span class="speech-main-pill"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> '+esc(localLabel)+'</span>':"",number?'<span class="speech-main-pill speech-number">#'+esc(String(number).replace(/^#/,""))+'</span>':""].filter(Boolean).join("");
 const showTheme=Boolean(theme&&String(theme).trim()&&String(theme).trim().toLocaleLowerCase("pt-BR")!==String(speaker||"").trim().toLocaleLowerCase("pt-BR"));
 const themeHtml=showTheme?'<div class="speech-theme-band"><i class="fa-solid fa-book-open" aria-hidden="true"></i><span>'+esc(theme)+'</span></div>':"";
 const observationHtml=observation?'<div class="speech-observation"><i class="fa-solid fa-note-sticky" aria-hidden="true"></i><span>'+esc(observation)+'</span></div>':"";
 return '<article class="program-card card speech-card '+(isVai?'speech-going':'speech-coming')+cardPastClass(i.data_evento)+'"><div class="program-date"><span class="date-main">'+esc(dateText(i.data_evento))+(time?' · 🕒 '+esc(/h$/i.test(time)?time:time+"h"):"")+'</span><span class="speech-date-badges">'+badge+seal(i.data_evento,i.id)+'</span></div><div class="speech-main-line">'+main+'</div>'+themeHtml+observationHtml+'<div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar no WhatsApp</button></div></article>';
}
function renderFieldCard(i){
 const d=i.detalhes||{},witness=fieldSubcategory(i)==="testemunho_publico",modality=witness?"Testemunho Público":"Campo",campaign=d.campanha;
 const campaignName=typeof campaign==="object"?String(campaign?.nome||"").trim():String(campaign||"").trim();
 const time=String(i.hora_evento||d.hora||d.horario||"").trim(),leader=firstMeetingValue(d.dirigente,d.responsavel);
 const place=firstMeetingValue(d.local_saida,d.local,d.ponto_carrinho,d.local_encontro),group=firstMeetingValue(d.grupo_campo_nome,d.grupo);
 const observation=firstMeetingValue(i.observacao,d.observacao,d.observacoes);
 const note=observation&&/^grupo\b/i.test(observation.trim())?observation.trim():[group,observation].filter(Boolean).join(" — ");
 const locationIcon=/sal[aã]o|reino/i.test(place)?"🏛️":"📍";
 const top='<div class="field-card-top"><div class="field-card-pills"><span class="field-modality">'+esc(modality)+'</span>'+(campaignName?'<span class="campaign-badge">'+esc(campaignName)+'</span>':"")+(time?'<span class="field-meta-pill">🕒 '+esc(/h$/i.test(time)?time:time+"h")+'</span>':"")+(leader?'<span class="field-meta-pill">👤 '+esc(leader)+'</span>':"")+(place?'<span class="field-meta-pill field-place-pill">'+locationIcon+' '+esc(place.toLocaleUpperCase("pt-BR"))+'</span>':"")+'</div><button class="field-share-button" type="button" data-share="'+esc(i.id)+'" aria-label="Compartilhar no WhatsApp"><i class="fa-brands fa-whatsapp"></i></button></div>';
 const turns=witness?[["Manhã",d.local_manha,d.nomes_manha],["Tarde",d.local_tarde,d.nomes_tarde],["Tardinha",d.local_tardinha,d.nomes_tardinha]].filter(([,p,n])=>p||n):[];
 const turnHtml=turns.length?'<div class="field-witness-turns">'+turns.map(([label,p,n])=>'<div><strong>'+label+'</strong><span>'+[p,n].filter(Boolean).map(esc).join(" · ")+'</span></div>').join("")+'</div>':"";
 return '<article class="program-card card field-scan-card'+cardPastClass(i.data_evento)+'">'+top+turnHtml+(note?'<div class="field-card-observation">'+esc(note)+'</div>':"")+'</article>';
}
function renderMechanicalCard(i){
 const d=i.detalhes||{},date=localDate(i.data_evento),weekday=new Intl.DateTimeFormat("pt-BR",{weekday:"long"}).format(date),weekdayNumber=date.getDay();
 const dayLabel=weekday.charAt(0).toLocaleUpperCase("pt-BR")+weekday.slice(1)+", "+shortDate(i.data_evento),time=configuredMeetingTime(i);
 const labels={presidencia:["🎙️","Presidência"],suporte_video:["💻","Suporte de Vídeo (JW Library)"],video:["💻","Suporte de Vídeo (JW Library)"],indicador_entrada:["🚪","Indicador Entrada"],entrada:["🚪","Indicador Entrada"],indicador_auditorio:["🪑","Indicador Auditório"],auditorio:["🪑","Indicador Auditório"],camera:["📹","Câmera"],microfone:["🎤","Microfone / Som"],som:["🎤","Microfone / Som"],extras:["🎤","Microfone / Som"]};
 const rows=[],add=(key,value,labelOverride)=>{const name=meetingValue(value);if(!name)return;const meta=labels[key]||["•",String(key).replace(/_/g," ").replace(/^./,x=>x.toUpperCase())];rows.push('<div class="mechanical-line"><span class="mechanical-role">'+meta[0]+' '+esc(labelOverride||meta[1])+'</span><strong class="mechanical-assignee">'+esc(name)+'</strong></div>');};
 for(const [key,value] of Object.entries(d)){
  if(["tipo_campo","subcategoria","hora","hora_evento","observacao","grupo_campo_nome"].includes(key)||!value)continue;
  if(key==="designacoes"&&Array.isArray(value))value.forEach((entry,n)=>add(String(entry.funcao||entry.nome_funcao||"funcao_"+(n+1)),entry.designado||entry.nome||entry.responsavel,entry.funcao||entry.nome_funcao));
  else if(key==="extras"){const extra=meetingValue(value);if(extra)add(key,extra,/microfone|som/i.test(extra)?extra:"Microfone / Som: "+extra);}
  else add(key,value);
 }
 const heading='<div class="mechanical-band"><strong>'+esc(dayLabel)+'</strong><span>'+esc(time?(/h$/i.test(time)?time:time+"h"):"")+'</span></div>';
 return '<article class="program-card card mechanical-list-card'+cardPastClass(i.data_evento)+'">'+heading+'<div class="mechanical-lines">'+rows.join("")+'</div></article>';
}
function renderCard(i){
 const d=i.detalhes||{};
 if(i.categoria==="reuniao_meio_semana")return renderS140Card(normalizeMeetingItem(i));
 if(i.categoria==="campo")return renderFieldCard(i);
 if(i.categoria==="designacoes_mecanicas")return renderMechanicalCard(i);
 if(i.categoria==="fim_de_semana"&&(d.evento_especial||isLocalSpecialEvent(i))){const event=typeof d.evento_especial==="object"?firstMeetingValue(d.evento_especial.nome,d.evento_especial.titulo,d.evento_especial.tipo):firstMeetingValue(d.evento_especial,i.titulo,d.titulo);const observation=firstMeetingValue(i.observacao,d.observacao,d.observacoes);return '<article class="program-card card special-event-card'+cardPastClass(i.data_evento)+'"><div class="program-date"><span class="date-main">'+esc(dateText(i.data_evento))+'</span><span class="speech-date-badges"><span class="speech-direction-badge coming">↓ Vem aqui</span>'+seal(i.data_evento,i.id)+'</span></div><div class="special-event-content"><span class="special-event-label"><i class="fa-solid fa-calendar-star"></i> EVENTO ESPECIAL</span><h3>'+esc(event)+'</h3>'+(observation?'<p>'+esc(observation)+'</p>':"")+'</div><div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar no WhatsApp</button></div></article>';}
 if(i.categoria==="fim_de_semana")return renderWeekendSpeechCard(i);
 const mechanical=i.categoria==="designacoes_mecanicas";
 let body="";
 if(mechanical){body='<div class="mechanical-grid">'+Object.entries(d).filter(([k,v])=>v&&k!=="tipo_campo").map(([k,v])=>{const f=FIELDS[i.categoria].find(x=>x[0]===k);return '<div class="mechanical-item">'+mechanicalIcon(k,f?f[2]:"fa-circle-info")+'<span><strong>'+esc(fieldLabel(i,k))+'</strong>'+esc(v)+'</span></div>';}).join("")+'</div>';}
 else {const rows=Object.entries(d).filter(([k,v])=>v&&k!=="tipo_campo"&&k!=="partes"&&!(i.categoria==="campo"&&fieldSubcategory(i)==="campo"&&k==="turno")&&typeof v!=="object").map(([k,v])=>{const f=FIELDS[i.categoria].find(x=>x[0]===k);return '<div class="detail-row"><i class="fa-solid '+(f?f[2]:"fa-circle-info")+'"></i><span><strong>'+esc(fieldLabel(i,k))+':</strong> '+esc(v)+'</span></div>';}).join("");body='<div class="detail-list">'+rows+(i.observacao?'<div class="detail-row"><i class="fa-solid fa-note-sticky"></i><span><strong>Observação:</strong> '+esc(i.observacao)+'</span></div>':"")+'</div>';}
 const timeLabel=i.categoria==="campo"&&fieldType(i)==="carrinho"?"Horário / Turno":"";
 const campaignValue=d.campanha, campaignName=typeof campaignValue==="object"?String(campaignValue?.nome||"").trim():String(campaignValue||"").trim();
 const campaignBadge=i.categoria==="campo"&&fieldSubcategory(i)!=="testemunho_publico"&&campaignName?'<span class="campaign-badge">'+esc(campaignName)+'</span>':"";
 return '<article class="program-card card'+cardPastClass(i.data_evento)+'"><div class="program-date"><span class="date-main">'+esc(dateText(i.data_evento))+(i.hora_evento?" · "+(timeLabel?'<span class="time-context">'+timeLabel+': </span>':"")+esc(i.hora_evento):"")+'</span>'+seal(i.data_evento,i.id)+'</div>'+(i.titulo?'<h3>'+esc(i.titulo)+'</h3>':"")+campaignBadge+body+'<div class="card-footer"><button class="share-button" type="button" data-share="'+esc(i.id)+'"><i class="fa-brands fa-whatsapp"></i> Compartilhar no WhatsApp</button></div></article>';
}
function render(){
 const q=$("#search-input").value.trim().toLocaleLowerCase("pt-BR");
 const shown=items.filter(i=>visibleInCategory(i,activeCategory)&&inCurrentWeek(i)&&
  (activeGroup!=="pregacao"||fieldSubcategory(i)===activeSubcategory)&&
  (activeGroup!=="fim"||activeCategory!=="fim_de_semana"||speechMatchesDirection(i))&&
  cardText(i).toLocaleLowerCase("pt-BR").includes(q));
 if(activeGroup==="pregacao"&&activeSubcategory==="grupos_campo"){
  const groups=fieldGroups.filter(g=>(g.nome+" "+g.dirigente+" "+g.ajudante+" "+g.local_saida+" "+(g.membros||[]).map(m=>m.nome).join(" ")).toLocaleLowerCase("pt-BR").includes(q));
  $("#program-list").innerHTML=groups.length?'<div class="field-groups-public">'+groups.map(g=>'<article class="field-public-card card"><div class="field-public-heading"><h2>'+esc(g.nome)+'</h2><span class="field-member-count">'+(g.membros||[]).length+' integrantes</span></div><div class="field-public-meta">'+(g.dirigente?'<p><strong>Dirigente:</strong> '+esc(g.dirigente)+'</p>':"")+(g.ajudante?'<p><strong>Ajudante:</strong> '+esc(g.ajudante)+'</p>':"")+((Array.isArray(g.locais_saida)&&g.locais_saida.length?g.locais_saida:(g.local_saida?String(g.local_saida).split(/\s*[•;\n]\s*/).filter(Boolean):[])).length?'<p><strong>Locais de saída:</strong> '+(Array.isArray(g.locais_saida)&&g.locais_saida.length?g.locais_saida:String(g.local_saida).split(/\s*[•;\n]\s*/).filter(Boolean)).map(esc).join(" • ")+'</p>':"")+(g.observacao?'<p>'+esc(g.observacao)+'</p>':"")+'</div><div class="field-public-members">'+(g.membros||[]).map(m=>'<span>'+esc(m.nome)+'</span>').join("")+'</div></article>').join("")+'</div>':'<p class="muted">Nenhum grupo de campo cadastrado.</p>';
  $("#empty-state").hidden=groups.length>0;updateWeekNavigation();return;
 }
 if(activeCategory!=="campo"){$("#program-list").innerHTML='<div class="program-grid">'+shown.map(renderCard).join("")+'</div>';}
 else {
  const regular=shown.filter(i=>fieldSubcategory(i)==="campo"),witness=shown.filter(i=>fieldSubcategory(i)==="testemunho_publico"),both=regular.length>0&&witness.length>0;
  const section=(title,icon,list)=>{if(!list.length)return "";const byDay=new Map();list.forEach(item=>{const key=itemISODate(item)||String(item.data_evento||"");if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(item);});const days=[...byDay.entries()].sort((a,b)=>a[0].localeCompare(b[0]));const iconMarkup=String(icon).trim().startsWith("<svg")?icon:'<i class="fa-solid '+icon+'"></i>';return '<section class="field-group"><h2 class="field-group-title">'+iconMarkup+title+'</h2>'+days.map(([date,dayItems])=>'<div class="field-day-group"><h3 class="field-day-heading">'+esc(new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"2-digit"}).format(localDate(date)).toLocaleUpperCase("pt-BR"))+'</h3><div class="field-day-grid">'+dayItems.map(renderCard).join("")+'</div></div>').join("")+'</section>';};
  $("#program-list").innerHTML='<div class="field-groups '+(both?'two-groups':'single-group')+'">'+section("Considerações de Campo",'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/><circle cx="7" cy="10" r="1.2"/><path d="M5.2 14c.3-1.3 1-2 1.8-2s1.5.7 1.8 2"/><circle cx="17" cy="10" r="1.2"/><path d="M15.2 14c.3-1.3 1-2 1.8-2s1.5.7 1.8 2"/></svg>',regular)+section("Testemunho Público","fa-bullhorn",witness)+'</div>';
 }
 $("#empty-state").hidden=shown.length>0;updateWeekNavigation();
}
function renderTabs(){
 const enabled=congregation.abas_ativas||{};
 const groups=[
  {id:"mwb",label:"MWB",categories:["reuniao_meio_semana"]},
  {id:"pregacao",label:"PREGAÇÃO",categories:(enabled.campo===true||enabled.testemunho_publico===true||enabled.grupos_campo===true)?["campo"]:[],sub:[["campo","Considerações de Campo"],["testemunho_publico","Testemunho Público"],["grupos_campo","Grupos de Campo"]]},
  {id:"fim",label:"FIM DE SEMANA",categories:["fim_de_semana","designacoes_mecanicas"],sub:[["fim_de_semana","Discursos"],["designacoes_mecanicas","Partes Mecânicas"]]},
  {id:"geral",label:"GERAL",categories:["escalas"]}
 ].map(g=>({...g,categories:g.id==="pregacao"?g.categories:g.categories.filter(k=>enabled[k]===true)})).filter(g=>g.categories.length);
 if(!groups.some(g=>g.id===activeGroup))activeGroup=groups[0]?.id||null;
 const current=groups.find(g=>g.id===activeGroup);
 if(congregation?.nome)document.title=congregation.nome+" · QuadroCong";
 if(current){
  if(activeGroup==="pregacao"){activeCategory="campo";const allowed=current.sub.filter(([key])=>key==="campo"?enabled.campo===true:key==="testemunho_publico"?enabled.testemunho_publico===true:enabled.grupos_campo===true).map(([key])=>key);if(!allowed.includes(activeSubcategory))activeSubcategory=allowed[0];}
  else if(activeGroup==="fim"){
   const allowed=current.categories;
   if(!allowed.includes(activeCategory))activeCategory=allowed[0];
   activeSubcategory=activeCategory;
  }else{activeCategory=current.categories[0];activeSubcategory=null;}
 }
 const groupIcons={mwb:"fa-book-open",pregacao:"fa-map",fim:"fa-person-chalkboard",geral:"fa-list-check"};
 const main=groups.map(g=>'<button type="button" class="tab-button main-tab '+(g.id===activeGroup?"active":"")+'" data-group="'+g.id+'"><i class="fa-solid '+groupIcons[g.id]+'" aria-hidden="true"></i> '+g.label+' <span class="tab-count">'+groupCount(g)+'</span></button>').join("");
 let sub="";
 if(current?.sub){
  const options=activeGroup==="pregacao"?current.sub.filter(([key])=>key==="campo"?enabled.campo===true:key==="testemunho_publico"?enabled.testemunho_publico===true:enabled.grupos_campo===true):current.sub.filter(([key])=>current.categories.includes(key));
  sub=options.length>1?'<div class="sub-tabs" aria-label="Opções de '+current.label+'">'+options.map(([key,label])=>'<button type="button" class="sub-tab '+(key===activeSubcategory?"active":"")+'" data-subcategory="'+key+'">'+label+' <span class="tab-count">'+subCount(key)+'</span></button>').join("")+'</div>':"";
 }
 const directionFilters=activeGroup==="fim"&&activeCategory==="fim_de_semana"?'<div class="direction-filters" role="group" aria-label="Filtrar discursos por direção">'+[["vem","↓ Vêm aqui"],["vai","↑ Vão fora"],["todos","Todos"]].map(([key,label])=>'<button type="button" class="direction-filter '+(activeDirectionFilter===key?"active":"")+'" data-direction-filter="'+key+'" aria-pressed="'+(activeDirectionFilter===key)+'">'+label+' <span class="tab-count">'+speechDirectionCount(key)+'</span></button>').join("")+'</div>':"";
  $("#category-tabs").innerHTML='<div class="main-tabs">'+main+'</div>'+sub+directionFilters;
  $("#category-tabs").querySelectorAll("[data-group]").forEach(b=>b.addEventListener("click",()=>{activeGroup=b.dataset.group;activeSubcategory=null;if(activeGroup==="fim"){activeCategory="fim_de_semana";activeSubcategory="fim_de_semana";activeDirectionFilter="vem";}renderTabs();render();}));
  $("#category-tabs").querySelectorAll("[data-subcategory]").forEach(b=>b.addEventListener("click",()=>{activeSubcategory=b.dataset.subcategory;if(activeGroup==="fim"){activeCategory=activeSubcategory;if(activeCategory==="fim_de_semana")activeDirectionFilter="vem";}renderTabs();render();}));
  $("#category-tabs").querySelectorAll("[data-direction-filter]").forEach(b=>b.addEventListener("click",()=>{activeDirectionFilter=b.dataset.directionFilter;renderTabs();render();}));
  syncShareableUrl();
}
async function loadFieldGroups(){try{const r=await withTimeout(supabase.rpc("quadrocong_obter_grupos_campo",{p_codigo_acesso:congregation.codigo_acesso}),"A consulta dos grupos de campo");if(!r.error)fieldGroups=Array.isArray(r.data)?r.data:[];state.gruposCampo=fieldGroups;}catch(e){console.warn("Grupos de campo indisponíveis.",e);fieldGroups=[];}if(congregation){renderTabs();render();}}
async function loadItems(){const r=await withTimeout(supabase.rpc("quadrocong_listar_itens",{p_codigo:congregation.codigo_acesso,p_categoria:null}),"A consulta dos itens");if(r.error)throw r.error;items=dedupeMeetingItems(r.data||[]);state.programacao=items;renderTabs();render();}
async function openCongregation(code){
 if(!supabase){showEntry();notify("Configure URL e chave anon do Supabase em js/config.js.");return;}
 loading(true);$("#entry-screen").hidden=true;
 try{const r=await withTimeout(supabase.rpc("quadrocong_obter_publica",{p_codigo:code}),"A consulta da congregação");if(r.error)throw r.error;congregation=Array.isArray(r.data)?r.data[0]:r.data;state.congregacao=congregation;if(!congregation){showEntry();notify("Código não encontrado ou congregação inativa.");return;}
 document.title=congregation.nome+" · QuadroCong";
 localStorage.setItem("quadrocong_codigo",congregation.codigo_acesso);$("#admin-code").value=congregation.codigo_acesso;await loadFieldGroups();applyRouteState(initialRoute);try{const cfg=await withTimeout(supabase.rpc("quadrocong_obter_config_horarios",{p_codigo_acesso:congregation.codigo_acesso}),"As configurações da congregação");if(!cfg.error&&cfg.data){congregationConfig={...congregationConfig,...cfg.data};state.configuracoes=congregationConfig;render();}}catch(e){console.warn("Configurações padrão indisponíveis; usando valores locais.",e);}$("#congregation-name").textContent=congregation.nome;$("#congregation-location").textContent=congregation.cidade_uf||"";$("#public-screen").hidden=false;await loadItems();syncShareableUrl();
 }catch(e){showEntry();notify(e.message||"Não foi possível carregar a programação.");}finally{loading(false);}
}
async function shareCurrentTab(){const url=location.href;try{if(navigator.share){await navigator.share({title:"QuadroCong — "+(congregation?.nome||"Programação"),text:"Acesse esta aba da programação:",url});return;}if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);}else{const field=document.createElement("textarea");field.value=url;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";document.body.appendChild(field);field.select();const copied=document.execCommand("copy");field.remove();if(!copied)throw new Error("Cópia não disponível neste navegador.");}notify("Link da aba copiado!");}catch(error){if(error?.name!=="AbortError")notify("Não foi possível compartilhar o link. Copie o endereço da barra do navegador.");}}
function shareText(i){
 if(i.categoria!=="reuniao_meio_semana")return cardText(i);
 const w=weekRange(0,localDate(i.data_evento));
 const meetings=items.filter(x=>x.categoria==="reuniao_meio_semana"&&x.data_evento>=w.start&&x.data_evento<=w.end).sort((a,b)=>a.data_evento.localeCompare(b.data_evento));
 return meetings.map(formatMeetingShare).join("\n\n");
}
function formatMeetingShare(i){
 const d=i.detalhes||{},out=[dateText(i.data_evento)+" — "+(d.leitura_biblica||"Leitura bíblica não informada"),"Horário: "+(configuredMeetingTime(i)||"—")+" | Presidente: "+(d.presidente||"—"),"Vídeo: "+(d.video||"—")+" | Câmera: "+(d.camera||"—"),"Indicador Entrada: "+(d.indicador_entrada||"—")+" | Auditório: "+(d.indicador_auditorio||"—"),"Oração inicial: "+(d.oracao_inicial||"—")+" | Cântico inicial: "+(d.cantico_inicial||"—"),"Comentários iniciais: "+(d.comentarios_iniciais_duracao||"1")+" min.","Cântico intermediário: "+(d.cantico_meio||"—")];
 const labels={tesouros:"TESOUROS DA PALAVRA DE DEUS",ministerio:"FAÇA SEU MELHOR NO MINISTÉRIO",vida_crista:"NOSSA VIDA CRISTÃ"};
 ["tesouros","ministerio","vida_crista"].forEach(sec=>{const parts=(d.partes||[]).filter(p=>p.secao===sec);if(parts.length){out.push("",labels[sec]);parts.forEach(p=>out.push(p.numero+". "+p.titulo+" ("+p.duracao+" min.) — "+(p.designado||"—")));}});
 out.push("Comentários finais: "+(d.comentarios_finais_duracao||"3")+" min.","Cântico final: "+(d.cantico_final||"—")+" | Oração final: "+(d.oracao_final||"—"));
 return out.join("\n");
}
$("#share-current-tab")?.addEventListener("click",shareCurrentTab);
document.addEventListener("click",e=>{const b=e.target.closest("[data-share]");if(!b)return;const i=items.find(x=>x.id===b.dataset.share);if(i)window.open("https://wa.me/?text="+encodeURIComponent(congregation.nome+"\n"+shareText(i)),"_blank","noopener,noreferrer");});
$("#search-input").addEventListener("input",()=>{renderTabs();render();});
$("#week-prev").addEventListener("click",()=>{periodOffset--;renderTabs();render();});
$("#week-next").addEventListener("click",()=>{periodOffset++;renderTabs();render();});
$("#week-today").addEventListener("click",()=>{periodOffset=0;renderTabs();render();});
$("#period-week").addEventListener("click",()=>{if(periodMode!=="week"){periodMode="week";periodOffset=0;renderTabs();render();}});
$("#period-month").addEventListener("click",()=>{if(periodMode!=="month"){periodMode="month";periodOffset=0;renderTabs();render();}});
const FONT_SCALE_KEY="quadrocong-font-scale";
function applyFontScale(v){const a=[16,18,20,22],n=a.reduce((b,x)=>Math.abs(x-Number(v))<Math.abs(b-Number(v))?x:b,16);document.documentElement.style.fontSize=n+"px";document.documentElement.style.setProperty("--font-scale",String(n/16));document.documentElement.dataset.fontSize=String(n);try{localStorage.setItem(FONT_SCALE_KEY,String(n));}catch(_){}$("#font-decrease").disabled=n===16;$("#font-increase").disabled=n===22;const zoom=$("#font-scale-value");if(zoom)zoom.textContent=Math.round(n/16*100)+"%";}
let savedFontScale=16;try{savedFontScale=Number(localStorage.getItem(FONT_SCALE_KEY))||16;if(savedFontScale<16)savedFontScale=Math.round(16*savedFontScale);}catch(_){}applyFontScale(savedFontScale);
$("#font-decrease").addEventListener("click",()=>applyFontScale(Math.max(16,Number(document.documentElement.dataset.fontSize||16)-2)));
$("#font-increase").addEventListener("click",()=>applyFontScale(Math.min(22,Number(document.documentElement.dataset.fontSize||16)+2)));
const settingsToggle=$("#settings-toggle"),settingsPopover=$("#settings-popover"),adminDialog=$("#admin-dialog");
function closeSettings(){settingsPopover.hidden=true;settingsToggle.setAttribute("aria-expanded","false");}
function openSettings(){settingsPopover.hidden=false;settingsToggle.setAttribute("aria-expanded","true");}
function closeAdminDialog(){if(adminDialog.open)adminDialog.close();closeSettings();}
function openAdminDialog(section="programacao"){window.QuadroCongRequestedSection=section;closeSettings();$("#admin-code").value=getCode();if(window.QuadroCongAdmin?.isAuthenticated?.())window.QuadroCongAdmin.showSection(section);if(!adminDialog.open)adminDialog.showModal();}
function setEditorMenuState(authenticated){$("#open-admin").hidden=Boolean(authenticated);$("#editor-shortcuts").hidden=!authenticated;$("#menu-admin-logout").hidden=!authenticated;}
settingsToggle.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();openSettings();});
settingsPopover.addEventListener("click",e=>e.stopPropagation());
document.addEventListener("pointerdown",e=>{if(!settingsPopover.hidden&&!e.target.closest(".settings-wrap"))closeSettings();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!settingsPopover.hidden)closeSettings();});
$("#open-admin").addEventListener("click",()=>openAdminDialog("programacao"));
$("#editor-shortcuts").addEventListener("click",e=>{const b=e.target.closest("[data-admin-shortcut]");if(b)openAdminDialog(b.dataset.adminShortcut);});
$("#menu-admin-logout").addEventListener("click",()=>$("#admin-logout").click());
$("#close-admin").addEventListener("click",closeAdminDialog);
adminDialog.addEventListener("click",e=>{if(e.target===adminDialog)closeAdminDialog();});
adminDialog.addEventListener("close",()=>{closeSettings();const feedback=$("#admin-feedback");if(feedback)feedback.hidden=true;});

window.QuadroCong={get supabase(){return supabase;},get congregation(){return congregation;},get items(){return items;},get config(){return congregationConfig;},set config(v){congregationConfig=v||{};state.configuracoes=congregationConfig;},get publicadores(){return publicadores;},set publicadores(v){publicadores=Array.isArray(v)?v:[];state.publicadores=publicadores;},categories:CATEGORIES,fields:FIELDS,get activeCategory(){return activeCategory;},set activeCategory(v){activeCategory=v;},get activeGroup(){return activeGroup;},reload:loadItems,reloadFieldGroups:loadFieldGroups,render,renderTabs,notify,escapeHtml:esc,dateText,openCongregation,openAdminDialog,closeAdminDialog,setEditorMenuState,get fieldGroups(){return fieldGroups;},fieldSubcategory,state,setPublicadores(v){publicadores=Array.isArray(v)?v:[];state.publicadores=publicadores;},setGruposCampo(v){fieldGroups=Array.isArray(v)?v:[];state.gruposCampo=fieldGroups;},setConfiguracoes(v){congregationConfig=v||{};state.configuracoes=congregationConfig;},async reloadCongregation(){const r=await withTimeout(supabase.rpc("quadrocong_obter_publica",{p_codigo:congregation.codigo_acesso}),"A confirmação das configurações");if(r.error)throw r.error;congregation=Array.isArray(r.data)?r.data[0]:r.data;state.congregacao=congregation;renderTabs();render();return congregation;}};
if(window.__quadroCongBootTimer)clearTimeout(window.__quadroCongBootTimer);
const initialRoute=readInitialRoute(),code=initialRoute.code;if(code){$("#congregation-code").value=code;openCongregation(code);}else showEntry();
