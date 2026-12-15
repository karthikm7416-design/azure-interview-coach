// Checks that every file referenced by public/index.html exists and every script parses.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public');
const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="((?!https?:)[^"#]+)"/g)].map(m => m[1]);
let failed = false;
for (const ref of refs) if (!fs.existsSync(path.join(pub, ref))) { console.error('MISSING:', ref); failed = true; }
const files = [path.join(root, 'server.js'), ...fs.readdirSync(path.join(pub, 'js')).filter(f => f.endsWith('.js')).map(f => path.join(pub, 'js', f))];
for (const f of files) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { console.error('SYNTAX ERROR in ' + path.relative(root, f) + '\n' + e.stderr); failed = true; }
}
if (failed) process.exit(1);
console.log('Check passed: ' + refs.length + ' local references found, ' + files.length + ' scripts parse.');
