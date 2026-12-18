const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const reports = path.join(root, 'audit-reports');
fs.mkdirSync(reports, { recursive: true });
let failed = false;
for (const dir of ['.', 'backend', 'frontend']) {
    const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['audit', '--audit-level=critical', '--json'], { cwd: path.join(root, dir), encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 16 * 1024 * 1024 });
    fs.writeFileSync(path.join(reports, `${dir === '.' ? 'root' : dir}.json`), result.stdout || result.stderr || String(result.error));
    let counts;
    try { counts = JSON.parse(result.stdout).metadata.vulnerabilities; } catch { failed = true; }
    console.log(dir, counts || 'Audit failed', `exit=${result.status}`);
    if (result.status !== 0 || !counts || counts.critical > 0) failed = true;
}
if (failed) process.exitCode = 1;
