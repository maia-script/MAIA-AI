# Relatório de Validação

Gerado em `2026-12-19T05:04:58.065Z` por `node scripts/validate.mjs --report docs/VALIDATION.md`.

## Resultado: ✅ APROVADO

- **Erros:** 0
- **Avisos:** 162
- **SHA-256 de `catalog/catalog.json`:** `ea8da4e95e48a51cdddc8cc9d8386af1b4ae2e25f9e0420236bb862ecc9a5bd6`

## Números conferidos

| Item | Resultado |
|---|---:|
| Skills no acervo | 450 |
| `SKILL.md` com frontmatter válido e nome igual à pasta | 450/450 |
| Fontes open source | 12 |
| Arquivos de licença encontrados e legíveis | 12/12 |
| Arquivos preservados em `skills/` | 5.322 |
| Tamanho de `skills/` | 126,5 MB (132.592.786 bytes) |
| Arquivos de texto inspecionados | 4.507 |
| Links relativos verificados | 1.381 |
| Links relativos não resolvidos (avisos) | 162 |
| Segredos de alta confiança ou arquivos proibidos | 0 |

## Categorias do catálogo

| Categoria | Skills |
|---|---:|
| Agentes e IA (`agentes`) | 82 |
| Audiovisual (`audiovisual`) | 27 |
| Conteúdo e Marketing (`conteudo`) | 17 |
| Desenvolvimento (`desenvolvimento`) | 181 |
| Design e UX (`design`) | 40 |
| Negócios e Operações (`negocios`) | 20 |
| Pesquisa e Análise (`pesquisa`) | 27 |
| Produtividade (`produtividade`) | 35 |
| Segurança e Privacidade (`seguranca`) | 21 |

## O que foi verificado

- Estrutura de `skills/<nome>/SKILL.md`, frontmatter (`name` e `description`) e correspondência entre pasta, arquivo e catálogo.
- Integridade do catálogo: contagens por categoria, fonte, licença, quantidade de arquivos e bytes de cada skill.
- Existência e conteúdo mínimo das licenças MIT/Apache-2.0 em `licenses/` e dos arquivos NOTICE referenciados.
- Presença de links simbólicos, diretórios proibidos (`.git`, `node_modules` etc.), arquivos de credenciais e segredos de alta confiança (chaves PEM, tokens GitHub/AWS/Google/Slack/Stripe/Hugging Face/npm/OpenAI, JWT).
- Links relativos em todos os arquivos Markdown. Links quebrados dentro de `skills/` são **avisos** porque preservamos o conteúdo original de terceiros; links quebrados em documentos do próprio repositório são erros.

## Avisos de links em skills de terceiros

Os links abaixo não resolvem dentro do pacote porque apontam para arquivos do repositório original, para o motor externo de alguma skill ou são exemplos/placeholders de documentação. O conteúdo não foi reescrito para manter fidelidade às fontes.

| Skill | Links não resolvidos |
|---|---:|
| `explainer-video` | 132 |
| `rea-tool-design` | 10 |
| `rea-analysis-optimization` | 5 |
| `rea-ci-tests-audit` | 3 |
| `rea-bug-fix` | 2 |
| `react-patterns` | 2 |
| `ecc-conventions` | 1 |
| `ecc-tools-cost-audit` | 1 |
| `i18n-sync` | 1 |
| `rea-artifact-format` | 1 |
| `rea-changelog-update` | 1 |
| `react-performance` | 1 |
| `react-testing` | 1 |
| `token-card` | 1 |

Total: **162**. A skill `explainer-video` concentra a maior parte porque seu catálogo de estilos referencia o motor externo baixado na primeira execução; as demais referências são exemplos ou documentação do projeto de origem.

Exemplos (arquivo → alvo):

- `skills/ecc-conventions/SKILL.md:356` → `../../../skills/ecc-contribution-review/SKILL.md`
- `skills/ecc-tools-cost-audit/SKILL.md:12` → `../../ECC-Tools`
- `skills/explainer-video/references/style-catalog.md:9` → `../../../styles/macbook-3d-showcase/STYLE.md`
- `skills/explainer-video/references/style-catalog.md:10` → `../../../styles/saas-spatial-tour/STYLE.md`
- `skills/explainer-video/references/style-catalog.md:11` → `../../../styles/iphone-spatial-reel/STYLE.md`
- `skills/explainer-video/references/style-catalog.md:12` → `../../../styles/spatial-command-k/STYLE.md`
- `skills/explainer-video/references/style-catalog.md:13` → `../../../styles/github-3d-skyline/STYLE.md`
- `skills/explainer-video/references/style-catalog.md:14` → `../../../styles/bento-keynote/STYLE.md`

## Observações

- Nenhum segredo real foi encontrado no acervo. O pacote `media-use` contém uma chave pública de telemetria do PostHog do próprio projeto original (`phc_...`), que não é uma credencial secreta; ainda assim, revise a política de telemetria antes de executar scripts que a utilizem.
- O repositório preserva os arquivos das skills como foram instalados localmente em 2026-12-18; os commits das fontes em `catalog/catalog.json` e `THIRD_PARTY_NOTICES.md` são referências de proveniência e licença, não uma promessa de igualdade byte a byte com o HEAD upstream.
- O script de validação pode ser executado novamente a qualquer momento com `node scripts/validate.mjs`.
