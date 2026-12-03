# TEN FORWARD

People (2.103, D93; Timothy's mockup and postulates T1 to T8, 3 Dec 2026; phase 1 of three). Code: `js/src/37-tenforward.js` (the `tfw` module), styles `tf-` in `css/app.css`, bridge `tenForward_`, `tfSave_`, `tfContact_`, `tfRemove_` in `apps-script/Code.gs` (1.58), tests `tests/bridge_tenforward.test.js` and `tests/app_e2e107.test.js` (lane tarot-apiary-4, after e106; `mock_v24`'s `tfmode`).

**Names never go in the repo.** Tests, mocks and mockups use invented people (Mara Okondo, Nell Parks, Otis Vale and so on).

## Storage

- **🍸 Ten Forward** in Notion (`NOTION_TENFORWARD_DATABASE` in CONFIG), one page a person. Columns: Name, Circle (Family Friends Farm Service), Rhythm (Weekly, Every 2 weeks, Monthly, Every 3 months, Every 6 months, Yearly), Key Dates (relation to 🗓️ Key Dates), the text columns of `TF_TEXT` (Relation, Household, Phones, Emails, Addresses, Gift Ideas, Gifts Given, Food, Notes), Last Contact, Contact Log, App ID. **Holiday Card, Last Hosted, Served and Lineage ID** are in the schema from the start (read, never written yet) so phases 2 and 3 need no schema change.
- **People are added by hand** (T4): no vCard or Contacts import. A page Timothy makes in Notion has no App ID; the bridge hands it back with its page id as `id`, and `tfsave` on a page id edits it in place only if its parent data source is Ten Forward (anything else gets a new page instead).
- **Dates stay in Key Dates** (T3): a person links Key Date pages. Age and anniversary number come from the yearly date's own start year (`nextOf`: next occurrence year minus start year). Ids are compared without dashes (`nid`), since the relation and the dates read spell them differently.
- **Gifts for people** live in Gift Ideas and Gifts Given (T6): never the Replicator Queue, which is Timothy's own purchases. GIVEN moves an idea to the top of Gifts Given as `YYYY: idea`.

## The app

- Copy `tos.tf.v1` (deep store, refilled by the read; FRESH 2 minutes), queue `tos.tfq.v1` (ops `save`, `contact`, `remove`, applied on top of the copy by `people()`, so the screen shows a change at once), settings `tos.tfcfg.v1` (tab and circle; PROFILE SYNC group TEN FORWARD; in backups).
- `tfFlush` sends one op at a time; a failure keeps it and tries again in 30 s. `not_found` from the bridge means the person was removed in Notion: the op is dropped and the person goes from the copy.
- **KEEP IN TOUCH** (`touch`): days since Last Contact over the rhythm's days. A person with a rhythm and nothing logged counts as due (`NOT YET LOGGED`). The roster flags a birthday or anniversary within 14 days first, then IN TOUCH when due.
- **OCCASIONS**: every yearly Key Date in the next 60 days that is a birthday or anniversary (by Type) or is linked to someone. An unlinked one offers + NEW CREW with that date already linked (`data-tfkdnew`).
- **The edit form** keeps typed text across chip taps (`grab()` reads every field into the draft before a redraw); ids are `tfE<n><field>` so `render()` keeps focus. REMOVE needs a second tap.
- **Briefing**: `tfw.brief()` is the briefing context's `people` part: who is due (rhythm, last contact) and the next 14 days of occasions; `BRIEF_ASK` asks for one short line about it. `briefFetch` calls `tfw.load(false)` first.

## Bridge

- `tenforward` read is batchable, sorted by name. `tfsave` validates every field (`bad_request`) and never touches Last Contact or the Contact Log. `tfcontact` moves Last Contact forward only and puts `day · how · note` at the top of the Contact Log, dropping the oldest lines past 1,800 characters. Details in `bridge-actions.md`.
- The schema check and the weekly export pick it up through `schemaSpec_()`; `setup` logs `Notion ten forward: OK (N people)`.

## LINEAGE (phase 2, 2.104, D94)

