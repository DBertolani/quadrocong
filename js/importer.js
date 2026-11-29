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
const headerAliases={
 data_evento:["data","datas","date"],
 hora_evento:["hora","horario"],
 dirigente:["dirigente"],local_saida:["local","localdesaida","territorio","territ"],
 presidente:["presidente"],tesouros:["tesouros"],ministerio:["ministerio"],vida_crista:["vidacrista"],
 estudo_dirigente:["dirigenteestudobiblico","estudodirigente"],estudo_leitor:["leitor","estudoleitor"],
 orador:["orador"],congregacao_orador:["congregacao","congregacaodoorador"],tema:["tema"],
 sentinela_dirigente:["sentinela","dirigentesentinela"],sentinela_leitor:["leitordasentinela"],
 presidencia:["presidencia","presid"],suporte_video:["suportedevideo","video","jwlibrary"],
 indicador_auditorio:["indicadorauditorio","auditorio"],indicador_entrada:["indicadorentrada","entrada"],
 camera:["camera"],extras:["microfone","som"],periodo:["periodo"],equipe:["equipe","grupo"],
 tarefa:["tarefa"],observacao:["observacao"],titulo:["titulo","atividade"]
};
const cleanEdge=s=>String(s||"").replace(/^[\s|_.:;,-]+|[\s|_.:;,-]+$/g,"").replace(/\s{2,}/g," ").trim();
const normOCR=s=>String(s||"").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
function parseDateOCR(s){
 const m=String(s||"").match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/);
 if(!m)return null;
 let day=Number(m[1]),month=Number(m[2]),year=Number(m[3]);if(year<100)year+=2000;
 const d=new Date(year,month-1,day);
 if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return null;
 return {iso:year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0"),raw:m[0]};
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
 const defs=[["data_evento",headerAliases.data_evento],...fields[cat()].map(([key])=>[key,headerAliases[key]||[key]])];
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
 const candidates=lines.filter(line=>parseDateOCR(line.text));
 const gaps=[];
 for(const line of candidates){const ws=line.words;for(let i=1;i<ws.length;i++){const gap=ws[i].bbox.x0-ws[i-1].bbox.x1;if(gap>0)gaps.push(gap);}}
 gaps.sort((a,b)=>a-b);const median=gaps.length?gaps[Math.floor(gaps.length/2)]:0;
 const threshold=Math.max(18,median*2.2);
 const centers=[];
 for(const line of candidates){
  const ws=line.words;let group=[];
  for(let i=0;i<ws.length;i++){
   if(group.length&&ws[i].bbox.x0-ws[i-1].bbox.x1>threshold){const x0=Math.min(...group.map(w=>w.bbox.x0)),x1=Math.max(...group.map(w=>w.bbox.x1));centers.push((x0+x1)/2);group=[];}
   group.push(ws[i]);
  }
  if(group.length){const x0=Math.min(...group.map(w=>w.bbox.x0)),x1=Math.max(...group.map(w=>w.bbox.x1));centers.push((x0+x1)/2);}
 }
 if(!centers.length)return [];
 centers.sort((a,b)=>a-b);const clusters=[];
 for(const x of centers){const last=clusters[clusters.length-1];if(last&&Math.abs(x-last.mean)<threshold){last.values.push(x);last.mean=last.values.reduce((s,v)=>s+v,0)/last.values.length;}else clusters.push({mean:x,values:[x]});}
 const keys=["data_evento",...fields[cat()].map(x=>x[0])];
 return clusters.slice(0,keys.length).map((x,i)=>({key:keys[i],xCenter:x.mean})).sort((a,b)=>a.xCenter-b.xCenter);
}
function cellsFromLine(line,columns){
 const bounds=columns.map((c,i)=>({key:c.key,min:i===0?-Infinity:(columns[i-1].xCenter+c.xCenter)/2,max:i===columns.length-1?Infinity:(c.xCenter+columns[i+1].xCenter)/2}));
 const cells={};bounds.forEach(b=>cells[b.key]=[]);
 for(const word of line.words){const x=word._xc;const b=bounds.find(v=>x>=v.min&&x<v.max);if(b)cells[b.key].push(word.text);}
 return Object.fromEntries(Object.entries(cells).map(([k,v])=>[k,cleanEdge(v.join(" "))]));
}
function parseOCRWords(words){
 const lines=groupOCRLines(words);if(!lines.length)return [];
 let columns=findHeaderColumns(lines);if(!columns.length)columns=inferColumnsFromGaps(lines);
 if(!columns.some(c=>c.key==="data_evento"))columns=[{key:"data_evento",xCenter:lines.flatMap(l=>l.words).reduce((m,w)=>Math.min(m,w.bbox.x0),Infinity)},...columns].sort((a,b)=>a.xCenter-b.xCenter);
 const out=[];
 for(const line of lines){
  const date=parseDateOCR(line.text);if(!date)continue;
  const cells=cellsFromLine(line,columns);const details={};
  fields[cat()].forEach(([key])=>{const value=cleanEdge(cells[key]);if(value)details[key]=value;});
  out.push({data_evento:date.iso,hora_evento:cleanEdge(cells.hora_evento),titulo:cleanEdge(cells.titulo),detalhes:details,observacao:details.observacao||""});
 }
 return out;
}
async function preprocessImage(file){
 const bitmap=await createImageBitmap(file);const scale=bitmap.width<1800?2:1;
 const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
 const image=ctx.getImageData(0,0,canvas.width,canvas.height),data=image.data;
 for(let i=0;i<data.length;i+=4){
  const gray=0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];
  // Limiar adaptativo suave: preserva traços escuros e remove linhas cinzas claras.
  const threshold=gray<150?0:gray>218?255:Math.round((gray-150)/68*255);
  data[i]=data[i+1]=data[i+2]=threshold;data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
 return canvas;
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
 const progress=$("#ocr-progress-wrap");
 let worker=null;
 $("#import-error").hidden=true;
 progress.hidden=false;$("#ocr-progress").value=0;$("#ocr-percent").textContent="0%";
 try{
  $("#ocr-status").textContent="Preparando imagem…";
  const canvas=await preprocessImage(file);
  const logger=m=>{
   if(m.status)$("#ocr-status").textContent=m.status;
   if(m.progress!=null){const n=Math.round(m.progress*100);$("#ocr-progress").value=n;$("#ocr-percent").textContent=n+"%";}
  };
  worker=await Tesseract.createWorker("por",1,{logger});
  const result=await worker.recognize(canvas,{}, {blocks:true});
  const words=[];
  for(const block of (result.data?.blocks||[])){
   for(const para of (block.paragraphs||[])){
    for(const line of (para.lines||[])){
     for(const word of (line.words||[])){
      if(word&&word.text&&word.text.trim()&&word.bbox)words.push(word);
     }
    }
   }
  }
  let found=words.length?parseOCRWords(words):[];
  if(!found.length)found=parseOCRTextFallback(result.data?.text||"");
  if(!found.length)throw new Error("O OCR terminou, mas não encontrou nenhuma linha com data válida. Tente uma imagem mais nítida ou importe uma planilha.");
  showRows(found);
  $("#ocr-status").textContent="Leitura concluída: "+found.length+" linha(s) encontrada(s).";
 }catch(err){
  const message=err?.message||"Ocorreu uma falha inesperada durante a leitura da imagem.";
  fail("Não foi possível concluir a leitura da imagem. "+message);
  $("#ocr-status").textContent="Falha na leitura do OCR.";
 }finally{
  if(worker){try{await worker.terminate();}catch(terminateError){console.warn("Falha ao encerrar worker OCR:",terminateError);}}
  progress.hidden=true;
 }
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
