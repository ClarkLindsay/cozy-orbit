// Which building the library is in (settings.building): the reading house Cozy Shelves comes with, or a model of the
// Marion Carnegie Library in Marion, Illinois (carnegie.js, carnegie-layout.js). The measures of the house are constants
// that many modules read while they load, so the choice is made once, at the start; the settings start the page again
// after a change.

export const BUILDINGS = ['house', 'carnegie'];
export const BUILDING_LABELS = {
  house: { de: 'Lesehaus am See', en: 'Lake house' },
  carnegie: { de: 'Carnegie-Bibliothek, Marion', en: 'Carnegie Library, Marion' },
};
/** The floor that belongs to each building: chosen along with it when the other building's own floor lay there. */
export const BUILDING_FLOOR = { house: 'oak', carnegie: 'library' };

export function buildingOf(settings) { return BUILDINGS.includes(settings?.building) ? settings.building : 'house'; }

function atStart() {
  try {
    const asked = new URLSearchParams(globalThis.location?.search || '').get('building');   // the checks
    if (BUILDINGS.includes(asked)) return asked;
    return buildingOf(globalThis.__cozyshelvesWeb?.settings?.get?.());
  } catch { return 'house'; }
}
export const BUILDING = atStart();
export const CARNEGIE = BUILDING === 'carnegie';
