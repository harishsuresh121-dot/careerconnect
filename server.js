const fs = require('fs');
const path = require('path');
const express = require('express');

// Load .env locally without requiring extra dependencies
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const apiApp = require('./backend/app');
const localApp = express();
const webappDir = path.join(__dirname, 'src', 'main', 'webapp');

localApp.use(apiApp);
localApp.use(express.static(webappDir, { extensions: ['html'] }));

const PORT = Number(process.env.PORT) || 8080;
localApp.listen(PORT, () => {
  console.log('==================================================');
  console.log('  CareerConnect (Node.js + Supabase PostgreSQL) LIVE  ');
  console.log(`  >>> http://localhost:${PORT} <<<`);
  console.log(`  >>> http://localhost:${PORT}/dashboard.html <<<`);
  console.log('==================================================');
});
