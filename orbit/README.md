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
- Add it to the home screen for an app without browser bars (over https). When a phone ends the page in the background and it starts again, you are back where you
  were, also in the same seat, if that was within the last 12 hours. Sound comes back with the first touch.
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

The entrance, the front windows, the roof and chimneys, and the reading room follow photographs and videos of the library: walnut beams on square walnut columns, cream walls, bowl lamps, a grey-green carpet, two fireplaces (the one at the east end with a mustard chimney breast and a long picture over the mantel), the Carnegie Commons with its coffee counter beside it, pairs of navy leather armchairs, mustard armchairs by the fire, tall tables by two of the columns, walnut tables with slatted chairs, a tall clock, the old card catalogue, and in the west half tall rows of shelves with arched walnut ends. The wing of 1997 has a lay-in ceiling with flat lights, the circulation desk, a long table of public computers, new books, magazines and newspapers, and more rows of shelves when there are many books. Sizes are estimated from the photographs. Where the desk and the computers stand in the wing, and what the wing's ceiling looks like on this floor are guesses. You can walk all the way round it: the front steps, the walk, the lawn, the beds, the lamps, the sign and the street in front follow the photographs too; the car parks follow the map (a big one along the side of the main door that goes on round the back, a smaller one on the other side), with the landing before the main door, its flagpole, the ramp off it along the wing and the wide walk along the cars following aerial films; the planting at the sides and the back is a guess. Round it lie the blocks of the town as the map has them: the streets with their kerbs and walks, the houses and shops across the street, the lodge hall and the civic building beyond the smaller car park, wooden poles with their wires and street lights, cars, yards and trees. What stands next to the library follows street photographs; further out the houses are simple ones of the kind that stand there. The weather, the seasons and the snow with its footprints are the same in both buildings; the lake, the jetty, the fire bowl and the deer stay with the lake house.

The library has only what the real one has. What the lake house keeps in its rooms besides (the record player, the radio, the easel, the chess table, the projector and its screen, the encyclopedia, the world map) is a programme on the library's computers; the old card catalogue finds books in other catalogues. Films play on the big screen in the Young Adults lounge, and books go back at the circulation desk.

The library has all its three floors. The old front door of 1916 faces the street under its stone portico; today's main entrance is the tall arched double door on the side by the car park, and the stair hall behind it follows photographs and videos of it: from the lobby one wide flight goes up to the main floor, two flights go on from there to a balcony over the entrance and meet in one flight to the second floor, and two more go down to the lower floor; tiled steps with brass edges, walnut strings with raised panels and newels that run on up to carry the flights above, bronze ring balustrades, white plaster lit by the tall arched window, a walnut and glass screen at the top, a bench in the lobby, and glass doors that open as you come. The building has the size the map gives it, about 40 by 21 metres under one hipped roof, with two gables on each long side and the main door between them.

- Main floor: the reading room with the Carnegie Commons and the stacks, a study room and the Local History Room (pale grey-blue walls, portraits, a microfilm reader, the choral music library), and the wing with the circulation desk and the computers.
- Lower floor: the lobby, the Children's Department with its checkered floor, long walnut desk, rabbit and hamster, the meeting room (pale grey-blue walls, a light tile floor, maroon chairs, the flags of the country and the state) with the story corner and its stage, the activity room and the blue room with the new books.
- Second floor: the Young Adults room with its round orange desk under yellow lamps, the café with blackboard walls, the lounge with moon chairs on a swirling rug under paper lanterns, the computers, the face-out racks of magazines and the art wall.

The cat walks through all of it, takes the stairs, and sleeps on chairs, benches and rugs on every floor.

The places are in the menu under "Lower floor" and "Second floor". What stands in these rooms follows photographs and descriptions of the library. No floor plan was at hand: which side the stairs lie on follows the map and films, where the rooms lie is a guess, and the second floor is a little higher than the roof outside allows. Books stand where the library keeps them: Children's in the Children's Department on the lower floor, Young Adult and Comics & Manga on the second floor, everything else in free rows of double shelves on the main floor, with walnut ends that say what stands in them. Which section stands in which row there is a guess: fiction, poetry, nonfiction, history. Only the rows with a sign hold your books; the other shelves on the lower and the second floor are for show. Role-playing and board games stand in the activity room on the lower floor, sorted by game: a BookOrbit library with a name like "RPG", "Tabletop" or "Games" goes there as a whole. For a library with another name, add `"libraries": {"Gaming": ["Its name"]}` to `config/sections.json`. A section named after children, teenagers or comics in `config/sections.json` goes to its floor, too. Murals and pictures are drawn for this model.

Every texture is drawn by the app. It is a tribute, not connected with the library. The streets and buildings round it are laid out after [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, ODbL). Sources: [Marion Illinois History Preservation](https://www.mihp.org/2012/12/carnegie-library/), [VisitSI](https://visitsi.com/destination-item/marion-carnegie-library-marion-illinois/), [Waymarking](https://www.waymarking.com/waymarks/wm6HEQ_Marion_Carnegie_Library_Marion_Illinois), [Enjoy Illinois](https://www.enjoyillinois.com/explore/listing/marion-carnegie-library/), [The Southern Illinoisan](https://thesouthern.com/news/marion-carnegie-library-marks-110-years/article_febac5f6-6d5c-5115-9d2f-96324066702e.html), [Baysinger Architects](https://baysingerarchitects.com/portfolio/marion-carnegie-library-renovation/), [the library's own site](https://www.marioncarnegielibrary.org).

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
`node orbit/test/page.mjs pictures shelves`, each on a fresh start. `node orbit/test/rules.mjs` needs neither. `node orbit/test/building.mjs pictures carnegie works low` tries the second building, `node orbit/test/grounds.mjs pictures walk` its grounds, `node orbit/test/resume.mjs` the way back to where you were after the page starts again. `node orbit/test/update.mjs` (and `update.mjs webkit`) checks that a page left open across a new version goes over to it where the reader was. `node orbit/test/safari.mjs 11` spends eleven minutes in Safari's engine as an iPhone, through every place and seat, the stairs, the weather, a lost connection and a turned phone, and counts crashes, reloads and errors.
