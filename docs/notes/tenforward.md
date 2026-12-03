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

## Phases still to come (each behind a gate, T8)

- **Phase 2, LINEAGE:** the family tree from Ancestry's GEDCOM export, kept as a separate file (possibly served from the NAS relay), and **re-importable** whenever Timothy exports a fresh copy (he is still building the tree). Lineage ID links a living person's card to their place in the tree. Ancestors' birthdays in ON THIS DAY; ancestral places.
- **Phase 3:** HOSPITALITY (gatherings from the Personal calendar, guests' food needs, menus from MEALS, Last Hosted and Served), HOLIDAY CARDS (the Holiday Card column, sent and received), and links from a person to Captain's Log entries that mention them.
