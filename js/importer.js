import "./app.js?v=etapa2-ux-menu-salvamento-20261130-r3";
import { GOOGLE_CLIENT_ID } from "./config.js";
const $=s=>document.querySelector(s);
let deps=null,rows=[],busy=false,googleAccessToken="",googleTokenExpiresAt=0,googleTokenClient=null;
const esc=v=>deps.app().escapeHtml(v),cat=()=>$("#import-category").value||deps.getCategory();
const aptitudeFor=(key,label="")=>deps.aptitudeFor?.(key,label)||null;
function suggestionAttrs(key,label=""){const skill=aptitudeFor(key,label);return skill?' list="publisher-list-'+skill+'"':"";}
function publisherDatalists(){const pubs=deps.getPublishers?.()||[];const skills=["leitura_biblia","demonstracao_ajudante","discurso_estudante","testemunho_publico","mecanicas_video_camera","mecanicas_indicador","tesouros_vida_crista","oracao","leitor_sentinela","dirigente_campo","discurso_publico","presidencia","estudo_biblico"];return skills.map(k=>'<datalist id="publisher-list-'+k+'">'+pubs.filter(p=>p.ativo&&p.aptidoes?.[k]===true).map(p=>'<option value="'+esc(p.nome)+'"></option>').join("")+'</datalist>').join("")+'<datalist id="publisher-list-ministerio_dupla">'+pubs.filter(p=>p.ativo&&(p.aptidoes?.discurso_estudante===true||p.aptidoes?.demonstracao_ajudante===true)).map(p=>'<option value="'+esc(p.nome)+'"></option>').join("")+'</datalist>';}

