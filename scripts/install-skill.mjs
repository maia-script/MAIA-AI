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
 * Códigos de saída: 0 = sucesso, 1 = erro de instalação, 2 = divergência do catálogo.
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
class CatalogMismatch extends Error {}

function usage() {
  return [
    'MAIA-AI — instalador local de skills',
    '',
    'Uso:',
    '  node scripts/install-skill.mjs <nome>...          instala as skills indicadas',
    '  node scripts/install-skill.mjs --category <id>    instala todas as skills da categoria',
    '  node scripts/install-skill.mjs --all              instala todas as skills',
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

function lstatIfPresent(file) {
  try {
    return fs.lstatSync(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

function canonicalPath(file) {
  if (lstatIfPresent(file)) return fs.realpathSync.native(file);
  const parent = path.dirname(file);
  if (parent === file) throw new UsageError(`a unidade ou raiz do destino não existe: ${file}`);
  return path.join(canonicalPath(parent), path.basename(file));
}

function resolveTarget() {
  const target = canonicalPath(path.resolve(options['--target'] || DEFAULT_TARGET));
  const relToRepo = path.relative(fs.realpathSync.native(ROOT), target);
  const outsideRepo = relToRepo === '..' || relToRepo.startsWith('..' + path.sep) || path.isAbsolute(relToRepo);
  if (!outsideRepo) {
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
      if (st.isSymbolicLink()) throw new UsageError(`link simbólico ou junção na skill: ${full}`);
      if (st.isDirectory()) stack.push(full);
      else if (st.isFile()) {
        files++;
        bytes += st.size;
      } else throw new UsageError(`arquivo especial na skill: ${full}`);
    }
  }
  return { files, bytes };
}

function verifyTree(dir, entry) {
  if (!lstatIfPresent(dir)?.isDirectory() || !lstatIfPresent(path.join(dir, 'SKILL.md'))?.isFile()) {
    throw new UsageError(`skill ausente ou incompleta: ${dir}`);
  }
  const got = countTree(dir);
  if (got.files !== entry.files || got.bytes !== entry.bytes) {
    throw new CatalogMismatch(
      `${entry.name} diverge do catálogo (esperado ${entry.files} arquivos/${entry.bytes} bytes, obtido ${got.files}/${got.bytes}).`,
    );
  }
  return got;
}

function applyPlan(target, plan) {
  fs.mkdirSync(target, { recursive: true });
  const lock = path.join(target, '.maia-ai-install.lock');
  try {
    fs.mkdirSync(lock);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new UsageError(`instalação em andamento ou interrompida. Confira ${lock} antes de tentar de novo.`);
  }

  const changes = [];
  let preserveLock = false;
  try {
    const staged = plan.map((item, index) => {
      const next = path.join(lock, `new-${index}`);
      const backup = path.join(lock, `old-${index}`);
      fs.cpSync(item.src, next, { recursive: true, force: false, errorOnExist: true });
      const size = verifyTree(next, item.entry);
      return { ...item, next, backup, size, backedUp: false, installed: false };
    });

    for (const item of staged) {
      const current = lstatIfPresent(item.dest);
      if (Boolean(current) !== item.exists ||
          (current && (!current.isDirectory() || current.ino !== item.original.ino || current.dev !== item.original.dev))) {
        throw new UsageError(`o destino mudou durante a instalação: ${item.dest}`);
      }
      changes.push(item);
      if (current) {
        fs.renameSync(item.dest, item.backup);
        item.backedUp = true;
      }
      fs.renameSync(item.next, item.dest);
      item.installed = true;
    }
    return staged;
  } catch (error) {
    for (const item of changes.reverse()) {
      try {
        if (item.installed) fs.renameSync(item.dest, item.next);
        if (item.backedUp) fs.renameSync(item.backup, item.dest);
      } catch (rollbackError) {
        preserveLock = true;
        console.error(`Não foi possível restaurar ${item.dest}. Confira ${lock}: ${rollbackError.message}`);
      }
    }
    throw error;
  } finally {
    if (!preserveLock) fs.rmSync(lock, { recursive: true, force: true });
  }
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
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      throw new UsageError(`nome de skill inválido no catálogo: ${name}`);
    }
    const src = path.join(SKILLS_DIR, name);
    const dest = path.join(target, name);
    if (path.dirname(dest) !== target) throw new UsageError(`destino suspeito para ${name}`);
    const entry = byName.get(name);
    const current = lstatIfPresent(dest);
    if (current && !current.isDirectory()) {
      throw new UsageError(`o destino existente não é uma pasta comum: ${dest}`);
    }
    const exists = Boolean(current);
    verifyTree(src, entry);
    if (exists && !force) conflicts.push(dest);
    plan.push({ name, src, dest, entry, exists, original: current });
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

  const installed = applyPlan(target, plan);
  for (const { name, dest, size } of installed) {
    console.log(`ok  ${name} → ${dest} (${size.files} arquivo${size.files === 1 ? '' : 's'})`);
  }

  console.log(`\n${installed.length} skill${installed.length === 1 ? '' : 's'} instalada${installed.length === 1 ? '' : 's'} em ${target}`);
  return 0;
}

try {
  process.exitCode = install();
} catch (error) {
  console.error(`erro: ${error.message}`);
  if (error instanceof UsageError) console.error('Use --help para ver as opções.');
  process.exitCode = error instanceof CatalogMismatch ? 2 : 1;
}
