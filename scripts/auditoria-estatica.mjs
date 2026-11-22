import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const counts = { backendJs: 0, frontendJs: 0, vueFiles: 0, vueScripts: 0, routeHandlers: 0 };

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function checkNodeSyntax(file, label = path.relative(root, file)) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) failures.push(`${label}: ${result.stderr || result.stdout}`.trim());
}

function resolveLocalImport(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, `${base}.js`, `${base}.mjs`, `${base}.vue`, path.join(base, 'index.js')];
  return candidates.some((candidate) => fs.existsSync(candidate));
}

const backendFiles = walk(path.join(root, 'backend/src')).filter((file) => file.endsWith('.js'));
const frontendFiles = walk(path.join(root, 'frontend/src')).filter((file) => file.endsWith('.js'));
const vueFiles = walk(path.join(root, 'frontend/src')).filter((file) => file.endsWith('.vue'));

for (const file of backendFiles) {
  counts.backendJs += 1;
  checkNodeSyntax(file);
}
for (const file of frontendFiles) {
  counts.frontendJs += 1;
  checkNodeSyntax(file);
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'transporte-vue-check-'));
try {
  for (const file of vueFiles) {
    counts.vueFiles += 1;
    const source = fs.readFileSync(file, 'utf8');
    const scripts = [...source.matchAll(/<script(?:\s+setup)?[^>]*>([\s\S]*?)<\/script>/g)];
    for (let index = 0; index < scripts.length; index += 1) {
      counts.vueScripts += 1;
      const tempFile = path.join(tempDir, `component-${counts.vueScripts}.mjs`);
      fs.writeFileSync(tempFile, scripts[index][1]);
      checkNodeSyntax(tempFile, `${path.relative(root, file)} [script ${index + 1}]`);
    }
  }
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}

// Verifica imports relativos em JS e nos blocos script dos componentes Vue.
for (const file of [...backendFiles, ...frontendFiles, ...vueFiles]) {
  const source = fs.readFileSync(file, 'utf8');
  const scripts = file.endsWith('.vue')
    ? [...source.matchAll(/<script(?:\s+setup)?[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1])
    : [source];
  for (const script of scripts) {
    for (const match of script.matchAll(/(?:from\s*|import\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      if (!resolveLocalImport(file, match[1])) {
        failures.push(`${path.relative(root, file)}: import local não encontrado: ${match[1]}`);
      }
    }
  }
}

// Verifica se os handlers chamados pelas rotas existem nos controllers correspondentes.
for (const routeFile of walk(path.join(root, 'backend/src/routes')).filter((file) => file.endsWith('.routes.js'))) {
  const source = fs.readFileSync(routeFile, 'utf8');
  const controllerImport = source.match(/from\s*['"]\.\.\/controllers\/([^'"]+)['"]/);
  if (!controllerImport) continue;
  const controllerFile = path.join(root, 'backend/src/controllers', controllerImport[1]);
  if (!fs.existsSync(controllerFile)) {
    failures.push(`${path.relative(root, routeFile)}: controller não encontrado (${controllerImport[1]})`);
    continue;
  }
  const routeBody = source.replace(/^import .*;?$/gm, '');
  const controllerBody = fs.readFileSync(controllerFile, 'utf8');
  for (const match of routeBody.matchAll(/controller\.(\w+)/g)) {
    counts.routeHandlers += 1;
    const handler = match[1];
    const exported = new RegExp(`export\\s+(?:async\\s+)?function\\s+${handler}\\b|export\\s+const\\s+${handler}\\b`).test(controllerBody);
    if (!exported) failures.push(`${path.relative(root, routeFile)}: handler ${handler} não exportado por ${controllerImport[1]}`);
  }
}

const schema = fs.readFileSync(path.join(root, 'backend/prisma/schema.prisma'), 'utf8');
const prismaModels = [...schema.matchAll(/^model\s+(\w+)\s+\{/gm)].map((match) => match[1]);
console.log('AUDITORIA ESTÁTICA DO TRANSPORTE WEB');
console.log(`Backend JS: ${counts.backendJs}`);
console.log(`Frontend JS: ${counts.frontendJs}`);
console.log(`Componentes Vue: ${counts.vueFiles}`);
console.log(`Blocos script Vue: ${counts.vueScripts}`);
console.log(`Handlers de rotas verificados: ${counts.routeHandlers}`);
console.log(`Models Prisma: ${prismaModels.length} (${prismaModels.join(', ')})`);
console.log(`Falhas: ${failures.length}`);
if (failures.length) {
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Resultado: verificações estáticas aprovadas.');
}
