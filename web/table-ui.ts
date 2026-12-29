import type { CardId, Player, GameState, GameCommand } from './types';
import { rank, suit, red, top } from './card-display';
import { face } from '../assets/cards';
import { nearestTarget } from './drag';
import { createGameService } from './game-service';
import { createBrowserIO } from './browser-io';
import { createComputer } from './computer';
const io = createBrowserIO(window.localStorage);
const game = createGameService(io);
const computer = createComputer();
const $ = (id: string): HTMLElement => {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing element ' + id);
  return element;
};
type Ref = { zone: string; index?: number };
type Move = Extract<GameCommand, { type: 'move' }>;
type DropTarget = { el: HTMLElement; move: Move; rect: DOMRect };
type Drag = {
  id: number;
  el: HTMLElement;
  source: Ref;
  x: number;
  y: number;
  rect: DOMRect;
  ghost?: HTMLElement;
  targets?: DropTarget[];
};
const suits = ['♣', '♦', '♥', '♠'];
const ranks = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const suitNames = ['clubs', 'diamonds', 'hearts', 'spades'];
let selected: Ref | null = null,
  timer: number | undefined,
  thinking = false,
  drag: Drag | null = null,
  suppressClickUntil = 0;
const matches = (a: Ref | null | undefined, b: Ref | null | undefined) =>
  a && b && a.zone === b.zone && a.index === b.index;
