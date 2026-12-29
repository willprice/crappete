import type {} from '../web/types';
// Original vector card faces for the table and the design comparison.
window.StudyCardArt = (() => {
  const names: Record<string, string> = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };
  const symbols: Record<string, string> = { C: 'club', D: 'diamond', H: 'heart', S: 'spade' };
  const value = (r: string) => ({ A: 1, J: 11, Q: 12, K: 13 })[r] || Number(r);
  const icon = (s: string) =>
    '<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#' + symbols[s] + '"/></svg>';
  const positions: Record<number, number[][]> = {
    1: [[50, 50]],
    2: [
      [50, 30],
      [50, 70],
    ],
    3: [
      [50, 30],
      [50, 50],
      [50, 70],
    ],
    4: [
      [29, 30],
      [71, 30],
      [29, 70],
      [71, 70],
    ],
    5: [
      [29, 30],
      [71, 30],
      [50, 50],
      [29, 70],
      [71, 70],
    ],
    6: [
      [29, 29],
      [71, 29],
      [29, 50],
      [71, 50],
      [29, 71],
      [71, 71],
    ],
    7: [
      [29, 29],
      [71, 29],
      [50, 40],
      [29, 50],
      [71, 50],
      [29, 71],
      [71, 71],
    ],
    8: [
      [29, 29],
      [71, 29],
      [50, 40],
      [29, 50],
      [71, 50],
      [50, 60],
      [29, 71],
      [71, 71],
    ],
    9: [
      [29, 28],
      [71, 28],
      [29, 39],
      [71, 39],
      [50, 50],
      [29, 61],
      [71, 61],
      [29, 72],
      [71, 72],
    ],
    10: [
      [29, 28],
      [71, 28],
      [50, 34],
      [29, 39],
      [71, 39],
      [29, 61],
      [71, 61],
      [50, 66],
      [29, 72],
      [71, 72],
    ],
  };
  function portrait(s: string, r: string) {
    const royal = r === 'K',
      queen = r === 'Q';
    const crown = royal
      ? 'M12 15 10 5 19 10 25 2 31 10 40 5 38 15z'
      : queen
        ? 'M13 15 13 7 19 12 25 5 31 12 37 7 37 15z'
        : 'M12 15 15 6 25 3 37 8 39 15z';
    const half =
      '<g><path d="M5 34 12 23 20 21 30 21 39 24 46 34z" fill="currentColor" stroke="#765e37"/>' +
      '<path d="M12 32 18 23 23 26 26 32 33 23 39 32" fill="none" stroke="#ead4a0" stroke-width="2"/>' +
      '<path d="M17 17c-2 6 0 12 7 15 7-2 11-8 9-15z" fill="#e8cca0" stroke="#765e37" stroke-width="1.2"/>' +
      '<path d="M17 19 15 24 17 29 20 26m13-7 3 6-4 4" fill="#9d7844" stroke="#765e37"/>' +
      '<path d="M21 21h3m4 0h3m-5 1-2 4 3 1m-5 2 5 1" stroke="#765e37" fill="none" stroke-width="1"/>' +
      '<path d="' +
      crown +
      '" fill="#c2a262" stroke="#765e37" stroke-width="1.2"/>' +
      '<path d="M13 16h25v3H13z" fill="#a28347"/><path d="M24 10l2 3-2 2-2-2z" fill="currentColor"/>' +
      '</g>';
    return (
      '<span class="court"><svg viewBox="0 0 50 70" aria-hidden="true">' +
      half +
      '<g transform="rotate(180 25 35)">' +
      half +
      '</g>' +
      '<path d="M25 31l4 4-4 4-4-4z" fill="#f2dfaa" stroke="#765e37"/>' +
      '</svg></span>'
    );
  }
  function face(code: string, extra = '', action = '') {
    if (!code) return '<div class="card empty" aria-label="Empty pile">·</div>';
    const s = code[0],
      r = code.slice(1),
      n = value(r);
    const index = '<span class="index">' + r + icon(s) + '</span>';
    let center =
      n > 10
        ? portrait(s, r)
        : '<span class="pips">' +
          (positions[n] || [])
            .map(
              ([x, y]) =>
                '<span class="pip" style="left:' + x + '%;top:' + y + '%">' + icon(s) + '</span>',
            )
            .join('') +
          '</span>';
    const content = index + center + '<span class="index reverse">' + r + icon(s) + '</span>';
    const cls = 'card ' + (['D', 'H'].includes(s) ? 'red ' : '') + extra;
    const label = r + ' of ' + names[s];
    return action
      ? '<button class="' +
          cls +
          '" data-action="' +
          action +
          '" aria-label="' +
          label +
          '">' +
          content +
          '</button>'
      : '<div class="' + cls + '" role="img" aria-label="' + label + '">' + content + '</div>';
  }
  return { face };
})();
