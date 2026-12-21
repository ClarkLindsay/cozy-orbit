// Reading status and stars on a book's card (ui/bookinfo.js): both are BookOrbit's.
import { h } from '../core/dom.js';
import { tr } from '../core/i18n.js';

const STATUS = [['unread', 'Ungelesen', 'Unread'], ['want_to_read', 'Will ich lesen', 'Want to read'], ['reading', 'Lese ich gerade', 'Reading'], ['rereading', 'Lese ich wieder', 'Rereading'],
  ['on_hold', 'Pausiert', 'Paused'], ['read', 'Gelesen', 'Read'], ['skimmed', 'Überflogen', 'Skimmed'], ['abandoned', 'Abgebrochen', 'Did not finish']];

/** The row for the book; changed() is called with the book as it is afterwards. */
export function statusAndStars(id, ctx, changed) {
  const { orbit } = ctx.api.library, own = orbit?.own(id);
  if (!own) return null;
  const row = h('div.bo-own');
  const save = async (what) => {
    row.inert = true;
    try { changed(await orbit.change(id, what)); } catch (e) {
      console.warn('[bookorbit] change', e?.message || e);
      ctx.toast?.(tr({ de: 'BookOrbit hat das nicht übernommen.', en: 'BookOrbit didn’t take the change.' }));
      changed(null);
    }
  };
  const pick = h('select.input', { 'aria-label': tr({ de: 'Lesestatus', en: 'Reading status' }), onchange: () => save({ status: pick.value }) },
    STATUS.map(([value, de, en]) => h('option', { value }, tr({ de, en }))));
  pick.value = own.status;
  // a star first counts whole, pressed again half, and a third time the rating goes
  const next = (n) => (own.rating === n ? n - 0.5 : own.rating === n - 0.5 ? null : n);
  const stars = h('div.bo-stars', { role: 'group', 'aria-label': own.rating ? tr({ de: '{n} von 5 Sternen', en: '{n} of 5 stars' }, { n: own.rating }) : tr({ de: 'Keine Bewertung', en: 'No rating' }) },
    [1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', class: own.rating >= n ? 'full' : own.rating === n - 0.5 ? 'half' : '', 'aria-label': tr({ de: '{n} Sterne', en: '{n} stars' }, { n }),
      title: tr({ de: 'Noch einmal für einen halben Stern', en: 'Press again for half a star' }), onclick: () => save({ rating: next(n) }) }, '★')));
  row.append(pick, stars);
  return row;
}
