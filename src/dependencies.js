import { readFile, stat, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';

const run = promisify(exec);

export async function reviewDependencyRisk({ folder }) {
  const directory = resolve(folder);
  if (!(await stat(directory)).isDirectory()) throw new Error('Source must be a folder.');
  let lockfile;
  try { lockfile = await readFile(join(directory, 'package-lock.json')); }
  catch { return { kind: 'dependency_risk_review', checkedAt:new Date().toISOString(), provider:'npm audit', source: directory, status: 'not verified', reason: 'No package-lock.json found; this npm advisory check does not cover other ecosystems.' }; }
  const sha256 = createHash('sha256').update(lockfile).digest('hex');
  let stdout;
  const scratch = await mkdtemp(join(tmpdir(), 'saas-audit-npm-'));
  try {
    await writeFile(join(scratch, 'package-lock.json'), lockfile);
    try { await writeFile(join(scratch, 'package.json'), await readFile(join(directory, 'package.json'))); }
    catch { await writeFile(join(scratch, 'package.json'), '{"name":"audit-copy","version":"0.0.0"}'); }
    ({ stdout } = await run('npm audit --json --package-lock-only --ignore-scripts --registry=https://registry.npmjs.org/', { cwd: scratch, timeout: 45000, maxBuffer: 4_000_000, windowsHide: true }));
  } catch (error) {
    stdout = error.stdout;
    if (!stdout) return { kind: 'dependency_risk_review', checkedAt:new Date().toISOString(), provider:'npm audit', source: directory, status: 'not verified', lockfileSha256: sha256, reason: `npm audit could not complete: ${String(error.message).slice(0, 180)}` };
  } finally { await rm(scratch, { recursive: true, force: true }); }
  let audit;
  try { audit = JSON.parse(stdout); }
  catch { return { kind: 'dependency_risk_review', checkedAt:new Date().toISOString(), provider:'npm audit', source: directory, status: 'not verified', lockfileSha256: sha256, reason: 'npm audit did not return parseable JSON.' }; }
  if (audit.error) return { kind: 'dependency_risk_review', checkedAt:new Date().toISOString(), provider:'npm audit', source: directory, status: 'not verified', lockfileSha256: sha256, reason: String(audit.error.summary || audit.error.message || 'registry error').slice(0, 180) };
  const advisories = Object.entries(audit.vulnerabilities || {}).map(([name, entry]) => ({ name, severity: entry.severity, vulnerableRange: entry.range,
    advisories: (entry.via || []).filter(item => typeof item === 'object').map(item => ({ title: item.title, url: item.url, source: item.source })).slice(0, 8),
    fixAvailable: entry.fixAvailable }));
  return { kind: 'dependency_risk_review', checkedAt:new Date().toISOString(), provider:'npm audit', source: directory, status: 'completed', lockfileSha256: sha256, advisorySource: 'npm audit registry response',
    summary: { packagesWithAdvisories: advisories.length, counts: audit.metadata?.vulnerabilities || {} }, advisories,
    scope: 'Known npm advisories for the supplied lockfile at scan time. This does not inspect application code, verify exploitability, or cover dependencies missing from the lockfile.' };
}
