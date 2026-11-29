/**
 * Configuração do Supabase — QuadroCong.
 * Homologação: cole aqui URL e anon key do projeto deab-homologacao.
 * Produção: substitua pelos dados do projeto Supabase de produção.
 * Nunca use service_role neste arquivo: ele é público no navegador.
 */
export const SUPABASE_URL = "https://ywybqrunxreaencndztg.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_3MB32qjyJD1IMrUHC9KEzA_t2e5L-tP";
export const APP_CONFIG = Object.freeze({
  nome: "QuadroCong",
  versao: "1.0.0",
  categorias: {
    campo: "Campo",
    reuniao_meio_semana: "Reunião Meio de Semana",
    fim_de_semana: "Fim de Semana",
    designacoes_mecanicas: "Partes Mecânicas",
    escalas: "Escalas Gerais"
  }
});
