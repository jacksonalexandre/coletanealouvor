# Backup Supabase — coletanea-louvor (gxmvjlqyhosojjqqyipx)

Gerado em 2026-12-16, antes da inativação do projeto.

## dados/ (JSON, um array por tabela)
| Arquivo | Linhas | Origem |
|---|---|---|
| coletanea_hinos.json | 903 | REST |
| coletanea_videos.json | 903 | REST |
| coletanea_revisoes.json | 6 | REST |
| coletanea_playlists.json | 6 | REST |
| coletanea_colecoes.json | 3 | REST |
| coletanea_preferencias.json | 19 | SQL |
| coletanea_importacoes.json | 8 | SQL (logs de importação) |

## Fora do backup
- Bíblia (coletanea_biblia_versoes, coletanea_biblia_livros, coletanea_versiculos): reimportável do repositório de origem.
- coletanea_importar_tokens: só um token de acesso da função de importação, sem utilidade após a inativação.
- auth.users (nome e e-mail dos usuários): não versionado porque o repositório é público; guardado fora do Git.
- Tabelas superbrain_* e buckets de Storage do superbrain (outro app).

## Esquema
As tabelas coletanea_* são recriadas pelas migrations em supabase/migrations.
