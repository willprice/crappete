import type {} from '../web/types';
('use strict');
const suits: Record<string, string> = { C: 'club', D: 'diamond', H: 'heart', S: 'spade' };
const suitNames: Record<string, string> = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };
const suitIcon = (s: string) =>
  '<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#' + suits[s] + '"/></svg>';
const requestedDeck = new URLSearchParams(location.search).get('deck');
const deck = ['english', 'victorian', 'french', 'minimal'].includes(requestedDeck ?? '')
  ? requestedDeck
  : 'pattern';
const face = deck === 'pattern' ? window.CardArt.face : window.StudyCardArt.face;
function back() {
  return (
    '<div class="card back" role="img" aria-label="Face-down stock"><span class="back-medallion">' +
    suitIcon('S') +
    '</span></div>'
  );
}
function empty(s: string) {
  return (
    '<div class="card empty" aria-label="Empty ' +
    suitNames[s] +
    ' foundation"><span class="empty-ace">A</span>' +
    suitIcon(s) +
    '</div>'
  );
}
const initial = () => ({
  houses: [
    ['SK', 'HQ', 'CJ', 'D10'],
    ['C9', 'H8', 'S7'],
    ['D6', 'C5', 'H4'],
    ['SJ', 'H10', 'C9', 'D8', 'C7'],
    ['HK', 'SQ', 'DJ'],
    ['C10', 'D9', 'S8', 'H7'],
    ['C6', 'D5'],
    ['CQ', 'HJ', 'S10'],
  ],
  foundations: [
    ['C', 6],
    ['C', 3],
    ['D', 4],
    ['D', 2],
    ['H', 5],
    ['H', 1],
    ['S', 7],
    ['S', 4],
  ],
  player: { reserve: 'D7', waste: 'CJ' },
  opponent: { reserve: 'H9', waste: 'S3' },
});
const state = initial();
const $ = (id: string) => document.getElementById(id)!;
function personal(id: string, seat: { waste: string; reserve: string }) {
  $(id).innerHTML = [
    ['Stock', back()],
    ['Waste', face(seat.waste)],
    ['Reserve', face(seat.reserve)],
  ]
    .map(
      ([label, content]) =>
        '<div class="personal-slot">' +
        content +
        '<span class="card-label">' +
        label +
        '</span></div>',
    )
    .join('');
}
function renderHouse(index: number) {
  const pile = state.houses[index];
  const fan = pile
    .map((card, i) => {
      const markup = face(card, i === pile.length - 1 ? '' : 'covered');
      return markup.replace(
        'class="card ',
        'style="--i:' + i + ';z-index:' + (i + 1) + '" class="card ',
      );
    })
    .join('');
  return (
    '<div class="house"><div class="fan" style="--count:' +
    pile.length +
    ';--gaps:' +
    Math.max(1, pile.length - 1) +
    '">' +
    fan +
    '</div></div>'
  );
}
personal('opponent', state.opponent);
personal('player', state.player);
$('left').innerHTML = [0, 1, 2, 3].map(renderHouse).join('');
$('right').innerHTML = [4, 5, 6, 7].map(renderHouse).join('');
$('foundations').innerHTML = state.foundations
  .map(([s, n]) => {
    const rank = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[n] || n;
    return n ? face(String(s) + String(rank)) : empty(String(s));
  })
  .join('');
document.querySelectorAll<HTMLElement>('[data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    $('stage').dataset.size = b.dataset.view;
    document
      .querySelectorAll<HTMLElement>('[data-view]')
      .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }),
);
if (new URLSearchParams(location.search).get('view') === 'tablet') {
  document.querySelector<HTMLElement>('[data-view=tablet]')!.click();
}
document.body.dataset.deck = deck ?? undefined;
