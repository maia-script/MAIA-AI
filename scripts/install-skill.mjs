#!/usr/bin/env node
/**
 * MAIA-AI — instalador local de skills.
 *
 * Uso:
 *   node scripts/install-skill.mjs <nome>... [--target <dir>] [--force] [--dry-run]
 *   node scripts/install-skill.mjs --category <id> [--target <dir>] [--force] [--dry-run]
 *   node scripts/install-skill.mjs --all [--target <dir>] [--force] [--dry-run]
 *   node scripts/install-skill.mjs --list [--category <id>]
 *   node scripts/install-skill.mjs --help
 *
 * Destino padrão: ~/.agents/skills (os.homedir() + .agents/skills).
 * O helper só copia pastas; nunca executa scripts das skills.
 *
 * Códigos de saída: 0 = sucesso; 1 = erro de uso/conflito; 2 = divergência após cópia.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const CATALOG_PATH = path.join(ROOT, 'catalog', 'catalog.json');
const DEFAULT_TARGET = path.join(os.homedir(), '.agents', 'skills');

const argv = process.argv.slice(2);
const boolFlags = new Set(['--all', '--list', '--force', '--dry-run', '--help', '-h']);
const valueFlags = new Set(['--target', '--category']);
const flags = new Set();
const options = {};
const names = [];

class UsageError extends Error {}

function usage() {
  return [
    'MAIA-AI — instalador local de skills',
    '',
    'Uso:',
    '  node scripts/install-skill.mjs <nome>...          instala as skills indicadas',
    '  node scripts/install-skill.mjs --category <id>    instala todas as skills da categoria',
    '  node scripts/install-skill.mjs --all              instala as 450 skills',
    '  node scripts/install-skill.mjs --list [--category <id>]',
    '',
    'Opções:',
    '  --target <dir>   destino (padrão: ~/.agents/skills)',
    '  --dry-run        mostra o que faria, sem copiar nem apagar nada',
    '  --force          substitui pastas já existentes no destino',
    '  --list           lista as skills do catálogo e sai',
    '  -h, --help       mostra esta ajuda',
    '',
    'Exemplos:',
    '  node scripts/install-skill.mjs design-taste-frontend',
    '  node scripts/install-skill.mjs --category design --dry-run',
    '  node scripts/install-skill.mjs humanizer --target "D:\\meu-agente\\skills"',
  ].join('\n');
}

function parseArgs() {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (boolFlags.has(a)) {
      flags.add(a === '-h' ? '--help' : a);
    } else if (valueFlags.has(a)) {
      const v = argv[i + 1];
      if (v === undefined || v === '' || v.startsWith('--')) {
        throw new UsageError(`a opção ${a} precisa de um valor`);
      }
      if (Object.prototype.hasOwnProperty.call(options, a)) {
        throw new UsageError(`a opção ${a} foi informada mais de uma vez`);
      }
      options[a] = v;
      i++;
    } else if (a.startsWith('--')) {
      throw new UsageError(`opção desconhecida: ${a}`);
    } else {
      names.push(a);
    }
  }
}

function loadCatalog() {
  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  } catch (error) {
    throw new UsageError(`não foi possível ler catalog/catalog.json: ${error.message}`);
  }
  if (!catalog || !Array.isArray(catalog.skills) || !Array.isArray(catalog.categories)) {
    throw new UsageError('catalog/catalog.json está em formato inesperado');
  }
  const byName = new Map();
  for (const s of catalog.skills) {
    if (!s || typeof s.name !== 'string' || byName.has(s.name)) {
      throw new UsageError('catalog/catalog.json contém skill inválida ou duplicada');
    }
    byName.set(s.name, s);
  }
  const categoryById = new Map();
  for (const c of catalog.categories) {
    if (!c || typeof c.id !== 'string') throw new UsageError('catalog/catalog.json contém categoria inválida');
    categoryById.set(c.id, c);
  }
  return { catalog, byName, categoryById };
}

function printList(catalog, filterCategory) {
  const categories = filterCategory ? [filterCategory] : catalog.categories;
  let total = 0;
  for (const c of categories) {
    const items = catalog.skills.filter((s) => s.category === c.id);
    console.log(`\n${c.label} (${c.id}) — ${items.length} skill${items.length === 1 ? '' : 's'}`);
    for (const s of items) {
      total++;
      const desc = String(s.description || '').replace(/\s+/g, ' ').trim();
      const short = desc.length > 110 ? desc.slice(0, 109) + '…' : desc;
      console.log(`  ${s.name} — ${short}`);
    }
  }
  console.log(`\nTotal: ${total} skill${total === 1 ? '' : 's'}`);
}

function resolveTarget() {
  const raw = options['--target'] || DEFAULT_TARGET;
  const target = path.resolve(raw);
  const relToRepo = path.relative(ROOT, target);
  if (relToRepo === '' || (!relToRepo.startsWith('..') && !path.isAbsolute(relToRepo))) {
    throw new UsageError(`o destino não pode ficar dentro do repositório: ${target}`);
  }
  if (fs.existsSync(target) && !fs.statSync(target).isDirectory()) {
    throw new UsageError(`o destino existe e não é uma pasta: ${target}`);
  }
  return target;
}

function countTree(dir) {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const st = fs.lstatSync(full);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) stack.push(full);
      else if (st.isFile()) {
        files++;
        bytes += st.size;
      }
    }
  }
  return { files, bytes };
}

function selectSkills({ catalog, byName, categoryById }) {
  const selected = new Set();

  if (flags.has('--all')) {
    if (names.length || options['--category']) {
      throw new UsageError('use --all sozinho, sem nomes ou --category');
    }
    for (const s of catalog.skills) selected.add(s.name);
  }

  if (options['--category']) {
    const cat = options['--category'];
    if (!categoryById.has(cat)) {
      const valid = catalog.categories.map((c) => c.id).join(', ');
      throw new UsageError(`categoria desconhecida: "${cat}". Categorias: ${valid}`);
    }
    if (names.length) throw new UsageError('use nomes de skills ou --category, não os dois juntos');
    for (const s of catalog.skills) if (s.category === cat) selected.add(s.name);
  }

  if (names.length) {
    const unknown = names.filter((n) => !byName.has(n));
    if (unknown.length) {
      throw new UsageError(
        `skill desconhecida${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Use --list para ver os nomes.`,
      );
    }
    for (const n of names) selected.add(n);
  }

  return [...selected].sort((a, b) => a.localeCompare(b));
}

function install() {
  parseArgs();

  if (flags.has('--help')) {
    console.log(usage());
    return 0;
  }

  const { catalog, byName, categoryById } = loadCatalog();

  if (flags.has('--list')) {
    if (flags.has('--all') || names.length || flags.has('--force') || flags.has('--dry-run') || options['--target']) {
      throw new UsageError('--list aceita apenas --category <id> (sem nomes, --all, --target, --force ou --dry-run)');
    }
    let filter = null;
    if (options['--category']) {
      filter = categoryById.get(options['--category']);
      if (!filter) {
        const valid = catalog.categories.map((c) => c.id).join(', ');
        throw new UsageError(`categoria desconhecida: "${options['--category']}". Categorias: ${valid}`);
      }
    }
    printList(catalog, filter);
    return 0;
  }

  if (names.length && options['--category']) {
    throw new UsageError('use nomes de skills ou --category, não os dois juntos');
  }

  const selected = selectSkills({ catalog, byName, categoryById });
  if (!selected.length) throw new UsageError('nenhuma skill selecionada. Use --help para ver as opções.');

  const target = resolveTarget();
  const force = flags.has('--force');
  const dryRun = flags.has('--dry-run');

  const plan = [];
  const conflicts = [];
  for (const name of selected) {
    if (name.includes('/') || name.includes('\\') || name === '.' || name === '..') {
      throw new UsageError(`nome de skill inválido no catálogo: ${name}`);
    }
    const src = path.join(SKILLS_DIR, name);
    const dest = path.join(target, name);
    if (path.dirname(dest) !== target) throw new UsageError(`destino suspeito para ${name}`);
    const entry = byName.get(name);
    if (!fs.existsSync(path.join(src, 'SKILL.md'))) {
      throw new UsageError(`skill ausente ou incompleta no repositório: skills/${name}/SKILL.md`);
    }
    const exists = fs.existsSync(dest);
    if (exists && !fs.lstatSync(dest).isDirectory()) {
      throw new UsageError(`já existe um arquivo (não pasta) em ${dest}; remova-o manualmente antes de instalar`);
    }
    if (exists && !force) conflicts.push(dest);
    plan.push({ name, src, dest, entry, exists });
  }

  if (conflicts.length) {
    console.error(`erro: ${conflicts.length} destino(s) já existem. Nada foi copiado.`);
    for (const c of conflicts) console.error(`  - ${c}`);
    console.error('Use --force para substituir essas pastas ou --target para outro destino.');
    return 1;
  }

  if (dryRun) {
    console.log(`[dry-run] destino: ${target}`);
    for (const p of plan) {
      console.log(`  copiaria ${p.name} → ${p.dest}${p.exists ? ' (substituindo a pasta existente)' : ''}`);
    }
    console.log(`[dry-run] ${plan.length} skill${plan.length === 1 ? '' : 's'}; nada foi alterado.`);
    return 0;
  }

  fs.mkdirSync(target, { recursive: true });
  let copied = 0;
  let hadDivergence = false;

  for (const p of plan) {
    if (p.exists) fs.rmSync(p.dest, { recursive: true, force: true });
    fs.cpSync(p.src, p.dest, { recursive: true, force: true, dereference: false, preserveTimestamps: false });
    copied++;

    const got = countTree(p.dest);
    const c = p.entry;
    const ok = got.files === c.files && got.bytes === c.bytes && fs.existsSync(path.join(p.dest, 'SKILL.md'));
    if (!ok) {
      hadDivergence = true;
      console.error(
        `aviso: ${p.name} copiada, mas divergiu do catálogo (esperado ${c.files} arquivos/${c.bytes} bytes; obtido ${got.files}/${got.bytes}).`,
      );
    } else {
      console.log(`ok  ${p.name} → ${p.dest} (${got.files} arquivo${got.files === 1 ? '' : 's'})`);
    }
  }

  console.log(`\n${copied} skill${copied === 1 ? '' : 's'} instalada${copied === 1 ? '' : 's'} em ${target}`);
  return hadDivergence ? 2 : 0;
}

try {
  process.exitCode = install();
} catch (error) {
  if (error instanceof UsageError) {
    console.error(`erro: ${error.message}`);
    console.error('Use --help para ver as opções.');
    process.exitCode = 1;
  } else {
    throw error;
  }
}
