// The board in the activity room: which game system stands on its cases, when they can't hold every game at once
// (world/layout.js oneGame). Every system with its number of books, the one on the cases marked; a tap puts another there.
import { h, clear } from '../core/dom.js';
import { tr } from '../core/i18n.js';

export async function mount(container, ctx) {
  const panel = h('div.panel.paper.game-shelves-panel');
  container.appendChild(panel);
  let query = '';
  const fmt = (n) => Number(n).toLocaleString();

  const render = () => {
    const games = ctx.world?.games?.() || null;
    clear(panel);
    const close = h('button.btn.icon', { title: tr({ de: 'Schließen', en: 'Close' }), 'aria-label': tr({ de: 'Schließen', en: 'Close' }), onclick: ctx.close }, '✕');
    panel.appendChild(h('div.panel-header', '🎲 ' + tr({ de: 'Spieleregale', en: 'Game shelves' }), h('span.spacer'), close));
    const body = h('div.panel-body');
    panel.appendChild(body);
    if (!games) {
      body.appendChild(h('p.muted', tr({ de: 'Alle Spiele stehen in den Regalen.', en: 'Every game is on the shelves.' })));
      return;
    }
    body.appendChild(h('p.small.muted', tr(
      { de: 'Auf den Regalen: {name}, {on} von {n} Büchern. Die übrigen findest du im Katalog.', en: 'On the shelves: {name}, {on} of {n} books. The rest are in the catalog.' },
      { name: games.shown || '', on: fmt(games.onShelves), n: fmt(games.count) })));
    const search = h('input.input', { type: 'search', placeholder: tr({ de: 'Spiel suchen', en: 'Find a game' }), value: query, 'aria-label': tr({ de: 'Spiel suchen', en: 'Find a game' }) });
    const list = h('div.game-shelves-list', { role: 'list' });
    const fill = () => {
      clear(list);
      const q = query.trim().toLowerCase();
      for (const s of games.systems.filter((x) => !q || x.name.toLowerCase().includes(q))) {
        const on = s.name === games.shown;
        list.appendChild(h('button.game-shelves-item' + (on ? '.on' : ''), {
          role: 'listitem', 'aria-current': on ? 'true' : 'false',
          onclick: () => { if (!on) { ctx.close(); ctx.bus.emit('world:game', s.name); } },
        }, h('span.name', s.name), h('span.count.muted', fmt(s.count))));
      }
      if (!list.childNodes.length) list.appendChild(h('p.muted', tr({ de: 'Kein Spiel gefunden.', en: 'No game found.' })));
    };
    search.addEventListener('input', () => { query = search.value; fill(); });
    body.append(search, list);
    fill();
    setTimeout(() => { try { if (!matchMedia('(pointer: coarse)').matches) search.focus(); } catch { /* no focus */ } }, 0);
  };

  render();
  const offLang = ctx.bus.on('i18n:change', render);
  return { unmount() { offLang(); } };
}
