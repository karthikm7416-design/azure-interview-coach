// Copies public/ to dist/ for static hosts (no server features).
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'public'), out = path.join(__dirname, '..', 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
console.log('Built static site in dist/');