const fields={
 campo:[["tipo_campo","Tipo de campo"],["dirigente","Dirigente"],["local_saida","Local de saída"],["observacao","Observação"]],
 reuniao_meio_semana:[["presidente","Presidente"],["leitura_biblica","Leitura bíblica"],["oracao_inicial","Oração inicial"],["oracao_final","Oração final"],["canticos","Cânticos"],["cantico_inicial","Cântico inicial"],["cantico_meio","Cântico intermediário"],["cantico_final","Cântico final"],["video","Vídeo"],["camera","Câmera"],["indicador_entrada","Indicador Entrada"],["indicador_auditorio","Indicador Auditório"],["tesouros","Tesouros"],["ministerio","Ministério"],["vida_crista","Vida Cristã"],["estudo_dirigente","Estudo bíblico — Dirigente"],["estudo_leitor","Estudo bíblico — Leitor"],["observacao","Observação"]],
 fim_de_semana:[["presidente","Presidente"],["orador","Orador que vem"],["congregacao_orador","Congregação do orador"],["tema_numero","Nº do tema"],["tema","Tema do discurso"],["orador_sai","Orador que vai"],["congregacao_destino","Congregação de destino"],["tema_sai_numero","Nº do tema de destino"],["tema_sai","Tema de destino"],["evento_especial","Evento especial"],["sentinela_dirigente","A Sentinela — Dirigente"],["sentinela_leitor","A Sentinela — Leitor"],["observacao","Observação"]],
 designacoes_mecanicas:[["presidencia","Presidência"],["suporte_video","Suporte de Vídeo / JW Library"],["indicador_auditorio","Indicador Auditório"],["indicador_entrada","Indicador Entrada"],["camera","Câmera"],["extras","Microfone / Som"],["observacao","Observação"]],
 escalas:[["periodo","Período"],["equipe","Equipe / Grupo"],["tarefa","Tarefa"],["observacao","Observação"]]
};
const WITNESS_KEYS=["subcategoria","dia_semana","local_manha","nomes_manha","local_tarde","nomes_tarde","local_tardinha","nomes_tardinha"];
const isWitnessRecord=item=>{const d=item?.detalhes||{},n=v=>String(v??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\s-]+/g,"_");return n(d.subcategoria)==="testemunho_publico"||n(d.tipo_campo)==="testemunho_publico";};
const witnessFields=[["subcategoria","Subcategoria"],["dia_semana","Dia da semana"],["local_manha","Local — Manhã"],["nomes_manha","Designados — Manhã"],["local_tarde","Local — Tarde"],["nomes_tarde","Designados — Tarde"],["local_tardinha","Local — Tardinha"],["nomes_tardinha","Designados — Tardinha"]];
const importFields=()=>[...fields[cat()],...(cat()==="campo"?witnessFields:[])];
const cols=(includeWitness=rows.length===0||rows.some(isWitnessRecord))=>[["data_evento","Data (AAAA-MM-DD)"],["hora_evento","Hora"],["titulo","Título"],...fields[cat()].filter(x=>x[0]!=="observacao"),...(cat()==="campo"&&includeWitness?witnessFields.filter(x=>x[0]!=="subcategoria"):[]),["observacao","Observação"]];
function dateISO(v){
 if(v instanceof Date&&!isNaN(v))return v.getFullYear()+"-"+String(v.getMonth()+1).padStart(2,"0")+"-"+String(v.getDate()).padStart(2,"0");
 if(typeof v==="number"&&XLSX.SSF){const p=XLSX.SSF.parse_date_code(v);if(p)return p.y+"-"+String(p.m).padStart(2,"0")+"-"+String(p.d).padStart(2,"0");}
 const raw=String(v??"").trim();if(!raw)return "";
 const m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
 if(m){const y=+m[1],mo=+m[2],d=+m[3],dt=new Date(y,mo-1,d);return dt.getFullYear()===y&&dt.getMonth()===mo-1&&dt.getDate()===d?y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"):"";}
 return parseDateOCR(raw)?.iso||raw;
}
function normalize(raw){
 const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
 const find=(...keys)=>{const wanted=new Set(keys.flat().filter(Boolean).map(norm));const k=Object.keys(raw).find(x=>wanted.has(norm(x)));return k===undefined?"":raw[k];};
 const d={};importFields().forEach(([key,label])=>{const v=find(norm(label),norm(key),...(headerAliases[key]||[]));if(v!==""&&v!=null)d[key]=String(v).trim();});
 if(cat()==="campo"&&(WITNESS_KEYS.slice(2).some(key=>String(d[key]||"").trim())||norm(d.subcategoria)==="testemunhopublico"||norm(d.tipo_campo)==="testemunhopublico"))d.subcategoria="testemunho_publico";
 if(cat()==="reuniao_meio_semana"){d.indicadores={entrada:d.indicador_entrada||"",auditorio:d.indicador_auditorio||""};if(!d.canticos)d.canticos=[d.cantico_inicial,d.cantico_meio,d.cantico_final].filter(Boolean).join(" · ");}
 return {data_evento:dateISO(find("dataevento","data")),hora_evento:String(find("hora","horaevento")||"").trim(),titulo:String(find("titulo","atividade","evento")||"").trim(),detalhes:d,observacao:d.observacao||""};
}
function naturalKey(item){const k=[cat(),item.data_evento||""];if(cat()==="campo"||cat()==="escalas")k.push(String(item.hora_evento||"").trim(),String(item.detalhes?.tipo_campo||"").trim().toLowerCase(),String(item.detalhes?.subcategoria||"").trim().toLowerCase());return k.join("|");}
function hasImportContent(item){const meaningful=value=>{if(value==null)return false;if(Array.isArray(value))return value.some(meaningful);if(typeof value==="object")return Object.values(value).some(meaningful);return String(value).trim()!=="";};return Boolean(String(item?.titulo||"").trim()||String(item?.hora_evento||"").trim()||meaningful(item?.detalhes)||String(item?.observacao||"").trim());}
function dedupeRows(list){const m=new Map();list.forEach(x=>{if(x&&hasImportContent(x))m.set(naturalKey(x),{...x,detalhes:{...(x.detalhes||{})}});});return [...m.values()];}
function existingMatch(item){return (deps?.app()?.items||[]).some(x=>{if(x.categoria!==cat()||x.data_evento!==item.data_evento)return false;if(cat()==="campo"||cat()==="escalas")return String(x.hora_evento||"").trim()===String(item.hora_evento||"").trim()&&String(x.detalhes?.tipo_campo||"").trim().toLowerCase()===String(item.detalhes?.tipo_campo||"").trim().toLowerCase()&&String(x.detalhes?.subcategoria||"").trim().toLowerCase()===String(item.detalhes?.subcategoria||"").trim().toLowerCase();return true;});}
function showRows(a){rows=dedupeRows(a.map(x=>({...x,detalhes:{...(x?.detalhes||{})}})));render();}
function render(){
 $("#import-preview").hidden=!rows.length;$("#preview-count").textContent=rows.length+" registro(s) para revisar. Os selos indicam se cada programação será criada ou atualizada.";
 $("#preview-cards").innerHTML=rows.map((r,i)=>{
  const isS140=cat()==="reuniao_meio_semana"&&Array.isArray(r.detalhes?.partes);
  const update=existingMatch(r),status='<span class="import-match '+(update?"update":"new")+'">'+(update?"Atualiza programação existente":"Novo")+'</span>';
  const technicalKeys=["leitura_biblica","oracao_inicial","oracao_final","canticos","cantico_inicial","cantico_meio","cantico_final","video","camera","indicador_entrada","indicador_auditorio"];
  const base=cols(rows.some(isWitnessRecord)).filter(([k])=>!isS140||!technicalKeys.includes(k)).map(([k,label])=>{const v=k==="data_evento"?r.data_evento:k==="hora_evento"?r.hora_evento:k==="titulo"?r.titulo:k==="observacao"?r.observacao:r.detalhes[k]||"";return '<label class="preview-field '+(["titulo","observacao"].includes(k)?"full":"")+'">'+esc(label)+'<input data-key="'+k+'" value="'+esc(v)+'" '+(k==="data_evento"?'type="date" required':'type="text"')+suggestionAttrs(k,label)+'></label>';}).join("");
  if(!isS140)return '<article class="preview-card" data-row="'+i+'"><div class="preview-card-head"><span>Registro '+(i+1)+'</span>'+status+'<button class="remove-preview" type="button" data-remove="'+i+'">Remover</button></div>'+base+'</article>';
  const extra=[["leitura_biblica","Leitura bíblica"],["video","Vídeo"],["camera","Câmera"],["indicador_entrada","Indicador Entrada"],["indicador_auditorio","Indicador Auditório"],["canticos","Cânticos (resumo)"],["cantico_inicial","Cântico inicial"],["oracao_inicial","Oração inicial"],["cantico_meio","Cântico intermediário"],["cantico_final","Cântico final"],["oracao_final","Oração final"],["comentarios_finais_duracao","Duração dos comentários finais"],["estudo_biblico_dirigente","Estudo bíblico — Dirigente"],["estudo_biblico_leitor","Estudo bíblico — Leitor"]];
  const extraHtml='<div class="preview-subhead">Cabeçalho e apoio técnico</div>'+extra.map(([k,label])=>'<label class="preview-field">'+esc(label)+'<input data-detail-key="'+k+'" value="'+esc(r.detalhes[k]||"") +'"'+suggestionAttrs(k,label)+'></label>').join("");
  const partsHtml='<div class="preview-subhead full">Partes numeradas da reunião</div>'+r.detalhes.partes.map((p,j)=>{const skill=p.secao==="ministerio"?"ministerio_dupla":p.secao==="tesouros"||p.secao==="vida_crista"?"tesouros_vida_crista":null;return '<div class="preview-part"><strong>Parte '+p.numero+'</strong><label class="preview-field">Seção<input data-part-index="'+j+'" data-part-key="secao" value="'+esc(p.secao||"")+'"></label><label class="preview-field full">Tema / título<input data-part-index="'+j+'" data-part-key="titulo" value="'+esc(p.titulo||"")+'"></label><label class="preview-field">Duração (min.)<input type="number" min="0" data-part-index="'+j+'" data-part-key="duracao" value="'+esc(p.duracao??"") +'"></label><label class="preview-field">Designado / dupla<input data-part-index="'+j+'" data-part-key="designado" value="'+esc(p.designado||"")+ (skill?' list="publisher-list-'+skill+'"':"")+'"></label></div>';}).join("");
  return '<article class="preview-card s140-preview" data-row="'+i+'"><div class="preview-card-head"><span>Reunião '+(i+1)+' — S-140</span>'+status+'<button class="remove-preview" type="button" data-remove="'+i+'">Remover</button></div>'+base+extraHtml+partsHtml+'</article>';
 }).join("")+publisherDatalists();
}
function collect(){return [...$("#preview-cards").querySelectorAll(".preview-card")].map(card=>{
 const d={},r={data_evento:"",hora_evento:"",titulo:"",observacao:"",detalhes:d};
 card.querySelectorAll("[data-key]").forEach(el=>{const k=el.dataset.key;if(["data_evento","hora_evento","titulo","observacao"].includes(k))r[k]=el.value.trim();else if(el.value.trim())d[k]=el.value.trim();});
 card.querySelectorAll("[data-detail-key]").forEach(el=>{if(el.value.trim())d[el.dataset.detailKey]=el.value.trim();});
 const parts={};card.querySelectorAll("[data-part-index]").forEach(el=>{const i=Number(el.dataset.partIndex);parts[i]??={...rows[Number(card.dataset.row)]?.detalhes?.partes?.[i]};const key=el.dataset.partKey;parts[i][key]=key==="duracao"?(Number(el.value)||0):el.value.trim();});
 if(Object.keys(parts).length){d.partes=Object.keys(parts).sort((a,b)=>Number(a)-Number(b)).map(k=>parts[k]);d.tesouros=d.partes.filter(x=>x.secao==="tesouros").map(x=>x.titulo).join(" · ");d.ministerio=d.partes.filter(x=>x.secao==="ministerio").map(x=>x.titulo).join(" · ");d.vida_crista=d.partes.filter(x=>x.secao==="vida_crista").map(x=>x.titulo).join(" · ");const study=d.partes.find(x=>x.numero===8);if(study){d.estudo_biblico_dirigente=d.estudo_biblico_dirigente||study.designado;d.estudo_dirigente=d.estudo_biblico_dirigente;d.estudo_biblico_leitor=d.estudo_biblico_leitor||"";d.estudo_leitor=d.estudo_biblico_leitor;}}
 if(cat()==="reuniao_meio_semana"){d.indicadores={entrada:d.indicador_entrada||"",auditorio:d.indicador_auditorio||""};if(!d.canticos)d.canticos=[d.cantico_inicial,d.cantico_meio,d.cantico_final].filter(Boolean).join(" · ");}
 return r;
 });}
function fail(msg){$("#import-error").textContent=msg;$("#import-error").hidden=false;}
function statusBox(message,kind="info",raw=null){
 const box=$("#importerStatusBox");if(!box)return;
 box.hidden=false;box.style.display="block";
 const colors={info:"#e8f1f5",error:"#fff0ed",warning:"#fff7df",success:"#eaf7ef"};
 const borders={info:"#8ab4c5",error:"#d94b3d",warning:"#d9a52e",success:"#31945b"};
 box.style.cssText+=";display:block;padding:12px;margin:12px 0;border:1px solid "+borders[kind]+";border-left:5px solid "+borders[kind]+";border-radius:8px;background:"+colors[kind]+";color:#24343b;white-space:normal";
 box.replaceChildren();
 const p=document.createElement("p");p.textContent=message;p.style.margin="0";p.style.fontWeight="600";box.append(p);
 if(kind==="error"||kind==="warning"){
  const details=document.createElement("details");details.style.marginTop="10px";
  const summary=document.createElement("summary");summary.textContent="Ver texto bruto lido pelo OCR";summary.style.cursor="pointer";
  const pre=document.createElement("pre");pre.textContent=raw||"Nenhum texto bruto foi retornado pelo OCR.";pre.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto;margin-top:8px";
  details.append(summary,pre);box.append(details);
 }
}
function clearStatus(){const box=$("#importerStatusBox");if(box){box.hidden=true;box.style.display="none";box.replaceChildren();}}
function template(){const headers=cols(),o={};headers.forEach(([k])=>o[k]=k==="data_evento"?"2026-12-01":"Exemplo "+k);const ws=XLSX.utils.json_to_sheet([o],{header:headers.map(x=>x[0])});ws["!cols"]=headers.map(x=>({wch:Math.max(16,x[1].length+3)}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,cat());XLSX.writeFile(wb,"QuadroCong-modelo-"+cat()+".xlsx");}
async function readSheet(file){try{const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});wb.__quadroFileName=file.name||"";prepareWorkbook(wb,null,"Arquivo");}catch(e){fail(e.message||"Erro ao ler planilha.");}};
const headerAliases={
 data_evento:["data","datas","date"],hora_evento:["hora","horario"],titulo:["titulo","atividade","evento"],leitura_biblica:["leiturabiblica","leituradabiblia"],oracao_inicial:["oracaoinicial","oracao"],oracao_final:["oracaofinal"],canticos:["canticos"],cantico_inicial:["cantico inicial","cantico1"],cantico_meio:["cantico intermediario","cantico do meio"],cantico_final:["cantico final"],video:["video","videos"],camera:["camera","cameras"],indicador_entrada:["indicadorentrada","indicadoresentrada","entrada"],indicador_auditorio:["indicadorauditorio","indicadoresauditorio","auditorio"],
 dirigente:["dirigente"],local_saida:["local","localdesaida","territorio","territ"],subcategoria:["subcategoria","categoria"],dia_semana:["diasemana","dia"],local_manha:["localmanha","manhalocal"],nomes_manha:["nomesmanha","designadosmanha","publicadoresmanha"],local_tarde:["localtarde","tardelocal"],nomes_tarde:["nomestarde","designadostarde","publicadorestarde"],local_tardinha:["localtardinha","tardinha","localfimdetarde"],nomes_tardinha:["nomestardinha","designadostardinha","publicadorestardinha"],
 presidente:["presidente"],tesouros:["tesouros"],ministerio:["ministerio"],vida_crista:["vidacrista"],
 estudo_dirigente:["dirigenteestudobiblico","estudodirigente"],estudo_leitor:["leitor","estudoleitor"],
 orador:["orador","oradorquevem"],congregacao_orador:["congregacao","congregacaodoorador"],
 tema_numero:["numerodotema","numerotema","temanumero","ntema","numero"],tema:["tema","titulodotema"],
 orador_sai:["oradorquevai"],congregacao_destino:["congregacaodestino"],
 tema_sai_numero:["numerodotemadestino","temasaidenumero","numerotemavai"],
 tema_sai:["temadestino","titulodestino","titulodotemadestino"],evento_especial:["stream","congresso","visita"],
 sentinela_dirigente:["sentinela","dirigentesentinela"],sentinela_leitor:["leitordasentinela"],
 presidencia:["presidencia","presid"],suporte_video:["suportedevideo","video","jwlibrary"],
 indicador_auditorio:["indicadorauditorio","auditorio"],indicador_entrada:["indicadorentrada","entrada"],
 camera:["camera"],extras:["microfone","som"],tipo_campo:["tipodecampo","tipoarranjo","tipo"],
 periodo:["periodo"],equipe:["equipe","grupo"],tarefa:["tarefa"],observacao:["observacao"]
};
const cleanEdge=s=>String(s||"").replace(/^[\s|_.:;,-]+|[\s|_.:;,-]+$/g,"").replace(/\s{2,}/g," ").trim();
const normOCR=s=>String(s||"").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
const MONTHS_PT={janeiro:1,fevereiro:2,marco:3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12};
function makeISODate(day,month,year){const d=Number(day),m=Number(month),y=Number(year);if(!Number.isInteger(d)||!Number.isInteger(m)||!Number.isInteger(y)||y<1900||y>2200)return null;const date=new Date(y,m-1,d);if(date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d)return null;return y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");}
function firstWednesdayInRange(startISO,endISO){const start=new Date(+startISO.slice(0,4),+startISO.slice(5,7)-1,+startISO.slice(8,10)),end=new Date(+endISO.slice(0,4),+endISO.slice(5,7)-1,+endISO.slice(8,10));for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))if(d.getDay()===3)return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return startISO;}
function parseDateOCR(value,yearHint){
 const raw=String(value||"").trim();if(!raw)return null;const text=raw.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," "),baseYear=Number(yearHint)||new Date().getFullYear(),yearForMonth=month=>{const now=new Date(),delta=Number(month)-(now.getMonth()+1);return !yearHint&&delta < -6?baseYear+1:baseYear;};
 let m=text.match(/\b(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*(?:a|–|—|-)\s*(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?/i);
 if(m){const ma=MONTHS_PT[m[2]],mb=MONTHS_PT[m[4]],ya=Number(m[5])||yearForMonth(ma),yb=mb<ma?ya+1:ya,start=makeISODate(m[1],ma,ya),end=makeISODate(m[3],mb,yb);if(start&&end&&end>=start)return {iso:firstWednesdayInRange(start,end),raw:m[0],range:true};}
 m=text.match(/\b(\d{1,2})\s*(?:a|–|—|-)\s*(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?/i);
 if(m){const mo=MONTHS_PT[m[3]],y=Number(m[4])||yearForMonth(mo),start=makeISODate(m[1],mo,y),end=makeISODate(m[2],mo,y);if(start&&end&&end>=start)return {iso:firstWednesdayInRange(start,end),raw:m[0],range:true};}
 m=text.match(/\b(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?/i);
 if(m){const iso=makeISODate(m[1],MONTHS_PT[m[2]],Number(m[3])||yearForMonth(MONTHS_PT[m[2]]));if(iso)return {iso,raw:m[0]};}
 m=raw.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
 if(m){let y=Number(m[3])||yearForMonth(Number(m[2]));if(m[3]&&y<100)y+=2000;const iso=makeISODate(m[1],m[2],y);if(iso)return {iso,raw:m[0]};}
 m=raw.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);if(m){const iso=makeISODate(m[3],m[2],m[1]);if(iso)return {iso,raw:m[0]};}
 return null;
}
function groupOCRLines(words){
 const sorted=words.filter(w=>w?.bbox&&String(w.text||"").trim()).map(w=>({...w,_yc:(w.bbox.y0+w.bbox.y1)/2,_xc:(w.bbox.x0+w.bbox.x1)/2,_h:Math.max(1,w.bbox.y1-w.bbox.y0)})).sort((a,b)=>a._yc-b._yc||a._xc-b._xc);
 const lines=[];
 for(const word of sorted){
  let best=null,bestDelta=Infinity;
  for(const line of lines){const avg=line.words.reduce((s,w)=>s+w._yc,0)/line.words.length;const h=line.words.reduce((s,w)=>s+w._h,0)/line.words.length;const delta=Math.abs(word._yc-avg);if(delta<=Math.max(5,Math.min(h,word._h)*0.65)&&delta<bestDelta){best=line;bestDelta=delta;}}
  if(!best)lines.push({words:[word]});else best.words.push(word);
 }
 return lines.map(line=>{line.words.sort((a,b)=>a._xc-b._xc);line.y=line.words.reduce((s,w)=>s+w._yc,0)/line.words.length;line.text=line.words.map(w=>w.text).join(" ");return line;}).sort((a,b)=>a.y-b.y);
}
function findHeaderColumns(lines){
 const defs=[["data_evento",headerAliases.data_evento],...importFields().map(([key])=>[key,headerAliases[key]||[key]])];
 let best=null,bestCount=0;
 for(const line of lines){
  const tokens=line.words.map(w=>({w,n:normOCR(w.text)}));const found=[];
  for(const [key,aliases] of defs){
   let match=null;
   for(const alias of aliases){
    const target=normOCR(alias);if(!target)continue;
    for(let i=0;i<tokens.length;i++){
     let joined="",picked=[];
     for(let j=i;j<Math.min(tokens.length,i+5);j++){joined+=tokens[j].n;picked.push(tokens[j].w);if(joined===target){match=picked;break;}if(!target.startsWith(joined))break;}
     if(match)break;
    }
    if(match)break;
   }
   if(match){const x0=Math.min(...match.map(w=>w.bbox.x0)),x1=Math.max(...match.map(w=>w.bbox.x1));found.push({key,xCenter:(x0+x1)/2});}
  }
  const unique=found.filter((x,i)=>found.findIndex(y=>y.key===x.key)===i);
  if(unique.length>bestCount){best=unique;bestCount=unique.length;}
 }
 return bestCount>=2?best.sort((a,b)=>a.xCenter-b.xCenter):[];
}
function inferColumnsFromGaps(lines){
 const keys=["data_evento",...fields[cat()].map(x=>x[0])];
 const candidates=lines.filter(line=>parseDateOCR(line.text));
 if(!candidates.length)return [];
 const centers=[];
 for(const line of candidates){
  const ws=[...line.words].sort((a,b)=>a.bbox.x0-b.bbox.x0);
  const avgHeight=ws.reduce((sum,w)=>sum+Math.max(1,w.bbox.y1-w.bbox.y0),0)/ws.length;
  const threshold=avgHeight*1.8;let cell=[];
  const flush=()=>{if(!cell.length)return;const x0=Math.min(...cell.map(w=>w.bbox.x0)),x1=Math.max(...cell.map(w=>w.bbox.x1));centers.push((x0+x1)/2);cell=[];};
  ws.forEach((word,i)=>{if(i&&word.bbox.x0-ws[i-1].bbox.x1>threshold)flush();cell.push(word);});flush();
 }
 if(!centers.length)return [];
 centers.sort((a,b)=>a-b);
 const clusters=[];
 for(const x of centers){const last=clusters[clusters.length-1];if(last&&Math.abs(x-last.mean)<24){last.values.push(x);last.mean=last.values.reduce((a,b)=>a+b,0)/last.values.length;}else clusters.push({mean:x,values:[x]});}
 return clusters.slice(0,keys.length).map((c,i)=>({key:keys[i],xCenter:c.mean}));
}
function cellsFromLine(line,columns){
 const bounds=columns.map((c,i)=>({key:c.key,min:i===0?-Infinity:(columns[i-1].xCenter+c.xCenter)/2,max:i===columns.length-1?Infinity:(c.xCenter+columns[i+1].xCenter)/2}));
 const cells={};bounds.forEach(b=>cells[b.key]=[]);
 for(const word of line.words){const x=word._xc;const b=bounds.find(v=>x>=v.min&&x<v.max);if(b)cells[b.key].push(word.text);}
 return Object.fromEntries(Object.entries(cells).map(([k,v])=>[k,cleanEdge(v.join(" "))]));
}
function parseOCRWords(words){
 const lines=groupOCRLines(words);if(!lines.length)return [];
 const headers=findHeaderColumns(lines);
 const out=[];
 for(const line of lines){
  const date=parseDateOCR(line.text);if(!date)continue;
  const ordered=[...line.words].sort((a,b)=>a.bbox.x0-b.bbox.x0);
  const avgHeight=ordered.reduce((sum,w)=>sum+Math.max(1,w.bbox.y1-w.bbox.y0),0)/ordered.length;
  const threshold=avgHeight*1.8;const cells=[];let current=[];
  const flush=()=>{if(current.length){cells.push({text:cleanEdge(current.map(w=>w.text).join(" ")),x0:Math.min(...current.map(w=>w.bbox.x0)),x1:Math.max(...current.map(w=>w.bbox.x1))});current=[];}};
  ordered.forEach((word,i)=>{if(i&&word.bbox.x0-ordered[i-1].bbox.x1>threshold)flush();current.push(word);});flush();
  const dateIndex=cells.findIndex(c=>parseDateOCR(c.text));
  const valueCells=cells.slice(dateIndex>=0?dateIndex+1:0);
  const details={};
  if(cat()==="designacoes_mecanicas"){
   const keys=["presidencia","suporte_video","indicador_auditorio","indicador_entrada","camera"];
   if(headers.length){
    const dateWord=ordered.find(w=>/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(w.text));
    const mappedHeaders=[...headers];
    if(!mappedHeaders.some(c=>c.key==="data_evento")&&dateWord)mappedHeaders.push({key:"data_evento",xCenter:(dateWord.bbox.x0+dateWord.bbox.x1)/2});
    mappedHeaders.sort((a,b)=>a.xCenter-b.xCenter);
    const mapped=cellsFromLine(line,mappedHeaders);
    keys.forEach(key=>{const v=cleanEdge(mapped[key]);if(v)details[key]=v;});
   }else keys.forEach((key,i)=>{const v=valueCells[i]?.text;if(v)details[key]=v;});
  }else{
   const columns=headers.length?headers:inferColumnsFromGaps(lines);
   if(columns.length){
    const mapped=cellsFromLine(line,columns);
    const mappedFields=cat()==="campo"&&headers.some(c=>WITNESS_KEYS.includes(c.key))?importFields():fields[cat()];mappedFields.forEach(([key])=>{const v=cleanEdge(mapped[key]);if(v)details[key]=v;});
   }else fields[cat()].forEach(([key],i)=>{const v=valueCells[i]?.text;if(v)details[key]=v;});
  }
  out.push({data_evento:date.iso,hora_evento:"",titulo:"",detalhes:details,observacao:details.observacao||""});
 }
 return out;
}
async function preprocessImage(file){
 const img=new Image();
 const objectUrl=URL.createObjectURL(file);
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Não foi possível carregar a imagem."));img.src=objectUrl;});
  const naturalWidth=img.naturalWidth,naturalHeight=img.naturalHeight;
  if(!naturalWidth||!naturalHeight)throw new Error("A imagem não possui dimensões válidas.");
  const scale=1;
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(naturalWidth*scale);canvas.height=Math.round(naturalHeight*scale);
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{URL.revokeObjectURL(objectUrl);}
}
function structuredOCRLines(result){
 const out=[];
 for(const block of (result.data?.blocks||[]))for(const para of (block.paragraphs||[]))for(const line of (para.lines||[])){
  const words=(line.words||[]).filter(w=>w?.bbox&&String(w.text||"").trim());
  if(!words.length)continue;
  const bbox=line.bbox||{x0:Math.min(...words.map(w=>w.bbox.x0)),y0:Math.min(...words.map(w=>w.bbox.y0)),x1:Math.max(...words.map(w=>w.bbox.x1)),y1:Math.max(...words.map(w=>w.bbox.y1))};
  out.push({words,bbox,text:words.map(w=>w.text).join(" "),yCenter:(bbox.y0+bbox.y1)/2,height:Math.max(1,bbox.y1-bbox.y0)});
 }
 return out.sort((a,b)=>a.yCenter-b.yCenter);
}
function locateMechanicalHeader(result){
 const lines=structuredOCRLines(result);
 const specs=[
  ["data_evento",[/^datas?$/]],
  ["presidencia",[/^presidencia$/]],
  ["suporte_video",[/^suporte$/, /^video$/, /^vipeo$/]],
  ["indicador_auditorio",[/^auditorio$/]],
  ["indicador_entrada",[/^entrada$/]],
  ["camera",[/^camera$/]]
 ];
 for(const line of lines){
  const tokens=line.words.map(w=>({w,n:normOCR(w.text)}));
  const found=[];
  for(const [key,patterns] of specs){
   let hit=null;
   for(let i=0;i<tokens.length&&!hit;i++){
    for(const pattern of patterns){
     if(pattern.test(tokens[i].n)){hit=tokens[i].w;break;}
     if(key==="suporte_video"&&tokens[i].n==="suporte"){const next=tokens[i+1]?.n==="de"?tokens[i+2]:tokens[i+1];if(next&&/^(video|vipeo)$/.test(next.n)){hit={bbox:{x0:tokens[i].w.bbox.x0,x1:next.w.bbox.x1}};break;}}
     if(key==="indicador_auditorio"&&tokens[i].n==="indicador"&&tokens[i+1]?.n==="auditorio"){hit=tokens[i+1].w;break;}
     if(key==="indicador_entrada"&&tokens[i].n==="indicador"&&tokens[i+1]?.n==="entrada"){hit=tokens[i+1].w;break;}
    }
   }
   if(hit)found.push({key,xCenter:(hit.bbox.x0+hit.bbox.x1)/2});
  }
  const unique=found.filter((x,i)=>found.findIndex(y=>y.key===x.key)===i);
  if(unique.length>=5&&unique.some(x=>x.key==="data_evento")&&unique.some(x=>x.key==="camera")){
   return {line,columns:unique.sort((a,b)=>a.xCenter-b.xCenter)};
  }
 }
 return null;
}
function columnLines(result,offsetY){
 return structuredOCRLines(result).map(line=>({...line,yCenter:line.yCenter+offsetY}));
}

function groupProjection(values,maxGap=5){
 const groups=[];
 for(const value of values){
  const last=groups[groups.length-1];
  if(last&&value-last.end<=maxGap){last.end=value;last.values.push(value);}
  else groups.push({start:value,end:value,values:[value]});
 }
 return groups.map(g=>Math.round(g.values.reduce((a,b)=>a+b,0)/g.values.length));
}
function detectMechanicalGrid(canvas){
 const ctx=canvas.getContext("2d",{willReadFrequently:true});
 const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
 const dark=(x,y)=>{const i=(y*width+x)*4;return (data[i]+data[i+1]+data[i+2])/3<185;};
 // A projeção global de 30% confundia letras e fotografias com divisórias.
 // Exigimos continuidade horizontal em seis faixas e maior ocupação nas verticais.
 const hCandidates=[];
 const segmentCount=6;
 for(let y=0;y<height;y++){
  let count=0,validSegments=0;
  for(let segment=0;segment<segmentCount;segment++){
   const x0=Math.floor(segment*width/segmentCount);
   const x1=Math.floor((segment+1)*width/segmentCount);
   let segmentDark=0;
   for(let x=x0;x<x1;x++)if(dark(x,y))segmentDark++;
   count+=segmentDark;
   if(segmentDark/Math.max(1,x1-x0)>0.30)validSegments++;
  }
  if(count/width>0.30&&validSegments===segmentCount)hCandidates.push(y);
 }
 const hLines=groupProjection(hCandidates,5);
 if(hLines.length<4)return null;
 // A primeira linha é a borda inferior do título/banner. A segunda inicia a grade.
 const yTop=hLines[1],yBottom=hLines[hLines.length-1];
 if(yBottom<=yTop)return null;
 const vCandidates=[];
 for(let x=0;x<width;x++){
  let count=0;
  for(let y=yTop;y<=yBottom;y++)if(dark(x,y))count++;
  // Linhas verticais pontilhadas ocupam aproximadamente metade da altura;
  // texto e bordas de imagens ficam abaixo deste limite.
  if(count/(yBottom-yTop+1)>0.45)vCandidates.push(x);
 }
 const vLines=groupProjection(vCandidates,5);
 if(vLines.length<4)return null;
 const rows=[];
 for(let i=1;i<hLines.length-1;i++)if(hLines[i+1]-hLines[i]>=25)rows.push([hLines[i],hLines[i+1]]);
 const cols=[];
 for(let j=0;j<vLines.length-1;j++)if(vLines[j+1]-vLines[j]>=25)cols.push([vLines[j],vLines[j+1]]);
 return rows.length>=3&&cols.length>=4?{rows,cols,hLines,vLines}:null;
}
async function readCell(sourceCanvas,x0,y0,x1,y1,worker){
 const inset=5;
 const left=Math.max(0,Math.ceil(x0+inset)),top=Math.max(0,Math.ceil(y0+inset));
 const right=Math.min(sourceCanvas.width,Math.floor(x1-inset)),bottom=Math.min(sourceCanvas.height,Math.floor(y1-inset));
 if(right<=left||bottom<=top)return "";
 const ctx=sourceCanvas.getContext("2d",{willReadFrequently:true});
 const pixels=ctx.getImageData(left,top,right-left,bottom-top).data;
 let dark=0;
 for(let i=0;i<pixels.length;i+=4)if((pixels[i]+pixels[i+1]+pixels[i+2])/3<185)dark++;
 if(dark<3)return "";
 const scale=3,pad=24,w=right-left,h=bottom-top;
 const cellCanvas=document.createElement("canvas");
 cellCanvas.width=Math.ceil(w*scale)+pad*2;cellCanvas.height=Math.ceil(h*scale)+pad*2;
 const cellCtx=cellCanvas.getContext("2d");
 cellCtx.fillStyle="#ffffff";cellCtx.fillRect(0,0,cellCanvas.width,cellCanvas.height);
 cellCtx.imageSmoothingEnabled=true;cellCtx.imageSmoothingQuality="high";
 cellCtx.drawImage(sourceCanvas,left,top,w,h,pad,pad,w*scale,h*scale);
 await worker.setParameters({tessedit_pageseg_mode:"7"});
 const result=await worker.recognize(cellCanvas.toDataURL("image/png"));
 // Corrige a confusão recorrente do OCR entre o nome "Felipe" e "Felpe".
 return cleanEdge(result.data?.text||"").replace(/\\bFelpe\\b/gi,"Felipe");
}
async function readMechanicalGrid(worker,canvas,grid){
 const {rows:rowBounds,cols:colBounds}=grid;
 const headerMatchers=[
  /^(data|datas|date)$/,
  /presid/,
  /(suporte.*video|video|jwlibrary)/,
  /(auditorio|indicadorauditorio)/,
  /(entrada|indicadorentrada)/,
  /camera/
 ];
 // A imagem pode ter uma faixa de fotos acima dos títulos. Testamos as primeiras
 // faixas e escolhemos aquela que realmente contém mais rótulos de cabeçalho.
 let headerIndex=0,headerCellsBest=[],bestScore=-1,mappingBest=[];
 for(let candidate=0;candidate<Math.min(3,rowBounds.length-1);candidate++){
  const [hy0,hy1]=rowBounds[candidate],cells=[];
  for(let j=0;j<colBounds.length;j++){
   const [x0,x1]=colBounds[j];
   cells.push(await readCell(canvas,x0,hy0,x1,hy1,worker));
  }
  const normalized=cells.map(normOCR);
  const mapping=colBounds.map((_,j)=>{
   const found=headerMatchers.findIndex(matcher=>matcher.test(normalized[j]));
   return found<0?null:["data_evento","presidencia","suporte_video","indicador_auditorio","indicador_entrada","camera"][found];
  });
  const score=mapping.filter(Boolean).length;
  if(score>bestScore){bestScore=score;headerIndex=candidate;headerCellsBest=cells;mappingBest=mapping;}
  if(score===colBounds.length)break;
 }
 const defaults=["data_evento","presidencia","suporte_video","indicador_auditorio","indicador_entrada","camera"];
 let mapping=mappingBest.slice();
 if(bestScore<3||!mapping.includes("data_evento")){
  mapping=colBounds.map((_,j)=>defaults[j]||null);
 }else{
  for(let j=0;j<mapping.length;j++)if(!mapping[j])mapping[j]=defaults[j]||null;
 }
 const dateIndex=mapping.findIndex(k=>k==="data_evento");
 if(dateIndex<0)return [];
 const output=[],dataStart=headerIndex+1,total=Math.max(0,rowBounds.length-dataStart);
 for(let r=dataStart;r<rowBounds.length;r++){
  const [y0,y1]=rowBounds[r];
  const lineNumber=r-dataStart+1;
  $("#ocr-status").textContent="Lendo linha "+lineNumber+" de "+total+"...";
  statusBox("Lendo linha "+lineNumber+" de "+total+"...","info");
  const [dx0,dx1]=colBounds[dateIndex];
  const dateText=await readCell(canvas,dx0,y0,dx1,y1,worker);
  const date=parseDateOCR(dateText);
  if(!date)continue;
  const detalhes={};
  for(let j=0;j<colBounds.length;j++){
   if(j===dateIndex)continue;
   const key=mapping[j];if(!key||key==="data_evento")continue;
   const [x0,x1]=colBounds[j];
   const value=await readCell(canvas,x0,y0,x1,y1,worker);
   if(value)detalhes[key]=value;
  }
  output.push({data_evento:date.iso,hora_evento:"",titulo:"",detalhes,observacao:""});
 }
 return output;
}
async function readMechanicalByColumns(worker,canvas,header){
 await worker.setParameters({tessedit_pageseg_mode:"6"});
 const yInicio=Math.max(0,Math.min(canvas.height,Math.ceil(header.line.bbox.y1+6)));
 const columns=header.columns;
 const extracted=[];
 for(let i=0;i<columns.length;i++){
  const col=columns[i];
  const xMin=i===0?0:Math.max(0,Math.floor((columns[i-1].xCenter+col.xCenter)/2)+4);
  const xMax=i===columns.length-1?canvas.width:Math.min(canvas.width,Math.ceil((col.xCenter+columns[i+1].xCenter)/2)-4);
  const width=Math.max(1,xMax-xMin),height=Math.max(1,canvas.height-yInicio),margin=20;
  const colCanvas=document.createElement("canvas");colCanvas.width=width+margin*2;colCanvas.height=height+margin*2;
  const ctx=colCanvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,colCanvas.width,colCanvas.height);
  ctx.drawImage(canvas,xMin,yInicio,width,height,margin,margin,width,height);
  const result=await worker.recognize(colCanvas,{}, {blocks:true});
  extracted.push({key:col.key,lines:columnLines(result,yInicio-margin)});
 }
 const dateLines=extracted.find(x=>x.key==="data_evento")?.lines||[];
 const keys=["presidencia","suporte_video","indicador_auditorio","indicador_entrada","camera"];
 const rowsOut=[];
 for(const dateLine of dateLines){
  const match=String(dateLine.text||"").match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/);
  if(!match)continue;
  const date=parseDateOCR(match[0]);if(!date)continue;
  const detalhes={};
  for(const key of keys){
   const source=extracted.find(x=>x.key===key);if(!source)continue;
   let nearest=null,delta=Infinity;
   for(const line of source.lines){
    const d=Math.abs(line.yCenter-dateLine.yCenter);
    if(d<delta){nearest=line;delta=d;}
   }
   const tolerance=Math.max(dateLine.height,nearest?.height||dateLine.height)/2;
   if(nearest&&delta<=tolerance){
    const value=cleanEdge(nearest.text);
    if(value)detalhes[key]=value;
   }
  }
  rowsOut.push({data_evento:date.iso,hora_evento:"",titulo:"",detalhes,observacao:""});
 }
 return rowsOut;
}
function parseOCRTextFallback(text){
 const out=[];
 String(text||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).forEach(line=>{
  const date=parseDateOCR(line);if(!date)return;
  const rest=cleanEdge(line.replace(date.raw,""));
  const parts=rest.split(/\s{2,}|\t+|\s+\|\s+/).map(cleanEdge).filter(Boolean);
  const details={};
  fields[cat()].forEach(([key],i)=>{if(parts[i])details[key]=parts[i];});
  if(!Object.keys(details).length&&rest&&fields[cat()][0])details[fields[cat()][0][0]]=rest;
  out.push({data_evento:date.iso,hora_evento:"",titulo:"",detalhes,observacao:details.observacao||""});
 });
 return out;
}
async function readImage(file){
 const progress=$("#ocr-progress-wrap");let worker=null,rawText="";
 $("#import-error").hidden=true;clearStatus();progress.hidden=false;$("#ocr-progress").value=0;$("#ocr-percent").textContent="0%";
 try{
  statusBox("1/3 Preparando imagem em resolução nativa...","info");
  $("#ocr-status").textContent="1/3 Preparando imagem...";
  const canvas=await preprocessImage(file);
  const logger=m=>{
   if(m.status)$("#ocr-status").textContent=m.status;
   if(m.progress!=null){const n=Math.round(m.progress*100);$("#ocr-progress").value=n;$("#ocr-percent").textContent=n+"%";statusBox("2/3 Lendo texto ("+n+"%)...","info");}
  };
  worker=await Tesseract.createWorker("por",1,{logger});
  // A página inteira contém título, cabeçalho, ícones e tabela: use segmentação automática (PSM 3).
  await worker.setParameters({tessedit_pageseg_mode:"3"});
  const dataUrl=canvas.toDataURL("image/png");
  const result=await worker.recognize(dataUrl,{}, {text:true,blocks:true});
  rawText=result.data?.text||"";
  statusBox("3/3 Identificando cabeçalhos e lendo colunas...","info");
  let found=[];
  if(cat()==="designacoes_mecanicas"){
   const grid=detectMechanicalGrid(canvas);
   if(grid){
    statusBox("Grade detectada: "+grid.rows.length+" linhas e "+grid.cols.length+" colunas. Lendo células individualmente...","info");
    found=await readMechanicalGrid(worker,canvas,grid);
   }else{
    statusBox("Grade não detectada; usando leitura OCR anterior como alternativa...","warning",rawText);
    const header=locateMechanicalHeader(result);
    if(header)found=await readMechanicalByColumns(worker,canvas,header);
   }
  }
  if(!found.length){
   const words=[];
   for(const block of (result.data?.blocks||[]))for(const para of (block.paragraphs||[]))for(const line of (para.lines||[]))for(const word of (line.words||[]))if(word?.text?.trim()&&word.bbox)words.push(word);
   found=words.length?parseOCRWords(words):[];
   if(!found.length)found=parseOCRTextFallback(rawText);
  }
  if(!found.length){
   const reason=rawText.trim()?"O OCR leu o texto, mas não conseguiu identificar registros com datas válidas (dd/mm/aaaa). Verifique se o cabeçalho e as datas estão legíveis.":"O Tesseract terminou sem retornar texto. Verifique a nitidez, orientação e enquadramento da imagem.";
   statusBox(reason,"warning",rawText);fail(reason);return;
  }
  showRows(found);
  const preview=$("#import-preview");preview.hidden=false;preview.style.display="block";
  statusBox("Leitura concluída: "+found.length+" registro(s) encontrado(s). Revise os cards antes de publicar.","success");
  $("#ocr-status").textContent="Leitura concluída: "+found.length+" linha(s) encontrada(s).";
 }catch(err){
  const message=err?.message||String(err)||"Falha inesperada durante o OCR.";
  fail("Não foi possível concluir a leitura da imagem: "+message);
  statusBox("Falha no OCR: "+message,"error",rawText);
  $("#ocr-status").textContent="Falha na leitura do OCR.";
 }finally{
  if(worker){try{await worker.terminate();}catch(terminateError){console.warn("Falha ao encerrar worker OCR:",terminateError);}}
  progress.hidden=true;
 }
}
function openImporter(){
 const dialog=$("#importer-dialog");
 if(!dialog||dialog.open)return;
 rows=[];render();$("#import-error").hidden=true;clearStatus();
 $("#ocr-progress-wrap").hidden=true;
 $("#import-category").value=deps.getCategory();
 try{dialog.showModal();}catch(err){statusBox("Não foi possível abrir a janela de importação: "+(err?.message||err),"error");}
}

