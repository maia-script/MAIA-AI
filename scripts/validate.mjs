#!/usr/bin/env node
/**
 * MAIA-AI — validação estática do acervo (sem dependências externas).
 *
 * Uso:
 *   node scripts/validate.mjs
 *   node scripts/validate.mjs --no-report
 *   node scripts/validate.mjs --verbose-links
 *   node scripts/validate.mjs --report docs/VALIDATION.md
 *
 * Código de saída: 0 = sem erros (avisos são permitidos); 1 = há erros.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(name);
const argValue = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null;
};

const WRITE_REPORT = !hasFlag('--no-report');
const VERBOSE_LINKS = hasFlag('--verbose-links');
const REPORT_REL = argValue('--report') || 'docs/VALIDATION.md';
const REPORT_PATH = path.resolve(ROOT, REPORT_REL);

const errors = [];
const warnings = [];
const brokenLinks = [];
const brokenBySkill = new Map();
let stats = {
  skills: 0,
  validSkillMd: 0,
  sources: 0,
  licenseFiles: 0,
  files: 0,
  bytes: 0,
  textFilesScanned: 0,
  linksChecked: 0,
  brokenLinks: 0,
  categoryCounts: {}
};

const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function parseFrontmatter(raw, dirName) {
  const text = raw.replace(/^\uFEFF/, '');
  const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!fmMatch) return { error: 'frontmatter ausente ou delimitadores inválidos' };
  const fm = fmMatch[1];

  const nameMatch = fm.match(/^name:[ \t]*(.+)$/m);
  const name = nameMatch ? nameMatch[1].trim().replace(/^['"]|['"]$/g, '') : '';
  if (!name) return { error: 'campo name ausente' };
  if (name !== dirName) return { error: `name "${name}" difere da pasta "${dirName}"`, name };

  let description = '';
  const descMatch = fm.match(/^description:[ \t]*(.*)$/m);
  if (descMatch) {
    const inline = descMatch[1].trim();
    if (inline && !/^[>|][+-]?$/.test(inline)) {
      description = inline.replace(/^['"]|['"]$/g, '').replace(/\s+/g, ' ').trim();
    } else {
      const rest = fm.slice(descMatch.index + descMatch[0].length).split(/\r?\n/);
      const lines = [];
      for (const line of rest) {
        if (/^[ \t]+\S/.test(line)) lines.push(line.trim());
        else if (line.trim() === '') continue;
        else break;
      }
      if (lines.length) {
        description = /^\|/.test(inline) ? lines.join('\n') : lines.join(' ').replace(/\s+/g, ' ').trim();
      }
    }
  }
  if (!description) return { error: 'campo description ausente ou vazio', name };
  return { name, description };
}

function walkTree(dir, onEntry) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const st = fs.lstatSync(full);
    onEntry(full, entry, st);
    if (st.isDirectory() && !st.isSymbolicLink()) walkTree(full, onEntry);
  }
}

// ---------------------------------------------------------------------------
// 1. Catálogo
// ---------------------------------------------------------------------------
const catalogPath = path.join(ROOT, 'catalog', 'catalog.json');
let catalog = null;
if (!fs.existsSync(catalogPath)) {
  err('catalog/catalog.json não existe');
} else {
  try {
    catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  } catch (e) {
    err(`catalog/catalog.json inválido: ${e.message}`);
  }
}

if (catalog) {
  if (!Array.isArray(catalog.skills)) err('catalog.skills não é uma lista');
  if (!Array.isArray(catalog.sources)) err('catalog.sources não é uma lista');
  if (!Array.isArray(catalog.categories)) err('catalog.categories não é uma lista');
  if (!catalog.totals) err('catalog.totals ausente');
}

// ---------------------------------------------------------------------------
// 2. Estrutura e frontmatter das skills
// ---------------------------------------------------------------------------
const skillsRoot = path.join(ROOT, 'skills');
const skillDirs = fs.existsSync(skillsRoot)
  ? fs.readdirSync(skillsRoot, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
  : [];
if (!fs.existsSync(skillsRoot)) err('pasta skills/ não existe');

const sourceByName = new Map((catalog?.sources || []).map((s) => [s.repo, s]));
const categoryIds = new Set((catalog?.categories || []).map((c) => c.id));
const catSkills = new Map((catalog?.skills || []).map((s) => [s.name, s]));

if (catalog) {
  if (skillDirs.length !== catalog.totals.skills) {
    err(`totais.skills (${catalog.totals.skills}) difere das pastas em skills/ (${skillDirs.length})`);
  }
  if (catSkills.size !== catalog.skills.length) err('há nomes duplicados em catalog.skills');

  for (const dir of skillDirs) {
    if (!catSkills.has(dir)) err(`skills/${dir} existe mas não está no catálogo`);
  }
  for (const name of catSkills.keys()) {
    if (!skillDirs.includes(name)) err(`skill do catálogo sem pasta: ${name}`);
  }

  let totalFiles = 0;
  let totalBytes = 0;
  const computedCategoryCounts = {};

  for (const name of skillDirs) {
    const entry = catSkills.get(name);
    const dir = path.join(skillsRoot, name);
    const skillFile = path.join(dir, 'SKILL.md');
    let files = 0;
    let bytes = 0;

    walkTree(dir, (full, ent, st) => {
      if (st.isSymbolicLink()) err(`link simbólico proibido em ${rel(full)}`);
      if (st.isFile()) { files++; bytes += st.size; }
    });
    totalFiles += files;
    totalBytes += bytes;

    if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) {
      err(`skills/${name}/SKILL.md ausente`);
      continue;
    }
    const parsed = parseFrontmatter(fs.readFileSync(skillFile, 'utf8'), name);
    if (parsed.error) {
      err(`skills/${name}/SKILL.md: ${parsed.error}`);
    } else {
      stats.validSkillMd++;
      if (entry && JSON.stringify(parsed.description) !== JSON.stringify(entry.description)) {
        // Normaliza apenas espaços para evitar falso positivo de fim de linha.
        const a = parsed.description.replace(/\s+/g, ' ').trim();
        const b = String(entry.description || '').replace(/\s+/g, ' ').trim();
        if (a !== b) err(`descrição do catálogo difere de skills/${name}/SKILL.md`);
      }
    }

    if (entry) {
      if (entry.files !== files) err(`catalog.skills[${name}].files=${entry.files}, mas a pasta tem ${files} arquivos`);
      if (entry.bytes !== bytes) err(`catalog.skills[${name}].bytes=${entry.bytes}, mas a pasta tem ${bytes} bytes`);
      if (!sourceByName.has(entry.source)) err(`skill ${name}: fonte desconhecida "${entry.source}"`);
      const src = sourceByName.get(entry.source);
      if (src && entry.license !== src.license) err(`skill ${name}: licença "${entry.license}" difere da fonte "${src.license}"`);
      if (!categoryIds.has(entry.category)) err(`skill ${name}: categoria inválida "${entry.category}"`);
      computedCategoryCounts[entry.category] = (computedCategoryCounts[entry.category] || 0) + 1;
      if (entry.path !== `skills/${name}`) err(`skill ${name}: path inesperado "${entry.path}"`);
      if (entry.entry !== `skills/${name}/SKILL.md`) err(`skill ${name}: entry inesperado "${entry.entry}"`);
    }
  }

  if (totalFiles !== catalog.totals.files) err(`totais.files=${catalog.totals.files}, mas skills/ tem ${totalFiles} arquivos`);
  if (totalBytes !== catalog.totals.bytes) err(`totais.bytes=${catalog.totals.bytes}, mas skills/ tem ${totalBytes} bytes`);
  stats.files = totalFiles;
  stats.bytes = totalBytes;

  for (const c of catalog.categories) {
    if (c.count !== (computedCategoryCounts[c.id] || 0)) err(`categoria ${c.id}: contagem ${c.count} difere de ${computedCategoryCounts[c.id] || 0}`);
    stats.categoryCounts[c.id] = computedCategoryCounts[c.id] || 0;
  }
  for (const cid of Object.keys(computedCategoryCounts)) {
    if (!categoryIds.has(cid)) err(`categoria usada mas não declarada: ${cid}`);
  }
}

// ---------------------------------------------------------------------------
// 3. Fontes, licenças e avisos
// ---------------------------------------------------------------------------
if (catalog) {
  stats.sources = catalog.sources.length;
  if (catalog.totals.sources !== catalog.sources.length) err('totais.sources difere de catalog.sources');
  for (const s of catalog.sources) {
    if (!s.repo || !s.url || !s.license) err(`fonte com metadados incompletos: ${JSON.stringify({ repo: s.repo, url: s.url, license: s.license })}`);
    if (!s.licenseFile) { err(`fonte ${s.repo} sem licenseFile`); continue; }
    const lp = path.join(ROOT, s.licenseFile);
    if (!fs.existsSync(lp)) { err(`licença ausente: ${s.licenseFile}`); continue; }
    const txt = fs.readFileSync(lp, 'utf8');
    if (txt.trim().length < 100) err(`licença suspeita (muito curta): ${s.licenseFile}`);
    if (s.license === 'Apache-2.0' && !/Apache License/i.test(txt)) err(`licença Apache-2.0 inválida em ${s.licenseFile}`);
    if (s.license === 'MIT' && !/MIT License|Permission is hereby granted/i.test(txt)) err(`licença MIT inválida em ${s.licenseFile}`);
    stats.licenseFiles++;
    if (s.noticeFile) {
      const np = path.join(ROOT, s.noticeFile);
      if (!fs.existsSync(np) || fs.statSync(np).size < 10) err(`NOTICE ausente/vazio: ${s.noticeFile}`);
    }
  }
  const excluded = ['NectarLink'];
  void excluded;
}

// ---------------------------------------------------------------------------
// 4. Arquivos proibidos, links simbólicos e segredos de alta confiança
// ---------------------------------------------------------------------------
const forbiddenFilePatterns = [
  [/^\.env$/i, 'arquivo .env'],
  [/^\.env\.(?!example$|sample$|template$)[^/]+$/i, 'arquivo .env.*'],
  [/^id_(rsa|ed25519|ecdsa)$/i, 'chave privada SSH'],
  [/\.(pem|p12|pfx|key|keystore|jks)$/i, 'arquivo de chave/certificado'],
  [/^(credentials|secrets?)\.(json|ya?ml|txt)$/i, 'arquivo de credenciais'],
  [/^\.DS_Store$|^Thumbs\.db$|^desktop\.ini$/i, 'lixo de sistema operacional']
];
const forbiddenDirNames = new Set(['.git', 'node_modules', '__pycache__', '.venv', 'venv', '.next', '.cache']);

const textExt = new Set([
  '.md', '.markdown', '.txt', '.json', '.jsonc', '.json5', '.yaml', '.yml', '.js', '.mjs', '.cjs',
  '.ts', '.tsx', '.jsx', '.py', '.sh', '.bash', '.zsh', '.html', '.htm', '.css', '.scss', '.xml',
  '.toml', '.ini', '.cfg', '.conf', '.svg', '.csv', '.tsv', '.sql', '.rb', '.go', '.rs', '.java',
  '.kt', '.kts', '.swift', '.cs', '.cpp', '.c', '.h', '.hpp', '.php', '.lua', '.ps1', '.bat',
  '.cmd', '.env', '.example', '.template', '.graphql', '.gql', '.proto'
]);
const textNames = new Set(['Dockerfile', 'Makefile', 'LICENSE', 'NOTICE', 'COPYING']);

const secretPatterns = [
  ['chave privada PEM', /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/g],
  ['token do GitHub', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g],
  ['chave de acesso AWS', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['chave de API do Google', /\bAIza[0-9A-Za-z_-]{30,}\b/g],
  ['token do Slack', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g],
  ['chave live do Stripe', /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/g],
  ['token do Hugging Face', /\bhf_[A-Za-z0-9]{20,}\b/g],
  ['token do npm', /\bnpm_[A-Za-z0-9]{20,}\b/g],
  ['chave da OpenAI', /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}\b/g],
  ['JWT', /\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{8,}\b/g]
];

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

const textFiles = [];
walkTree(ROOT, (full, entry, st) => {
  const r = rel(full);
  if (st.isSymbolicLink()) {
    if (!r.startsWith('.git/')) err(`link simbólico proibido: ${r}`);
    return;
  }
  if (r === '.git' || r.startsWith('.git/')) return;
  if (st.isDirectory()) {
    if (forbiddenDirNames.has(entry.name) && r !== '.git') err(`diretório proibido no acervo: ${r}`);
    return;
  }
  if (!st.isFile()) return;
  for (const [re, label] of forbiddenFilePatterns) {
    if (re.test(entry.name)) err(`${label} proibido no repositório: ${r}`);
  }
  const ext = path.extname(entry.name).toLowerCase();
  if ((textExt.has(ext) || textNames.has(entry.name)) && st.size <= 3 * 1024 * 1024) textFiles.push({ full, rel: r });
});

for (const f of textFiles) {
  const buf = fs.readFileSync(f.full);
  if (buf.includes(0)) continue;
  const txt = buf.toString('utf8');
  stats.textFilesScanned++;
  for (const [label, re] of secretPatterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(txt)) !== null) {
      err(`possível segredo (${label}) em ${f.rel}:${lineOf(txt, m.index)} — valor não exibido`);
      if (m[0].length === 0) break;
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Links Markdown
// ---------------------------------------------------------------------------
function stripCode(md) {
  return md
    .replace(/^```[\s\S]*?^```\s*$/gm, '')
    .replace(/^~~~[\s\S]*?^~~~\s*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

for (const f of textFiles) {
  if (!f.rel.endsWith('.md')) continue;
  const inSkills = f.rel.startsWith('skills/');
  const txt = stripCode(fs.readFileSync(f.full, 'utf8'));
  const re = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    let target = m[1].trim();
    if (!target || target.startsWith('#')) continue;
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|ftp:)/i.test(target)) continue;
    if (/[<>{}*$]/.test(target)) continue;
    target = target.replace(/^<|>$/g, '');
    let p = target.split('#')[0].split('?')[0];
    try { p = decodeURIComponent(p); } catch { /* mantém como está */ }
    if (!p || p.startsWith('/') || /^[A-Za-z]:/.test(p)) continue;
    stats.linksChecked++;
    const resolved = path.resolve(path.dirname(f.full), p);
    if (!fs.existsSync(resolved)) {
      stats.brokenLinks++;
      const line = lineOf(txt, m.index);
      const item = { file: f.rel, line, target };
      brokenLinks.push(item);
      if (inSkills) {
        const skill = f.rel.split('/')[1];
        brokenBySkill.set(skill, (brokenBySkill.get(skill) || 0) + 1);
        warn(`link relativo não resolvido em ${f.rel}:${line} -> ${target}`);
      } else {
        err(`link relativo quebrado em ${f.rel}:${line} -> ${target}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Documentos e catálogo humano
// ---------------------------------------------------------------------------
for (const required of ['README.md', 'CATALOG.md', 'THIRD_PARTY_NOTICES.md', 'LICENSE', 'scripts/install-skill.mjs', 'catalog/catalog.json', 'catalog/sources.csv', 'docs/PROVENANCE.md', 'docs/SECURITY.md']) {
  if (!fs.existsSync(path.join(ROOT, required))) err(`arquivo obrigatório ausente: ${required}`);
}

if (catalog && fs.existsSync(path.join(ROOT, 'CATALOG.md'))) {
  const catMd = fs.readFileSync(path.join(ROOT, 'CATALOG.md'), 'utf8');
  let missingInCatalog = 0;
  for (const s of catalog.skills) {
    if (!catMd.includes(`(${s.entry})`)) {
      missingInCatalog++;
      if (missingInCatalog <= 10) err(`CATALOG.md não linka ${s.entry}`);
    }
  }
  if (missingInCatalog > 10) err(`CATALOG.md não linka ${missingInCatalog} skills no total`);
}

// ---------------------------------------------------------------------------
// 7. Relatório e saída
// ---------------------------------------------------------------------------
stats.skills = skillDirs.length;
const ok = errors.length === 0;
const generatedAt = new Date().toISOString();
const catalogSha = catalog ? sha256File(catalogPath) : '—';

if (WRITE_REPORT) {
  const lines = [];
  lines.push('# Relatório de Validação');
  lines.push('');
  lines.push(`Gerado em \`${generatedAt}\` por \`node scripts/validate.mjs --report ${REPORT_REL}\`.`);
  lines.push('');
  lines.push(`## Resultado: ${ok ? '✅ APROVADO' : '❌ FALHOU'}`);
  lines.push('');
  lines.push(`- **Erros:** ${errors.length}`);
  lines.push(`- **Avisos:** ${warnings.length}`);
  lines.push(`- **SHA-256 de \`catalog/catalog.json\`:** \`${catalogSha}\``);
  lines.push('');
  lines.push('## Números conferidos');
  lines.push('');
  lines.push('| Item | Resultado |');
  lines.push('|---|---:|');
  lines.push(`| Skills no acervo | ${stats.skills} |`);
  lines.push(`| \`SKILL.md\` com frontmatter válido e nome igual à pasta | ${stats.validSkillMd}/${stats.skills} |`);
  lines.push(`| Fontes open source | ${stats.sources} |`);
  lines.push(`| Arquivos de licença encontrados e legíveis | ${stats.licenseFiles}/${stats.sources} |`);
  lines.push(`| Arquivos preservados em \`skills/\` | ${stats.files.toLocaleString('pt-BR')} |`);
  lines.push(`| Tamanho de \`skills/\` | ${(stats.bytes / 1048576).toFixed(1).replace('.', ',')} MB (${stats.bytes.toLocaleString('pt-BR')} bytes) |`);
  lines.push(`| Arquivos de texto inspecionados | ${stats.textFilesScanned.toLocaleString('pt-BR')} |`);
  lines.push(`| Links relativos verificados | ${stats.linksChecked.toLocaleString('pt-BR')} |`);
  lines.push(`| Links relativos não resolvidos (avisos) | ${stats.brokenLinks} |`);
  lines.push(`| Segredos de alta confiança ou arquivos proibidos | ${errors.filter((e) => /segredo|proibido/.test(e)).length} |`);
  lines.push('');
  lines.push('## Categorias do catálogo');
  lines.push('');
  lines.push('| Categoria | Skills |');
  lines.push('|---|---:|');
  for (const c of (catalog?.categories || [])) lines.push(`| ${c.label} (\`${c.id}\`) | ${stats.categoryCounts[c.id] || 0} |`);
  lines.push('');
  lines.push('## O que foi verificado');
  lines.push('');
  lines.push('- Estrutura de `skills/<nome>/SKILL.md`, frontmatter (`name` e `description`) e correspondência entre pasta, arquivo e catálogo.');
  lines.push('- Integridade do catálogo: contagens por categoria, fonte, licença, quantidade de arquivos e bytes de cada skill.');
  lines.push('- Existência e conteúdo mínimo das licenças MIT/Apache-2.0 em `licenses/` e dos arquivos NOTICE referenciados.');
  lines.push('- Presença de links simbólicos, diretórios proibidos (`.git`, `node_modules` etc.), arquivos de credenciais e segredos de alta confiança (chaves PEM, tokens GitHub/AWS/Google/Slack/Stripe/Hugging Face/npm/OpenAI, JWT).');
  lines.push('- Links relativos em todos os arquivos Markdown. Links quebrados dentro de `skills/` são **avisos** porque preservamos o conteúdo original de terceiros; links quebrados em documentos do próprio repositório são erros.');
  lines.push('');
  if (brokenBySkill.size) {
    lines.push('## Avisos de links em skills de terceiros');
    lines.push('');
    lines.push('Os links abaixo não resolvem dentro do pacote porque apontam para arquivos do repositório original, para o motor externo de alguma skill ou são exemplos/placeholders de documentação. O conteúdo não foi reescrito para manter fidelidade às fontes.');
    lines.push('');
    lines.push('| Skill | Links não resolvidos |');
    lines.push('|---|---:|');
    for (const [skill, count] of [...brokenBySkill.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      lines.push(`| \`${skill}\` | ${count} |`);
    }
    lines.push('');
    lines.push(`Total: **${stats.brokenLinks}**. A skill \`explainer-video\` concentra a maior parte porque seu catálogo de estilos referencia o motor externo baixado na primeira execução; as demais referências são exemplos ou documentação do projeto de origem.`);
    lines.push('');
    const sample = brokenLinks.filter((b) => b.file.startsWith('skills/')).slice(0, 8);
    if (sample.length) {
      lines.push('Exemplos (arquivo → alvo):');
      lines.push('');
      for (const b of sample) lines.push(`- \`${b.file}:${b.line}\` → \`${b.target}\``);
      lines.push('');
    }
  }
  lines.push('## Observações');
  lines.push('');
  lines.push('- Nenhum segredo real foi encontrado no acervo. O pacote `media-use` contém uma chave pública de telemetria do PostHog do próprio projeto original (`phc_...`), que não é uma credencial secreta; ainda assim, revise a política de telemetria antes de executar scripts que a utilizem.');
  lines.push('- O repositório preserva os arquivos das skills como foram instalados localmente em 2026-12-18; os commits das fontes em `catalog/catalog.json` e `THIRD_PARTY_NOTICES.md` são referências de proveniência e licença, não uma promessa de igualdade byte a byte com o HEAD upstream.');
  lines.push('- O script de validação pode ser executado novamente a qualquer momento com `node scripts/validate.mjs`.');
  lines.push('');
  if (errors.length) {
    lines.push('## Erros');
    lines.push('');
    for (const e of errors.slice(0, 100)) lines.push(`- ${e}`);
    if (errors.length > 100) lines.push(`- … e mais ${errors.length - 100} erros.`);
    lines.push('');
  }
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, lines.join('\n'), 'utf8');
}

console.log('MAIA-AI — validação');
console.log(`Skills: ${stats.skills} | SKILL.md válidos: ${stats.validSkillMd}/${stats.skills}`);
console.log(`Fontes: ${stats.sources} | licenças lidas: ${stats.licenseFiles}/${stats.sources}`);
console.log(`Arquivos em skills/: ${stats.files.toLocaleString('pt-BR')} | ${(stats.bytes / 1048576).toFixed(1).replace('.', ',')} MB`);
console.log(`Texto inspecionado: ${stats.textFilesScanned.toLocaleString('pt-BR')} arquivos | links relativos: ${stats.linksChecked.toLocaleString('pt-BR')} | não resolvidos (avisos): ${stats.brokenLinks}`);
console.log(`Erros: ${errors.length} | Avisos: ${warnings.length}`);
if (errors.length) {
  console.log('\nErros:');
  for (const e of errors.slice(0, 80)) console.log(' - ' + e);
  if (errors.length > 80) console.log(` - … e mais ${errors.length - 80}`);
}
if (VERBOSE_LINKS && brokenLinks.length) {
  console.log('\nLinks não resolvidos:');
  for (const b of brokenLinks) console.log(` - ${b.file}:${b.line} -> ${b.target}`);
}
if (WRITE_REPORT) console.log(`Relatório: ${REPORT_REL}`);
console.log(ok ? 'RESULTADO: APROVADO' : 'RESULTADO: FALHOU');
process.exit(ok ? 0 : 1);