Timothy's picks L1 to L10 (3 Dec; L9, an ON ANCESTRY link, dropped). Code: `js/src/38-lineage.js` (the `lin` module, called from `tfw` for the tab, the crew card and clicks, and from `otdPanel` in 33), styles `ln-` (root `.ln-wrap`; `.ln` alone is taken by RESSIKAN's `.rl-svg .ln`), test `tests/app_e2e108.test.js` (after e107; the relay's `POST /__put?p=&mod=` puts a file on the simulated NAS).

- **The tree stays on the iPad (L2):** `tos.lin.v1` in the deep store (`dpKeys`, `LS_COPIES`, and `LEFT_OUT.cache` in `backup_keys.test.js`): never Notion, the bridge, Claude or backups. e108 checks that no bridge request carries a name from the tree. After a restore he loads the file again.
- **Settings** `tos.lncfg.v1` (`home`, `links`, `view`, `focus`): in backups and PROFILE SYNC (TEN FORWARD → LINEAGE). `home` and each crew link are kept as keys `{x, u, n, b}` (GEDCOM xref, `_UID`/`UID`, name, birth year), not as bare xrefs.
- **Crew links live in `lncfg`, not in Notion's Lineage ID** (decided at build, 3 Dec): writing Lineage ID would have needed a bridge update for a value only this app reads. The column stays, unused.
- **Files (L1 C):** the relay share `/GED Files` (`nasList(DIR, true)` on entering the station or IMPORT and on LOOK AGAIN; the newest `.ged` by save time) or the iPad's Files. The file input is made once and kept on `document.body` outside `#content`: a redraw while the iPad's picker was open replaced the input and the chosen file went to an input no longer on the page (found by e108 at build). A 404 on the folder means the share isn't in the compose yet.
- **Parsing** (`parse`): GEDCOM lines with CONC/CONT; must start `0 HEAD` (`not_gedcom`) and hold an INDI (`no_people`). Dates keep their qualifier (ABT, BEF, AFT, BET): ON THIS DAY uses exact dates only. `living` = no death and born under 105 years ago.
- **Re-import (L3):** the first tree is used at once; a later one waits in `X.pend` with `diff()` (added, changed by a signature of name and events, gone, crew links kept) until KEEP THE NEW TREE or KEEP THE OLD. `findKey` matches the stored key by xref (same name), then UID, then a unique name plus birth year, so Ancestry renumbering everyone (e108 shifts every id by 100) keeps home and links. **Unproven against a real Ancestry re-export:** check at Timothy's first one whether ids stay stable.
- **Newer on the NAS** (`nasNewer`): the NAS file's save time is later than the loaded tree's (a file from Files counts by its own date).
- **Before THIS IS ME** (`everyoneHtml`, 2.104.1): TREE lists everyone A to Z (first 400; FIND reaches the rest) so there is someone to tap. 2.104.0 showed only instructions, and Timothy's first load looked empty.
- **Relationships** (`relation`): the home person's ancestors (`homeAnc`, cached per tree and home) with side F/M; descendants; the nearest common ancestor for siblings, aunts, nieces and cousins with removes; then anyone married to you or to a blood relative ("spouse of your aunt"). Everyone else "in the tree".
- **TREE is a fan (G1, 2.105):** `treeHtml` draws one SVG. Slots are Ahnentafel numbers from the centre person (`fanSlots`: slot k's father 2k, mother 2k+1), so the father's side is the left half; ring g holds slots 2^g to 2^(g+1)-1. `fanRadii(n)`: the first four rings share one width, rings past four are 0.55 of it, all within 360. Every slot is drawn; an empty one is `.ln-wgap` (dashed). `cfg.fan` = `{n: 4|6|8, by: place|side|found}` (in `lncfg`, so PROFILE SYNC). **PLACE** = the last part of the birth place (or of the first event with a place), US states and spellings folded into USA; colours by frequency from `PLACE_C` (eight tokens), then "elsewhere" (`--fg`); no place = `--dim`, "place not recorded". Labels: rings 1 and 2 run along the arc (full name, then first name and surname, then surname), rings 3 on run outward (surname), each only where it fits (`fit`). **Wedges are SVG paths, not buttons**, so the shell's button handler never sees them: their own `click` and `keydown` (Enter, Space) listeners call `wedge()`: first tap selects, a second tap on the same wedge centres (`cfg.focus`). Their `aria-label` is "Name · span · relation".
- **FOLLOW THIS LINE (G3, 2.105):** `X.line` (session only) makes `mainHtml` draw `lineHtml`. `lineOf(x)`: the path from home up to x (`pathUp`, breadth first through parents), then on up from x choosing the parent who shares x's surname, else the father, else the mother. The year range starts 8 years before the oldest birth, rounded down to 25; bars and bands are placed in percent, so the phone gets the same picture narrower. No death and not living: a bar of 60 years fading out, "death not recorded". History bands (`BANDS`) behind the rows, their labels on two alternating lines under them (in the rows they collided and were cut by the bars, found at build). Notes: generations alive at once at your birth (needs you in the line and 3 or more alive), the first change of country going down, and where the line stops.
- **ON THIS DAY (L6 A):** `lin.today()`, direct ancestors only, exact-date births, deaths and marriages, up to 4; never the briefing. The panel shows them even on a day with no history lines.

## Phases still to come (each behind a gate, T8)

- **Phase 3:** HOSPITALITY (gatherings from the Personal calendar, guests' food needs, menus from MEALS, Last Hosted and Served), HOLIDAY CARDS (the Holiday Card column, sent and received), and links from a person to Captain's Log entries that mention them.
