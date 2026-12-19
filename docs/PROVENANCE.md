# Proveniência do acervo

Este documento explica de onde vieram as 453 skills, como cada uma foi ligada ao seu projeto de origem e o que ficou de fora.

## Resumo

- **Snapshot local:** skills instaladas em `~/.agents/skills` em **2026-12-18**.
- **Metadados e licenças:** consultados via API do GitHub em **2026-12-19**, no commit de referência de cada projeto listado abaixo.
- **Conteúdo das skills:** copiado sem edição para `skills/<nome>/`; nenhum `SKILL.md`, script, referência ou asset de terceiro foi reescrito.
- **Conferência na cópia:** para cada uma das 450 skills do acervo inicial, a quantidade de arquivos e a soma de bytes da pasta em `skills/` foram comparadas com a origem local; todas bateram. Depois da montagem, o hash SHA-256 de cada um dos 5.322 arquivos foi comparado com a origem local: 5.322 idênticos, 0 ausentes, 0 extras. O validador reconfere contagem de arquivos e bytes contra `catalog/catalog.json` a cada execução.
- **Licenças:** os textos integrais em `licenses/` foram copiados do arquivo de licença de cada repositório no commit de referência. O `NOTICE.md` de `pbakaus/impeccable` também foi incluído.

## Fontes

Ordenadas por quantidade de skills. Commit abreviado na tabela; o hash completo está em `catalog/catalog.json` e `catalog/sources.csv`.

| Projeto | Skills | Licença | Commit de referência | Data do commit | Texto da licença |
|---|---:|---|---|---|---|
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | 328 | MIT | `5c9d7b2f71` | 2026-12-18 | `licenses/affaan-m__ECC.LICENSE` |
| [mattpocock/skills](https://github.com/mattpocock/skills) | 39 | MIT | `349eb10755` | 2026-12-18 | `licenses/mattpocock__skills.LICENSE` |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | 26 | MIT | `57d90c8b28` | 2026-12-03 | `licenses/addyosmani__agent-skills.LICENSE` |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | 23 | MIT | `82d613b20a` | 2026-12-17 | `licenses/emilkowalski__skills.LICENSE` |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | 16 | Apache-2.0 | `ff035d0f2d` | 2026-12-19 | `licenses/heygen-com__hyperframes.LICENSE` |
| [morluto/rea](https://github.com/morluto/rea) | 7 | MIT | `974123b829` | 2026-12-19 | `licenses/morluto__rea.LICENSE` |
| [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop) | 5 | Apache-2.0 | `5cea3a7d4a` | 2026-12-16 | `licenses/vercel-labs__agent-desktop.LICENSE` |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 2 | MIT | `bada7b70eb` | 2026-12-17 | `licenses/Leonxlnx__taste-skill.LICENSE` |
| [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) | 1 | MIT | `47369c4ae2` | 2026-12-18 | `licenses/doorlessai__explainer-video.LICENSE` |
| [blader/humanizer](https://github.com/blader/humanizer) | 1 | MIT | `a7d8ee075f` | 2026-12-13 | `licenses/blader__humanizer.LICENSE` |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | 1 | Apache-2.0 | `28f5b64662` | 2026-12-19 | `licenses/pbakaus__impeccable.LICENSE` + `licenses/pbakaus__impeccable.NOTICE.md` |
| [THU-MAIC/OpenMAIC](https://github.com/THU-MAIC/OpenMAIC) | 1 | MIT | `03477abe4e` | 2026-12-18 | `licenses/THU-MAIC__OpenMAIC.LICENSE` |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | 3 | MIT | `43d0e1faa2` | 2026-12-14 | `licenses/obsidianmd__obsidian-skills.LICENSE` |
| **Total** | **453** | 10 MIT · 3 Apache-2.0 | | | 13 licenças + 1 NOTICE |

Por licença: **431 skills MIT** (10 projetos) e **22 skills Apache-2.0** (3 projetos).

## Como o mapeamento foi feito

1. Inventário das 450 pastas em `~/.agents/skills`, com 5.322 arquivos e 132.592.786 bytes (126,5 MB). Todas têm `SKILL.md`; nenhuma tem link simbólico.
2. Coleta dos metadados dos 13 repositórios candidatos (nome, caminho e conteúdo dos `SKILL.md`, descrições e commits recentes).
3. Ligação de cada pasta instalada a um repositório de origem, usando o nome do frontmatter, o nome da pasta e, quando necessário, o caminho da skill no repositório.
4. Registro do commit de referência e download do texto integral da licença de cada repositório.

Nomes de skills não são globalmente únicos entre projetos, então alguns casos exigiram correção manual:

| Skill instalada | Origem | Observação |
|---|---|---|
| `design-taste-frontend` | `Leonxlnx/taste-skill` | No upstream o caminho é `skills/taste-skill`; o `name` do frontmatter é `design-taste-frontend`. |
| `emil-prototype` | `emilkowalski/skills` | No upstream o caminho é `skills/prototype`; a pasta foi renomeada na instalação local. |
| `prototype` | `mattpocock/skills` | Nome igual ao de outra skill do Emil no upstream; a instalação local é a do Matt Pocock. |
| `ecc-conventions` | `affaan-m/ECC` | Mapeada pelo conteúdo e pelo caminho no repositório. |
| `deep-research` | `affaan-m/ECC` | Snapshot local mais antigo que o HEAD do ECC: 4.573 bytes localmente contra 6.043 bytes em `skills/deep-research/SKILL.md` no commit `5c9d7b2f71`. O conteúdo instalado foi preservado. |

## Exclusões

- **3 skills nativas do runtime OpenBot** — `openbot-data`, `openbot-site-hosting` e `openbot-skill-creator`: são componentes do runtime onde o acervo foi montado, não fazem parte da biblioteca de 450 skills e ficaram fora do repositório.
- **`zaiddia/NectarLink`** — tinha 0 `SKILL.md` e licença `NOASSERTION`; nada foi incluído.

## Limites desta proveniência

- Os commits acima são **referências de proveniência e licença**, não uma garantia de igualdade byte a byte com o HEAD atual. O acervo inicial é o snapshot das instalações locais de 2026-12-18; o upstream pode ter mudado depois (e em alguns casos já estava diferente na data da coleta).
- O conteúdo das skills não foi editado nem "melhorado". Onde uma skill tem link relativo quebrado ou depende de algo do repositório original (por exemplo, `explainer-video`, cujo catálogo referencia o motor externo, e skills do `rea` que apontam para `../../../AGENTS.md`), isso é registrado como aviso no relatório de validação em vez de alterar o original.
- As categorias (`agentes`, `audiovisual`, `conteudo`, `desenvolvimento`, `design`, `negocios`, `pesquisa`, `produtividade`, `seguranca`) são uma camada editorial de navegação deste repositório; não vêm dos projetos de origem.
- O `LICENSE` MIT na raiz cobre apenas documentação, catálogo e scripts próprios. Ele não altera nem substitui as licenças das skills em `skills/`.

## Importação do Obsidian

- [json-canvas](../skills/json-canvas/SKILL.md)
- [obsidian-bases](../skills/obsidian-bases/SKILL.md)
- [obsidian-markdown](../skills/obsidian-markdown/SKILL.md)

Os oito arquivos das três skills e o texto da licença foram conferidos contra os blobs do [commit de origem](https://github.com/obsidianmd/obsidian-skills/tree/43d0e1faa2c671b07264cfd5e2406d6f5745eba5/plugins/obsidian/skills).
