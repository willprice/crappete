// Build the existing table UI with Rust-backed application and AI adapters.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'web/dist');
const run = (command, args) => execFileSync(command, args, { cwd: root, stdio: 'inherit' });
run('cargo', ['build', '--locked', '--release', '-p', 'crapette-web', '--target', 'wasm32-unknown-unknown']);
fs.mkdirSync(out, { recursive: true });
run('wasm-bindgen', ['target/wasm32-unknown-unknown/release/crapette_web.wasm',
  '--target', 'web', '--out-dir', 'web/dist/pkg', '--out-name', 'crapette_web']);

const replacements = new Map([
  ['src/domain/game.js', 'web/card-display.js'],
  ['src/application/game-service.js', 'web/game-service.js'],
  ['src/adapters/computer.js', 'web/computer.js']
]);
const modules = new Map();
function visit(file) {
  const id = path.relative(root, file).replaceAll(path.sep, '/');
  if (modules.has(id)) return id;
  modules.set(id, '');
  const actual = replacements.get(id) || id;
  const source = fs.readFileSync(path.join(root, actual), 'utf8')
    .replace(/require\(['"]([^'"]+)['"]\)/g, (_, spec) => {
      if (!spec.startsWith('.')) throw Error('Unexpected dependency: ' + spec);
      return 'require(' + JSON.stringify(visit(path.resolve(path.dirname(file), spec + '.js'))) + ')';
    }).replace('window.AndroidStorage || window.localStorage', 'window.localStorage');
  modules.set(id, source);
  return id;
}
const entry = visit(path.join(root, 'src/adapters/table-ui.js'));
const body = [...modules].map(([id, source]) => JSON.stringify(id) +
  ':function(module,exports,require){\n' + source + '\n}').join(',\n');
const bundle = '(function(){const modules={' + body +
  '};const cache={};function require(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require)}return cache[id].exports}require(' +
  JSON.stringify(entry) + ')})();\n';
fs.writeFileSync(path.join(out, 'bundle.js'), bundle);
for (const file of ['index.html', 'table.css', 'web-entry.js']) {
  fs.copyFileSync(path.join(root, 'web', file), path.join(out, file));
}
const artDir = path.join(root, 'mockups/english-pattern');
const art = Object.fromEntries(fs.readdirSync(artDir).filter(n => n.endsWith('.svg')).map(name => [
  path.basename(name, '.svg'),
  fs.readFileSync(path.join(artDir, name), 'utf8').replace(/<\?xml[^?]*\?>/, '').trim()
]));
fs.writeFileSync(path.join(out, 'card-images.js'), 'window.CrapetteCardImages=' + JSON.stringify(art) + ';\n');
