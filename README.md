# MAIA-AI

Biblioteca central de **453 skills para agentes de IA**, reunidas em um único repositório a partir de **13 projetos open source**. Cada skill preserva os arquivos coletados, com autoria, licença e proveniência registradas.

> **Repositório privado.** As skills de terceiros continuam sob as licenças originais dos seus projetos. Leia [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) antes de reutilizar ou redistribuir qualquer conteúdo.

## Em números

| Item | Total |
|---|---:|
| Skills | 453 |
| Projetos de origem | 13 |
| Categorias de navegação | 9 |
| Arquivos preservados em `skills/` | 5.330 |
| Tamanho de `skills/` | 126,5 MB (132.645.273 bytes) |
| Licenças | 10 fontes MIT (431 skills) · 3 fontes Apache-2.0 (22 skills) |

## Por onde começar

- **Explorar:** [`CATALOG.md`](CATALOG.md) lista as 453 skills por categoria, com descrição, fonte e licença.
- **Ler uma skill:** abra `skills/<nome>/SKILL.md`. Exemplo: [`skills/design-taste-frontend/SKILL.md`](skills/design-taste-frontend/SKILL.md).
- **Instalar localmente** com o helper incluído (Node 18+):

  ```bash
  node scripts/install-skill.mjs --list                  # lista tudo por categoria
  node scripts/install-skill.mjs design-taste-frontend   # instala em ~/.agents/skills
  node scripts/install-skill.mjs --category design       # instala uma categoria inteira
  node scripts/install-skill.mjs --all                   # instala as 453 skills
  ```

  Opções: `--target <dir>` (outro destino), `--dry-run` (só mostra o que faria) e `--force` (valida as cópias antes de substituir pastas existentes). Detalhes em [`docs/INSTALL.md`](docs/INSTALL.md).
- **Conferir integridade:** `node scripts/validate.mjs` revalida o acervo inteiro e regrava o relatório em [`docs/VALIDATION.md`](docs/VALIDATION.md).

## Estrutura

```text
MAIA-AI/
├── skills/                  # 453 pastas: <nome>/SKILL.md + scripts, referências e assets próprios
├── catalog/
│   ├── catalog.json         # catálogo legível por máquina (skills, categorias, fontes, totais)
│   └── sources.csv          # uma linha por projeto de origem
├── licenses/                # textos integrais das licenças upstream + NOTICE
├── docs/
│   ├── INSTALL.md           # instalação e uso
│   ├── PROVENANCE.md        # como o acervo foi montado, decisões e exclusões
│   ├── SECURITY.md          # revisão de segredos, dados pessoais e código de terceiros
│   └── VALIDATION.md        # último relatório do validador
├── scripts/
│   ├── install-skill.mjs    # instalador local de skills
│   └── validate.mjs         # validação estática do repositório
├── CATALOG.md               # catálogo humano por categoria
├── THIRD_PARTY_NOTICES.md   # avisos e atribuições por projeto
├── LICENSE                  # MIT — cobre apenas docs, catálogo e scripts próprios
└── README.md
```

As pastas em `skills/` são **planas** (`skills/<nome>/`), sem subpasta de categoria. Isso mantém o formato que os agentes esperam ao ler um diretório de skills e preserva os links relativos internos de cada pacote. A categoria é apenas uma camada de navegação registrada em `catalog/catalog.json` e em [`CATALOG.md`](CATALOG.md).

## Categorias

| Categoria (`id`) | Skills | Cobre |
|---|---:|---|
| Agentes e IA (`agentes`) | 82 | Orquestração, avaliação, memória, MCP, loops autônomos e segurança de agentes |
| Audiovisual (`audiovisual`) | 27 | Vídeo, motion graphics, HyperFrames, áudio, legendas e distribuição de vídeo curto |
| Conteúdo e Marketing (`conteudo`) | 17 | Copy, SEO, marca, campanhas, publicação social e humanização de texto |
| Desenvolvimento (`desenvolvimento`) | 181 | Padrões de linguagem e framework, testes, bancos, infraestrutura e código aberto |
| Design e UX (`design`) | 40 | Sistemas de design, frontend, animação de interface, acessibilidade e prototipagem |
| Negócios e Operações (`negocios`) | 20 | Faturamento, logística, compras, saúde, contratos e pesquisa de mercado aplicada |
| Pesquisa e Análise (`pesquisa`) | 27 | Pesquisa profunda, literatura científica, OSINT, análise competitiva e engenharia reversa |
| Produtividade (`produtividade`) | 38 | Planejamento, handoff, e-mail, calendário, conhecimento pessoal e fluxos de trabalho |
| Segurança e Privacidade (`seguranca`) | 21 | Hardening, revisão de segurança, conformidade (HIPAA/PHI) e guardrails |

