import type {} from '../web/types';
// Render complete card faces from the selected SVG artwork.
window.CardArt = (() => {
  const suits: Record<string, string> = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };
  const symbols: Record<string, string> = { C: 'club', D: 'diamond', H: 'heart', S: 'spade' };
  function face(code: string, extra = '', action = '') {
    if (!code) return '<div class="card empty" aria-label="Empty pile">·</div>';
    const suit = code[0],
      rank = code.slice(1),
      label = rank + ' of ' + suits[suit];
    const cls = 'card pattern-face ' + (['D', 'H'].includes(suit) ? 'red ' : '') + extra;
    const art = window.CrapetteCardImages?.[code];
    const image = art
      ? '<span class="face-art" data-card="' + code + '" aria-hidden="true">' + art + '</span>'
      : '<img class="face-art" data-card="' +
        code +
        '" src="../assets/english-pattern/' +
        code +
        '.svg" alt="" draggable="false">';
    const index =
      '<span class="pattern-index" aria-hidden="true">' +
      rank +
      '<svg viewBox="0 0 32 32"><use href="#' +
      symbols[suit] +
      '"/></svg></span>';
    const content = image + index;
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
export const face = window.CardArt.face;
