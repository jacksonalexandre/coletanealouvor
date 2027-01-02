-- Coleção "Adoradores": os volumes 1 a 5 (63 músicas), da playlist
-- "ADORADORES COMPLETO (LETRA) 1, 2, 3, 4 e 5". A lista é fixa (tipo "lista"): os
-- títulos da playlist mudam de formato a cada volume, e a importação de canais,
-- que só lê o tipo "canal", não mexe nela. Pode rodar mais de uma vez.
alter table public.coletanea_colecoes drop constraint if exists coletanea_colecoes_tipo_check;
alter table public.coletanea_colecoes
  add constraint coletanea_colecoes_tipo_check check (tipo in ('hinario', 'canal', 'lista'));

insert into public.coletanea_colecoes (id, sigla, nome, ordem, tipo, fonte_url)
values ('adoradores', 'Adoradores', 'Adoradores 1 a 5 (playlist do YouTube)', 4, 'lista',
        'https://www.youtube.com/playlist?list=PLDIDmo40BKlgDlPxTMo4ret_7E4G_euh-')
on conflict (id) do update
  set sigla = excluded.sigla, nome = excluded.nome, ordem = excluded.ordem,
      tipo = excluded.tipo, fonte_url = excluded.fonte_url;

-- Sem número: título igual ao do hinário (ex: "Graça") não garante que seja o mesmo hino.
insert into public.coletanea_hinos (colecao, chave, numero, titulo, detalhe, busca)
select 'adoradores', v.video_id, null, v.titulo, 'Volume ' || v.volume,
       v.busca || ' adoradores ' || v.volume || ' volume ' || v.volume