function card(id: CardId | undefined | null, extra = '') {
  if (id == null) return '<span class="card empty ' + extra + '">·</span>';
  const r = ranks[rank(id)],
    s = ['C', 'D', 'H', 'S'][suit(id)];
  return face(s + r, extra);
}
function zoneButton(
  inner: string,
  label: string,
  action: string,
  zone: string,
  index: number | null,
  extra = '',
) {
  return (
    '<div class="zone"><button class="zone-button ' +
    extra +
    '" data-action="' +
    action +
    '" data-zone="' +
    zone +
    '" ' +
    (index == null ? '' : 'data-index="' + index + '"') +
    ' aria-label="' +
    label +
    '">' +
    inner +
    '</button><span class="label">' +
    label +
    '</span></div>'
  );
}
function renderSeat(p: Player, human: boolean) {
  const targetClass = (zone: string) =>
    selected &&
    game
      .legal(0)
      .some((m) => m.type === 'move' && matches(m.source, selected) && m.target.zone === zone)
      ? 'legal'
      : '';
  const state = game.snapshot(),
    showing = state.activePlayer === (human ? 0 : 1) && state.revealed != null;
  const stock = showing
    ? card(state.revealed)
    : p.stock.length
      ? '<span class="card back"><span class="back-medallion">♠</span></span>'
      : '<span class="card empty">↻</span>';
  return (
    '<div class="zones">' +
    zoneButton(
      stock,
      showing ? 'Revealed' : 'Stock ' + p.stock.length,
      human ? (showing ? 'source' : 'stock') : 'none',
      showing ? 'revealed' : 'stock',
      null,
      showing && human && matches(selected, { zone: 'revealed' }) ? 'selected' : '',
    ) +
    zoneButton(
      card(top(p.waste)),
      'Waste',
      human ? 'source' : 'load',
      human ? 'waste' : 'opponentWaste',
      null,
      human
        ? matches(selected, { zone: 'waste' })
          ? 'selected'
          : ''
        : targetClass('opponentWaste'),
    ) +
    zoneButton(
      card(top(p.reserve)),
      'Reserve ' + p.reserve.length,
      human ? 'source' : 'load',
      human ? 'reserve' : 'opponentReserve',
      null,
      human
        ? matches(selected, { zone: 'reserve' })
          ? 'selected'
          : ''
        : targetClass('opponentReserve'),
    ) +
    '</div>'
  );
}
function renderTable(pile: CardId[], index: number) {
  const ref = { zone: 'tableau', index };
  const legal =
    selected &&
    game
      .legal(0)
      .some((m) => m.type === 'move' && matches(m.source, selected) && matches(m.target, ref));
  const cards = pile.length
    ? pile
        .map((id, i) => {
          const topCard = i === pile.length - 1;
          const art = card(id, topCard ? '' : 'covered');
          return (
            '<div class="fan-card" style="--i:' +
            i +
            ';z-index:' +
            (i + 1) +
            '">' +
            (topCard
              ? '<button class="zone-button ' +
                (matches(selected, ref) ? 'selected' : legal ? 'legal' : '') +
                '" data-action="table" data-zone="tableau" data-index="' +
                index +
                '" aria-label="Table ' +
                (index + 1) +
                ', ' +
                ranks[rank(id)] +
                ' of ' +
                suitNames[suit(id)] +
                '">' +
                art +
                '</button>'
              : art) +
            '</div>'
          );
        })
        .join('')
    : '<div class="fan-card"><button class="zone-button ' +
      (legal ? 'legal' : '') +
      '" data-action="table" data-zone="tableau" data-index="' +
      index +
      '" aria-label="Empty table ' +
      (index + 1) +
      '">' +
      card(null) +
      '</button></div>';
  return (
    '<div class="fan-viewport"><div class="fan" style="--gaps:' +
    Math.max(1, pile.length - 1) +
    ';--count:' +
    pile.length +
    '">' +
    cards +
    '</div></div>'
  );
}
function showLatestCards() {
  document.querySelectorAll('#table-right .fan-viewport').forEach((view) => {
    (view as HTMLElement).scrollLeft = view.scrollWidth;
  });
}
window.addEventListener('resize', showLatestCards);
function render() {
  clearDrag();
  const state = game.snapshot();
  $('variant-name').textContent = state.variant === 'pagat' ? 'Pagat' : 'Mum’s variant';
  $('opponent-board').innerHTML = renderSeat(state.players[1], false);
  $('player-board').innerHTML = renderSeat(state.players[0], true);
  $('opponent-count').textContent = state.players[1].reserve.length + ' reserve cards';
  $('player-count').textContent = state.players[0].reserve.length + ' reserve cards';
  $('table-left').innerHTML = state.tableau
    .slice(0, 4)
    .map((p, i) => renderTable(p, i))
    .join('');
  $('table-right').innerHTML = state.tableau
    .slice(4)
    .map((p, i) => renderTable(p, i + 4))
    .join('');
  showLatestCards();
  $('foundations').innerHTML = state.foundations
    .map((f, index) => {
      const ref = { zone: 'foundation', index };
      const legal =
        selected &&
        game
          .legal(0)
          .some((m) => m.type === 'move' && matches(m.source, selected) && matches(m.target, ref));
      const face = f.length
        ? card(top(f))
        : '<span class="card empty foundation-empty">' + suits[Math.floor(index / 2)] + '</span>';
      return (
        '<button class="zone-button ' +
        (legal ? 'legal' : '') +
        '" data-action="foundation" data-index="' +
        index +
        '" aria-label="' +
        suits[Math.floor(index / 2)] +
        ' foundation ' +
        ((index % 2) + 1) +
        '">' +
        face +
        '</button>'
      );
    })
    .join('');
  const can = game.legal(0);
  $('turn-actions').innerHTML = can
    .filter((m) => ['discard', 'endTurn'].includes(m.type))
    .map(
      (m) =>
        '<button class="primary" data-action="' +
        m.type +
        '">' +
        (m.type === 'discard' ? 'Discard and end turn' : 'End turn') +
        '</button>',
    )
    .join('');
  $('status').textContent =
    state.winner !== null
      ? state.winner === 0
        ? 'You won the game!'
        : 'Computer wins. Deal a new game to play again.'
      : selected
        ? 'Choose a highlighted destination, or select the card again to cancel.'
        : thinking
          ? 'Computer is playing…'
          : state.activePlayer === 1
            ? 'Computer’s turn'
            : 'Your turn. Move a card or tap the stock to reveal a card.';
}
function schedule() {
  window.clearTimeout(timer);
  thinking = false;
  const state = game.snapshot();
  if (state.winner !== null || state.activePlayer !== 1) {
    render();
    return;
  }
  const cmd = computer.choose(state);
  if (!cmd) {
    render();
    return;
  }
  thinking = true;
  render();
  timer = window.setTimeout(() => {
    thinking = false;
    const before = game.snapshot().activePlayer;
    game.dispatch(1, cmd);
    if (game.snapshot().activePlayer !== before) computer.reset();
    schedule();
  }, 850);
}
game.subscribe((event) => {
  if (event.type === 'dealt') {
    selected = null;
    computer.reset();
  }
  if (event.player === 0) {
    selected = null;
    computer.reset();
  }
  render();
});
function submit(cmd: GameCommand) {
  if (game.dispatch(0, cmd)) {
    selected = null;
    render();
    schedule();
    return true;
  }
  return false;
}
document.addEventListener('click', (e) => {
  if (Date.now() < suppressClickUntil) {
    e.preventDefault();
    return;
  }
  const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-action]') : null;
  if (!b || game.snapshot().winner !== null || game.snapshot().activePlayer !== 0) return;
  const action = b.dataset.action,
    index = b.dataset.index == null ? undefined : Number(b.dataset.index);
  if (action === 'none') return;
  if (action === 'discard' || action === 'endTurn') {
    selected = null;
    submit({ type: action });
    return;
  }
  if (action === 'stock') {
    selected = null;
    if (!submit({ type: 'draw' })) submit({ type: 'recycle' });
    render();
    return;
  }
  const ref: Ref = { zone: b.dataset.zone ?? '', ...(index === undefined ? {} : { index }) };
  if (action === 'foundation' || action === 'table' || action === 'load') {
    if (action === 'foundation') {
      ref.zone = 'foundation';
      ref.index = index;
    }
    const move =
      selected &&
      game
        .legal(0)
        .find((m) => m.type === 'move' && matches(m.source, selected) && matches(m.target, ref));
    if (move && submit(move)) return;
  }
  if (action === 'source' || action === 'table') {
    const state = game.snapshot();
    const pile = pileForRef(state, ref);
    selected = pile && pile.length && !matches(selected, ref) ? ref : null;
    render();
  }
});
const dialog = $('dialog') as HTMLDialogElement;
function showRules() {
  $('dialog-content').innerHTML =
    '<h2>How to play</h2><p>Race the computer to clear your cards. Both players can use all eight shared tables and foundations.</p><ol><li>Tap a reserve, waste or shared table card, then a highlighted destination.</li><li>Foundations build up in the same suit from ace to king. Each suit has two foundations.</li><li>Shared tables build down in alternating colors. Move one exposed card at a time. In Mum’s variant, you can play the top of your waste to a table, foundation, or the opponent’s reserve or waste. Loading requires the same suit and a rank one higher or lower.</li><li>Fill an empty table from your reserve first if it has cards.</li><li>Tap the stock to reveal a card. Play it legally or discard it to end your turn. When the stock is empty, tap it to recycle the waste if a recycle remains.</li></ol><p>Players alternate turns after a discard. The first player to clear their reserve, stock and waste wins.</p>';
  dialog.showModal();
}
$('help').onclick = $('rules').onclick = showRules;
$('close').onclick = () => dialog.close();
$('new-game').onclick = () => {
  $('dialog-content').innerHTML =
    '<h2>Deal a new game?</h2><p>Your current game will be replaced.</p><button class="primary" id="confirm-deal">Deal cards</button>';
  dialog.showModal();
  $('confirm-deal').onclick = () => {
    dialog.close();
    game.newGame();
    schedule();
  };
};
render();
schedule();

