# Cozy Orbit

[Cozy Shelves](https://github.com/regard2462/Cozy-Shelves), the 3D library you can walk through, with the books of your
own [BookOrbit](https://github.com/bookorbit/bookorbit) in place of a folder. An independent project, not affiliated with
either. Like Cozy Shelves it is licensed under the AGPL-3.0; if you let others use a changed copy, offer them its source.

- You sign in with your BookOrbit account. Each account has its own shelves; the server only keeps its papers, podcasts and films.
- Books you're reading stand under Currently Reading. The others stand by genre or by BookOrbit collection, on the shelf
  of their reading status.
- Books open in BookOrbit's own reader, right in the room, with its bookmarks, highlights, search and reading time. On a
  computer a click at the top edge shows its toolbar, on a phone a tap in the middle. Settings → BookOrbit can switch to the
  BookOrbit app (iPhone and iPad, see below) or the reader of Cozy Shelves instead. The latter keeps your place in BookOrbit too: EPUBs to the exact spot, PDFs and comics to the page.
- A book's card sets its reading status and stars in BookOrbit.
- Your audiobooks play in the hall, with the chapters, the place and the bookmarks of BookOrbit.
- The desktop's reading room works in the browser and on a phone too: newspapers, podcasts, films and live TV, the online
  library, web pages in the reading view, and search inside all of your books. The server fetches them, because a browser
  may not; each account has its own papers, subscriptions and places. A book you add from the online library goes into
  your BookOrbit library, if your account may upload.
- Add it to the home screen for an app without browser bars (over https).
- EPUB, KEPUB, PDF, CBZ, CBR, CB7, MOBI, AZW3 and FB2. Narration audio is left out, and phones get smaller comic pages.

Not there yet: in the reader of Cozy Shelves, bookmarks, highlights and
reading time stay in the browser; signing in only works with a password (no OIDC). Films can't be downloaded. Web pages open in the reading
view; for the page as it is there is a button to your own browser.

## Run it

```yaml
services:
  cozy-orbit:
    build: {context: ., dockerfile: orbit/Dockerfile}
    restart: unless-stopped
    environment:
      BOOKORBIT_URL: http://bookorbit-app:3000   # where this container reaches BookOrbit
      CACHE_MB: "2000"                           # room for the lighter copies of books
    ports: ["8098:8098"]
    volumes: ["cache:/cache", "data:/data", "./config:/config:ro"]
volumes: {cache: {}, data: {}}
```

`/data` holds the search index and each account's papers, podcasts and films. Reading every book for the search happens
once, in the background. What the server fetches for you only ever comes from public addresses, never from your home
network, and only for someone signed in.

Use https for access from outside your home. `config/sections.json` is optional and moves books to other sections; the
first match wins (titles, series, libraries, tags): `{"titles": {"Beach": ["The Quiet Sea"]}, "series": {"Beach": ["Harbor"]}, "tags": [["Nonfiction+War", "History"]]}`.

## Two buildings

Settings, General, Building switches between the lake house of Cozy Shelves and a model of the Marion Carnegie Library in Marion, Illinois (Clifford Shopbell, opened 1916). The page starts again after a change. It is chosen on each device.

The entrance, the front windows, the roof and chimneys, and the reading room with its walnut beams, fireplaces and bowl lamps follow photographs of the library. Sizes are estimated from them, and the desks and the wing with the shelves are adapted to this library. You can walk all the way round it: the front steps, the walk, the lawn, the beds, the lamps, the sign and the street in front follow the photographs too, the sides and the back are a guess, and across the street lies the lake garden of the other building. The weather, the seasons and the snow with its footprints are the same in both.

The library has all its three floors, and stairs beside the passage join them:

- Main floor: the reading room with the coffee counter, two study rooms, and the wing with your books.
- Lower floor: the lobby, the Children's Department with its rabbit and hamster, the meeting room with the story corner and its stage, the activity room and the blue room with the new books.
- Second floor: the Young Adults room with its round desk, the café with blackboard walls, the lounge with the big screen, the computers and the art wall.

The cat walks through all of it, takes the stairs, and sleeps on chairs, benches and rugs on every floor.

The places are in the menu under "Lower floor" and "Second floor". What stands in these rooms follows photographs and descriptions of the library. No floor plan was at hand, so where the rooms and the stairs lie is a guess, and the second floor is a little higher than the roof outside allows. Books stand where the library keeps them: Children's in the Children's Department on the lower floor, Young Adult and Comics & Manga on the second floor, everything else in free rows of double shelves on the main floor, with walnut ends that say what stands in them. Which section stands in which row there is a guess: fiction, poetry, nonfiction, history. Only the rows with a sign hold your books; the other shelves on the lower and the second floor are for show. Role-playing and board games stand in the activity room on the lower floor, sorted by game: a BookOrbit library with a name like "RPG", "Tabletop" or "Games" goes there as a whole. For a library with another name, add `"libraries": {"Gaming": ["Its name"]}` to `config/sections.json`. A section named after children, teenagers or comics in `config/sections.json` goes to its floor, too. Murals and pictures are drawn for this model.

Every texture is drawn by the app. It is a tribute, not connected with the library. Sources: [Marion Illinois History Preservation](https://www.mihp.org/2012/12/carnegie-library/), [VisitSI](https://visitsi.com/destination-item/marion-carnegie-library-marion-illinois/), [Waymarking](https://www.waymarking.com/waymarks/wm6HEQ_Marion_Carnegie_Library_Marion_Illinois).

## The BookOrbit app on an iPhone or iPad

The app has no web address for a book, but it gives Apple's Shortcuts an action that opens one. Set it up once on each
device: make a shortcut named exactly `Open in BookOrbit` with that action, touch and hold its Book field and choose
Shortcut Input. Then pick Settings → BookOrbit → Books open in → BookOrbit app. Books are found by title, so two with the
same title may be mixed up. "Read here instead" opens the book in the room. There is no known way yet for Android.

## What reaches BookOrbit

BookOrbit marks a book as being read, and as read, by how far you are, and can pass that on to other services. In its own
reader that works as it always does there. From the reader of Cozy Shelves a place is only sent when it looks like reading: a new book needs 3 minutes and 2%, a look ahead counts once you read on from
there, a skip to the end doesn't finish a book, and a place never moves back. A book marked as read is left alone.

## Working on it

`app/src/bookorbit/` replaces `app/src/web/web-library.js` when `build/orbit.js` builds the page; `orbit/server/` is the
server (Python, Pillow) and `orbit/desk/` its helper (Node), which runs the desktop's own modules for papers, podcasts and films. The other files are Cozy Shelves with as few changes as possible, so its updates can be merged.
`sh orbit/dev/reset.sh` starts a throwaway BookOrbit with made-up books; then `python orbit/test/server.py`, `python orbit/test/desk.py`, `node orbit/test/phone.mjs pictures`,
`node orbit/test/page.mjs pictures theirs` and
`node orbit/test/page.mjs pictures shelves`, each on a fresh start. `node orbit/test/rules.mjs` needs neither. `node orbit/test/building.mjs pictures carnegie works low` tries the second building, `node orbit/test/grounds.mjs pictures walk` its grounds.
