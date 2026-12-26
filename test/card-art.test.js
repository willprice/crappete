const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('every non-court card has self-contained SVG artwork',()=>{
  for(const suit of 'CHDS') for(const rank of ['A',...Array.from({length:9},(_,i)=>String(i+2))]) {
    const svg=fs.readFileSync('mockups/english-pattern/'+suit+rank+'.svg','utf8');
    assert.match(svg,/<svg\b/);
    assert.doesNotMatch(svg,/\b(?:href|src)\s*=|url\(/i);
  }
});
