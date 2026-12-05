# SPEC — Estúdio • Gestão de Obra

App de controle financeiro de obra (PT-BR) para o dono acompanhar tudo que gasta:
material, diárias de funcionários, almoço/comida, mão de obra especializada, fretes/gorjetas e outros.

## Stack
FastAPI + MongoDB (motor) no backend (`/app/backend`), Vite + React 19 + TS strict + Tailwind v4 + shadcn no frontend (`/app/frontend`). Auth = **login único** (usuário/senha fixos no .env → JWT Bearer), rotas protegidas com `require_user` de `routers/auth.py`.

## Auth & acesso
- Login obrigatório: tela `/login` (usuário `estudio23`, senha `1784`). Sem Google, sem cadastro, sem papéis. O usuário pediu explicitamente — Clerk foi removido.
- Token JWT HS256 (30 dias) salvo em `localStorage["obra_token"]`; `AuthProvider` valida via `GET /api/auth/me` no load; botão "sair" no header limpa o token.
- Todas as rotas `/api/lancamentos*`, `/api/funcionarios*`, `/api/resumo`, `/api/upload` exigem `Authorization: Bearer <token>` (injetado por `setTokenGetter` em `src/lib/api.ts`). Públicas: `/api/auth/login`, `/api/arquivos/{nome}` (nome uuid hex não-adivinhável).

## Foto da nota
- `POST /api/upload` (multipart, campo `foto`; jpg/jpeg/png/webp/heic; máx 6 MB; 400 caso contrário) → `{url: "/api/arquivos/<uuid>.<ext>"}`; arquivos em `backend/uploads/` (disco do pod).
- Lançamento tem `foto_url` opcional; diálogo de lançamento tem "Adicionar foto" + preview + remover; lista mostra miniatura clicável.

## Editar funcionário (sincronizado)
- `PUT /api/funcionarios/{id} {nome}` renomeia e propaga o nome novo para todos os lançamentos (`update_many`). **409** se o nome novo já existe no cadastro OU no histórico de lançamentos (impede mesclar históricos de duas pessoas — bug real corrigido em 05/12).
- Diálogo "Editar funcionário" (lápis no card): campo nome + lista de pagamentos dele, cada um com lápis que abre o `LancamentoDialog` (valor/data/categoria/descrição/foto); salvar invalida `lancamentos`, `resumo`, `funcionarios` → card, dashboard e totais por categoria/mês atualizam juntos.
- Total do card/dashboard por funcionário = **todos** os lançamentos com aquele `funcionario` (qualquer categoria, ex.: almoço da Ziva conta).

## Modelo de dados
- `lancamentos`: `{ id (uuid str), data ("AAAA-MM-DD" str — evita armadilha de datetime naive), categoria, descricao, valor (float > 0), funcionario (str|null), criado_em (datetime aware UTC) }`
- `funcionarios`: `{ id, nome (único), criado_em }`
- Categorias (chave → rótulo → cor): `material` → Gasto com Material → #3B82F6; `funcionarios` → Diárias & Funcionários → #F97316; `almoco` → Almoço & Alimentação → #10B981; `mao_de_obra` → Mão de Obra / Serviços → #A855F7; `frete` → Fretes, Caçamba & Gorjetas → #EAB308; `outros` → Outros Custos → #64748B (constantes em `backend/models/obra.py` e `frontend/src/lib/types.ts` — manter em par).
- Índices em `backend/lib/db.py`: `lancamentos (data desc, criado_em desc)` e `(categoria asc, data desc)`; `funcionarios (nome, unique)`.

