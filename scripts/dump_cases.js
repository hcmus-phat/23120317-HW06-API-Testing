// Dump metadata of the executable cases (postman/src/*.cases.js) to JSON for the Excel/Markdown builder.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'postman', 'src');
const out = [];
fs.readdirSync(dir).filter(f => f.endsWith('.cases.js')).sort().forEach(f => {
  require(path.join(dir, f)).cases.forEach(c => out.push({ id: c.id, title: c.title, technique: c.technique || '', req: c.req || '',
    method: c.method, path: c.path, auth: c.auth || 'none', body: c.body === undefined ? '' : (typeof c.body === 'string' ? c.body : JSON.stringify(c.body)),
    origin: c.origin || '', bug: c.bug || '' }));
});
fs.writeFileSync(path.join(__dirname, '..', 'testcases', 'executable_cases.json'), JSON.stringify(out, null, 1));
console.log(out.length + ' cases dumped');