const PDFJS_URL="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
async function loadPdfJs(){
 if(window.pdfjsLib)return window.pdfjsLib;
 await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=PDFJS_URL;script.onload=resolve;script.onerror=()=>reject(new Error("Não foi possível carregar o leitor de PDF."));document.head.append(script);});
 if(!window.pdfjsLib)throw new Error("O leitor de PDF não foi inicializado.");
 window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
 return window.pdfjsLib;
}
function parsePdfTextRows(items){
 const words=items.filter(x=>String(x.str||"").trim()).map(x=>({text:String(x.str).trim(),x:Number(x.transform?.[4]||0),y:Number(x.transform?.[5]||0),w:Number(x.width||0)})).sort((a,b)=>b.y-a.y||a.x-b.x);
 const lines=[];
 for(const word of words){let line=lines.find(l=>Math.abs(l.y-word.y)<=3);if(!line){line={y:word.y,items:[]};lines.push(line);}line.items.push(word);}
 lines.forEach(l=>l.items.sort((a,b)=>a.x-b.x));
 const aliases={data_evento:["data","datas","date"],hora_evento:["hora","horario"],titulo:["titulo","atividade"]};
 Object.entries(headerAliases).forEach(([key,values])=>aliases[key]=values);
 let header=null,headerIndex=-1;
 for(let i=0;i<lines.length;i++){const hits=[];for(const item of lines[i].items){const n=normOCR(item.text);const key=Object.keys(aliases).find(k=>aliases[k].some(a=>normOCR(a)===n));if(key&&!hits.some(h=>h.key===key))hits.push({key,x:item.x+item.w/2});}if(hits.length>=2){header=hits.sort((a,b)=>a.x-b.x);headerIndex=i;break;}}
 if(!header)return [];
 const bounds=header.map((h,i)=>({key:h.key,min:i?((header[i-1].x+h.x)/2):-Infinity,max:i<header.length-1?((h.x+header[i+1].x)/2):Infinity})),out=[];
 for(const line of lines.slice(headerIndex+1)){const cells={};bounds.forEach(b=>cells[b.key]="");for(const item of line.items){const x=item.x+item.w/2,b=bounds.find(v=>x>=v.min&&x<v.max);if(b)cells[b.key]+=(cells[b.key]?" ":"")+item.text;}const dateValue=cells.data_evento||Object.values(cells).find(v=>parseDateOCR(v)),date=parseDateOCR(dateValue);if(!date)continue;const raw={};Object.entries(cells).forEach(([k,v])=>{if(k!=="data_evento"&&v)raw[k==="hora_evento"?"hora":k]=v;});out.push({...normalize(raw),data_evento:date.iso});}
 return out;
}

