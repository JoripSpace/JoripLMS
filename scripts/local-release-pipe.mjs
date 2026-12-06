import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { consumerChecks, git, gitOrThrow, syncSingleConsumer } from './sync-consumers.mjs';
import { executeDeployPipeline } from './ci-deploy.mjs';

function parseArgs(argv) {
  const args = new Set(argv);
  const get = (flag) => {
    const idx = argv.indexOf(flag);
    return idx >= 0 ? argv[idx + 1] : undefined;
  };
  return {
    mode: argv[0] || 'sync', // sync | deploy
    target: get('--target'),
    to: get('--to'),
    configPath: resolve(get('--config') || join(process.cwd(), 'sync/consumers.json')),
    sourceRepoDir: resolve(get('--source') || process.cwd()),
    dryRun: args.has('--dry-run'),
    push: args.has('--push'),
    runChecks: !args.has('--skip-checks'),
    migrationApproved: args.has('--migration-approved'),
  };
}

function resolveLocalWorkspace(consumer) {
  const envKey = `LOCAL_WORKSPACE_${consumer.id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  if (process.env[envKey] && existsSync(process.env[envKey])) return process.env[envKey];
  const candidates = {
    'sulbitspace-yesan': 'C:\\Users\\dbs94\\Downloads\\joripspace-sulbitspace-yesan',
    jpedu: 'C:\\Users\\dbs94\\Downloads\\joripspace-jpedu',
    englishpt: 'C:\\Users\\dbs94\\Downloads\\joripspace-englishpt',
  };
  const found = candidates[consumer.id];
  return found && existsSync(found) ? found : null;
}

async function runSyncMode(opts, config) {
  const targetSha = opts.to || gitOrThrow(opts.sourceRepoDir, ['rev-parse', 'HEAD']);
  const consumers = config.consumers.filter((c) => c.enabled !== false && (!opts.target || c.id === opts.target));
  const results = [];

  for (const consumer of consumers) {
    const workDir = mkdtempSync(join(tmpdir(), `joripcms-local-sync-${consumer.id}-`));
    try {
      const repoUrl = `https://github.com/${consumer.repo}.git`;
      const clone = spawnSync('git', ['clone', '--depth', '50', '--branch', consumer.defaultBranch, repoUrl, workDir], {
        encoding: 'utf8',
      });
      if (clone.status !== 0) {
        results.push({ id: consumer.id, status: 'error', reason: `clone_failed:${(clone.stderr || '').trim().slice(0, 300)}` });
        continue;
      }

      const syncBranch = consumer.syncBranch || config.defaultSyncBranch || 'chore/joripcms-sync';
      gitOrThrow(workDir, ['checkout', '-B', syncBranch]);

      // Install dependencies only when running checks and not dryRun
      const result = syncSingleConsumer({
        sourceRepoDir: opts.sourceRepoDir,
        consumer,
        consumerDir: workDir,
        targetSha,
        dryRun: opts.dryRun,
        runChecks: false,
      });

      if (result.status === 'synced' && !opts.dryRun && opts.runChecks) {
        const ci = spawnSync('npm ci', { cwd: workDir, shell: true, encoding: 'utf8' });
        if (ci.status !== 0) {
          results.push({ ...result, status: 'checks_failed', reason: 'npm_ci_failed' });
          continue;
        }
        const checkResults = [];
        for (const cmd of consumerChecks(consumer)) {
          const r = spawnSync(cmd, { cwd: workDir, shell: true, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
          checkResults.push({ command: cmd, ok: r.status === 0 });
          if (r.status !== 0) break;
        }
        result.testResults = checkResults;
        if (checkResults.some((c) => !c.ok)) {
          result.status = 'checks_failed';
        }
      }

      if (result.status === 'synced' && !opts.dryRun && opts.push) {
        gitOrThrow(workDir, ['add', '-A']);
        const newTree = gitOrThrow(workDir, ['write-tree']);
        const fetchExisting = git(workDir, ['fetch', 'origin', syncBranch]);
        let sameAsRemote = false;
        if (fetchExisting.status === 0) {
          const existingTree = gitOrThrow(workDir, ['rev-parse', 'FETCH_HEAD^{tree}']);
          sameAsRemote = existingTree === newTree;
        }
        if (!sameAsRemote) {
          gitOrThrow(workDir, ['commit', '-m', `chore(cms): sync JoripCMS ${targetSha.slice(0, 7)}`]);
          gitOrThrow(workDir, ['push', '--force-with-lease', 'origin', syncBranch]);
        }
        result.pushed = !sameAsRemote;
        result.skippedDuplicatePush = sameAsRemote;
        result.compareUrl = `https://github.com/${consumer.repo}/compare/${consumer.defaultBranch}...${syncBranch}?expand=1`;
        const bodyPath = join(tmpdir(), `joripcms-pr-body-${consumer.id}.md`);
        writeFileSync(bodyPath, result.prBody, 'utf8');
        result.prBodyFile = bodyPath;
      }

      results.push({
        id: result.id,
        status: result.status,
        fromCommit: result.fromCommit,
        toCommit: result.toCommit,
        appliedManaged: result.appliedManaged?.length ?? 0,
        conflicts: result.conflicts?.map((c) => c.path) ?? [],
        newMigrations: result.newMigrations ?? [],
        dbReviewRequired: Boolean(result.dbReviewRequired),
        pushed: Boolean(result.pushed),
        compareUrl: result.compareUrl || null,
        reason: result.reason || null,
      });
    } catch (error) {
      results.push({ id: consumer.id, status: 'error', reason: error instanceof Error ? error.message : String(error) });
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  }

  console.log(JSON.stringify({ mode: 'sync', sourceCommit: targetSha, results }, null, 2));
}

async function runDeployMode(opts, config) {
  const consumers = config.consumers.filter((c) => c.enabled !== false && (!opts.target || c.id === opts.target));
  const results = [];

  for (const consumer of consumers) {
    const localDir = resolveLocalWorkspace(consumer);
    const useTempClone = !localDir;
    const workDir = useTempClone ? mkdtempSync(join(tmpdir(), `joripcms-local-deploy-${consumer.id}-`)) : localDir;

    try {
      if (useTempClone) {
        const clone = spawnSync('git', ['clone', '--depth', '5', '--branch', consumer.defaultBranch, `https://github.com/${consumer.repo}.git`, workDir], {
          encoding: 'utf8',
        });
        if (clone.status !== 0) {
          results.push({ id: consumer.id, status: 'failed', failedStep: 'clone', error: (clone.stderr || '').trim().slice(0, 300) });
          continue;
        }
        const ci = spawnSync('npm ci', { cwd: workDir, shell: true, encoding: 'utf8' });
        if (ci.status !== 0) {
          results.push({ id: consumer.id, status: 'failed', failedStep: 'npm-ci', error: (ci.stderr || '').trim().slice(0, 300) });
          continue;
        }
      }

      const siteCommit = gitOrThrow(workDir, ['rev-parse', '--short=7', 'HEAD']);
      const metaAbs = join(workDir, consumer.metadataPath || '.joripspace/cms-template.json');
      const cmsCommit = existsSync(metaAbs)
        ? (JSON.parse(readFileSync(metaAbs, 'utf8')).sourceCommit || 'unknown').slice(0, 7)
        : 'unknown';
      const label = `local-${siteCommit}-cms-${cmsCommit}`;
      const preDeploySteps = (consumer.deploySteps || []).filter((s) => s.name !== 'deploy');
      const deployStep = (consumer.deploySteps || []).find((s) => s.name === 'deploy');

      if (opts.dryRun) {
        results.push({
          id: consumer.id,
          status: 'dry_run_ready',
          workspace: useTempClone ? 'remote-clean-clone' : workDir,
          siteCommit,
          cmsCommit,
          label,
          steps: [...preDeploySteps.map((s) => s.name), 'deploy', 'smoke-check'],
        });
        continue;
      }

      const deployed = await executeDeployPipeline({
        cwd: workDir,
        project: consumer.joripspaceProject,
        prodUrl: consumer.prodUrl,
        preDeploySteps,
        deployCommand: deployStep?.command || 'npx --yes @joripspace/cli@latest deploy --cwd . --dir dist --entrypoint worker.js',
        smokePaths: consumer.smokePaths,
        label,
        migrationApproved: opts.migrationApproved,
      });

      results.push({ id: consumer.id, siteCommit, cmsCommit, ...deployed });
    } catch (error) {
      results.push({ id: consumer.id, status: 'failed', error: error instanceof Error ? error.message : String(error) });
    } finally {
      if (useTempClone) rmSync(workDir, { recursive: true, force: true });
    }
  }

  console.log(JSON.stringify({ mode: 'deploy', results }, null, 2));
  if (results.some((r) => r.ok === false || r.status === 'failed')) {
    process.exitCode = 1;
  }
}

const opts = parseArgs(process.argv.slice(2));
const config = JSON.parse(readFileSync(opts.configPath, 'utf8'));
if (opts.mode === 'deploy') {
  await runDeployMode(opts, config);
} else {
  await runSyncMode(opts, config);
}
