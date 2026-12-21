// Pure mapping rules: saved clothing details -> drawn mannequin garments.
const assert = require('node:assert/strict');
const { dressMannequin, garmentColour, garmentKind } = require('/tmp/static-threads-mannequin-tests/garment-mannequin.js');
const catalog = require('../data/catalog.json').items;
const kind = (category, name, subcategory = '') => garmentKind({ category, name, subcategory });
for (const item of catalog) {
  const piece = { name: item.name, category: item.category, subcategory: item.subcategory, colour: item.primaryColour };
  assert.ok(garmentKind(piece), `${item.name} must have a mannequin shape`);
  assert.equal(dressMannequin([piece]).garments[0].colourKnown, true, `${item.name} must have a known colour`);
}
assert.equal(kind('tops', 'White Navy Raglan', 'long-sleeve raglan t-shirt'), 'long-top');
assert.equal(kind('tops', 'White Tee', 't-shirt'), 'tee');
assert.equal(kind('shirts', 'Navy Pattern Shirt', 'half-sleeve patterned shirt'), 'short-shirt');
assert.equal(kind('shirts', 'Dress shirt'), 'shirt');
assert.equal(kind('tops', 'Blue kurta', 'kurta'), 'tunic');
assert.equal(kind('dresses', 'Silk sari'), 'drape');
assert.equal(kind('bottoms', 'Pleated maxi skirt'), 'long-skirt');
assert.equal(kind('other', 'Mystery piece'), null);
assert.equal(garmentColour('Olive green'), '#687153');
assert.equal(garmentColour('Dark navy'), '#1b2438');
assert.equal(garmentColour('White/Black'), garmentColour('white'));
assert.equal(garmentColour('Unknown'), null);
assert.equal(garmentColour('tailored'), null, 'Colours match whole words only');
const look = dressMannequin([
  { name: 'White Tee', category: 'tops', colour: 'White' }, { name: 'Black Tee', category: 'tops', colour: 'Black' },
  { name: 'Black Jeans', category: 'jeans', colour: 'Unknown' }, { name: 'Watch', category: 'accessories', colour: 'Silver' }
]);
assert.deepEqual(look.garments.map(g => g.slot), ['top', 'bottom']);
assert.equal(look.garments[1].colour, garmentColour('black'), 'A colour in the name is used when the colour is not set');
assert.deepEqual(look.notShown.map(p => p.name), ['Black Tee', 'Watch'], 'Pieces that are not drawn must be reported');
assert.deepEqual(dressMannequin([{ name: 'Red dress', category: 'dresses' }, { name: 'Jeans', category: 'jeans' }]).notShown.map(p => p.name), ['Jeans']);
console.log('PASS: garment shapes, colours, one garment per position, and pieces that cannot be drawn.');
