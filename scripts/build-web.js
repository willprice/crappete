// Build the existing table UI with Rust-backed application and AI adapters.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'web/dist');
const run = (command, args) => execFileSync(command, args, { cwd: root, stdio: 'inherit' });
run('cargo', ['build', '--locked', '--release', '-p', 'crapette-web', '--target', 'wasm32-unknown-unknown']);
fs.mkdirSync(out, { recursive: true });
run('wasm-bindgen', ['target/wasm32-unknown-unknown/release/crapette_web.wasm',
  '--target', 'web', '--out-dir', 'web/dist/pkg', '--out-name', 'crapette_web']);

const modules = new Map();
function visit(file) {
  const id = path.relative(root, file).replaceAll(path.sep, '/');
  if (modules.has(id)) return id;
  modules.set(id, '');
  const source = fs.readFileSync(file, 'utf8')
    .replace(/require\(['"]([^'"]+)['"]\)/g, (_, spec) => {
      if (!spec.startsWith('.')) throw Error('Unexpected dependency: ' + spec);
      return 'require(' + JSON.stringify(visit(path.resolve(path.dirname(file), spec + '.js'))) + ')';
    });
  modules.set(id, source);
  return id;
}
const entry = visit(path.join(root, 'web/table-ui.js'));
const body = [...modules].map(([id, source]) => JSON.stringify(id) +
  ':function(module,exports,require){\n' + source + '\n}').join(',\n');
const bundle = '(function(){const modules={' + body +
  '};const cache={};function require(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require)}return cache[id].exports}require(' +
  JSON.stringify(entry) + ')})();\n';
fs.writeFileSync(path.join(out, 'bundle.js'), bundle);
for (const file of ['index.html', 'table.css', 'web-entry.js']) {
  fs.copyFileSync(path.join(root, 'web', file), path.join(out, file));
}
const artDir = path.join(root, 'assets/english-pattern');
const art = Object.fromEntries(fs.readdirSync(artDir).filter(n => n.endsWith('.svg')).map(name => [
  path.basename(name, '.svg'),
  fs.readFileSync(path.join(artDir, name), 'utf8').replace(/<\?xml[^?]*\?>/, '').trim()
]));
fs.writeFileSync(path.join(out, 'card-images.js'), 'window.CrapetteCardImages=' + JSON.stringify(art) + ';\n');

// Version the complete module graph so browsers cannot reuse an older bundle
// after a rebuild, including Firefox's cached dynamic imports.
const hash = createHash('sha256');
for (const file of ['index.html', 'web-entry.js', 'table.css', 'bundle.js', 'card-images.js',
  'pkg/crapette_web.js', 'pkg/crapette_web_bg.wasm']) {
  hash.update(fs.readFileSync(path.join(out, file)));
}
const version = hash.digest('hex').slice(0, 16);
const indexPath = path.join(out, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
for (const file of ['table.css', 'card-images.js', 'web-entry.js']) {
  html = html.replace('"' + file + '"', '"' + file + '?v=' + version + '"');
}
fs.writeFileSync(indexPath, html);
const entryPath = path.join(out, 'web-entry.js');
let entrySource = fs.readFileSync(entryPath, 'utf8');
for (const file of ['./pkg/crapette_web.js', './bundle.js']) {
  entrySource = entrySource.replace("'" + file + "'", "'" + file + '?v=' + version + "'");
}
entrySource = entrySource.replace('await init();',
  "await init({module_or_path: new URL('./pkg/crapette_web_bg.wasm?v=" + version + "', import.meta.url)});");
fs.writeFileSync(entryPath, entrySource);
