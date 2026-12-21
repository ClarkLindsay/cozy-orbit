// What this edition says differently: its name, and BookOrbit where the original has folders.
import de from '../i18n/de.js';
import en from '../i18n/en.js';

Object.assign(de, { 'app.title': 'Cozy Orbit', 'settings.library': 'BookOrbit' });
Object.assign(en, { 'app.title': 'Cozy Orbit', 'settings.library': 'BookOrbit' });

/** The first page of the guide (ui/menu.js). */
export const GUIDE = {
  de: ['Deine Bücher', 'Die Bücher kommen aus BookOrbit. Was du gerade liest, steht unter „Currently Reading“; die anderen stehen nach Genre oder nach Sammlung, auf dem Regal ihres Lesestatus. Neue Bücher und Änderungen kommen von selbst, und dein Leseplatz geht in beide Richtungen mit. Unter Einstellungen → BookOrbit wählst du die Einteilung und meldest dich ab.'],
  en: ['Your books', "The books come from BookOrbit. What you're reading stands under Currently Reading; the others stand by genre or by collection, on the shelf of their reading status. New books and changes arrive on their own, and your place in a book goes along both ways. Settings → BookOrbit has the choice of sections and the sign-out."],
};
