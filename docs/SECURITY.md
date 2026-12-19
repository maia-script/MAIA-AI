# Segurança e privacidade do acervo

Revisão estática feita antes de empacotar e publicar as 450 skills. O objetivo foi responder a três perguntas: há credenciais ou dados pessoais da máquina no acervo? Há código de terceiros com comportamento que merece atenção? O que o validador automático cobre — e o que não cobre?

## Resultado

- **Nenhum segredo real encontrado** no snapshot: sem chaves privadas PEM, tokens GitHub/AWS/Google/Slack/Stripe/Hugging Face/npm/OpenAI ou JWT válidos.
- **Nenhum arquivo de credencial ou ambiente:** sem `.env` (fora exemplos/templates, que também não foram encontrados), `credentials.json`, `secrets.*`, `id_rsa`/`id_ed25519`, `.pem`, `.key`, `.p12` ou `.pfx`.
- **Nenhum link simbólico**, nenhuma pasta `.git`, `node_modules`, `__pycache__`, `.venv` ou similar dentro de `skills/`.
- **Nenhum caminho pessoal desta máquina** (usuário, `AppData`, `OneDrive` etc.) em texto legível. As ocorrências de caminhos encontradas são placeholders genéricos de documentação e testes (ex.: `C:\Users\me`, `C:\Users\...\project`, `C:\Users\Zoë`, `/home/alice/`, `/home/u/`).
- Nenhuma skill de terceiro foi editada para chegar a esse resultado: os achados abaixo foram revisados um a um e classificados como não secretos.

## Escopo da varredura

- **4.494 arquivos de texto (38,2 MB)** no snapshot de `~/.agents/skills`, incluindo markdown, JSON, YAML, scripts JS/TS/Python/shell, HTML/CSS, JSONL, GLSL, EDL e arquivos sem extensão legíveis.
- Padrões de alta confiança: chave privada PEM, token GitHub, chave de acesso AWS, chave de API Google, token Slack, chave Stripe live/test, token Hugging Face, token npm, chave OpenAI e JWT.
- Padrões genéricos de segredo (`api_key = "..."`, `secret = "..."`, `token = "..."`, `password = "..."`, `pwd = "..."`) para revisão manual.
- Contagem de arquivos e bytes por skill; presença de `SKILL.md` e frontmatter (`name` igual à pasta, `description` preenchida).
- Links relativos em Markdown.
- Tipos fora da varredura automática inicial foram revisados à parte: 2 `.jsonl`, 1 `.edl`, 1 `.glsl`, 10 arquivos sem extensão (`.gitignore`, `.gitkeep`, `VERSION`, launcher `impeccable`) e o wrapper `impeccable.cmd`. Nenhum contém segredo.
- A mesma checagem de segredos de alta confiança, arquivos proibidos e links simbólicos é repetida pelo validador (`node scripts/validate.mjs`) a cada execução. O relatório fica em `docs/VALIDATION.md`.

Arquivos binários (imagens `.webp`/`.png`/`.jpg`, fontes `.woff2`, áudio e vídeo) não foram inspecionados byte a byte; foram tratados como assets estáticos das skills e nenhum tem mais de 1,3 MB.

## Achados revisados

### 1. `media-use/scripts/lib/telemetry.mjs` — chave de projeto do PostHog (`phc_...`)

O regex genérico de segredo marcou a constante `POSTHOG_API_KEY` em `skills/media-use/scripts/lib/telemetry.mjs`. É uma chave de projeto do PostHog no formato `phc_...`, feita para SDKs client-side. Pelo desenho do PostHog ela não dá acesso de leitura a dados, mas permite enviar eventos ao projeto de origem — por isso **não é uma credencial sua nem foi gerada aqui**, e sim um trecho do código upstream do HyperFrames.

O que o código faz: registra eventos de uso agregados (o comentário do arquivo afirma que as propriedades não carregam texto de intenção, nomes de arquivo ou caminhos). O envio é desativado quando qualquer condição de opt-out vale:

