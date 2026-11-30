-- QuadroCong | Schema isolado para Supabase compartilhado
-- Execute primeiro em Homologação e, após validar, em Produção.
begin;
create extension if not exists pgcrypto;
create schema if not exists quadrocong;

create table if not exists quadrocong.congregacoes (
 id uuid primary key default gen_random_uuid(),
 codigo_acesso text not null unique,
 numero_referencia text,
 nome text not null,
 cidade_uf text,
 pin_hash text not null,
 abas_ativas jsonb not null default '{"campo":true,"reuniao_meio_semana":true,"fim_de_semana":true,"designacoes_mecanicas":true,"escalas":true}'::jsonb,
 auto_cadastro boolean not null default false,
 ativo boolean not null default true,
 criado_em timestamptz not null default now()
);
create table if not exists quadrocong.programacao_itens (
 id uuid primary key default gen_random_uuid(),
 congregacao_id uuid not null references quadrocong.congregacoes(id) on delete cascade,
 categoria text not null check (categoria in ('campo','reuniao_meio_semana','fim_de_semana','designacoes_mecanicas','escalas')),
 data_evento date not null,
 hora_evento text,
 titulo text,
 detalhes jsonb not null default '{}'::jsonb,
 observacao text,
 criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now()
);
alter table quadrocong.programacao_itens add column if not exists atualizado_em timestamptz not null default now();
create index if not exists programacao_itens_congregacao_data_idx on quadrocong.programacao_itens(congregacao_id,data_evento,categoria);
create index if not exists programacao_itens_categoria_data_idx on quadrocong.programacao_itens(congregacao_id,categoria,data_evento);
alter table quadrocong.congregacoes enable row level security;
alter table quadrocong.programacao_itens enable row level security;
revoke all on schema quadrocong from public, anon, authenticated;
revoke all on all tables in schema quadrocong from public, anon, authenticated;

create or replace function public.quadrocong_obter_publica(p_codigo text)
returns table(id uuid,codigo_acesso text,nome text,cidade_uf text,abas_ativas jsonb)
language sql stable security definer set search_path=pg_catalog,quadrocong
as $$
 select c.id,c.codigo_acesso,c.nome,c.cidade_uf,c.abas_ativas
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;
$$;

create or replace function public.quadrocong_listar_itens(p_codigo text,p_categoria text default null)
returns table(id uuid,congregacao_id uuid,categoria text,data_evento date,hora_evento text,titulo text,detalhes jsonb,observacao text,criado_em timestamptz)
language sql stable security definer set search_path=pg_catalog,quadrocong
as $$
 select i.id,i.congregacao_id,i.categoria,i.data_evento,i.hora_evento,i.titulo,i.detalhes,i.observacao,i.criado_em
 from quadrocong.programacao_itens as i
 join quadrocong.congregacoes as c on c.id=i.congregacao_id
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
   and (p_categoria is null or i.categoria=p_categoria)
   and coalesce((c.abas_ativas->>i.categoria)::boolean,false)=true
 order by i.data_evento,i.hora_evento nulls first,i.criado_em;
$$;

create or replace function public.quadrocong_autenticar_admin(p_codigo text,p_pin text)
returns table(autenticado boolean,id uuid,codigo_acesso text,nome text,cidade_uf text,abas_ativas jsonb)
language plpgsql security definer set search_path=pg_catalog,quadrocong,extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
begin
 select c.* into v
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;

 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then
  return query select false,null::uuid,null::text,null::text,null::text,null::jsonb;
 else
  return query select true,v.id,v.codigo_acesso,v.nome,v.cidade_uf,v.abas_ativas;
 end if;
end;
$$;

create or replace function public.quadrocong_salvar_item(p_codigo text,p_pin text,p_item jsonb)
returns jsonb
language plpgsql security definer set search_path=pg_catalog,quadrocong,extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
 v_id uuid;
 v_categoria text;
 v_data date;
begin
 select c.* into v
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;

 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then
  raise exception 'Código ou PIN inválido.' using errcode='28000';
 end if;

 v_categoria:=p_item->>'categoria';
 if v_categoria not in ('campo','reuniao_meio_semana','fim_de_semana','designacoes_mecanicas','escalas') then
  raise exception 'Categoria inválida.';
 end if;

 v_data:=nullif(p_item->>'data_evento','')::date;
 if v_data is null then raise exception 'Informe a data do evento.'; end if;

 if nullif(p_item->>'id','') is not null then
  v_id:=(p_item->>'id')::uuid;
  update quadrocong.programacao_itens as i
  set categoria=v_categoria,
      data_evento=v_data,
      hora_evento=nullif(p_item->>'hora_evento',''),
      titulo=nullif(p_item->>'titulo',''),
      detalhes=coalesce(p_item->'detalhes','{}'::jsonb),
      observacao=nullif(p_item->>'observacao','')
  where i.id=v_id and i.congregacao_id=v.id
  returning i.id into v_id;

  if v_id is null then raise exception 'Item não encontrado nesta congregação.'; end if;
 else
  insert into quadrocong.programacao_itens
   (congregacao_id,categoria,data_evento,hora_evento,titulo,detalhes,observacao)
  values
   (v.id,v_categoria,v_data,nullif(p_item->>'hora_evento',''),nullif(p_item->>'titulo',''),
    coalesce(p_item->'detalhes','{}'::jsonb),nullif(p_item->>'observacao',''))
  returning id into v_id;
 end if;

 return jsonb_build_object('sucesso',true,'id',v_id);
