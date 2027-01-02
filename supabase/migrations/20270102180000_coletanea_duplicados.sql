-- Hinos repetidos entre coleções: "duplicado_de" aponta para o hino do HASD. O app
-- esconde o repetido só na lista "Todos"; ele continua no filtro da própria coleção
-- e nas programações salvas. A importação não mexe nesta coluna.
-- Desfazer um: update public.coletanea_hinos set duplicado_de = null where id = …;
alter table public.coletanea_hinos
  add column if not exists duplicado_de integer references public.coletanea_hinos (id) on delete set null;

create or replace function public.coletanea_hinario()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'generatedAt', (select atualizado_em from public.coletanea_revisoes where chave = 'hinario'),
    'language', 'pt',
    'collections', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'sigla', c.sigla, 'name', c.nome) order by c.ordem), '[]'::jsonb)
      from public.coletanea_colecoes c
    ),
    'hymns', coalesce(
      (
        select jsonb_agg(
          jsonb_strip_nulls(jsonb_build_object(
            'id', h.id, 'number', h.numero, 'title', h.titulo, 'search', h.busca,
            'collection', h.colecao, 'detail', h.detalhe, 'duplicateOf', h.duplicado_de
          )) || jsonb_build_object('number', h.numero)
          order by h.numero nulls last, h.titulo
        )
        from public.coletanea_hinos h
        where not h.oculto
      ),
      '[]'::jsonb
    )
  );
$$;

-- Menos Um: vídeos que o próprio canal identifica como do Hinário Adventista e têm
-- o mesmo título no HASD (id do vídeo, número no hinário atual).
update public.coletanea_hinos o
set duplicado_de = h.id
from (values
  ('1nw04j0VUO0', 212), -- Bendita Segurança
  ('gQm5o_2k5xc', 19), -- A Deus Demos Glória
  ('-Oal4EhrAmM', 73), -- Castelo Forte
  ('HKkw3AR6HeE', 293), -- O Sábado Chegou (És bem-vindo, és bem-vindo)
  ('aHdxpnWYMt4', 15), -- Tu És Fiel Senhor
  ('pfqEta5AYQ8', 492), -- Lar Feliz (Vou Morar, vou morar)
  ('Pj1_u1kCjUQ', 41), -- Chuvas de Bençãos
  ('l-R2uC8jllM', 28), -- Lindo És Meu Mestre
  ('2yvYHB4WKvM', 189), -- Deus Sabe, Deus Ouve, Deus Vê
  ('V28DidogRfY', 333), -- Oh! Que Amigo em Cristo Temos
  ('wJKnh8aHQ34', 156), -- Remido
  ('ftLS4swbtU8', 477), -- Face A Face
  ('jjyMp2Rcrpw', 302), -- Tudo Entregarei
  ('LZK1zIzEiEo', 378), -- Mais Perto Quero Estar
  ('rhOzgPJXvKs', 263), -- Mãos
  ('A6E1jAYkrVQ', 486), -- Até Então
  ('_6Hi23tfR8U', 309), -- Em Tuas Mãos
  ('6y_c_kORQsM', 321), -- Jesus É Melhor
  ('bhEpzjhs7I0', 81), -- Surgem Anjos Proclamando
  ('zbgkP_cVIhM', 71), -- Vitória em Cristo
  ('A0t-b9FPF80', 123), -- Seu Sangue Tem Poder
  ('WTJ71cQUpFY', 440), -- Breve Jesus Voltará
  ('AoGaIBYLD4k', 505), -- Muito Além do Sol
  ('GqjSMhY98ec', 153), -- O Que Penso de Meu Mestre
  ('aAY71QIUbxs', 197), -- Sou Feliz com Jesus
  ('uuolMrhzsZs', 444), -- Oh! Que Esperança
  ('mevN4QCsw6M', 290), -- Do Santo Sábado És Senhor
  ('3h6_lRUDaDQ', 62), -- Quão Grande És Tu
  ('grHcgvT9UhE', 24), -- Rei dos Reis
  ('zNXBaIpVGJI', 471), -- Porque Ele Vive
  ('SHHBOi6rU_I', 498), -- Lindo País
  ('1ROzmZrxVEE', 316), -- Achei Um Grande Amigo
  ('3micHzJGFRM', 72), -- Firme nas Promessas
  ('EGkHzszroXw', 370), -- Bem Junto A Cristo
  ('Z7jDOLXWXkE', 502), -- Saudade
  ('ljbqt4EvXmI', 213), -- Não Me Esqueci de Ti
  ('JIwfEqvQdmY', 10), -- O Senhor Está Aqui
  ('J1bh10ZZq54', 245), -- Lado A Lado
  ('p2gbVzGeefg', 375), -- Canção da Vida
  ('8L_aNGwE4_o', 64), -- Vaso Novo
  ('rqjJhgOvKAw', 499), -- Mansão Sobre O Monte
  ('8eqrHXeHvAM', 464), -- Não Desistir
  ('vszsZd-dZgk', 484), -- Além do Céu Azul
  ('Z6kvFLGXFgo', 496)  -- Além do Rio
) as v (video_id, numero)
join public.coletanea_hinos h on h.colecao = 'hasd' and h.numero = v.numero
where o.colecao = 'menos-um' and o.chave = v.video_id;

insert into public.coletanea_revisoes (chave, atualizado_em) values ('hinario', now())
on conflict (chave) do update set atualizado_em = excluded.atualizado_em;