// Dragging and tapping use the same legal moves from the game service.
function pileForRef(state: GameState, ref: Ref): CardId[] {
  if (ref.zone === 'tableau' && ref.index !== undefined) return state.tableau[ref.index] ?? [];
  if (ref.zone === 'revealed') return state.revealed === null ? [] : [state.revealed];
  if (ref.zone === 'reserve' || ref.zone === 'waste') return state.players[0][ref.zone];
  return [];
}
function buttonRef(button: HTMLElement): Ref {
  if (button.dataset.action === 'foundation')
    return { zone: 'foundation', index: Number(button.dataset.index) };
  return {
    zone: button.dataset.zone ?? '',
    ...(button.dataset.index === undefined ? {} : { index: Number(button.dataset.index) }),
  };
}
function clearDrag() {
  if (!drag) return;
  drag.targets?.forEach((t) => t.el.classList.remove('drop-available', 'drop-hover'));
  drag.el.classList.remove('drag-source');
  drag.ghost?.remove();
  document.body.classList.remove('is-dragging');
  drag = null;
}
document.addEventListener('pointerdown', (e) => {
  const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-action]') : null;
  if (
    game.snapshot().activePlayer !== 0 ||
    drag ||
    e.button !== 0 ||
    !el ||
    !['source', 'table'].includes(el.dataset.action ?? '')
  )
    return;
  const source = buttonRef(el),
    state = game.snapshot();
  const pile = pileForRef(state, source);
  if (!pile?.length) return;
  drag = {
    id: e.pointerId,
    el,
    source,
    x: e.clientX,
    y: e.clientY,
    rect: el.getBoundingClientRect(),
  };
});
document.addEventListener(
  'pointermove',
  (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!drag.ghost) {
      const source = drag.source;
      const moves = game
        .legal(0)
        .filter((m): m is Move => m.type === 'move' && !!matches(m.source, source));
      drag.targets = [];
      document
        .querySelectorAll<HTMLElement>(
          '[data-action="foundation"], [data-action="table"], [data-action="load"]',
        )
        .forEach((el) => {
          const move = moves.find((m) => matches(m.target, buttonRef(el)));
          if (move && drag?.targets) {
            drag.targets.push({ el, move, rect: el.getBoundingClientRect() });
            el.classList.add('drop-available');
          }
        });
      const ghost = drag.el.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('data-action');
      ghost.className = 'drag-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.tabIndex = -1;
      Object.assign(ghost.style, {
        width: drag.rect.width + 'px',
        height: drag.rect.height + 'px',
      });
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.el.classList.add('drag-source');
      document.body.classList.add('is-dragging');
      document.documentElement.setPointerCapture(e.pointerId);
    }
    e.preventDefault();
    drag.ghost.style.left = e.clientX - drag.x + drag.rect.left + 'px';
    drag.ghost.style.top = e.clientY - drag.y + drag.rect.top + 'px';
    const hit = nearestTarget(e.clientX, e.clientY, drag.targets ?? []);
    drag.targets?.forEach((t) => t.el.classList.toggle('drop-hover', t === hit));
  },
  { passive: false },
);
document.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.ghost) {
    clearDrag();
    return;
  }
  const hit = nearestTarget(e.clientX, e.clientY, drag.targets ?? []);
  const ghost = drag.ghost,
    from = ghost.getBoundingClientRect(),
    to = hit ? hit.rect : drag.rect;
  suppressClickUntil = Date.now() + 350;
  drag.ghost = undefined;
  clearDrag();
  if (hit) submit(hit.move);
  const animation = ghost.animate(
    [
      { transform: 'translate(0,0)' },
      { transform: 'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) + 'px)' },
    ],
    { duration: 150, easing: 'ease-out' },
  );
  animation.finished.then(
    () => ghost.remove(),
    () => ghost.remove(),
  );
});
document.addEventListener('pointercancel', clearDrag);
document.addEventListener('lostpointercapture', (e) => {
  if (e.target === document.documentElement) clearDrag();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') clearDrag();
});