function pdfLines(items){
 const words=(items||[]).filter(x=>String(x.str||"").trim()).map(x=>({text:String(x.str).trim(),x:Number(x.transform?.[4]||0),y:Number(x.transform?.[5]||0)})).sort((a,b)=>b.y-a.y||a.x-b.x);
 const lines=[];
 for(const w of words){let line=lines.find(l=>Math.abs(l.y-w.y)<=2.8);if(!line){line={y:w.y,items:[]};lines.push(line);}line.items.push(w);}
 return lines.sort((a,b)=>b.y-a.y).map(l=>l.items.sort((a,b)=>a.x-b.x).map(x=>x.text).join(" ").replace(/\s+/g," ").trim()).filter(Boolean);
}
function cleanS140HeaderName(value){
 const raw=cleanEdge(value).replace(/^VIDEO[.:]\s*/i,"").trim(),key=normOCR(raw);
 const corrections={fclipc:"FELIPE",fclipe:"FELIPE",fclip:"FELIPE"};
 return corrections[key]||raw;
}
function mergeS140WrappedLines(lines){
 const out=[];
 for(const raw of lines){
  const line=String(raw||"").trim();if(!line)continue;
  const prev=out[out.length-1]||"";
  const prevLabel=/(?:Presidente|VIDEO|C[ÂA]MERA|INDICADOR\s+(?:ENTRADA|AUDIT[OÓ]RIO)|Estudante(?:\s*\/\s*Ajudante)?|Dirigente\s*\/\s*Leitor|Ora[cç][aã]o)\s*:\s*$/i.test(prev);
  const prevDate=Boolean(parseDateOCR(prev)&&!/Presidente\s*:/i.test(prev)&&/^Presidente\s*:/i.test(line));
  const prevPart=/^\d{1,2}:\d{2}.*\b[1-8]\.\s/.test(prev)&&!/\(\s*\d+\s*min/i.test(prev);
  const prevPartWithoutAssignment=/^\d{1,2}:\d{2}.*\b[1-8]\.\s.*\(\s*\d+\s*min/i.test(prev)&&!/(?:Estudante|Dirigente\s*\/\s*Leitor)\s*:/i.test(prev);
  const simpleAssignee=prevPartWithoutAssignment&&!/^(?:\d{1,2}:\d{2}|TESOUROS|FAÇA|FAÇA|NOSSA VIDA|Coment[aá]rios|C[aâ]ntico|S-140|VIDEO|C[ÂA]MERA|INDICADOR)/i.test(line);
  const prayerContinuation=/^\d{1,2}:\d{2}/.test(prev)&&/^Ora[cç][aã]o\s*:/i.test(line);
  const assignmentContinuation=/^\d{1,2}:\d{2}/.test(prev)&&/^\s*(?:Estudante\s*\/\s*Ajudante|Estudante|Dirigente\s*\/\s*Leitor)\s*:/i.test(line);
  if(prevLabel||prevDate||prevPart||simpleAssignee||prayerContinuation||assignmentContinuation)out[out.length-1]=prev+" "+line;
  else out.push(line);
 }
 return out;
}
function parseS140MeetingBlock(block,yearHint){
 const d={partes:[],video:"",camera:"",indicador_entrada:"",indicador_auditorio:"",oracao_inicial:"",oracao_final:"",leitura_biblica:"",canticos:"",indicadores:{entrada:"",auditorio:""}};
 let secao="tesouros";
 const dateLine=block.find(x=>/Presidente\s*:/i.test(x)&&parseDateOCR(x.split(/Presidente\s*:/i)[0],yearHint));
 if(!dateLine)return null;
 const before=dateLine.slice(0,dateLine.search(/Presidente\s*:/i)).trim(),chunks=before.split("|"),date=parseDateOCR(chunks.shift(),yearHint);
 if(!date)return null;
 const reading=cleanEdge(chunks.join(" | ")),president=cleanEdge(dateLine.replace(/^.*?Presidente\s*:/i,""));
 d.leitura_biblica=reading;d.presidente=president;
 for(const lineRaw of block){
  const line=cleanEdge(lineRaw),upper=normOCR(line);
  let m;
  if((m=line.match(/^VIDEO\s*[.:]\s*(.+)$/i)))d.video=cleanS140HeaderName(m[1]);
  else if((m=line.match(/^C[ÂA]MERA\s*:\s*(.+)$/i)))d.camera=cleanS140HeaderName(m[1]);
  else if((m=line.match(/^INDICADOR\s+ENTRADA\s*:\s*(.+)$/i)))d.indicador_entrada=cleanS140HeaderName(m[1]);
  else if((m=line.match(/^INDICADOR\s+AUDIT[OÓ]RIO\s*:\s*(.+)$/i)))d.indicador_auditorio=cleanS140HeaderName(m[1]);
  if(upper.includes("tesourosdapalavradedeus")){secao="tesouros";continue;}
  if(upper.includes("facaseumelhornoministerio")){secao="ministerio";continue;}
  if(upper.includes("nossavidacrista")){secao="vida_crista";continue;}
  if(!/^\d{1,2}:\d{2}/.test(line))continue;
  const time=line.match(/^(\d{1,2}:\d{2})/);if(!time)continue;
  const rest=line.slice(time[0].length).replace(/^\s*[●•·]\s*/,"").trim();
  const song=rest.match(/^C[aâ]ntico\s+(.+?)(?:\s+Ora[cç][aã]o\s*:\s*(.+))?$/i);
  if(song){
   if(time[1]==="19:00"){d.cantico_inicial=cleanEdge(song[1]);if(song[2])d.oracao_inicial=cleanEdge(song[2]);}
   else if(time[1]>="20:30"){d.cantico_final=cleanEdge(song[1]);if(song[2])d.oracao_final=cleanEdge(song[2]);}
   else d.cantico_meio=cleanEdge(song[1]);
   continue;
  }
  if(/Coment[aá]rios\s+Finais/i.test(rest)){const cm=rest.match(/\((\d+)\s*min/i);if(cm)d.comentarios_finais_duracao=cm[1];continue;}
  if(/Coment[aá]rios\s+iniciais/i.test(rest)){const cm=rest.match(/\((\d+)\s*min/i);if(cm)d.comentarios_iniciais_duracao=cm[1];continue;}
  const part=rest.match(/^(\d+)\.\s*(.*?)\s*\((\d+)\s*min\.?\)\s*(.*)$/i);
  if(!part)continue;
  const numero=Number(part[1]);if(numero<1||numero>8)continue;
  let after=cleanEdge(part[4]),designado="";
  const role=after.match(/(?:Estudante\s*\/\s*Ajudante|Estudante|Dirigente\s*\/\s*Leitor)\s*:\s*(.*)$/i);
  if(role)designado=cleanEdge(role[1]);
  else designado=cleanEdge(after.replace(/^(?:Estudante|Dirigente\/Leitor)\s*:?\s*/i,""));
  const secaoFinal=numero<=3?"tesouros":numero<=6?"ministerio":"vida_crista";
  d.partes.push({numero,secao:secaoFinal,titulo:cleanEdge(part[2]),duracao:Number(part[3]),designado});
 }
 d.partes.sort((a,b)=>a.numero-b.numero);
 d.tesouros=d.partes.filter(x=>x.secao==="tesouros").map(x=>x.titulo).join(" · ");
 d.ministerio=d.partes.filter(x=>x.secao==="ministerio").map(x=>x.titulo).join(" · ");
 d.vida_crista=d.partes.filter(x=>x.secao==="vida_crista").map(x=>x.titulo).join(" · ");
 d.canticos=[d.cantico_inicial,d.cantico_meio,d.cantico_final].filter(Boolean).join(" · ");
 d.indicadores={entrada:d.indicador_entrada,auditorio:d.indicador_auditorio};
 const estudo=d.partes.find(x=>x.numero===8);
 if(estudo){d.estudo_biblico_dirigente=estudo.designado;d.estudo_biblico_leitor="";d.estudo_dirigente=estudo.designado;d.estudo_leitor="";}
 const hasContent=d.partes.length>0||Boolean((d.presidente&&d.leitura_biblica)||(d.video||d.camera||d.indicador_entrada||d.indicador_auditorio||d.oracao_inicial||d.oracao_final||d.canticos));
 if(!hasContent)return null;
 return {data_evento:date.iso,hora_evento:"19:00",titulo:"Reunião de Meio de Semana",detalhes:d,observacao:""};
}

function parseS140PdfPages(pages,yearHint){
 const output=[];
 for(const page of pages){
  const lines=mergeS140WrappedLines(pdfLines((page.__quadroItems||[])));
  let pending=[],current=null;
  const flush=()=>{if(current){const parsed=parseS140MeetingBlock(current,yearHint);if(parsed&&validISODate(parsed.data_evento))output.push(parsed);current=null;}};
  for(const line of lines){
   const isDate=/Presidente\s*:/i.test(line)&&Boolean(parseDateOCR(line.split(/Presidente\s*:/i)[0],yearHint));
   if(isDate){flush();current=[...pending,line];pending=[];continue;}
   if(/^\s*(?:VIDEO[.:]|C[AÂ]MERA\s*:|INDICADOR\s+(?:ENTRADA|AUDIT[OÓ]RIO)\s*:)/i.test(line)){
    if(current&&current.some(x=>/^20:40/.test(x))){flush();pending.push(line);}else if(current)current.push(line);else pending.push(line);continue;
   }
   if(current)current.push(line);
  }
  flush();
 }
 return output;
}

async function readPdf(file){
 const progress=$("#ocr-progress-wrap");let worker=null;$("#import-error").hidden=true;clearStatus();progress.hidden=false;$("#ocr-progress").value=0;
 try{
  statusBox("Abrindo PDF e extraindo o conteúdo...","info");const pdfjs=await loadPdfJs(),pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>20)throw new Error("Este PDF possui "+pdf.numPages+" páginas. Para manter o processamento leve, importe até 20 páginas por vez.");
  const pages=[],allItems=[];
  for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),content=await page.getTextContent();page.__quadroItems=content.items||[];if(content.items?.length)allItems.push(...content.items);pages.push(page);$("#ocr-status").textContent="Analisando página "+n+" de "+pdf.numPages+"...";$("#ocr-progress").value=Math.round(n/pdf.numPages*35);}
  const yearHint=/20\d{2}/.test(file.name)?inferredYear({__quadroFileName:file.name},file.name):null;
  let found=cat()==="reuniao_meio_semana"?parseS140PdfPages(pages,yearHint):parsePdfTextRows(allItems);
  if(found.length){showRows(found);const expected=pages.reduce((n,page)=>n+mergeS140WrappedLines(pdfLines(page.__quadroItems||[])).filter(line=>/Presidente\s*:/i.test(line)&&Boolean(parseDateOCR(line.split(/Presidente\s*:/i)[0],yearHint))).length,0),incomplete=found.filter(x=>(x.detalhes?.partes||[]).length!==8);if(expected>found.length||incomplete.length)statusBox("Leitura parcial: "+found.length+" de "+expected+" reuniões identificadas; "+incomplete.length+" reunião(ões) precisam de conferência das 8 partes. Revise e complete os cards antes de publicar.","warning");else statusBox("PDF lido: "+found.length+" reunião(ões) S-140 identificada(s), com as 8 partes. Revise os cards antes de publicar.","success");return;}
  statusBox("O PDF não contém texto selecionável. Iniciando OCR das páginas...","info");
  worker=await Tesseract.createWorker("por",1,{logger:m=>{if(m.status)$("#ocr-status").textContent=m.status;}});found=[];
  for(let i=0;i<pages.length;i++){const page=pages[i],viewport=page.getViewport({scale:1.8}),canvas=document.createElement("canvas");canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;const result=await worker.recognize(canvas.toDataURL("image/png"),{}, {text:true,blocks:true}),words=[];for(const block of (result.data?.blocks||[]))for(const para of (block.paragraphs||[]))for(const line of (para.lines||[]))for(const word of (line.words||[]))if(word?.text?.trim()&&word.bbox)words.push(word);let pageRows=[];if(cat()==="designacoes_mecanicas"){const grid=detectMechanicalGrid(canvas);if(grid)pageRows=await readMechanicalGrid(worker,canvas,grid);}if(!pageRows.length)pageRows=words.length?parseOCRWords(words):[];if(!pageRows.length)pageRows=parseOCRTextFallback(result.data?.text||"");found.push(...pageRows);$("#ocr-progress").value=35+Math.round((i+1)/pages.length*65);}
  if(!found.length)throw new Error("Não foi possível identificar linhas com datas válidas. Confira a qualidade do PDF.");showRows(found);statusBox("OCR concluído: "+found.length+" registro(s) encontrado(s) em "+pdf.numPages+" página(s). Revise antes de publicar.","success");
 }catch(e){fail(e.message||"Erro ao ler PDF.");statusBox(e.message||"Erro ao ler PDF.","error");}
 finally{if(worker){try{await worker.terminate();}catch(_){}}progress.hidden=true;}
}
function buildExtraImportOptions(){
 const tabs=$(".import-tabs");if(!tabs||$("#pdf-import-tab"))return;
 tabs.insertAdjacentHTML("beforeend",'<button type="button" class="import-tab" data-import-tab="pdf" id="pdf-import-tab">Arquivo PDF</button><button type="button" class="import-tab" data-import-tab="google" id="google-import-tab">Google Sheets</button>');
 const status=$("#importerStatusBox"),progress=$("#ocr-progress-wrap");
 if(status)tabs.insertAdjacentElement("afterend",status);
 if(progress)status?.insertAdjacentElement("afterend",progress);
 $("#import-image-panel").insertAdjacentHTML("afterend",'<section id="import-pdf-panel" class="import-panel" hidden><p class="muted">Importe PDFs com texto ou documentos digitalizados. PDFs digitalizados serão processados pelo OCR já utilizado nas imagens.</p><label class="file-button">Selecionar PDF<input id="pdf-file" type="file" accept="application/pdf,.pdf"></label></section><section id="import-google-panel" class="import-panel" hidden><p class="muted">Conecte a conta Google que tem acesso à planilha restrita. A permissão é somente de leitura e o token permanece apenas nesta sessão do navegador.</p><div id="google-account-controls" class="google-account-controls"><button id="connect-google-account" class="secondary-button" type="button">Conectar Conta Google</button><span id="google-account-status" class="muted" role="status">Conta Google não conectada</span><button id="disconnect-google-account" class="text-button" type="button" hidden>Desconectar / trocar conta</button></div><label for="google-sheet-url">Link da planilha Google</label><input id="google-sheet-url" type="url" placeholder="https://docs.google.com/spreadsheets/d/..." autocomplete="url"><button id="import-google-sheet" class="secondary-button" type="button">Ler Google Sheets</button><p id="google-sheet-help" class="muted" role="status"></p></section>');
}
function googleTokenActive(){return Boolean(googleAccessToken&&Date.now()<googleTokenExpiresAt-30000);}
function updateGoogleAccountStatus(){
 const status=$("#google-account-status"),connect=$("#connect-google-account"),disconnect=$("#disconnect-google-account");
 if(!status)return;
 const active=googleTokenActive();status.textContent=active?"Conta Google conectada":"Conta Google não conectada";
 status.style.color=active?"#237a45":"";
 if(connect)connect.textContent=active?"Trocar conta Google":"Conectar Conta Google";
 if(disconnect)disconnect.hidden=!active;
}
function connectGoogleAccount(){
 if(!window.google?.accounts?.oauth2)throw new Error("O serviço de login Google ainda está carregando. Aguarde alguns segundos e tente novamente.");
 if(!GOOGLE_CLIENT_ID)throw new Error("O Client ID do Google não está configurado.");
 if(!googleTokenClient){
  googleTokenClient=window.google.accounts.oauth2.initTokenClient({
   client_id:GOOGLE_CLIENT_ID,
   scope:"https://www.googleapis.com/auth/drive.readonly",
   callback:response=>{
    if(response?.error){googleAccessToken="";googleTokenExpiresAt=0;updateGoogleAccountStatus();statusBox("Não foi possível conectar a conta Google: "+(response.error_description||response.error),"error");return;}
    googleAccessToken=response.access_token||"";
    googleTokenExpiresAt=Date.now()+(Number(response.expires_in)||3600)*1000;
    updateGoogleAccountStatus();
    statusBox("Conta Google conectada. Agora você pode ler planilhas restritas às quais essa conta tem acesso.","success");
   }
  });
 }
 googleTokenClient.requestAccessToken({prompt:googleAccessToken?"select_account":"consent"});
}
function disconnectGoogleAccount(){
 const oldToken=googleAccessToken;googleAccessToken="";googleTokenExpiresAt=0;updateGoogleAccountStatus();
 if(oldToken&&window.google?.accounts?.oauth2?.revoke)window.google.accounts.oauth2.revoke(oldToken,()=>{});
 statusBox("Conta desconectada desta sessão. Conecte outra conta quando desejar.","info");
}
async function readGoogleSheet(url){
 const help=$("#google-sheet-help");help.textContent="Verificando acesso e abas disponíveis...";
 try{
  const u=new URL(url.trim()),p=u.pathname.split("/").filter(Boolean);
  if(u.protocol!=="https:"||!u.hostname.toLowerCase().endsWith("docs.google.com"))throw Error("Cole um link HTTPS válido do Google Sheets.");
  const pos=p.indexOf("spreadsheets"),pubId=pos>=0&&p[pos+1]==="d"&&p[pos+2]==="e",id=pos>=0&&p[pos+1]==="d"?(pubId?p[pos+3]:p[pos+2]):"";
  if(!id)throw Error("Não foi possível identificar o ID da planilha.");
  const hash=new URLSearchParams(u.hash.startsWith("#")?u.hash.slice(1):u.hash),gid=u.searchParams.get("gid")??hash.get("gid"),published=pubId||p.includes("pub")||p.includes("pubhtml");
  let res;
  if(googleTokenActive()&&!published){
   const endpoint=new URL("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"/export");
   endpoint.searchParams.set("mimeType","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
   res=await fetch(endpoint,{headers:{Authorization:"Bearer "+googleAccessToken}});
   if(res.status===401){googleAccessToken="";googleTokenExpiresAt=0;updateGoogleAccountStatus();throw Error("A sessão Google expirou. Conecte novamente sua conta e tente ler a planilha.");}
   if(!res.ok){let detail="";try{const body=await res.json();detail=body.error?.message||"";}catch(_){}throw Error("A API do Google Drive não conseguiu exportar a planilha (HTTP "+res.status+"). "+detail);}
  }else{
   const endpoint=new URL("https://docs.google.com"+(published?(pubId?"/spreadsheets/d/e/"+encodeURIComponent(id)+"/pub":"/spreadsheets/d/"+encodeURIComponent(id)+"/pub"):"/spreadsheets/d/"+encodeURIComponent(id)+"/export"));
   endpoint.searchParams.set(published?"output":"format","xlsx");
   res=await fetch(endpoint,{mode:"cors",credentials:"omit"});
   if(!res.ok)throw Error(res.status===401||res.status===403?"A planilha parece restrita. Clique em “Conectar Conta Google” e use uma conta que tenha acesso à planilha.":"O Google não liberou a exportação pública (HTTP "+res.status+"). Conecte uma conta Google com permissão de leitura.");
  }
  if(!res.ok)throw Error("Falha ao exportar a planilha (HTTP "+res.status+").");
  const buf=await res.arrayBuffer();if(!buf.byteLength)throw Error("O Google retornou uma planilha vazia.");
  prepareWorkbook(XLSX.read(buf,{type:"array",cellDates:true}),gid,"Google Sheets");
 }catch(e){
  const msg=e.message||"Não foi possível acessar a planilha.";
  const guidance=googleTokenActive()?"Verifique se a conta conectada tem acesso de leitor à planilha e se o Client ID OAuth está autorizado para este domínio.":"Se a planilha for restrita, clique em “Conectar Conta Google” e autentique uma conta que tenha acesso. O fluxo público continua disponível para planilhas liberadas por link.";
  help.textContent=msg;
  if(e instanceof TypeError)statusBox("Falha de acesso/CORS. "+guidance,"warning");
  else statusBox(msg+" "+guidance,/restrit|privad|permiss|401|403|CORS/i.test(msg)?"warning":"error");
 }
}

let pendingWorkbook=null,pendingPreferredGid=null;
function monthDate(value,year){return parseDateOCR(value,year)?.iso||null;}
function inferredYear(wb,n){const s=[n,wb?.__quadroFileName,wb?.Props?.Title,wb?.Props?.Subject].filter(Boolean).join(" "),m=s.match(/20\d{2}/);return m?Number(m[0]):new Date().getFullYear();}
function validISODate(value){const m=String(value||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));return d.getFullYear()===Number(m[1])&&d.getMonth()===Number(m[2])-1&&d.getDate()===Number(m[3]);}
function parseSpeakerArrangement(rows,year){
 const specialTerms=["stream","assembleia","congresso","visita","celebracao","discursoespecial","reuniaoespecial","transmissaobetel"];
 const isSpecial=value=>{const n=normOCR(value);return specialTerms.some(term=>n.includes(term));};
 let h=-1,heads=[];
 for(let i=0;i<Math.min(rows.length,40);i++){
  const a=rows[i].map(normOCR);
  if(a.some(x=>["data","dia","dataevento"].includes(x))&&a.some(x=>x.includes("oradorquevem"))&&a.some(x=>x.includes("oradorquevai"))){h=i;heads=a;break;}
 }
 if(h<0)return [];
 const find=(label,start=0)=>heads.findIndex((x,i)=>i>=start&&(x===label||x.includes(label)));
 const dc=find("data"),come=find("oradorquevem"),go=find("oradorquevai");
 if(dc<0||come<0||go<0)return [];
 const c1=find("congregacao",come+1),n1=find("tema",c1+1),t1=n1>=0?n1+1:-1;
 const c2=find("congregacao",go+1),n2=find("tema",c2+1),t2=n2>=0?n2+1:-1;
 const out=[];
 for(const row of rows.slice(h+1)){
  const raw=row[dc]??"",d0=dateISO(raw),date=validISODate(d0)?d0:monthDate(raw,year);
  if(!date)continue;
  const v=i=>i>=0?String(row[i]??"").trim():"";
  let incoming=v(come),incomingCong=v(c1),outgoing=v(go),outgoingCong=v(c2);
  const specialCell=row.find(x=>isSpecial(x));let special=specialCell?String(specialCell).trim():"";
  if(isSpecial(incoming)){special=special||incoming;incoming="";}
  if(isSpecial(outgoing)){special=special||outgoing;outgoing="";}
  if(normOCR(incoming)==="local"&&incomingCong&&!isSpecial(incomingCong)){const person=incomingCong;incoming=person;incomingCong="Local";}
  if(normOCR(outgoing)==="local"&&outgoingCong&&!isSpecial(outgoingCong)){const person=outgoingCong;outgoing=person;outgoingCong="Local";}
  const incomingTheme=v(t1),outgoingTheme=v(t2),incomingNumber=v(n1),outgoingNumber=v(n2);
  if(!incoming&&!outgoing&&!special)continue;
  const d={};
  if(incoming){d.orador=incoming;if(incomingCong)d.congregacao_orador=incomingCong;if(incomingNumber)d.tema_numero=incomingNumber;if(incomingTheme)d.tema=incomingTheme;}
  if(outgoing){d.orador_sai=outgoing;if(outgoingCong)d.congregacao_destino=outgoingCong;if(outgoingNumber)d.tema_sai_numero=outgoingNumber;if(outgoingTheme)d.tema_sai=outgoingTheme;}
  if(special)d.evento_especial=special;
  out.push({data_evento:date,hora_evento:"",titulo:special||"Discurso público",detalhes:d,observacao:""});
 }
 return out;
}
function parseWitnessPublicRows(rows,year){
 const norm=normOCR,headerIndex=rows.findIndex(row=>{
  const headers=row.map(norm);
  return headers.some(x=>["data","dataevento","dia"].includes(x)||x.startsWith("datado"))&&headers.some(x=>["localmanha","localdamanha","manhalocal"].includes(x)||["nomesmanha","nomesdamanha","designadosmanha","publicadoresmanha"].includes(x));
 });
 if(headerIndex<0)return [];
 const headers=rows[headerIndex].map(norm),find=(...keys)=>headers.findIndex(h=>keys.includes(h));
 const col={
  date:find("data","dataevento","dia","datadoevento"),day:find("diasemana"),
  local_manha:find("localmanha","localdamanha","manhalocal"),nomes_manha:find("nomesmanha","nomesdamanha","designadosmanha","publicadoresmanha"),
  local_tarde:find("localtarde","localdatarde","tardelocal"),nomes_tarde:find("nomestarde","nomesdatarde","designadostarde","publicadorestarde"),
  local_tardinha:find("localtardinha","localdatardinha","tardinhalocal","localfimdetarde"),nomes_tardinha:find("nomestardinha","nomesdatardinha","designadostardinha","publicadorestardinha"),
  observacao:find("observacao")
 };
 const out=[];
 for(const row of rows.slice(headerIndex+1)){
  const raw=String(row[col.date]??"").trim(),direct=dateISO(raw),date=validISODate(direct)?direct:monthDate(raw,year);
  if(!date)continue;
  const d={subcategoria:"testemunho_publico"};
  Object.entries(col).forEach(([key,index])=>{if(index<0||key==="date")return;const value=String(row[index]??"").trim();if(value)d[key]=value;});
  if(!Object.keys(d).some(k=>!["subcategoria","dia_semana"].includes(k)))continue;
  out.push({data_evento:date,hora_evento:"",titulo:"Testemunho Público",detalhes:d,observacao:d.observacao||""});
 }
 return out;
}

function parseFieldTabular(rows,year){
 const normalize=normOCR;
 const headerIndex=rows.findIndex(row=>{
  const headers=row.map(normalize);
  const hasDate=headers.some(x=>["data","dia","datadia","dataevento","datadoevento"].includes(x)||x.startsWith("datado"));
  return hasDate&&headers.some(x=>x==="hora"||x.startsWith("hora"))&&headers.some(x=>x.includes("dirigente"));
 });
 if(headerIndex<0)return [];
 const headers=rows[headerIndex].map(normalize);
 const find=(...terms)=>headers.findIndex(value=>terms.some(term=>value===term||value.includes(term)));
 const columns={
  date:find("data","dia","datadia","dataevento","datadoevento"),
  time:find("hora"),
  leader:find("dirigente"),
  place:find("local"),
  group:find("grupo"),
  note:find("observacao")
 };
 if(columns.date<0||columns.time<0||columns.leader<0)return [];
 const output=[];
 for(const row of rows.slice(headerIndex+1)){
  const raw=String(row[columns.date]??"").trim();
  const direct=dateISO(raw);
  const date=validISODate(direct)?direct:monthDate(raw,year);
  if(!date)continue;
  const value=index=>index>=0?String(row[index]??"").trim():"";
  const hora=value(columns.time).replace(/\s+/g,"");
  const dirigente=value(columns.leader);
  const local=value(columns.place);
  let observacao=value(columns.note);
  let grupo=value(columns.group);
  const groupPrefix=observacao.match(/^\s*GRUPO\s+(.+?)\s*[-—]\s*/i);
  if(groupPrefix){if(!grupo)grupo=groupPrefix[1].trim();observacao=observacao.slice(groupPrefix[0].length).trim();}
  const detalhes={tipo_campo:"campo"};
  if(dirigente)detalhes.dirigente=dirigente;
  if(local)detalhes.local_saida=local;
  if(grupo)detalhes.grupo_campo_nome=grupo;
  if(observacao)detalhes.observacao=observacao;
  if(!hora&&!dirigente&&!local&&!grupo&&!observacao)continue;
  output.push({data_evento:date,hora_evento:hora,titulo:"",detalhes,observacao});
 }
 return output;
}

function parseFieldHybrid(rows,year){
 const out=[],dates=[];
 rows.forEach((r,ri)=>r.forEach((cell,c)=>{const iso=monthDate(cell,year);if(iso)dates.push({r:ri,c,iso});}));
 const timePattern=/\b\d{1,2}\s*[:h]\s*\d{2}\b/i;
 for(const x of dates){
  const vals=[];
  for(let r=x.r+1;r<Math.min(rows.length,x.r+9);r++){
   const value=String(rows[r]?.[x.c]??"").trim();
   if(value)vals.push(value);
  }
  if(!vals.length)continue;
  const ti=vals.findIndex(v=>timePattern.test(v));
  const hora=ti>=0?vals[ti].replace(/\s+/g,"").replace(/h/i,":"):"";
  const rest=vals.filter((v,i)=>i!==ti),d={};
  if(rest[0])d.dirigente=rest[0];
  if(rest[1])d.local_saida=rest[1];
  if(rest[2])d.observacao=rest.slice(2).join(" · ");
  if(hora||d.dirigente||d.local_saida||d.observacao)out.push({data_evento:x.iso,hora_evento:hora,titulo:"",detalhes:d,observacao:d.observacao||""});
 }
 const seen=new Set(out.map(x=>x.data_evento+"|"+x.hora_evento));
 const hi=rows.findIndex(r=>{const a=r.map(normOCR);return a.some(x=>["dia","data","dataevento"].includes(x))&&a.some(x=>x.includes("hora"))&&a.some(x=>x.includes("dirigente"));});
 if(hi>=0){
  const a=rows[hi].map(normOCR),c={date:a.findIndex(x=>["dia","data","dataevento"].includes(x)),time:a.findIndex(x=>x.includes("hora")),leader:a.findIndex(x=>x.includes("dirigente")),place:a.findIndex(x=>x.includes("local")),note:a.findIndex(x=>x.includes("observacao"))};
  for(const row of rows.slice(hi+1)){
   const raw=row[c.date]??"",v=dateISO(raw),date=validISODate(v)?v:monthDate(raw,year);
   if(!date)continue;
   const hora=c.time>=0?String(row[c.time]??"").trim():"",d={};
   if(c.leader>=0&&String(row[c.leader]??"").trim())d.dirigente=String(row[c.leader]).trim();
   if(c.place>=0&&String(row[c.place]??"").trim())d.local_saida=String(row[c.place]).trim();
   if(c.note>=0&&String(row[c.note]??"").trim())d.observacao=String(row[c.note]).trim();
   if(!hora&&!d.dirigente&&!d.local_saida&&!d.observacao)continue;
   const key=date+"|"+hora;if(seen.has(key))continue;
   out.push({data_evento:date,hora_evento:hora,titulo:"",detalhes:d,observacao:d.observacao||""});seen.add(key);
  }
 }
 return out;
}
function parseSelectedSheet(wb,i){const name=wb.SheetNames[i],sheet=wb.Sheets[name],rows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:"",raw:false}),year=inferredYear(wb,name);if(cat()==="campo"){const witness=parseWitnessPublicRows(rows,year);if(witness.length)return witness;const tabular=parseFieldTabular(rows,year);if(tabular.length)return tabular;const p=parseFieldHybrid(rows,year);if(p.length)return p;}if(cat()==="fim_de_semana"){const p=parseSpeakerArrangement(rows,year);if(p.length)return p;}return XLSX.utils.sheet_to_json(sheet,{defval:""}).map(normalize);}
function prepareWorkbook(wb,gid,source){pendingWorkbook=wb;pendingPreferredGid=gid==null?null:String(gid);const s=$("#source-sheet-select"),picker=$("#sheet-picker");s.innerHTML="";wb.SheetNames.forEach((name,i)=>{const meta=wb.Workbook?.Sheets?.[i]||{},o=document.createElement("option");o.value=String(i);o.textContent=name+(meta.Hidden?" (oculta)":"");o.dataset.gid=String(meta.sheetId??"");s.append(o);});const preferred=pendingPreferredGid===null?-1:wb.SheetNames.findIndex((_,i)=>String(wb.Workbook?.Sheets?.[i]?.sheetId??"")===pendingPreferredGid);s.value=String(preferred>=0?preferred:0);picker.hidden=false;$("#google-sheet-help").textContent=source+" carregado: "+wb.SheetNames.length+" aba(s). Selecione a aba e gere a prévia.";}
function loadSelectedSheet(){if(!pendingWorkbook)return fail("Carregue primeiro um arquivo ou link do Google Sheets.");const i=Number($("#source-sheet-select").value),name=pendingWorkbook.SheetNames[i];if(!name)return fail("Selecione uma aba válida.");const p=parseSelectedSheet(pendingWorkbook,i);if(!p.length)throw Error("A aba “"+name+"” não contém registros reconhecíveis.");showRows(p);$("#google-sheet-help").textContent="Prévia gerada da aba “"+name+"”. Revise os selos antes de publicar.";}

