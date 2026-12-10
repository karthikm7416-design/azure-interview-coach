// Copies the site into dist/ (no bundling needed: the app is plain HTML, CSS and JS).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const item of ['index.html', 'favicon.svg', 'staticwebapp.config.json', 'css', 'js']) {
  fs.cpSync(path.join(root, item), path.join(dist, item), { recursive: true });
}
console.log('Built to dist/');
