const assert = require("node:assert/strict");
const { retailerProductKey: key, projectedCostPerWear: cost } = require("/tmp/static-threads-purchase-check/purchase-check.js");
assert.equal(key("https://example.com/item/?id=4&utm_source=email#top"), key("https://example.com/item?id=4"));
assert.notEqual(key("https://example.com/item?id=4"), key("https://example.com/item?id=5"));
assert.equal(key("javascript:alert(1)"), null);
assert.equal(cost(80, "20"), 4);
for (const count of ["", "0", "-1", "3.5", "Infinity"]) assert.equal(cost(80, count), null);
assert.equal(cost(null, "4"), null);

const { purchaseEvidence: evaluate, garmentKind } = require("/tmp/static-threads-purchase-check/purchase-check.js");
const items = [
  {id:"a", name:"White tee", category:"tops", subcategory:"pocket t-shirt", colour:"White", status:"available"},
  {id:"b", name:"White shirt", category:"shirts", subcategory:"linen shirt", colour:"White", status:"available"},
  {id:"c", name:"Grey denim", category:"jeans", colour:"Grey", status:"available"},
  {id:"d", name:"Navy shoes", category:"shoes", colour:"Navy", status:"laundry"},
  {id:"e", name:"Beige overshirt", category:"jackets", subcategory:"utility overshirt", colour:"Beige", status:"available"},
  {id:"f", name:"Other white tee", category:"tops", subcategory:"t-shirt", colour:"White", status:"deleted"}
];
const input = {category:"t-shirt",colour:"White",price:30,budget:40,expectedWears:"10",complete:true,source:"manual"};
assert.equal(garmentKind("jackets","overshirt"),"overshirt");
assert.equal(garmentKind("shirts",""),"shirt");
let r=evaluate(items,input);
assert.deepEqual(r.duplicates.map(x=>x.id),["a"]);
assert.deepEqual(r.compatible.map(x=>x.id),["c","e"]);
assert.equal(r.verdict,"SKIP");
assert.equal(r.costPerWear,3);
assert.equal(evaluate(items,{...input,source:"stale"}).verdict,"REVIEW");
assert.equal(evaluate(items,{...input,source:"range"}).verdict,"REVIEW");
assert.equal(evaluate(items,{...input,complete:false}).verdict,"REVIEW");
assert.equal(evaluate(items,{...input,budget:10}).verdict,"WAIT");
assert.equal(evaluate([],{...input,colour:"Navy"}).verdict,"REVIEW");
assert.equal(evaluate(items,{...input,price:Infinity}).costPerWear,null);
assert.equal(evaluate(items,{...input,category:"shirt"}).duplicates[0].id,"b");
assert.equal(evaluate(items,{...input,colour:"Navy"}).verdict,"CONSIDER");
assert.equal(evaluate(items,{...input,colour:"Unknown"}).verdict,"REVIEW");
console.log("Purchase bridge evidence tests passed");
