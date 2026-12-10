// Checks that every file referenced by index.html exists and every script parses.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="((?!https?:)[^"#]+)"/g)].map(m => m[1]);
let failed = false;
for (const ref of refs) {
  if (!fs.existsSync(path.join(root, ref))) { console.error('MISSING:', ref); failed = true; }
}
for (const file of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', path.join(root, 'js', file)], { stdio: 'pipe' }); }
  catch (e) { console.error('SYNTAX ERROR in js/' + file + '\n' + e.stderr); failed = true; }
}
if (failed) process.exit(1);
console.log('Check passed: ' + refs.length + ' local references found, all scripts parse.');
