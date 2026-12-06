// Similar section: every retailer product image must be requested at HD width, never as a thumbnail.
const assert = require('node:assert/strict'), ts = require('typescript'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
function load(file) { const module = { exports: {} }; new Function('exports', 'module', 'require', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(module.exports, module, require); return module.exports; }
const { hdImageUrl, HD_IMAGE_WIDTH } = load('lib/retailer-image.ts');
const { shopSuggestions } = load('data/shop-similar.ts');
const sources = require('../data/retailer-sources.json').products;

// Width hints a CDN uses to shrink an image; any value below HD_IMAGE_WIDTH means a blurry card.
function widthHints(raw) {
  const url = new URL(raw), hints = [];
  for (const key of ['w', 'width', 'wid', 'imwidth']) { const v = url.searchParams.get(key); if (v && /^\d+$/.test(v)) hints.push([key, Number(v)]); }
  const im = url.searchParams.get('im'); const m = im && im.match(/width=(\d+)/i); if (m) hints.push(['im', Number(m[1])]);
  for (const seg of url.pathname.split('/')) for (const part of seg.split(/,|%2C/i)) if (/^w_\d+$/.test(part)) hints.push([part, Number(part.slice(2))]);
  if (url.hostname.endsWith('next.co.uk') && !m) hints.push(['next-missing-im', 0]);
  return hints;
}
function assertHd(raw, label) { for (const [key, value] of widthHints(raw)) assert.ok(value >= HD_IMAGE_WIDTH, `${label}: ${key}=${value} is below ${HD_IMAGE_WIDTH}px in ${raw}`); }

// Known thumbnail shapes from each retailer.
const cases = {
  next: ['https://xcdn.next.co.uk/common/items/default/default/itemimages/3_4Ratio/product/lge/F29963s.jpg?im=Resize%2Cwidth%3D180', /im=Resize%2Cwidth%3D1200$/],
  nextBare: ['https://xcdn.next.co.uk/common/items/default/default/itemimages/3_4Ratio/product/lge/AG4042s.jpg', /im=Resize%2Cwidth%3D1200$/],
  zara: ['https://static.zara.net/assets/public/1d6c/x/05588301104-p.jpg?f=auto&ts=1791300052802&w=560', /f=auto&ts=1791300052802&w=1200$/],
  adidas: ['https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/abc/Stan_Smith.jpg', /images\/w_1200%2Cf_auto%2Cq_auto\/abc/],
  puma: ['https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_600,h_600/global/397447/07', /w_1200,h_1200\/global/],
  nike: ['https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cc_scale%2Cw_300%2Cfl_relative%2Cw_1.0%2Ch_1.0/x/NIKE.png', /q_auto:good%2Cc_scale%2Cw_1200%2Cfl_relative%2Cw_1.0%2Ch_1.0\//],
  hm: ['https://image.hm.com/assets/hm/aa/bb/x.jpg?imwidth=396', /imwidth=1200$/],
};
for (const [name, [input, expected]] of Object.entries(cases)) {
  const out = hdImageUrl(input);
  assert.match(out, expected, `${name} -> ${out}`);
  assertHd(out, name);
  assert.equal(hdImageUrl(out), out, `${name} must be idempotent`);
}

// Already-HD and size-free URLs are left exactly as they are; bad input is safe.
for (const keep of [
  'https://media.mango.com/is/image/punto/27056709-48-900?wid=2048',
  'https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_2000,h_2000/global/397447/07/sv01/fnd/EEA/fmt/png/PUMA-Club-II-Era-Sneakers-Unisex',
  'https://image.uniqlo.com/UQ/ST3/eu/imagesgoods/482443/item/eugoods_57_482443_3x4.jpg',
]) assert.equal(hdImageUrl(keep), keep);
assert.equal(hdImageUrl(undefined), undefined);
assert.equal(hdImageUrl('not a url'), 'not a url');

// Shipped data: what the Similar cards render, and the registry a stale refresh falls back to.
let checked = 0;
for (const s of shopSuggestions) if (s.imageUrl) { assertHd(s.imageUrl, `shop-similar ${s.id}`); assertHd(hdImageUrl(s.imageUrl), `rendered ${s.id}`); checked++; }
for (const s of sources) if (s.imageUrl) assertHd(s.imageUrl, `retailer-sources ${s.id}`);
assert.ok(checked > 0, 'expected product images in data/shop-similar.ts');

// The Python refresh job must produce the same HD URLs as the app.
const py = execFileSync('python3', ['-I', '-c', 'import sys,json; sys.path.insert(0, sys.argv[1]); import refresh_retailers as r; print(json.dumps([r.hd_image_url(u) for u in json.loads(sys.stdin.read())]))', path.join(__dirname)], { input: JSON.stringify(Object.values(cases).map(([u]) => u)) }).toString();
JSON.parse(py).forEach((out, i) => { const [name, [input]] = Object.entries(cases)[i]; assert.equal(decodeURIComponent(out), decodeURIComponent(hdImageUrl(input)), `python/ts mismatch for ${name}`); });

console.log(`PASS: ${Object.keys(cases).length} retailer thumbnail patterns upgraded to ${HD_IMAGE_WIDTH}px, ${checked} Similar images and the retailer registry are HD, Python refresh matches the app`);
