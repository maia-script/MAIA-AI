# Instalação e uso

Há duas formas de usar o acervo: ler/instalar uma skill manualmente ou usar o helper `scripts/install-skill.mjs`.

## Requisitos

- **Para ler ou copiar skills:** nenhum. Cada skill é uma pasta com `SKILL.md` (frontmatter YAML com `name` e `description`) e, quando necessário, arquivos de apoio (`references/`, `scripts/`, `assets/` etc.).
- **Para o helper e o validador:** Node.js 18 ou mais recente, sem dependências externas.

## Com o helper

O destino padrão é `~/.agents/skills` (`%USERPROFILE%\.agents\skills` no Windows). O helper nunca executa scripts das skills; ele apenas copia pastas.

```bash
# Ver o catálogo por categoria
node scripts/install-skill.mjs --list
node scripts/install-skill.mjs --list --category design

# Instalar uma ou mais skills pelo nome
node scripts/install-skill.mjs humanizer design-taste-frontend

# Instalar uma categoria inteira ou o acervo completo
node scripts/install-skill.mjs --category audiovisual
node scripts/install-skill.mjs --all

# Simular sem copiar nada
node scripts/install-skill.mjs --category design --dry-run

# Outro destino
node scripts/install-skill.mjs humanizer --target "D:\meu-agente\skills"

# Substituir pastas já existentes no destino
node scripts/install-skill.mjs humanizer --force
```

Comportamento:

- Os nomes são validados contra `catalog/catalog.json`; nomes desconhecidos encerram o comando com erro antes de qualquer cópia.
- **Nunca sobrescreve** uma pasta existente sem `--force`. Com `--force`, a pasta de destino daquela skill é removida e recopiada por inteiro (evita misturar arquivos de versões diferentes).
- Antes de copiar, confere conflitos de todas as skills selecionadas; se houver qualquer conflito sem `--force`, não copia nenhuma.
- Depois de copiar, confere que `SKILL.md` existe e que a quantidade de arquivos bate com a registrada no catálogo. Divergência gera aviso e código de saída diferente de zero.
- Recusa um `--target` que aponte para dentro do próprio repositório.
- Códigos de saída: `0` sucesso; `1` erro de uso, nome inválido ou conflito; `2` divergência de arquivos após a cópia.

Para desinstalar, apague a pasta `<destino>/<nome>`.

## Instalação manual

1. Copie `skills/<nome>/` inteira para o diretório de skills do seu agente, mantendo o nome da pasta.
2. Não mova `SKILL.md` nem renomeie a pasta: o campo `name` do frontmatter precisa continuar igual ao nome da pasta.
3. Mantenha `references/`, `scripts/`, `assets/` e demais subpastas relativas: elas são referenciadas por caminhos relativos a partir de `SKILL.md`.
4. Leia o próprio `SKILL.md` antes de usar. Algumas skills declaram requisitos próprios (CLI, bibliotecas, variáveis de ambiente, chaves de API) que o helper **não** instala nem configura.

## O que o helper não faz

- Não instala dependências de sistema, Python, Node ou binários externos citados pelas skills.
- Não executa nem testa os scripts das skills.
- Não configura variáveis de ambiente, credenciais ou arquivos de configuração de agentes.
- Não altera o repositório.

## Windows

Use o Node instalado no `PATH` ou o caminho completo do executável. O helper resolve o destino padrão com `os.homedir()`, então `--target` não é necessário se você usa `C:\Users\<você>\.agents\skills`. Para caminhos com espaços, use aspas.

## Validação do repositório

```bash
node scripts/validate.mjs                 # valida e regrava docs/VALIDATION.md
node scripts/validate.mjs --no-report     # valida sem regravar o relatório
node scripts/validate.mjs --verbose-links # lista todos os links relativos não resolvidos
node scripts/validate.mjs --report outro/caminho.md
```

O validador não altera `skills/`, `licenses/` nem `catalog/`. Ele sai com código `0` quando não há erros (avisos são permitidos) e `1` caso contrário. Os avisos atuais são links relativos dentro de skills de terceiros que apontam para o repositório original ou para o motor externo de alguma skill; o conteúdo original não foi reescrito.
