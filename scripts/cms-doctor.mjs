import { access, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import {
  cmsDirectoryMappings,
  cmsFileMappings,
  normalizedPath,
  pathIsInside,
  projectOwnedPaths,
} from './cms-template-contract.mjs';

const root = process.cwd();
const results = [];

function record(level, code, message) {
  results.push({ level, code, message });
}

async function exists(relative) {
  try {
    await access(path.join(root, relative));
    return true;
  } catch {
    return false;
  }
}

function patternRoot(value) {
  return normalizedPath(value).replace(/\/\*\*$/, '');
}

function overlaps(left, right) {
  const a = patternRoot(left);
  const b = patternRoot(right);
  return pathIsInside(a, b) || pathIsInside(b, a);
}

const projectMetadataPath = '.joripspace/cms-template.json';
let manifestPath = 'admin-platform-template/template.manifest.json';

let projectMetadata;
let manifest;
try {
  projectMetadata = JSON.parse(await readFile(path.join(root, projectMetadataPath), 'utf8'));
  if (typeof projectMetadata.manifest === 'string' && projectMetadata.manifest) manifestPath = projectMetadata.manifest;
  record('pass', 'project_metadata', `${projectMetadata.template}@${projectMetadata.templateVersion}`);
} catch (error) {
  record('error', 'project_metadata', error instanceof Error ? error.message : String(error));
}

try {
  manifest = JSON.parse(await readFile(path.join(root, manifestPath), 'utf8'));
  record('pass', 'template_manifest', `manifest v${manifest.version}`);
} catch (error) {
  record('error', 'template_manifest', error instanceof Error ? error.message : String(error));
}

if (manifest?.ownership) {
  const groups = {
    managed: manifest.ownership.managedPaths || [],
    project: manifest.ownership.projectOwnedPaths || [],
    generated: manifest.ownership.generatedPaths || [],
  };
  for (const [leftName, leftValues] of Object.entries(groups)) {
    for (const [rightName, rightValues] of Object.entries(groups)) {
      if (leftName >= rightName) continue;
      for (const left of leftValues) {
        for (const right of rightValues) {
          if (overlaps(left, right)) record('error', 'ownership_overlap', `${leftName}:${left} ↔ ${rightName}:${right}`);
        }
      }
    }
  }
  if (!results.some((item) => item.code === 'ownership_overlap')) {
    record('pass', 'ownership', 'managed, project-owned and generated paths do not overlap');
  }
}

const mappedRoots = [
  ...cmsDirectoryMappings.map(([, target]) => normalizedPath(target)),
  ...cmsFileMappings.map(([, target]) => normalizedPath(target)),
];
for (const owned of projectOwnedPaths) {
  for (const mapped of mappedRoots) {
    if (overlaps(owned, mapped)) record('error', 'sync_owns_project_file', `${mapped} overlaps ${owned}`);
  }
}
if (!results.some((item) => item.code === 'sync_owns_project_file')) {
  record('pass', 'sync_boundary', 'CMS sync excludes frontend and project integration files');
}

for (const required of [
  'cms/AGENTS.md',
  'cms/cms.config.ts',
  'cms/extensions/index.ts',
  'cms/generated/README.md',
  'src/cms/contracts.ts',
  'src/cms/delivery.ts',
  'src/cms/client.ts',
]) {
  record(await exists(required) ? 'pass' : 'error', 'required_file', required);
}

const indexSource = await readFile(path.join(root, 'src/index.ts'), 'utf8');
if (indexSource.includes('registerCmsDeliveryApi(app)')) {
  record('pass', 'delivery_api', 'current Worker registers /api/cms/v1 delivery routes');
} else {
  record('error', 'delivery_api', 'registerCmsDeliveryApi(app) is missing');
}

const forbiddenFrontendImports = /from\s+['"][^'"]*(?:\/admin\/|\/cms\/(?!client|contracts))/;
if (projectMetadata?.frontendMode === 'external') {
  record('pass', 'frontend_boundary', 'frontend is owned by a separate project');
} else {
  for (const relative of ['site', 'frontend']) {
    if (!await exists(relative)) {
      record('warning', 'frontend_migration', `${relative}/ does not exist yet; the current public site remains in the combined Worker`);
      continue;
    }
    const search = spawnSync('rg', ['-n', forbiddenFrontendImports.source, relative], { cwd: root, encoding: 'utf8' });
    if (search.status === 0) record('error', 'frontend_internal_import', search.stdout.trim());
  }
}

const git = spawnSync('git', ['diff', '--name-status', '--', 'migrations'], { cwd: root, encoding: 'utf8' });
if (git.status === 0) {
  const destructive = git.stdout.split(/\r?\n/).filter((line) => /^[MD]\s/.test(line));
  if (destructive.length) record('error', 'migration_mutation', destructive.join(', '));
  else record('pass', 'migrations', 'no tracked migration was modified or deleted');
}

for (const item of results) {
  const marker = item.level === 'pass' ? 'PASS' : item.level === 'warning' ? 'WARN' : 'ERROR';
  console.log(`${marker} ${item.code}: ${item.message}`);
}

const errors = results.filter((item) => item.level === 'error');
const warnings = results.filter((item) => item.level === 'warning');
console.log(`summary: ${results.length - errors.length - warnings.length} pass, ${warnings.length} warning, ${errors.length} error`);
if (errors.length) process.exitCode = 1;
