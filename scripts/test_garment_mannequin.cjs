// Pure mapping rules: saved clothing details -> five-pose mannequin photograph and crop.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { mannequinLook, garmentColour, garmentKind } = require('/tmp/static-threads-mannequin-tests/lib/garment-mannequin.js');
const catalog = require('../data/catalog.json').items;
const kind = (category, name, subcategory = '') => garmentKind({ category, name, subcategory });
const look = (category, name, colour = '', subcategory = '') => mannequinLook({ category, name, colour, subcategory });

for (const item of catalog) {
  const piece = { name: item.name, category: item.category, subcategory: item.subcategory, colour: item.primaryColour };
  const result = mannequinLook(piece);
  assert.ok(result, `${item.name} must have a mannequin picture`);
  assert.ok(fs.existsSync(path.join(__dirname, '../public', result.asset)), `${result.asset} must exist`);
  assert.equal(result.crops.length, 5, 'Every piece has five poses');
  for (const [x, y, w, h] of result.crops) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= result.width && y + h <= result.height, `${item.name} crop stays on the board`);
}
assert.equal(kind('tops', 'White Navy Raglan', 'long-sleeve raglan t-shirt'), 'long-top');
assert.equal(kind('shirts', 'Navy Pattern Shirt', 'half-sleeve patterned shirt'), 'short-shirt');
assert.equal(kind('shirts', 'Dress shirt'), 'shirt');
assert.equal(kind('tops', 'Blue kurta', 'kurta'), 'kurta');
assert.equal(kind('shirts', 'Cream sherwani'), 'tunic');
assert.equal(kind('sets', 'White kurta set'), 'kurta', 'The picture shows a kurta with trousers');
assert.equal(kind('sets', 'Linen co-ord'), 'set');
assert.equal(kind('dresses', 'Silk sari'), 'drape');
assert.equal(kind('bottoms', 'Pleated maxi skirt'), 'long-skirt');
assert.equal(kind('trousers', 'Olive Cargo', 'cargo trousers'), 'cargo');
assert.equal(kind('other', 'Mystery piece'), null);
assert.equal(garmentColour('Olive green'), '#687153');
assert.equal(garmentColour('White/Black'), garmentColour('white'));
assert.equal(garmentColour('Unknown'), null);
assert.equal(garmentColour('tailored'), null, 'Colours match whole words only');

// Tops show the upper half, bottoms the lower half, full wear the whole mannequin.
for (const [category, name] of [['tops', 'White tee'], ['shirts', 'Navy shirt'], ['jackets', 'Olive overshirt'], ['knitwear', 'Cream sweater']]) assert.equal(look(category, name)?.region, 'upper', name);
for (const [category, name] of [['jeans', 'Black jeans'], ['trousers', 'Grey trousers'], ['shorts', 'Grey shorts'], ['skirts', 'Charcoal skirt']]) assert.equal(look(category, name)?.region, 'lower', name);
for (const [category, name] of [['jackets', 'Camel long coat'], ['dresses', 'Black dress'], ['tops', 'Blue kurta']]) assert.equal(look(category, name)?.region, 'full', name);

// The nearest colour is chosen, and anything that is not the same type and shade is flagged.
assert.deepEqual([look('shirts', 'Shirt', 'Navy').shows, look('shirts', 'Shirt', 'Navy').exact], ['navy shirt', true]);
assert.equal(look('tops', 'Black tee', 'Unknown').shows, 'black t-shirt', 'A colour in the name is used when the colour is not set');
// Every colour of the five garment boards is on disk, listed once, and found by its own colour name.
const garmentBoards = require('../data/garment-image-sets.json');
const garmentPieces = { 'crew-sweater': ['knitwear', 'Sweater', 'top'], 'long-coat': ['jackets', 'Long coat', 'layer'], 'knee-dress': ['dresses', 'Dress', 'dress'], 'denim-shorts': ['shorts', 'Shorts', 'trousers'], 'midi-skirt': ['skirts', 'Skirt', 'trousers'], kurta: ['tops', 'Kurta', 'top'] };
assert.deepEqual(Object.keys(garmentBoards), Object.keys(garmentPieces));
for (const [set, [category, name, part]] of Object.entries(garmentPieces)) {
  assert.equal(new Set(garmentBoards[set].map(board => board.asset)).size, garmentBoards[set].length, `${set} assets are unique`);
  for (const board of garmentBoards[set]) {
    assert.ok(fs.existsSync(path.join(__dirname, '../public', board.asset)), `${board.asset} must exist`);
    const result = look(category, name, board.colours[part]);
    assert.deepEqual([result.asset, result.exact], [board.asset, true], `${board.label} is picked by its colour`);
  }
}
assert.equal(look('shirts', 'Shirt', 'Orange').exact, false, 'A different shade is flagged');
assert.equal(look('tops', 'Tee').exact, false, 'An unknown colour is flagged');
assert.equal(look('tops', 'Cream sherwani', 'Cream').exact, false, 'A sherwani only borrows the kurta picture');
assert.equal(look('jackets', 'Navy blazer', 'Navy').exact, false, 'A different jacket type is flagged');
for (const [category, name] of [['dresses', 'Silk sari'], ['jumpsuits', 'Black jumpsuit'], ['shoes', 'Brown boots'], ['accessories', 'Silver watch'], ['other', 'Mystery']]) assert.equal(look(category, name), null, `${name} has no honest picture`);
console.log('PASS: mannequin pictures, five poses, upper/lower/full crops, closest colours, and pieces without a picture.');
