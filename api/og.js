const fs = require("fs");
const path = require("path");
const SUPABASE_URL = process.env.SUPABASE_URL || "https://ywybqrunxreaencndztg.supabase.co";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3eWJxcnVueHJlYWVuY25kenRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MzA3ODcsImV4cCI6MjExMDUwNjc4N30.8rW5hp3Bq0CYJYXumScURkdkZyQU7INzbRta8u2lF9w";
const OG_IMAGE = "https://cong.deab.com.br/og-image.png?v=20261202d";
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
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function routeParts(req) {
  const query = req.query || {};
  let pathname = "";
  try {
    pathname = new URL(req.url || "/", "https://cong.deab.com.br").pathname;
  } catch (_) {}
  const segments = pathname.split("/").filter(Boolean);
  return {
    codigo: String(first(query.codigo) || segments[0] || "").trim().toLowerCase(),
    aba: String(first(query.aba) || segments[1] || "").trim().toLowerCase(),
    subaba: String(first(query.subaba) || segments[2] || "").trim().toLowerCase()
  };
}

function replaceMeta(html, attribute, key, content) {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(
    '<meta\\b(?=[^>]*\\b' + attribute + '="' + key + '")[^>]*>',
    "i"
  );
  const tag = '<meta ' + attribute + '="' + key + '" content="' + escaped + '">';
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", "  " + tag + "\n</head>");
}

function replaceCanonical(html, url) {
  const tag = '<link rel="canonical" href="' + escapeHtml(url) + '">';
  const pattern = /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace("</head>", "  " + tag + "\n</head>");
}

function canonicalUrl(codigo, aba, subaba) {
  return "https://cong.deab.com.br/" +
    [codigo, aba, subaba].filter(Boolean).map(encodeURIComponent).join("/");
}

function applyMetadata(html, cong, codigo, aba, subaba) {
  const label = ABA_LABELS[aba] || "";
  const title = (label ? label + " · " : "") + cong.nome + " — Programação Semanal";
  const description = "Confira a programação atualizada de Reunião Meio de Semana, Pregação, Discursos Públicos e Designações da " +
    cong.nome + (cong.cidade_uf ? " (" + cong.cidade_uf + ")" : "") + ".";
  const canonical = canonicalUrl(codigo, aba, subaba);

  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i,
    "<title>" + escapeHtml(title) + "</title>");
  html = replaceMeta(html, "name", "description", description);
  html = replaceCanonical(html, canonical);
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:url", canonical);
  html = replaceMeta(html, "property", "og:image", OG_IMAGE);
  html = replaceMeta(html, "property", "og:image:secure_url", OG_IMAGE);
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:url", canonical);
  html = replaceMeta(html, "name", "twitter:image", OG_IMAGE);
  return html;
}

function readIndex() {
  const candidates = [
    path.join(process.cwd(), "index.html"),
    path.join(__dirname, "..", "index.html")
  ];
  for (const candidate of candidates) {
    try { return fs.readFileSync(candidate, "utf8"); } catch (_) {}
  }
  throw new Error("index.html não encontrado no pacote da função.");
}

module.exports = async function handler(req, res) {
  let html;
  try {
    html = readIndex();
  } catch (error) {
    console.error("QuadroCong OG:", error);
    res.setHeader("X-QuadroCong-OG", "miss:root");
    return res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").send("");
  }

  const { codigo, aba, subaba } = routeParts(req);
  const send = (body) => res.status(200)
    .setHeader("Content-Type", "text/html; charset=utf-8")
    .send(body);

  if (!codigo || !/^[a-z0-9_-]+$/.test(codigo)) {
    res.setHeader("X-QuadroCong-OG", "miss:" + (codigo || "root"));
    return send(html);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    let response;
    try {
      response = await fetch(SUPABASE_URL + "/rest/v1/rpc/quadrocong_obter_publica", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: "Bearer " + SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ p_codigo: codigo }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      res.setHeader("X-QuadroCong-OG", "miss:" + codigo);
      return send(html);
    }
    const raw = await response.json();
    const cong = Array.isArray(raw) ? raw[0] : raw;
    if (!cong || !cong.nome) {
      res.setHeader("X-QuadroCong-OG", "miss:" + codigo);
      return send(html);
    }

    res.setHeader("X-QuadroCong-OG", "hit:" + codigo);
    return send(applyMetadata(html, cong, codigo, aba, subaba));
  } catch (error) {
    console.error("QuadroCong OG:", error);
    res.setHeader("X-QuadroCong-OG", "miss:" + codigo);
    return send(html);
  }
};
