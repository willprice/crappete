// Bundle the small CommonJS dependency graph for the offline WebView.
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname,'..'), modules = new Map();
function visit(file) {
  const id = path.relative(root,file).replaceAll(path.sep,'/');
  if (modules.has(id)) return id;
  modules.set(id,'');
  const source = fs.readFileSync(file,'utf8').replace(/require\(['"]([^'"]+)['"]\)/g, (_, spec) => {
    if (!spec.startsWith('.')) throw Error('External dependency: '+spec);
    const target = path.resolve(path.dirname(file),spec+'.js');
    return 'require('+JSON.stringify(visit(target))+')';
  });
  modules.set(id,source);
  return id;
}
const entry = visit(path.join(root,'src/adapters/table-ui.js'));
const body = [...modules].map(([id,source]) => JSON.stringify(id)+':function(module,exports,require){\n'+source+'\n}').join(',\n');
const bundle = '(function(){const modules={'+body+'};const cache={};function require(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require)}return cache[id].exports}require('+JSON.stringify(entry)+')})();\n';
fs.writeFileSync(path.join(root,'app/src/main/assets/bundle.js'),bundle);

// Embed the selected SVGs so frequent table renders never interrupt image loads.
const artSource=path.join(root,'mockups/english-pattern');
const art=Object.fromEntries(fs.readdirSync(artSource).filter(n=>n.endsWith('.svg')).map(name=>{
  const svg=fs.readFileSync(path.join(artSource,name),'utf8').replace(/<\?xml[^?]*\?>/,'').trim();
  return [path.basename(name,'.svg'),svg];
}));
fs.writeFileSync(path.join(root,'app/src/main/assets/card-images.js'),
  'window.CrapetteCardImages='+JSON.stringify(art)+';\n');
