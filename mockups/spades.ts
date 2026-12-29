import type {} from '../web/types';
('use strict');
document.getElementById('current')!.innerHTML = window.StudyCardArt.face('S10');
const icon = '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#spade"/></svg>';
const points = [
  [33, 19],
  [67, 19],
  [50, 30],
  [33, 40],
  [67, 40],
  [33, 60],
  [67, 60],
  [50, 70],
  [33, 81],
  [67, 81],
];
const pips = points
  .map(
    ([x, y]) =>
      '<span class="pip ' +
      (y > 50 ? 'inverted' : '') +
      '" style="left:' +
      x +
      '%;top:' +
      y +
      '%">' +
      icon +
      '</span>',
  )
  .join('');
document.getElementById('proposal')!.innerHTML =
  '<div class="card proposed" role="img" aria-label="Proposed ten of spades">' +
  '<span class="stack-index"><b>10</b>' +
  icon +
  '</span><span class="pips">' +
  pips +
  '</span>' +
  '<span class="stack-index bottom"><b>10</b>' +
  icon +
  '</span></div>';
