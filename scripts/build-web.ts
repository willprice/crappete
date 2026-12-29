// Build the existing table UI with Rust-backed application and AI adapters.
const fs = require('node:fs') as typeof import('node:fs');
const path = require('node:path') as typeof import('node:path');
const { createHash } = require('node:crypto') as typeof import('node:crypto');
const { execFileSync } = require('node:child_process') as typeof import('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'web/dist');
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { cwd: root, stdio: 'inherit' });
run('cargo', [
  'build',
  '--locked',
  '--release',
  '-p',
  'crapette-web',
  '--target',
  'wasm32-unknown-unknown',
]);
fs.mkdirSync(out, { recursive: true });
run('wasm-bindgen', [
  'target/wasm32-unknown-unknown/release/crapette_web.wasm',
  '--target',
  'web',
  '--out-dir',
  'web/dist/pkg',
  '--out-name',
  'crapette_web',
]);

const { buildSync, transformSync } = require('esbuild') as typeof import('esbuild');
const bundle = buildSync({
  entryPoints: [path.join(root, 'web/table-ui.ts')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  write: false,
}).outputFiles[0].text;
fs.writeFileSync(path.join(out, 'bundle.js'), bundle);
for (const file of ['index.html', 'table.css']) {
  fs.copyFileSync(path.join(root, 'web', file), path.join(out, file));
}
fs.writeFileSync(
  path.join(out, 'web-entry.js'),
  transformSync(fs.readFileSync(path.join(root, 'web/web-entry.ts'), 'utf8'), {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
  }).code,
);
const artDir = path.join(root, 'assets/english-pattern');
const art = Object.fromEntries(
  fs
    .readdirSync(artDir)
    .filter((n) => n.endsWith('.svg'))
    .map((name) => [
      path.basename(name, '.svg'),
      fs
        .readFileSync(path.join(artDir, name), 'utf8')
        .replace(/<\?xml[^?]*\?>/, '')
        .trim(),
    ]),
);
fs.writeFileSync(
  path.join(out, 'card-images.js'),
  'window.CrapetteCardImages=' + JSON.stringify(art) + ';\n',
);

// Version the complete module graph so browsers cannot reuse an older bundle
// after a rebuild, including Firefox's cached dynamic imports.
const hash = createHash('sha256');
for (const file of [
  'index.html',
  'web-entry.js',
  'table.css',
  'bundle.js',
  'card-images.js',
  'pkg/crapette_web.js',
  'pkg/crapette_web_bg.wasm',
]) {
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
  entrySource = entrySource
    .replaceAll('"' + file + '"', '"' + file + '?v=' + version + '"')
    .replaceAll("'" + file + "'", "'" + file + '?v=' + version + "'");
}
entrySource = entrySource.replace(
  'await init();',
  "await init({module_or_path: new URL('./pkg/crapette_web_bg.wasm?v=" +
    version +
    "', import.meta.url)});",
);
fs.writeFileSync(entryPath, entrySource);

// Publish the standalone design studies with their compiled TypeScript scripts.
const studies = path.join(out, 'studies');
fs.mkdirSync(studies, { recursive: true });
fs.cpSync(path.join(root, 'mockups'), path.join(studies, 'mockups'), {
  recursive: true,
  filter: (source) => !source.endsWith('.ts'),
});
fs.cpSync(artDir, path.join(studies, 'assets/english-pattern'), { recursive: true });
for (const file of ['compare', 'spades', 'study-cards', 'table']) {
  const source = fs.readFileSync(path.join(root, 'mockups', file + '.ts'), 'utf8');
  fs.writeFileSync(
    path.join(studies, 'mockups', file + '.js'),
    transformSync(source, { loader: 'ts', target: 'es2022' }).code,
  );
}
fs.writeFileSync(
  path.join(studies, 'assets/cards.js'),
  buildSync({
    entryPoints: [path.join(root, 'assets/cards.ts')],
    bundle: true,
    format: 'iife',
    write: false,
    target: 'es2022',
  }).outputFiles[0].text,
);
