// Copies the desk with just the packages it needs: node orbit/desk/pack.js <folder>
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..'), out = path.resolve(process.argv[2] || path.join(root, 'dist/desk'));
fs.rmSync(out, { recursive: true, force: true });
for (const p of ['orbit/desk', 'electron', 'LICENSE', 'THIRD_PARTY_NOTICES.md', ...['epubcfi.js', 'vendor/pdfjs/pdf.mjs', 'vendor/pdfjs/pdf.worker.mjs'].map((f) => 'vendor-src/foliate-js/' + f)]) {
  fs.cpSync(path.join(root, p), path.join(out, p), { recursive: true });
}
fs.writeFileSync(path.join(out, 'vendor-src/foliate-js/package.json'), '{"type":"module"}');
const seen = new Set();
function add(name, from) {
  let dir = from;
  while (!fs.existsSync(path.join(dir, 'node_modules', name, 'package.json'))) { if (dir === path.dirname(dir)) return; dir = path.dirname(dir); }
  const at = path.join(dir, 'node_modules', name);
  if (seen.has(at)) return;
  seen.add(at);
  fs.cpSync(at, path.join(out, path.relative(root, at)), { recursive: true, filter: (f) => !/[\\/]node_modules$/.test(f.slice(at.length)) });
  for (const d of Object.keys(JSON.parse(fs.readFileSync(path.join(at, 'package.json'), 'utf8')).dependencies || {})) add(d, at);
}
for (const name of ['jsdom', '@mozilla/readability', 'rss-parser', 'jszip']) add(name, root);
