// Copies the site into dist/ (no bundling needed: the app is plain HTML, CSS and JS).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
// ... existing code ...
fs.mkdirSync(dist, { recursive: true });

// Add 'css', 'js', and any other asset folders to this array
const itemsToCopy = ['index.html', 'favicon.svg', 'staticwebapp.config.json', 'css', 'js'];

for (const item of itemsToCopy) {
  const srcPath = path.join(root, item);
  const destPath = path.join(dist, item);
  
  // Use fs.cpSync instead of fs.copyFileSync to handle directories
  fs.cpSync(srcPath, destPath, { recursive: true });
}
// ... existing code ...
console.log('Built to dist/');
