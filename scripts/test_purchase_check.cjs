const assert = require("node:assert/strict");
const { retailerProductKey: key, projectedCostPerWear: cost } = require("/tmp/static-threads-purchase-check/purchase-check.js");
assert.equal(key("https://example.com/item/?id=4&utm_source=email#top"), key("https://example.com/item?id=4"));
assert.notEqual(key("https://example.com/item?id=4"), key("https://example.com/item?id=5"));
assert.equal(key("javascript:alert(1)"), null);
assert.equal(cost(80, "20"), 4);
for (const count of ["", "0", "-1", "3.5", "Infinity"]) assert.equal(cost(80, count), null);
assert.equal(cost(null, "4"), null);