end;
$$;

create or replace function public.quadrocong_excluir_item(p_codigo text,p_pin text,p_item_id uuid)
returns boolean
language plpgsql security definer set search_path=pg_catalog,quadrocong,extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
 n integer;
begin
 select c.* into v
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;

 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then
  raise exception 'Código ou PIN inválido.' using errcode='28000';
 end if;

 delete from quadrocong.programacao_itens as i
 where i.id=p_item_id and i.congregacao_id=v.id;

 get diagnostics n=row_count;
 return n>0;
end;
$$;

create or replace function public.quadrocong_duplicar_semana(p_codigo text,p_pin text,p_categoria text)
returns integer
language plpgsql security definer set search_path=pg_catalog,quadrocong,extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
 inicio date;
 n integer;
begin
 select c.* into v
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;

 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then
  raise exception 'Código ou PIN inválido.' using errcode='28000';
 end if;
 if p_categoria not in ('campo','reuniao_meio_semana','fim_de_semana','designacoes_mecanicas','escalas') then
  raise exception 'Categoria inválida.';
 end if;

 select date_trunc('week',max(i.data_evento))::date into inicio
 from quadrocong.programacao_itens as i
 where i.congregacao_id=v.id and i.categoria=p_categoria;

 if inicio is null then return 0; end if;

 insert into quadrocong.programacao_itens
  (congregacao_id,categoria,data_evento,hora_evento,titulo,detalhes,observacao)
 select src.congregacao_id,src.categoria,src.data_evento+7,src.hora_evento,src.titulo,src.detalhes,src.observacao
 from quadrocong.programacao_itens as src
 where src.congregacao_id=v.id
   and src.categoria=p_categoria
   and src.data_evento>=inicio
   and src.data_evento<inicio+7
   and not exists (
    select 1
    from quadrocong.programacao_itens as dst
    where dst.congregacao_id=v.id
      and dst.categoria=p_categoria
      and dst.data_evento=src.data_evento+7
      and coalesce(dst.hora_evento,'')=coalesce(src.hora_evento,'')
      and coalesce(dst.titulo,'')=coalesce(src.titulo,'')
   );

 get diagnostics n=row_count;
 return n;
end;
$$;

create or replace function public.quadrocong_atualizar_abas(p_codigo text,p_pin text,p_abas jsonb)
returns jsonb
language plpgsql security definer set search_path=pg_catalog,quadrocong,extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
 a jsonb;
begin
 select c.* into v
 from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true
 limit 1;

 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then
  raise exception 'Código ou PIN inválido.' using errcode='28000';
 end if;
 if jsonb_typeof(p_abas)<>'object' then raise exception 'Configuração de abas inválida.'; end if;

 a=jsonb_build_object(
  'campo',coalesce((p_abas->>'campo')::boolean,false),
  'reuniao_meio_semana',coalesce((p_abas->>'reuniao_meio_semana')::boolean,false),
  'fim_de_semana',coalesce((p_abas->>'fim_de_semana')::boolean,false),
  'designacoes_mecanicas',coalesce((p_abas->>'designacoes_mecanicas')::boolean,false),
  'escalas',coalesce((p_abas->>'escalas')::boolean,false)
 );

 update quadrocong.congregacoes as c
 set abas_ativas=a
 where c.id=v.id;

 return a;
end;
$$;
create or replace function public.quadrocong_salvar_lote(p_codigo text,p_pin text,p_categoria text,p_itens jsonb)
returns integer
language plpgsql security definer set search_path = public, quadrocong, extensions
as $$
declare
 v quadrocong.congregacoes%rowtype;
 v_item jsonb;
 v_data date;
 v_hora text;
 v_tipo text;
 v_direcao text;
 v_existing_id uuid;
 n integer := 0;
 v_chave text;
