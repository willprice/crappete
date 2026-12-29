const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
test('every card has self-contained SVG artwork', () => {
  for (const suit of 'CHDS')
    for (const rank of [
      'A',
      ...Array.from({ length: 9 }, (_, i) => String(i + 2)),
      'J',
      'Q',
      'K',
    ]) {
      const svg = fs.readFileSync('assets/english-pattern/' + suit + rank + '.svg', 'utf8');
      assert.match(svg, /<svg\b/);
      assert.doesNotMatch(svg, /\b(?:href|src)\s*=/i);
      for (const match of svg.matchAll(/url\(([^)]+)\)/gi)) {
        assert.match(match[1], /^#[\w-]+$/);
        assert.ok(svg.includes('id="' + match[1].slice(1) + '"'));
      }
    }
});