function initImporter(options){
 deps=options;
 document.addEventListener("quadrocong:publishers-updated",()=>{if($("#import-preview")&&!$("#import-preview").hidden){$("#preview-cards").querySelectorAll("datalist").forEach(x=>x.remove());$("#preview-cards").insertAdjacentHTML("beforeend",publisherDatalists());}});
 const categorySelect=$("#import-category");
 categorySelect.innerHTML=Object.keys(deps.app().categories).map(k=>'<option value="'+k+'">'+esc(deps.app().categories[k])+'</option>').join("");
 categorySelect.value=deps.getCategory();
 buildExtraImportOptions();
 // Listener direto e delegação: cobre tanto o botão atual quanto renderizações dinâmicas.
 $("#open-importer")?.addEventListener("click",openImporter);
 if(!document.documentElement.dataset.importerDelegation){
  document.addEventListener("click",e=>{
   const trigger=e.target.closest?.("#open-importer");
   if(trigger){e.preventDefault();e.stopPropagation();openImporter();}
  });
  document.documentElement.dataset.importerDelegation="ready";
 }
 $("#close-importer").addEventListener("click",()=>$("#importer-dialog").close());
 $("#import-category").addEventListener("change",()=>{rows=[];render();});
 $(".import-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-import-tab]");if(!b)return;const t=b.dataset.importTab;document.querySelectorAll("[data-import-tab]").forEach(x=>x.classList.toggle("active",x===b));$("#import-sheet-panel").hidden=t!=="sheet";$("#import-image-panel").hidden=t!=="image";$("#import-pdf-panel").hidden=t!=="pdf";$("#import-google-panel").hidden=t!=="google";});
 $("#download-template").addEventListener("click",template);
 $("#sheet-file").addEventListener("change",e=>{e.preventDefault();e.stopPropagation();const file=e.currentTarget.files?.[0];if(file)readSheet(file);});
 $("#load-selected-sheet").addEventListener("click",()=>{try{loadSelectedSheet();}catch(e){fail(e.message||"Não foi possível interpretar a aba.");}});
 $("#source-sheet-select").addEventListener("change",()=>{$("#import-preview").hidden=true;});
 $("#image-file").addEventListener("change",e=>{e.preventDefault();e.stopPropagation();const file=e.currentTarget.files?.[0];if(file)readImage(file);});
 $("#pdf-file").addEventListener("change",e=>{e.preventDefault();e.stopPropagation();const file=e.currentTarget.files?.[0];if(file)readPdf(file);});
 $("#connect-google-account").addEventListener("click",()=>{try{connectGoogleAccount();}catch(e){statusBox(e.message||"Não foi possível iniciar o login Google.","warning");}});
 $("#disconnect-google-account").addEventListener("click",disconnectGoogleAccount);
 updateGoogleAccountStatus();
 $("#import-google-sheet").addEventListener("click",()=>{const url=$("#google-sheet-url").value.trim();if(!url)return fail("Cole o link da planilha Google.");readGoogleSheet(url);});
 $("#importer-dialog").addEventListener("paste",e=>{const it=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith("image/"));if(it){e.preventDefault();readImage(it.getAsFile());}});
 $("#preview-cards").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){rows=collect();rows.splice(Number(b.dataset.remove),1);render();}});
 $("#preview-cards").addEventListener("change",()=>{rows=collect();render();});
 $("#add-preview-row").addEventListener("click",()=>{rows=collect();rows.push({data_evento:"",hora_evento:"",titulo:"",detalhes:{},observacao:""});render();});
 $("#publish-import").addEventListener("click",async()=>{
 if(busy)return;
 rows=dedupeRows(collect());render();if(!rows.length)return;
 const invalid=rows.map((item,index)=>({item,index})).filter(({item})=>!validISODate(item.data_evento));
 if(invalid.length){
  const headings=[];
  invalid.forEach(({index})=>{const card=$("#preview-cards").querySelector('[data-row="'+index+'"]'),dateInput=card?.querySelector('[data-key="data_evento"]'),heading=card?.querySelector(".preview-card-head span")?.textContent||"Registro "+(index+1);headings.push(heading);if(dateInput){dateInput.classList.add("import-date-invalid");dateInput.setAttribute("aria-invalid","true");dateInput.style.border="2px solid #d94b3d";dateInput.style.boxShadow="0 0 0 3px rgba(217,75,61,.15)";}});
  const first=invalid[0],firstCard=$("#preview-cards").querySelector('[data-row="'+first.index+'"]'),firstInput=firstCard?.querySelector('[data-key="data_evento"]');if(firstInput){firstInput.scrollIntoView({behavior:"smooth",block:"center"});firstInput.focus({preventScroll:true});}
  return fail("Data vazia ou inválida em: "+headings.join(", ")+". Informe as datas indicadas antes de publicar.");
 }
 const button=$("#publish-import"),original=button.innerHTML;busy=true;button.disabled=true;button.textContent="Salvando...";$("#import-error").hidden=true;
 try{const c=deps.getCredentials();const n=await deps.rpc("quadrocong_salvar_lote",{p_codigo:c.codigo,p_pin:c.pin,p_categoria:cat(),p_itens:rows});await deps.app().reload();deps.feedback?.("✓ "+(n||rows.length)+" programação(ões) publicadas com sucesso!","success",3500);button.textContent="✓ Salvo!";rows=[];render();setTimeout(()=>{button.innerHTML=original;button.disabled=false;},2000);setTimeout(()=>{$("#importer-dialog").close();},3500);}
 catch(e){fail(e.message||"Não foi possível publicar.");deps.feedback?.("⚠ "+(e.message||"Não foi possível publicar."),"error",6000);button.innerHTML=original;button.disabled=false;}
 finally{busy=false;}
});
}
export {initImporter};
