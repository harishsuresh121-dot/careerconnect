const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src', 'main', 'webapp');
const outDir = path.join(__dirname, '..', 'public');

if (!fs.existsSync(srcDir)) {
  console.error('Source webapp directory not found:', srcDir);
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(srcDir, outDir, {
  recursive: true,
  filter: (src) => !src.includes(`${path.sep}WEB-INF`)
});

console.log('Prepared frontend assets in public/');