begin
 select c.* into v from quadrocong.congregacoes as c
 where c.codigo_acesso=lower(trim(p_codigo)) and c.ativo=true limit 1;
 if not found or p_pin is null or v.pin_hash<>crypt(p_pin,v.pin_hash) then raise exception 'Código ou PIN inválido.' using errcode='28000'; end if;
 if p_categoria is null or p_categoria not in ('campo','reuniao_meio_semana','fim_de_semana','designacoes_mecanicas','escalas') then raise exception 'Categoria inválida.'; end if;
 if p_itens is null or jsonb_typeof(p_itens)<>'array' then raise exception 'A lista de itens precisa ser um array JSON.'; end if;
 if jsonb_array_length(p_itens)=0 then raise exception 'A lista de itens está vazia.'; end if;
 if exists(select 1 from jsonb_array_elements(p_itens) as elem(value) where nullif(elem.value->>'data_evento','') is null or (elem.value->>'data_evento') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then raise exception 'Todos os itens precisam conter data válida no formato AAAA-MM-DD.'; end if;
 for v_item in
  select elem.value
  from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) as elem(value)
 loop
  v_data:=(v_item->>'data_evento')::date;
  v_hora:=nullif(trim(v_item->>'hora_evento'),'');
  v_tipo:=coalesce(nullif(trim(v_item->'detalhes'->>'tipo_campo'),''),'');
  v_direcao:=coalesce(nullif(lower(trim(v_item->'detalhes'->>'direcao')),''),'');
  v_chave:=v.id::text||'|'||p_categoria||'|'||v_data::text;
  if p_categoria in ('fim_de_semana') then
   v_chave:=v_chave||'|'||v_direcao;
  elsif p_categoria in ('campo','escalas') then
   v_chave:=v_chave||'|'||coalesce(v_hora,'')||'|'||v_tipo;
   -- Saídas simultâneas em grupos diferentes precisam de chaves independentes.
   if p_categoria='campo' then
    v_chave:=v_chave||'|'||coalesce(v_item->'detalhes'->>'grupo_campo_id','');
   end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_chave,0));
  v_existing_id:=null;
  select p.id into v_existing_id from quadrocong.programacao_itens as p
  where p.congregacao_id=v.id and p.categoria=p_categoria and p.data_evento=v_data
   and (
    (p_categoria in ('reuniao_meio_semana','designacoes_mecanicas'))
    or (p_categoria='fim_de_semana' and coalesce(nullif(lower(trim(p.detalhes->>'direcao')),''),'')=v_direcao)
    or (p_categoria in ('campo','escalas') and coalesce(nullif(trim(p.hora_evento),''),'')=coalesce(v_hora,'') and coalesce(nullif(trim(p.detalhes->>'tipo_campo'),''),'')=v_tipo)
   )
   and (p_categoria<>'campo' or coalesce(p.detalhes->>'grupo_campo_id','')=coalesce(v_item->'detalhes'->>'grupo_campo_id',''))
  order by p.criado_em desc,p.id limit 1 for update;
  if v_existing_id is not null then
   update quadrocong.programacao_itens as p set hora_evento=v_hora,titulo=nullif(trim(v_item->>'titulo'),''), 
    detalhes=coalesce(v_item->'detalhes','{}'::jsonb),observacao=nullif(trim(v_item->>'observacao'),''),atualizado_em=now()
   where p.id=v_existing_id;
  else
   insert into quadrocong.programacao_itens(congregacao_id,categoria,data_evento,hora_evento,titulo,detalhes,observacao)
   values(v.id,p_categoria,v_data,v_hora,nullif(trim(v_item->>'titulo'),''),coalesce(v_item->'detalhes','{}'::jsonb),nullif(trim(v_item->>'observacao'),''));
  end if;
  n:=n+1;
 end loop;
 return n;
end;
$$;
revoke all on function public.quadrocong_obter_publica(text) from public;
revoke all on function public.quadrocong_listar_itens(text,text) from public;
revoke all on function public.quadrocong_autenticar_admin(text,text) from public;
revoke all on function public.quadrocong_salvar_item(text,text,jsonb) from public;
revoke all on function public.quadrocong_excluir_item(text,text,uuid) from public;
revoke all on function public.quadrocong_duplicar_semana(text,text,text) from public;
revoke all on function public.quadrocong_atualizar_abas(text,text,jsonb) from public;
revoke all on function public.quadrocong_salvar_lote(text,text,text,jsonb) from public;
grant execute on function public.quadrocong_obter_publica(text) to anon,authenticated;
grant execute on function public.quadrocong_listar_itens(text,text) to anon,authenticated;
grant execute on function public.quadrocong_autenticar_admin(text,text) to anon,authenticated;
grant execute on function public.quadrocong_salvar_item(text,text,jsonb) to anon,authenticated;
grant execute on function public.quadrocong_excluir_item(text,text,uuid) to anon,authenticated;
grant execute on function public.quadrocong_duplicar_semana(text,text,text) to anon,authenticated;
grant execute on function public.quadrocong_atualizar_abas(text,text,jsonb) to anon,authenticated;
grant execute on function public.quadrocong_salvar_lote(text,text,text,jsonb) to anon,authenticated;

insert into quadrocong.congregacoes(codigo_acesso,nome,cidade_uf,pin_hash)
values('ls-itaperuna','Congregação LS Itaperuna - RJ','Itaperuna - RJ',crypt('1234',gen_salt('bf')))
on conflict(codigo_acesso) do nothing;
commit;