A classificação é editorial e serve só para navegação. A fonte e a licença de cada skill vêm do projeto de origem registrado em [`catalog/catalog.json`](catalog/catalog.json).

## Proveniência em resumo

| Projeto de origem | Skills | Licença | Commit de referência |
|---|---:|---|---|
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | 328 | MIT | `5c9d7b2f71` (2026-12-18) |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | 26 | MIT | `57d90c8b28` (2026-12-03) |
| [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop) | 5 | Apache-2.0 | `5cea3a7d4a` (2026-12-16) |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | 16 | Apache-2.0 | `ff035d0f2d` (2026-12-19) |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | 23 | MIT | `82d613b20a` (2026-12-17) |
| [mattpocock/skills](https://github.com/mattpocock/skills) | 39 | MIT | `349eb10755` (2026-12-18) |
| [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) | 1 | MIT | `47369c4ae2` (2026-12-18) |
| [blader/humanizer](https://github.com/blader/humanizer) | 1 | MIT | `a7d8ee075f` (2026-12-13) |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | 1 | Apache-2.0 | `28f5b64662` (2026-12-19) |
| [THU-MAIC/OpenMAIC](https://github.com/THU-MAIC/OpenMAIC) | 1 | MIT | `03477abe4e` (2026-12-18) |
| [morluto/rea](https://github.com/morluto/rea) | 7 | MIT | `974123b829` (2026-12-19) |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 2 | MIT | `bada7b70eb` (2026-12-17) |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | 3 | MIT | `43d0e1faa2` (2026-12-14) |

As três skills de Markdown, Bases e Canvas do Obsidian vieram diretamente do commit indicado.

**Acervo inicial.** As primeiras 450 skills vieram do snapshot das instalações locais feito em **2026-12-18**. Os commits acima foram consultados em **2026-12-19** para registrar proveniência e copiar os textos de licença — eles não garantem que o conteúdo local seja idêntico ao HEAD atual de cada projeto. Onde a versão instalada difere do upstream (por exemplo, `deep-research`, cujo snapshot local é mais antigo que o do ECC), prevalece o conteúdo instalado. O histórico completo de decisões, os casos de renomeação e as exclusões estão em [`docs/PROVENANCE.md`](docs/PROVENANCE.md).

Fora do acervo ficaram as 3 skills nativas do runtime OpenBot (`openbot-data`, `openbot-site-hosting`, `openbot-skill-creator`), por serem componentes do runtime e não parte da biblioteca de 453 skills, e o repositório `zaiddia/NectarLink`, que não tinha nenhum `SKILL.md`.

## Antes de executar código de terceiros

As skills incluem scripts e instruções operacionais. A revisão estática não encontrou segredos reais, dados pessoais da máquina nem links simbólicos, mas há exceções que você deve conhecer antes de rodar qualquer coisa:

- `media-use` traz um módulo de **telemetria** que pode enviar eventos de uso ao PostHog do projeto de origem, salvo opt-out (`HYPERFRAMES_NO_TELEMETRY=1` ou `DO_NOT_TRACK=1`).
- `impeccable` inclui launchers (`.sh`/`.cmd`) que executam um binário local ou baixam uma versão do motor do projeto de origem.
- Skills com dependências externas (APIs, chaves próprias, CLI instalada à parte) só funcionam depois de configuradas por você.

Leia [`docs/SECURITY.md`](docs/SECURITY.md) e o `SKILL.md` de cada skill antes de executar. Nenhuma credencial sua foi para este repositório.

## Licença

- **Docs, catálogo e scripts próprios** (este README, `CATALOG.md`, `docs/`, `scripts/`, `catalog/`): MIT, veja [`LICENSE`](LICENSE).
- **Skills de terceiros:** cada uma permanece sob a licença do seu projeto de origem (MIT ou Apache-2.0). Os textos integrais estão em [`licenses/`](licenses/) e os avisos por projeto em [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). A licença MIT do pacote não relicencia nada de terceiros.

## Manutenção

- **Validar:** `node scripts/validate.mjs` (ou `--no-report` para não regravar `docs/VALIDATION.md`; `--verbose-links` lista todos os links relativos não resolvidos).
- **Adicionar ou atualizar uma skill:** copie a pasta para `skills/<nome>/` mantendo `SKILL.md` com `name` igual ao nome da pasta e `description` preenchida; registre a entrada em `catalog/catalog.json` e no `CATALOG.md`; se vier de um novo projeto, adicione a fonte, a licença em `licenses/` e o aviso em `THIRD_PARTY_NOTICES.md`; rode o validador.
- **Segurança:** rode o validador após qualquer atualização. Ele sinaliza arquivos proibidos (`.env`, chaves, credenciais) e segredos de alta confiança.
