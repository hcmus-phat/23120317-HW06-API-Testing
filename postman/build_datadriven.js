// Builds the data-driven collection used with: newman run ... -d postman/data/fr05_search_data.csv
const fs = require('fs');
const path = require('path');
const col = {
  info: {
    name: 'HW06 23120317 - FR-05 data-driven search',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    description: 'One request, iterated over postman/data/fr05_search_data.csv (Collection Runner / newman -d).',
  },
  event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: [
    "const sid = pm.environment.get('studentId') || '23120317';",
    "pm.request.headers.upsert({ key: 'X-Student-Id', value: sid });",
    "console.log('[X-Student-Id=' + sid + '] iteration ' + pm.info.iteration + ' ' + pm.iterationData.get('tcId') + ' search=' + pm.iterationData.get('keyword'));",
  ] } }],
  item: [{
    name: 'FR05-DD {{tcId}} search="{{keyword}}"',
    request: {
      method: 'GET', header: [],
      url: { raw: '{{baseUrl}}/api/products?search={{keyword}}', host: ['{{baseUrl}}'], path: ['api', 'products'], query: [{ key: 'search', value: '{{keyword}}' }] },
    },
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: [
      "const d = pm.iterationData;",
      "const tag = '[' + d.get('tcId') + '] ';",
      "pm.test(tag + 'status ' + d.get('expectedStatus'), function () { pm.response.to.have.status(Number(d.get('expectedStatus'))); });",
      "pm.test(tag + 'JSON array', function () { pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'); pm.expect(pm.response.json()).to.be.an('array'); });",
      "const body = pm.response.json();",
      "pm.test(tag + 'count in [' + d.get('expectedMinCount') + ',' + d.get('expectedMaxCount') + ']', function () { pm.expect(body.length).to.be.within(Number(d.get('expectedMinCount')), Number(d.get('expectedMaxCount'))); });",
      "pm.test(tag + 'every name contains keyword (case-insensitive)', function () { const k = String(d.get('keyword')).toLowerCase(); body.forEach(function (p) { pm.expect(String(p.name).toLowerCase()).to.include(k); }); });",
      "if (d.get('mustContainName')) pm.test(tag + 'contains ' + d.get('mustContainName'), function () { pm.expect(body.map(function (p) { return p.name; })).to.include(d.get('mustContainName')); });",
    ] } }],
  }],
};
fs.writeFileSync(path.join(__dirname, 'HW06_23120317_FR05_datadriven.postman_collection.json'), JSON.stringify(col, null, 2));
console.log('data-driven collection written');
