# QuadroCong

Quadro público de programação da congregação, com painel administrativo protegido por PIN.

## Estrutura

- `index.html`: interface pública e modal do responsável.
- `css/style.css`: estilos mobile-first.
- `js/config.js`: URL e chave anon do Supabase do ambiente.
- `js/app.js`: carregamento, filtros, cards e compartilhamento.
- `js/admin.js`: autenticação e operações administrativas via RPC.
- `supabase/schema.sql`: schema isolado `quadrocong`, tabelas, RLS e RPCs.
- `vercel.json`: cabeçalhos HTTP e ajustes de URLs.

## Implantação inicial

1. No projeto Supabase de **Homologação** já existente (`deab-homologacao`), abra SQL Editor e execute integralmente `supabase/schema.sql`.
2. Confira a criação de `quadrocong.congregacoes`, `quadrocong.programacao_itens` e das sete RPCs `public.quadrocong_*`.
3. Em `js/config.js`, preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` com os dados do projeto de homologação. Use somente a chave anon/public, nunca service_role.
4. Publique a branch `main) na Vercel e teste o quadro em `/?c=ls-itaperuna`.
5. Após validar a homologação, execute o mesmo SQL no projeto Supabase de **Produção** já existente e altere a configuração do ambiente de produção para a URL/chave anon de produção.
6. Configure o domínio `cong.deab.com.br` no projeto Vercel.

## Acesso inicial

- Código: `ls-itaperuna`
- PIN inicial: `1234`

**Segurança:** altere o PIN inicial antes de divulgar o endereço. O PIN é armazenado somente como hash bcrypt; não existe PIN no JavaScript. A chave anon é pública por definição, e as tabelas não concedem acesso direto: o navegador utiliza apenas RPCs SECURITY DEFINER.

## Observações

- O quadro público respeita `abas_ativas`; itens de abas desativadas não são retornados pela RPC pública.
- O botão de duplicação clona os itens da última semana encontrada na categoria selecionada, avançando as datas em sete dias e evitando duplicação idêntica no destino.
- Publique apenas primeiros nomes e informações necessárias à organização das atividades, observando a LGPD.
