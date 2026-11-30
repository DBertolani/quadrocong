/**
 * Configuração do Supabase — QuadroCong.
 * Homologação: cole aqui URL e anon key do projeto deab-homologacao.
 * Produção: substitua pelos dados do projeto Supabase de produção.
 * Nunca use service_role neste arquivo: ele é público no navegador.
 */
export const SUPABASE_URL = "https://ywybqrunxreaencndztg.supabase.co";
export const GOOGLE_CLIENT_ID = "818772041158-fdf919pdejb6oi1fumes877lqcbm4nb87.apps.googleusercontent.com";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3eWJxcnVueHJlYWVuY25kenRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MzA3ODcsImV4cCI6MjExMDUwNjc4N30.8rW5hp3Bq0CYJYXumScURkdkZyQU7INzbRta8u2lF9w";
export const APP_CONFIG = Object.freeze({
  nome: "QuadroCong",
  versao: "1.0.0",
  categorias: {
    campo: "Considerações de Campo",
    reuniao_meio_semana: "MWB",
    fim_de_semana: "Discursos",
    designacoes_mecanicas: "Partes Mecânicas",
    escalas: "Geral"
  }
});
