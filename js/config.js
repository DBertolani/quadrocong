/**
 * Configuração do Supabase — QuadroCong.
 * Homologação: cole aqui URL e anon key do projeto deab-homologacao.
 * Produção: substitua pelos dados do projeto Supabase de produção.
 * Nunca use service_role neste arquivo: ele é público no navegador.
 */
export const SUPABASE_URL = "https://ywybqrunxreaencndztg.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3eWJxcnVueHJlYWVuY25kenRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MzA3ODcsImV4cCI6MjExMDUwNjc4N30.8rW5hp3Bq0CYJYXumScURkdkZyQU7INzbRta8u2lF9w";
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
