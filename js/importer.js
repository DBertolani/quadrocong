import "./app.js";
const $=s=>document.querySelector(s);
let deps=null,rows=[],busy=false;
const esc=v=>deps.app().escapeHtml(v),cat=()=>$("#import-category").value||deps.getCategory();
const fields={
 campo:[["dirigente","Dirigente"],["local_saida","Local de saída"],["observacao","Observação"]],
 reuniao_meio_semana:[["presidente","Presidente"],["tesouros","Tesouros"],["ministerio","Ministério"],["vida_crista","Vida Cristã"],["estudo_dirigente","Estudo bíblico — Dirigente"],["estudo_leitor","Estudo bíblico — Leitor"],["observacao","Observação"]],
 fim_de_semana:[["presidente","Presidente"],["orador","Orador"],["congregacao_orador","Congregação do orador"],["tema","Tema"],["sentinela_dirigente","A Sentinela — Dirigente"],["sentinela_leitor","A Sentinela — Leitor"],["observacao","Observação"]],
 designacoes_mecanicas:[["presidencia","Presidência"],["suporte_video","Suporte de Vídeo / JW Library"],["indicador_auditorio","Indicador Auditório"],["indicador_entrada","Indicador Entrada"],["camera","Câmera"],["extras","Microfone / Som"],["observacao","Observação"]],
 escalas:[["periodo","Período"],["equipe","Equipe / Grupo"],["tarefa","Tarefa"],["observacao","Observação"]]
};
const cols=()=>[["data_evento","Data (AAAA-MM-DD)"],["hora_evento","Hora"],["titulo","Título"],...fields[cat()].filter(x=>x[0]!=="observacao"),["observacao","Observação"]];
function dateISO(v){
 if(v instanceof Date&&!isNaN(v))return v.getFullYear()+"-"+String(v.getMonth()+1).padStart(2,"0")+"-"+String(v.getDate()).padStart(2,"0");
 if(typeof v==="number"&&XLSX.SSF){const p=XLSX.SSF.parse_date_code(v);if(p)return p.y+"-"+String(p.m).padStart(2,"0")+"-"+String(p.d).padStart(2,"0");}
 const s=String(v??"").trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0");
 m=s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);if(m){let y=m[3]?Number(m[3]):new Date().getFullYear();if(y<100)y+=2000;return y+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");}return s;
}
function normalize(raw){
 const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
 const find=(...keys)=>{const k=Object.keys(raw).find(x=>keys.includes(norm(x)));return k===undefined?"":raw[k];};
 const d={};fields[cat()].forEach(([key,label])=>{const v=find(norm(label),norm(key));if(v!==""&&v!=null)d[key]=String(v).trim();});
 return {data_evento:dateISO(find("dataevento","data")),hora_evento:String(find("hora","horaevento")||"").trim(),titulo:String(find("titulo","atividade")||"").trim(),detalhes:d,observacao:d.observacao||""};
}
function showRows(a){rows=a.filter(x=>x&&Object.values(x).some(v=>String(v??"").trim())).map(x=>({...x,detalhes:{...(x.detalhes||{})}}));render();}
function render(){
 $("#import-preview").hidden=!rows.length;$("#preview-count").textContent=rows.length+" registro(s) para revisar. Edite os campos antes de publicar.";
 $("#preview-cards").innerHTML=rows.map((r,i)=>'<article class="preview-card" data-row="'+i+'"><div class="preview-card-head"><span>Registro '+(i+1)+'</span><button class="remove-preview" type="button" data-remove="'+i+'">Remover</button></div>'+cols().map(([k,label])=>{const v=k==="data_evento"?r.data_evento:k==="hora_evento"?r.hora_evento:k==="titulo"?r.titulo:k==="observacao"?r.observacao:r.detalhes[k]||"";return '<label class="preview-field '+(["titulo","observacao"].includes(k)?"full":"")+'">'+esc(label)+'<input data-key="'+k+'" value="'+esc(v)+'" '+(k==="data_evento"?'type="date" required':'type="text"')+'></label>';}).join("")+'</article>').join("");
}
function collect(){return [...$("#preview-cards").querySelectorAll(".preview-card")].map(card=>{const d={},r={data_evento:"",hora_evento:"",titulo:"",observacao:"",detalhes:d};card.querySelectorAll("[data-key]").forEach(el=>{const k=el.dataset.key;if(["data_evento","hora_evento","titulo","observacao"].includes(k))r[k]=el.value.trim();else if(el.value.trim())d[k]=el.value.trim();});return r;});}
function fail(msg){$("#import-error").textContent=msg;$("#import-error").hidden=false;}
function template(){const headers=cols(),o={};headers.forEach(([k])=>o[k]=k==="data_evento"?"2026-12-01":"Exemplo "+k);const ws=XLSX.utils.json_to_sheet([o],{header:headers.map(x=>x[0])});ws["!cols"]=headers.map(x=>({wch:Math.max(16,x[1].length+3)}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,cat());XLSX.writeFile(wb,"QuadroCong-modelo-"+cat()+".xlsx");}
async function readSheet(file){try{const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});const raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:""});if(!raw.length)throw Error("A planilha não contém registros.");showRows(raw.map(normalize));}catch(e){fail(e.message||"Erro ao ler planilha.");}}
function parseOCR(text){
 const out=[];text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).forEach(line=>{const m=line.match(/\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/);if(!m)return;const rest=line.replace(m[0],"").replace(/^\s*[-|:]\s*/,"");let p=rest.split(/\s{2,}|\t+|\s+\|\s+/).map(x=>x.trim()).filter(Boolean);if(p.length===1&&rest.includes("|"))p=rest.split("|").map(x=>x.trim());const d={};fields[cat()].forEach(([k],i)=>{if(p[i])d[k]=p[i];});out.push({data_evento:dateISO(m[0]),hora_evento:"",titulo:"",detalhes:d,observacao:d.observacao||""});});return out;
}
async function readImage(file){
 $("#ocr-progress-wrap").hidden=false;$("#ocr-progress").value=0;$("#ocr-percent").textContent="0%";
 try{const result=await Tesseract.recognize(file,"por",{logger:m=>{if(m.status)$("#ocr-status").textContent=m.status;if(m.progress!=null){const n=Math.round(m.progress*100);$("#ocr-progress").value=n;$("#ocr-percent").textContent=n+"%";}}});const found=parseOCR(result.data.text||"");if(!found.length)throw Error("Não encontrei linhas com datas. Tente uma imagem mais nítida ou use a planilha.");showRows(found);}
 catch(e){fail(e.message||"Falha no OCR.");}
}
function initImporter(options){
 deps=options;$("#import-category").innerHTML=Object.keys(deps.app().categories).map(k=>'<option value="'+k+'">'+esc(deps.app().categories[k])+'</option>').join("");$("#import-category").value=deps.getCategory();
 $("#open-importer").addEventListener("click",()=>{$("#import-category").value=deps.getCategory();$("#importer-dialog").showModal();});
 $("#close-importer").addEventListener("click",()=>$("#importer-dialog").close());
 $("#import-category").addEventListener("change",()=>{rows=[];render();});
 document.querySelectorAll("[data-import-tab]").forEach(b=>b.addEventListener("click",()=>{const t=b.dataset.importTab;document.querySelectorAll("[data-import-tab]").forEach(x=>x.classList.toggle("active",x===b));$("#import-sheet-panel").hidden=t!=="sheet";$("#import-image-panel").hidden=t!=="image";}));
 $("#download-template").addEventListener("click",template);
 $("#sheet-file").addEventListener("change",e=>{if(e.target.files[0])readSheet(e.target.files[0]);e.target.value="";});
 $("#image-file").addEventListener("change",e=>{if(e.target.files[0])readImage(e.target.files[0]);e.target.value="";});
 $("#importer-dialog").addEventListener("paste",e=>{const it=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith("image/"));if(it){e.preventDefault();readImage(it.getAsFile());}});
 $("#preview-cards").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){rows=collect();rows.splice(Number(b.dataset.remove),1);render();}});
 $("#preview-cards").addEventListener("change",()=>{rows=collect();});
 $("#add-preview-row").addEventListener("click",()=>{rows=collect();rows.push({data_evento:"",hora_evento:"",titulo:"",detalhes:{},observacao:""});render();});
 $("#publish-import").addEventListener("click",async()=>{if(busy)return;rows=collect();if(!rows.length)return;if(rows.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x.data_evento)))return fail("Corrija a data de todos os registros antes de publicar.");busy=true;$("#publish-import").disabled=true;$("#import-error").hidden=true;try{const c=deps.getCredentials();const n=await deps.rpc("quadrocong_salvar_lote",{p_codigo:c.codigo,p_pin:c.pin,p_categoria:cat(),p_itens:rows});await deps.app().reload();deps.app().notify((n||rows.length)+" registro(s) publicado(s).");rows=[];render();$("#importer-dialog").close();}catch(e){fail(e.message||"Não foi possível publicar.");}finally{busy=false;$("#publish-import").disabled=false;}});
}
export {initImporter};
