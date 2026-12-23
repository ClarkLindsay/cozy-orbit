// What this edition says differently: its name, and BookOrbit where the original has folders.
import de from '../i18n/de.js';
import en from '../i18n/en.js';

Object.assign(de, { 'app.title': 'Cozy Orbit', 'settings.library': 'BookOrbit' });
Object.assign(en, { 'app.title': 'Cozy Orbit', 'settings.library': 'BookOrbit' });

/** The first page of the guide (ui/menu.js), and (`swap`) the pages that say something else here, by their titles. */
export const GUIDE = {
  de: ['Deine Bücher', 'Die Bücher kommen aus BookOrbit. Was du gerade liest, steht unter „Currently Reading“ (in der Carnegie-Bibliothek liegt es außerdem auf dem Tischchen neben dem Lesesessel am Kamin); die anderen stehen nach Genre oder nach Sammlung, auf dem Regal ihres Lesestatus. Das Regal „Zuletzt gelesen“ zeigt die Bücher, die BookOrbit als gelesen führt, das zuletzt beendete zuerst. Neue Bücher und Änderungen kommen von selbst, und dein Leseplatz geht in beide Richtungen mit. Unter Einstellungen → BookOrbit wählst du die Einteilung und meldest dich ab.'],
  en: ['Your books', "The books come from BookOrbit. What you're reading stands under Currently Reading (in the Carnegie library it also lies on the little table beside the reading chair by the fire); the others stand by genre or by collection, on the shelf of their reading status. The Recently read shelf holds the books BookOrbit has as read, the last one finished first. New books and changes arrive on their own, and your place in a book goes along both ways. Settings → BookOrbit has the choice of sections and the sign-out."],
  swap: {
    de: { Abgeben: ['Abgeben', 'Die Rückgabe-Theke am Eingang nimmt alle Bücher aus dem Korb zurück und stellt sie an ihren Platz. Einzelne Bücher gibst du im Korb zurück. Die Bücherei merkt sich, wo du aufgehört hast, auch nach einem Neustart.'] },
    en: { Returning: ['Returning', 'The return desk at the entrance takes all books from your basket and puts them back in their places. Single books are returned from the basket. The library remembers where you stopped, also after a restart.'] },
  },
};