## Endpoints (todos no api_router, prefixo /api)
- `GET /api/lancamentos?categoria=&funcionario=&mes=AAAA-MM&limit=` — lista ordenada por data desc
- `POST /api/lancamentos` (201) · `PUT /api/lancamentos/{id}` · `DELETE /api/lancamentos/{id}` (204)
- `GET /api/funcionarios` · `POST /api/funcionarios` (409 se nome duplicado) · `DELETE /api/funcionarios/{id}` (só do cadastro; lançamentos ficam)
- `GET /api/resumo` → `{ total_geral, contagem, por_categoria[], por_funcionario[{funcionario,total,pagamentos}], por_mes[{mes,total}] }` — agregações no Mongo; `por_funcionario` considera só `categoria=="funcionarios"` (gás do Júnior fica em mao_de_obra)

## Telas
- `/` Dashboard: total geral, 6 KPIs por categoria com % e barra, gráfico de barras mensal (recharts), resumo por funcionário, últimos 8 lançamentos.
- `/lancamentos`: filtros (busca client-side por descrição/funcionário; categoria, funcionário e mês via query), total do filtro, CRUD completo (dialog `LancamentoDialog`, compartilhado com o FAB/dock do AppShell).
- `/funcionarios`: cadastro (cards com total pago e nº de pagamentos, vindo do resumo) + adicionar/remover.
- Shell: header sticky com logo ESTÚDIO, nav desktop, dock mobile + FAB "+ Novo".

## Seed (56 lançamentos + 7 funcionários)
`cd /app/backend && python seed.py` — idempotente (só insere se `lancamentos` vazio). Dados reais enviados pelo dono (06/10/2026 a 02/12/2026). **Totais esperados: total_geral R$ 43.919,85 | material 9.976,40 (17) | funcionarios 28.515,00 (22) | almoco 1.253,45 (11) | mao_de_obra 3.500,00 (2) | frete 630,00 (3) | outros 45,00 (1)**. Funcionários: André Galvão (7.500), Fernando (3.520), Ivanildo Sena (7.500), Júnior (1.590), Landro (1.400), Marcelo (2.900), Ziva (3.855).
Observações de interpretação da lista do dono:
- Compra de 31/10 registrada como 1 lançamento de R$ 3.000 (itens + frete embutidos na descrição).
- Júnior Gasista: serviço de R$ 6.500 com sinal de R$ 2.000 pago → lançamento só do sinal (caixa), descrição cita o valor total; "Júnior gás R$ 1.500" (20/11) em mao_de_obra com funcionario "Júnior (Gasista)".
- Bloco sem data explícita (areia 600, lanche, impressão, almoço 70, disco, bandeja, comidas 75) datado em **06/11/2026** (dia mais próximo citado).
- Almoços embutidos em pagamentos (Ziva +80 em 12/11, +100 em 27/11) foram separados: diária em `funcionarios`, almoço em `almoco`.
- Caçamba (23/11) e gorjeta do porteiro Seu Francisco em `frete` (rótulo da categoria: "Fretes, Caçamba & Gorjetas"); impressão em `outros`.
- Pedreiro (diária de R$ 250, 01/12) está em `funcionarios` com funcionario "Pedreiro" (não está no cadastro).
- Meses: Out 7.969,90 · Nov 33.946,05 · Dez 2.003,90.

## Decisões de design (design_guidelines.json)
Dark brutalista-arquitetônico: fundo #0B0D11, painéis #12161E/#181D27, bordas #1F242D, âmbar #F59E0B como primária; fontes Manrope (heading), IBM Plex Sans (texto), JetBrains Mono (valores); moeda sempre `Intl pt-BR BRL` e datas DD/MM/AAAA; data-testids kebab-case em tudo.

## Testes
- Login de teste: ver memory/test_credentials.md (estudio23 / 1784).
- **Dados reais do usuário em uso**: além do seed, o dono já lançou entradas próprias (ex.: "pagamento caio" R$50, "serviço de drywall 20.000" Ziva R$2.000, "pagamento da semana Marcelo" R$1.750, funcionário Caio). NÃO apagar/alterar dados que não sejam TEST_*. Testes devem criar itens com prefixo `TEST_` e removê-los; não renomear funcionários reais.
- Imagem de teste para upload: `/app/tests/test-results/nota.png`.