from (values
  ('vlSst9t60wk', 'Teu Santo Nome', 1, 'teu santo nome'),
  ('T4xNF9NUpV4', 'Seja Louvado', 1, 'seja louvado'),
  ('_HdxRD5JitY', 'Não Há o que Temer', 1, 'nao ha o que temer'),
  ('ZZkZ6UVRqcQ', 'Lá no Céu', 1, 'la no ceu'),
  ('4Bg1gDGoAts', 'Eu Sou Feliz', 1, 'eu sou feliz'),
  ('4Qmh8Wwaf8k', 'Ao Olhar pra Cruz', 1, 'ao olhar pra cruz'),
  ('cb9UQuUkXOo', 'Santo Somente É o Senhor', 1, 'santo somente e o senhor'),
  ('bOxIXAS0aGA', 'Jesus, Tu És a Minha Vida', 1, 'jesus tu es a minha vida'),
  ('Xiow-HTyrBQ', 'Entrego Minha Vida', 1, 'entrego minha vida'),
  ('vPG1kpVRyT0', 'Somente Teu, Senhor', 1, 'somente teu senhor'),
  ('6w9d4lVy_lg', 'Deus É Refúgio', 1, 'deus e refugio'),
  ('Ggs2I4OViEY', 'Escuta Meu Clamor', 1, 'escuta meu clamor'),
  ('f5AZgpdfZg0', 'Verei Jesus', 2, 'verei jesus'),
  ('t6osguV8QFE', 'Digno de Louvor', 2, 'digno de louvor'),
  ('qPGEunaGnjI', 'Em Ti', 2, 'em ti'),
  ('raTT5_LEx4s', 'Um Milagre', 2, 'um milagre'),
  ('DB9W63nw_Hs', 'Eis-me Aqui', 2, 'eis me aqui'),
  ('nS80ThKhfZQ', 'Grande Deus', 2, 'grande deus'),
  ('iB29MsdK6dE', 'Adorá-Lo', 2, 'adora lo'),
  ('WGk_5eBnxso', 'Ele Vem', 2, 'ele vem'),
  ('zvQ9guSXyes', 'Tua Vontade', 2, 'tua vontade'),
  ('n3xHNjr3MiA', 'Conversar com Deus', 2, 'conversar com deus'),
  ('WFiOYZbqcPk', 'O Alto Clamor', 2, 'o alto clamor'),
  ('5qoW8WmfhP4', 'Ele Vive em Mim', 2, 'ele vive em mim'),
  ('m3GCd1i7YaA', 'Tua Palavra', 3, 'tua palavra'),
  ('v2M_VSYtSME', 'Nas Mãos do Oleiro', 3, 'nas maos do oleiro'),
  ('XwbeSgs3V1g', 'Santuário no Tempo', 3, 'santuario no tempo'),
  ('F2r1HafwdlM', 'Cópia de Jesus', 3, 'copia de jesus'),
  ('Cgz5gtCBJTg', 'Flua em Mim', 3, 'flua em mim'),
  ('dZggN2ScnTw', 'Milagres', 3, 'milagres'),
  ('TR71MLLsgxQ', 'Tua Casa, Tua Morada', 3, 'tua casa tua morada'),
  ('201Ciaf3q24', 'Nossa Oração', 3, 'nossa oracao'),
  ('kj9x4tTZ6-A', 'Em Tua Presença', 3, 'em tua presenca'),
  ('7DimTKOciCA', 'Declaração', 3, 'declaracao'),
  ('S1k2VvfXudI', 'Quero Entregar', 3, 'quero entregar'),
  ('ELtqpF6ecQQ', 'Fé e Ação', 3, 'fe e acao'),
  ('Uimsmc9VqIM', 'Eu Vou', 3, 'eu vou'),
  ('744ArjA9wp0', 'Quero Te Pedir, Senhor', 3, 'quero te pedir senhor'),
  ('iCI2rK0Gt4M', 'Medley de Hinos', 3, 'medley de hinos'),
  ('tdn7JO9Ik6I', 'Restaurado', 3, 'restaurado'),
  ('JD35iiN8N20', 'Seja o Centro', 4, 'seja o centro'),
  ('XXC0p8vKS2g', 'Meu Pastor', 4, 'meu pastor'),
  ('FDlaXCsCP9U', 'Levanto a Cruz', 4, 'levanto a cruz'),
  ('etgwGbbu8Hs', 'Volta pra Mim', 4, 'volta pra mim'),
  ('RvXJGbnJ6jc', 'Estou Aqui', 4, 'estou aqui'),
  ('ShUCGY9gkmw', 'Confie', 4, 'confie'),
  ('1PE37-ZY3cU', 'Missão', 4, 'missao'),
  ('nvdp9ioMXdg', 'Habita em Mim', 4, 'habita em mim'),
  ('1iCIG3aK0Z8', 'Eu Pertenço à Luz', 4, 'eu pertenco a luz'),
  ('ECpffhtYwWc', 'Teu Amor', 4, 'teu amor'),
  ('ax-25gXlmBk', 'Digno', 5, 'digno'),
  ('svxKGVqJ_Wo', 'Intensamente', 5, 'intensamente'),
  ('nR2sKwxeO7w', 'És o Ar que Eu Respiro', 5, 'es o ar que eu respiro'),
  ('KbEaf5VFG1M', 'Ele Vai Agir', 5, 'ele vai agir'),
  ('wI_BzIEcBRU', 'Santo Espírito', 5, 'santo espirito'),
  ('J-YH-Nojg6E', 'Vitória', 5, 'vitoria'),
  ('txuPSdSn62M', 'Usa-me', 5, 'usa me'),
  ('ocYuggN9BbE', 'Graça', 5, 'graca'),
  ('EoNyGEXNZKI', 'Carta de Amor', 5, 'carta de amor'),
  ('CL7bqZn0dtI', 'Jesus', 5, 'jesus'),
  ('qA_W0YCKhzs', 'Nossa Missão', 5, 'nossa missao'),
  ('MtCBting5oM', 'Pra Teu Louvor', 5, 'pra teu louvor'),
  ('-vezIh5ek0g', 'Caminho', 5, 'caminho')
) as v (video_id, titulo, volume, busca)
on conflict (colecao, chave) do update
  set titulo = excluded.titulo, detalhe = excluded.detalhe, busca = excluded.busca, oculto = false;

insert into public.coletanea_videos (hino_id, video_id)
select id, chave from public.coletanea_hinos where colecao = 'adoradores'
on conflict (hino_id) do update set video_id = excluded.video_id, atualizado_em = now();

-- O app baixa o hinário e os vídeos de novo quando a revisão muda.
insert into public.coletanea_revisoes (chave, atualizado_em) values ('hinario', now()), ('videos', now())
on conflict (chave) do update set atualizado_em = excluded.atualizado_em;
