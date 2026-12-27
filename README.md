# What's the call?

Design sports plays, run them as animations, and teach them to a team. Basketball, rugby, football, hockey and soccer.

A plain static site: no build step, no accounts, no server. Everything saves in the visitor's own browser. To run it on your computer, serve the folder (`python3 -m http.server`) and open the address it prints.

## What it does

- **Front page:** a real play runs on a big board, stops at the read and asks "What's the call?". Under it, what the site does and where to start.
- **Plays:** start a new play for the attack or the defence, open your own, or use one of the 158 in the library.
- **Design:** drag players, draw their runs, passes, screens and kicks, and press play. A step can split into options that depend on what the other side does.
- **A defence that plays:** defenders react to the ball by themselves in every sport. Draw a line for one and they do that instead.
- **Show the team:** each player taps their number and sees only their own job. Steps can have a voice note.
- **Share:** a link, a QR code, a video, a picture or a file for each play.
- **Learn it:** a quiz asks where you go next, who gets the ball and what to do when the other side reacts.
- **Print:** playbook pages and wristband cards.
- **Run it:** a practice planner with a clock, and a game-day page with big buttons sorted by situation.
- **Roster:** your own players' names on every play, typed in or sent over from Headcount.
- **No signal:** the site keeps a copy of itself on the device, so it opens at a field without internet.

## Files

| File | What it does |
|---|---|
| `index.html` | The front page, written out in full, a small script that runs before anything is drawn, and the empty frames for the editor, the team view and the other pages |
| `404.html` | What GitHub Pages shows for a wrong address |
| `js/start.js` | The front page, and bringing in the rest of the site |
| `js/app.js` | Moving between pages, the editor, the team view and the windows |
| `js/browse.js` | The Plays page: new play, your plays and the library |
| `js/engine.js` | Turns drawn lines into movement, job lists and play checks |
| `js/defence.js` | Moves the defenders who have no line of their own |
| `js/draw.js` | Draws the board and the little pictures |
| `js/board.js` | A board on the page: plays the animation and glides from one change to the next |
| `js/sports.js` | Basketball, rugby and football: courts and fields, line types, formations and defences |
| `js/sports/*.js` | Hockey and soccer, one file each |
| `js/setup.js` | Helpers for writing formations down |
| `js/library/*.js` | The play library, one file per sport. `first.js` holds the few plays the front page shows |
| `js/make.js`, `js/plays.js` | Turn a library entry into a play, and bring in the whole library |
| `js/store.js` | Saving, pictures, play sheets and downloads |
| `js/codes.js` | Packs a play into a link and reads it back |
| `js/qr.js` | Makes QR codes |
| `js/voice.js` | Records, keeps and plays voice notes |
| `js/video.js` | Turns a play into a video |
| `js/quiz.js` | The quiz |
| `js/calls.js` | The call sheet: which plays the team runs, and their numbers. Game day, the playbook and the wristbands share it |
| `js/gameday.js` | Game day |
| `js/planner.js` | The practice planner |
| `js/playbook.js`, `js/pdf.js` | Playbook pages and wristband cards, as a PDF or straight to the printer |
| `js/team.js`, `js/roster.js` | The roster: who plays where, and reading a Headcount code |
| `js/backup.js` | One file with everything in it, to keep or to move to another device |
| `js/offline.js`, `sw.js` | Opening with no signal, and the home screen steps |
| `js/awake.js` | Keeps the screen on during a game or a practice |
| `js/morph.js` | Updates a part of the page in place, so nothing flickers or loses its spot |
| `js/dropdown.js` | The dropdown menus: every `<select>` gets one automatically |
| `js/icons.js`, `js/util.js` | Icons and small shared helpers |
| `styles.css` | All the styling, with a section for each kind of screen: phones, phones on their side, tablets, two-screen phones and computers |

## Addresses

The front page is the plain address. Every other page has its own: `#plays`, `#planner`, `#quiz`, `#playbook`, `#roster` and `#gameday`. `#basketball`, `#rugby`, `#football`, `#hockey` and `#soccer` open the library on that sport, `#defence` on the defensive plays, and `#sample` shows what a player gets.

Shared plays look like `#play=<code>`, or `#me=9&play=<code>` for one player's own job. `#roster=<code>` brings in a roster from Headcount.

## Adding things

A play is a tree of steps. `prev` is the step before, and a step with two or more steps after it is a read: `read` is the player to watch and `when` is what each option depends on. `side: 'd'` makes it a defensive play, with your team as the side without the ball.

- **A play:** copy an entry in `js/library/<sport>.js`. The notes at the top of `js/library/basketball.js` explain the format. Then change the number of plays on the front page, in `index.html`.
- **A formation:** add an entry under that sport in `js/sports.js`, or in `js/sports/<sport>.js`. If its name says left or right, add the other side too, so flipping a play finds it. `POSITIONS` says what each number and letter stands for.
- **A one-click shape:** add a line to `SHAPES` in `js/sports.js`, or to `shapes` in `js/sports/<sport>.js`.
- **A sport:** write `js/sports/<sport>.js` like `js/sports/hockey.js`, add it to `SPORTS` in `js/sports.js`, give it a library file, an icon in `js/icons.js`, its line-up in `js/team.js`, its drills in `js/planner.js` and how its defenders think in `js/defence.js`.
- **Any new file:** add it to `FILES` in `sw.js`, or it will be missing when there is no signal. If the front page needs it, also give it a `modulepreload` line in `index.html`, so it does not arrive late.
- **Another name for the repository:** change `Whats-The-Call` in `index.html`, `404.html` and `js/store.js`.

Everything on the board is in real units: metres for basketball, rugby and soccer, yards for football and feet for hockey, so players, runs and passes keep their true sizes and speeds.

## What keeps it quick and safe

- The front page is written out in `index.html`, so it shows before any code has arrived. Its words live there. The board in it is a still of the first moment of "Pick and roll": if that play or the way a board is drawn changes, put the new drawing there too.
- The front page needs only a few files. The rest come once it has settled, or the moment someone is about to press something. A button pressed before then is remembered, and pressed again when the site is ready. A play that someone sent does not wait for the library either.
- After the first visit the site opens from its copy on the device, and `sw.js` looks for a newer version at the same time. If there is one, the page swaps to it by itself, unless someone is already using it. Then it is there the next time they open the site.
- One font file covers every weight of Figtree.
- `index.html` has a Content-Security-Policy: only the site's own files may run, so nothing hidden in a shared play can. Keep scripts in files. The one small script inside `index.html` is let in by its `sha256` code in that rule, so a change to it needs a new code: open the page, and the browser's console says which.

## Logo and fonts

Logo: `logo.svg` everywhere, with PNG sizes in `icons/` and the link preview in `og.png`. Colours: `#1E1036` night, `#7B3FE4` purple, `#F5B400` gold. Fonts: Big Shoulders Display and Figtree, see `CREDITS.md`.
