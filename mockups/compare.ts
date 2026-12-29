import type {} from '../web/types';
('use strict');
const studies = [
  [
    'english',
    'English traditional',
    'Warm ivory, familiar red and black pips, and double-ended court figures.',
  ],
  [
    'victorian',
    'Victorian engraving',
    'Aged paper, fine inset ornament and outlined pips inspired by engraved cards.',
  ],
  [
    'french',
    'French heritage',
    'A blue-black ink palette, gilt border and patterned court panels.',
  ],
  ['minimal', 'Modern classic', 'Clean ivory, restrained ink and larger corner indices.'],
];
document.getElementById('studies')!.innerHTML = studies
  .map(
    ([id, title, description], i) =>
      '<section class="study" data-deck="' +
      id +
      '"><div class="study-copy"><div class="eyebrow">OPTION 0' +
      (i + 1) +
      '</div>' +
      '<h2>' +
      title +
      '</h2><p>' +
      description +
      '</p><a class="choose" href="table.html?deck=' +
      id +
      '">Preview on table <span>→</span></a></div>' +
      '<div class="sample-cards">' +
      ['H7', 'S10', 'DQ', 'CA'].map((c) => window.StudyCardArt.face(c)).join('') +
      '</div></section>',
  )
  .join('');
