const fs = require("fs");
const path = require("path");

// Credenciais públicas idênticas às importadas de js/config.js no navegador.
const SUPABASE_URL = "https://ywybqrunxreaencndztg.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJIUzI1NiIsInJlZiI6Inl3YnlxcnVueHJlYWVuY25kenRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MzA3ODcsImV4cCI6MjExMDUwNjc4N30.8rW5hp3Bq0CYJYXumScURkdkZyQU7INzbRta8u2lF9w";
const OG_IMAGE = "https://cong.deab.com.br/og-image.png?v=20261202";
const ABA_LABELS = {
  mwb: "MWB",
  pregacao: "Pregação",
  "fim-de-semana": "Fim de Semana",
  mecanicas: "Partes Mecânicas",
  escalas: "Escalas"
};

function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function replaceMeta(html, attribute, key, content) {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(
    '<meta\\b(?=[^>]*\\b' + attribute + '="' + key + '")[^>]*>',
    "i"
  );
  const tag = '<meta ' + attribute + '="' + key + '" content="' + escaped + '">';
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", "  " + tag + "\n</head>");
}
function buildCanonicalUrl(codigo, aba, subaba) {
  return "https://cong.deab.com.br/" +
    [codigo, aba, subaba].filter(Boolean).map(encodeURIComponent).join("/");
}

function applySocialMetadata(html, congregation, codigo, aba, subaba) {
  const abaLabel = ABA_LABELS[aba] || "";
  const title = (abaLabel ? abaLabel + " · " : "") +
    congregation.nome + " — Programação Semanal";
  const description = "Confira a programação atualizada de Reunião Meio de Semana, Pregação, Discursos Públicos e Designações da " +
    congregation.nome +
    (congregation.cidade_uf ? " (" + congregation.cidade_uf + ")" : "") + ".";
  const canonical = buildCanonicalUrl(codigo, aba, subaba);

  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i,
    "<title>" + escapeHtml(title) + "</title>");
  html = replaceMeta(html, "name", "description", description);
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:url", canonical);
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:url", canonical);
  html = replaceMeta(html, "property", "og:image", OG_IMAGE);
  html = replaceMeta(html, "property", "og:image:secure_url", OG_IMAGE);
  html = replaceMeta(html, "name", "twitter:image", OG_IMAGE);
  return html;
}

module.exports = async function handler(req, res) {
  const indexPath = path.join(process.cwd(), "index.html");
  let originalHtml;

  try {
    originalHtml = fs.readFileSync(indexPath, "utf8");
  } catch (error) {
    console.error("QuadroCong: falha ao ler index.html.", error);
    return res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").send("");
  }

  const codigo = String(first(req.query && req.query.codigo) || "").trim().toLowerCase();
  const aba = String(first(req.query && req.query.aba) || "").trim().toLowerCase();
  const subaba = String(first(req.query && req.query.subaba) || "").trim().toLowerCase();
  const send = (html) => res.status(200)
    .setHeader("Content-Type", "text/html; charset=utf-8")
    .send(html);

  if (!codigo || codigo.includes(".") || !/^[a-z0-9-]+$/.test(codigo)) {
    return send(originalHtml);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    let response;

    try {
      response = await fetch(
        SUPABASE_URL + "/rest/v1/rpc/quadrocong_obter_publica",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_ANON_KEY,
            Authorization: "Bearer " + SUPABASE_ANON_KEY
          },
          body: JSON.stringify({ p_codigo: codigo }),
          signal: controller.signal
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) return send(originalHtml);
    const payload = await response.json();
    const congregation = Array.isArray(payload) ? payload[0] : payload;
    if (!congregation || !congregation.nome) return send(originalHtml);

    return send(applySocialMetadata(originalHtml, congregation, codigo, aba, subaba));
  } catch (error) {
    console.error("QuadroCong: falha nos metadados sociais.", error);
    return send(originalHtml);
  }
};