- `HYPERFRAMES_NO_TELEMETRY` ou `DO_NOT_TRACK` com valor `1`, `true`, `yes` ou `on` (sem diferenciar maiúsculas);
- `~/.hyperframes/config.json` (ou `$HYPERFRAMES_CONFIG_DIR/config.json`) com `"telemetryEnabled": false`, gravado por `hyperframes telemetry disable`;
- `CI=true`/`1` ou `NODE_ENV=development`.

Se você não quiser nenhum envio, defina `DO_NOT_TRACK=1` (ou `HYPERFRAMES_NO_TELEMETRY=1`) no ambiente antes de rodar qualquer script do `media-use`/HyperFrames. O arquivo não foi alterado.

### 2. `x-api/SKILL.md` — placeholders

As ocorrências de "token" e "secret" são exemplos de configuração com valores fictícios (`"your-consumer-key"`, `"your-access-token"`, `"your-access-token-secret"` etc.), não credenciais reais.

### 3. `kubernetes-patterns/SKILL.md` — exemplo didático

O trecho marcado como segredo é um exemplo de ConfigMap com `DB_PASSWORD` que o próprio texto manda **não** usar (`NEVER — use Secret or external secrets`). É material de ensino, não uma credencial.

### 4. `impeccable/scripts/` — launchers que executam binário baixado

`skills/impeccable/scripts/impeccable` (shell) e `impeccable.cmd` (Windows, ~32 KB) são wrappers upstream do CLI Impeccable. Eles procuram um binário local (`bin/<os>-<arch>/impeccable`), um binário em `~/.impeccable/bin`, um cache versionado ou o `impeccable` no `PATH`; se não houver, baixam a release do motor do projeto de origem (tag `engine-v<versão>`, em `github.com/pbakaus/impeccable`) e o executam. A versão fica em `impeccable/scripts/VERSION`.

Não há segredo no wrapper, mas há comportamento de rede e execução de binário obtido externamente. Isso é decisão de quem instala: se não quiser esse comportamento, não execute o `impeccable` ou defina `IMPECCABLE_BIN` apontando para um binário que você mesmo forneceu.

### 5. Fixtures de teste

`skill-comply/fixtures/compliant_trace.jsonl` e `noncompliant_trace.jsonl` contêm traços sintéticos de teste; `taste-application/scripts/tasteforge/fixtures/flashethereal/flashethereal-cut.edl` e `agent-wrapped/scripts/claude/field.glsl` são artefatos de exemplo sem credenciais.

## O que esta revisão não garante

- **Não houve execução dinâmica das 450 skills.** A varredura é estática; não prova que um script de terceiro não tenta acessar rede, ler arquivos ou baixar binários ao ser executado. Vários scripts realmente fazem isso — é a função deles.
- **Não houve auditoria linha a linha de todos os scripts.** Foram aplicados padrões conhecidos de segredo, revisão de achados genéricos, inspeção dos tipos de arquivo fora do padrão e dos binários/launchers.
- **Segredos futuros não são detectados automaticamente.** Se você adicionar sua chave de API em um `SKILL.md`, script ou `.env`, não há nada que impeça isso além da sua disciplina e da checagem de padrões do validador.
- O validador ajuda, mas não substitui revisão humana antes de executar código de terceiros.

## Recomendações práticas

1. Leia o `SKILL.md` e os scripts de uma skill antes de rodá-la; trate toda skill instalada como código de terceiros.
2. Rode `node scripts/validate.mjs` antes de cada commit ou atualização de skill.
3. Use variáveis de ambiente ou um cofre de segredos fora do repositório para suas credenciais; nunca grave chaves em `skills/`, `catalog/` ou `docs/`.
4. Se não quiser telemetria do ecossistema HyperFrames/`media-use`, exporte `DO_NOT_TRACK=1` ou `HYPERFRAMES_NO_TELEMETRY=1`.
5. Revise dependências e permissões antes de executar skills que acessam contas externas (GitHub, X, Google Workspace, Slack, e-mail, pagamentos etc.).
6. Ao atualizar uma skill, compare com o upstream e repita a varredura: o snapshot atual é de 2026-12-18.
