const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { Writable } = require('node:stream');
const { fetchPrices, download } = require('../suppliers');
const { placeOrder } = require('../orders');

let base, seen;
const server = http.createServer((req, res) => {
  let text = '';
  req.on('data', d => { text += d; }).on('end', () => {
    seen = { url: req.url, headers: req.headers, body: text && JSON.parse(text) };
    const json = (code, body, headers = {}) => { res.writeHead(code, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(body)); };
    if (req.url.startsWith('/prices?supplier=broken')) return json(503, { message: 'closed' });
    if (req.url.startsWith('/prices')) return json(200, [{ name: 'tea', stock: 3 }, { name: 'rice', stock: 0 }]);
    if (req.url === '/label') return res.end('LABEL'.repeat(1000));
    if (seen.body.item === 'twice') return json(409, {}, { 'x-order': 'A7' });
    if (seen.body.item === 'gone') return json(422, { message: 'out of stock' });
    json(201, { number: 'A8' });
  });
});
test.before(() => new Promise(done => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
test.after(() => { server.close(); server.closeAllConnections(); });
const prices = supplier => new Promise((ok, no) => fetchPrices(base, supplier, (e, list) => (e ? no(e) : ok(list))));

test('only what is in stock', async () => assert.deepEqual(await prices('north & co'), [{ name: 'tea', stock: 3 }]));
test('the supplier name is sent safely', async () => { await prices('north & co'); assert.equal(new URL(seen.url, base).searchParams.get('supplier'), 'north & co'); });
test('a closed supplier is an error with its number', () => assert.rejects(prices('broken'), /answered 503/));
test('no server is an error', () => assert.rejects(new Promise((ok, no) => fetchPrices('http://127.0.0.1:1', 'x', e => (e ? no(e) : ok())))));
test('an order', async () => {
  assert.deepEqual(await placeOrder(base, 'key', { item: 'tea' }), { number: 'A8', again: false });
  assert.equal(seen.headers.authorization, 'Bearer key'); assert.equal(seen.headers['x-shop'], 'corner'); assert.deepEqual(seen.body, { item: 'tea' });
});
test('ordered before', async () => assert.deepEqual(await placeOrder(base, 'key', { item: 'twice' }), { number: 'A7', again: true }));
test('refused with the reason', () => assert.rejects(placeOrder(base, 'key', { item: 'gone' }), /out of stock/));
test('a label is saved whole', async () => { let size = 0; await download(`${base}/label`, new Writable({ write(c, e, next) { size += c.length; next(); } })); assert.equal(size, 5000); });
