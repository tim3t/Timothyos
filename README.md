# Bridge · the app of TimothyOS

A personal, LCARS-inspired life dashboard that runs full-screen on an iPad home screen. It brings Timothy's calendars, Notion databases, finances, journal, habits, readings, hives, home and NAS into one place, with Claude on hand to answer questions and propose changes he confirms.

**Names used here**

| Name | Means |
|---|---|
| **Bridge** | The app on the iPad home screen (since 2.34) |
| **BRIDGE** | The app's overview screen, in the top-left corner |
| **the Google bridge** | The Google Apps Script the app talks to (`apps-script/Code.gs`). Its version numbers (1.28…) are separate from the app's (2.34…) |
| **TimothyOS** | The system as a whole: the name in the app's top bar, the repository, the Notion integration |

```
Bridge, the iPad app  (GitHub Pages, free, works offline)
  │  HTTPS + your private access key
  ▼
The Google bridge  (Apps Script, runs as you, in your personal Google account)
  ├─ Google Calendar: Work (read-only, shared to you), Personal, farm and Growth (once linked), US holidays (read-only)
  ├─ Notion: Master Task List, Key Dates, Weekly Reviews, Replicator Queue, Captain's Log,
  │          Habits, Library, Tarot, Tarot Books, Apiary, Inbox, Science Log, Session Notes
  ├─ YNAB (read-only)
  ├─ Claude (ASK, Log Ask, the Morning Briefing, summaries, inbox sorting, tarot suggestions, Ship's Year)
  ├─ ElevenLabs (optional: the Morning Briefing's AI voice)
  └─ public feeds for SCIENCE (aircraft, satellites, notable birds)

The app also talks, directly from the iPad:
  ├─ Open-Meteo (weather), Open Library (book search) and SCIENCE's other public feeds: free, no account
  └─ the NAS relay on your NAS (inside Tailscale): read-only folders for HOLODECK, and Home Assistant at /ha

On the NAS, only when you run it:
  └─ tools/ia_fetch.py: fills a HOLODECK folder with public access TV from the Internet Archive
```

**Costs:** no servers to rent. GitHub Pages and Apps Script are free. Claude is paid from prepaid API credit with three spending limits (see ASK), and the optional AI voice from an ElevenLabs plan (Starter, about $6 a month). The NAS relay runs on your own NAS.

**Contents**

| Part | Sections |
|---|---|
| [1 · Setup](#part-1--setup) | [Handshakes 1 to 5](#handshake-1--share-your-work-calendar-with-your-personal-account) · [Updating the Google bridge](#updating-the-google-bridge) · [Connect Notion](#connect-notion) · [Script Properties](#script-properties) · [Optional pieces](#optional-pieces) ([Weekly Notion export](#weekly-notion-export-bridge-141), [Family calendar](#family-calendar-bridge-142), calendars, holidays, Ask Claude, Ledger, Captain's Log, session notes, tarot books, [NAS relay](#nas-relay-holodeck-and-home-assistant), AI voice, Home Assistant) |
| [2 · Stations](#part-2--stations) | [TIME](#time) · [REFLECT](#reflect) · [RESOURCES](#resources) ([HOLODECK](#holodeck), [Converting videos](#converting-videos-fix-videos), [ARBORETUM](#arboretum)) · [SCIENCE](#science) ([SICKBAY](#sickbay)) · [ALWAYS AVAILABLE](#always-available) |
| [3 · Reference](#part-3--reference) | [Daily use](#daily-use) · [Condition rules](#condition-rules) · [Backup, restore and reinstalling](#backup-restore-and-reinstalling) · [Troubleshooting](#troubleshooting) · [Security model](#security-model) · [Updating the app](#updating-the-app) · [Project layout](#project-layout) |

---

# Part 1 · Setup

Everything below works from Safari on the iPad. For Google pages, tap **aA → Request Desktop Website** first. This part describes a fresh setup of the current version; what changed when is in `CHANGELOG.md`.

## Handshake 1 · Share your work calendar with your personal account

> Check your employer's policy on calendar sharing before doing this.

1. Open **calendar.google.com** signed in to your **work** account.
2. Gear icon → **Settings** → under *Settings for my calendars*, tap your name.
3. **Share with specific people or groups** → **Add people and groups**.
4. Enter your **personal Gmail** address. Permission: **See all event details**. Send.
   - If only **See only free/busy** is offered, choose it. Those meetings show as hatched **Busy** blocks.
5. In your **personal** Gmail, open the "shared a calendar with you" email and tap **Add this calendar**.

## Handshake 2 · Create the Google bridge

1. Signed in to your **personal** Google account, open **script.google.com** → **New project**.
2. Rename it (top left) to `TimothyOS bridge`.
3. Delete the starter code. Paste in everything from [`apps-script/Code.gs`](apps-script/Code.gs).
4. Change this line to your work email address (only this first time; `setup` saves it, so later updates keep it):
   ```js
   WORK_CALENDAR_ID: 'you@your-employer.com'
   ```
5. Save (disk icon).
6. In the function menu next to **Run**, choose **setup**, then tap **Run**.
7. Google asks for permission:
   **Review permissions** → pick your personal account → *Google hasn't verified this app* → **Advanced** → **Go to TimothyOS bridge (unsafe)** → **Allow**.
   The warning appears for every personal script.
8. The **Execution log** lists every calendar your account can see, then a status line for each part (calendars, Notion databases, YNAB, Ask) and:
   - `ACCESS KEY (paste into the iPad app): ...`

   Copy the access key. It is also stored under **Project Settings (gear) → Script Properties → ACCESS_KEY**, which is easier to copy on an iPad.

If the work calendar says **PROBLEM: not_found**, finish step 5 of Handshake 1, or copy the exact ID from the calendar list in the log. Parts not set up yet say **OFF** or **NOT READY** with the step to take; the sections below cover each.

## Handshake 3 · Deploy the Google bridge as a web app

1. **Deploy → New deployment**. Gear icon → **Web app**.
2. **Execute as: Me**. **Who has access: Anyone**.
3. **Deploy**. Copy the **Web app URL**. It ends in `/exec`.

"Anyone" lets the iPad app reach the script without a Google sign-in. Without your access key the script returns nothing.

## Handshake 4 · Turn on GitHub Pages

1. On github.com, open this repository → **Settings → Pages**.
2. **Source: Deploy from a branch**. Branch **main**, folder **/ (root)**. **Save**.
3. After a minute or two the app is live at **https://tim3t.github.io/Timothyos/**.

## Handshake 5 · Install on the iPad

1. In Safari, open **https://tim3t.github.io/Timothyos/**.
2. **Share → Add to Home Screen**. The name reads **Bridge**. **Add**.
3. Open **Bridge from the home screen** (not from Safari: the home-screen app keeps its own storage).
4. Paste the **Web app URL** and the **Access key** → **LINK**. (Reinstalling? Use **OR RESTORE THIS IPAD** with a backup file instead; see Backup, restore and reinstalling.)

The status block (bottom of the sidebar) turns green: **SYNCED**.

## Updating the Google bridge

New features sometimes need a newer Google bridge; the CHANGELOG says so when they do. The steps are always the same, and your access key and Script Properties never change:

1. In Safari (Request Desktop Website), open **https://raw.githubusercontent.com/tim3t/Timothyos/main/apps-script/Code.gs**. Select all, copy.
2. Open **script.google.com → TimothyOS bridge**. Select all the old code, delete it, paste the new code. Save.
3. Choose **setup** in the function menu, tap **Run**. If Google asks for a new permission, approve it. Near the end the log reads `Bridge version 1.x.y. Can write to: …`.
   - **Bridge 1.41 once, before this step** (full detail in [Weekly Notion export](#weekly-notion-export-bridge-141)):
     1. **Project Settings** (gear) → tick **Show "appsscript.json" manifest file in editor**. Open `appsscript.json` and add this right after the first `{`, keeping every line already there:
        ```json
        "oauthScopes": [
          "https://www.googleapis.com/auth/calendar",
          "https://www.googleapis.com/auth/script.external_request",
          "https://www.googleapis.com/auth/script.scriptapp",
          "https://www.googleapis.com/auth/drive.file"
        ],
        ```
     2. **Services** (the **+** beside Services, left side) → **Drive API** → **Add**. This switches the Drive API on for the script; the bridge still gets only the narrow permission above.
4. **Deploy → Manage deployments → pencil → Version: New version → Deploy.** The URL stays the same.
5. In the app: **SYSTEMS → REFRESH NOW**.

Code changes have no effect until step 4. When the app needs a newer bridge than the one deployed (step 4 missed, or a new feature), the Bridge's Condition shows **Google bridge out of date** with what's missing; **SYSTEMS → NEEDS YOU** has these steps and **CHECK AGAIN**, and **SYSTEMS → APP** shows the version with **UP TO DATE** or **UPDATE TO**.

## Connect Notion

The Google bridge reaches Notion through one integration, which sees only the databases you connect to it, never the rest of your Life Hub.

**1. Create the integration** (Safari, Request Desktop Website)
1. Open **notion.so/profile/integrations** → **New integration**.
2. Name `TimothyOS bridge`, your workspace, type **Internal** → Save.
3. Capabilities: **Read content**, **Update content**, **Insert content**. User information: **No user information**. Save.
4. Copy the **Internal Integration Secret** (starts with `ntn_`). Treat it like a password: never paste it into chat, notes, or `Code.gs`.

**2. Put the key in the Google bridge:** **Project Settings (gear) → Script Properties → Add script property**: `NOTION_TOKEN`, value the secret. Save, then run **setup**.

**3. Connect each database:** open it as a full page → **•••** (top right) → **Connections** → add **TimothyOS bridge** → Confirm. Connect databases only, never the **Timothy's Life Hub** page (that would let the bridge see every page under it).

| Database | Powers | The bridge may |
|---|---|---|
| 🎯 Master Task List | PLAN DAY, Priorities, Review, Ask | Read; add tasks; set Focus Date, Status and Completed (bridge 1.51: `setup` adds the **Completed** date column once; it holds when each task was finished) |
| 🗓️ Key Dates | DATES, Key Dates panel, markers, Capture | Read; add |
| 🧭 Weekly Reviews | REVIEW | Read; add and update a week's page |
| 🛸 Replicator Queue | LEDGER | Read; add; reorder; mark bought; remove (moves the page to Notion's trash, bridge 1.47) |
| 📓 Captain's Log | LOG | Read and write entries, behind your authorization code |
| 🔁 Habits | HABITS, Bridge strip, Review | Read; write a day's page |
| 📚 Library | LIBRARY | Read; add; change; move to Notion's trash |
| 🔮 Tarot | TAROT | Read; add; change; move to Notion's trash |
| 📖 Tarot Books | TAROT → BOOKS | Read; make pages from the import file |
| 🐝 Apiary | APIARY | Read; add; change; move checks and hives to Notion's trash |
| 📥 Inbox | CAPTURE → NOTE, INBOX | Read; add notes; mark them Sorted or Kept; move to Notion's trash |
| 🔭 Science Log | SCIENCE, ASTROMETRICS | Read; add events; star them |
| 🛋️ Session Notes | LOG → SESSIONS | Read and write sessions, behind your authorization code; move to Notion's trash |
| 🛠 Upkeep | ENGINEERING → UPKEEP | Read; add; change; move to Notion's trash |
| 🍽 Meals | MEALS (menu cards, groceries) | Read; add; change; move to Notion's trash |
| 🍽 Dinners | MEALS, TONIGHT on TODAY and the Bridge | Read; add a night; change it; move it to Notion's trash when cleared |
| 🧘 Meditation | OBSERVATION LOUNGE | Read; add a session; change its calm and note; move it to Notion's trash |
| 🍸 Ten Forward | TEN FORWARD, the Morning Briefing | Read; add a person; change one; log a contact; move one to Notion's trash |

After connecting, **run setup**: the log shows `OK` for each connected database (or `NOT READY: … Connect the TimothyOS integration…` for one that isn't), then **SYSTEMS → REFRESH NOW** in the app.

**Fields the app expects** (rename one in Notion and that part stops working until the code knows; Bridge checks these every six hours and shows **A Notion column changed** in Condition, with steps in **SYSTEMS → NEEDS YOU**):
- **Key Dates:** Name, Date (one day, or a start and end for windows), Life Area, Type, Repeats Yearly, Notes.
- **Weekly Reviews:** one page per week with the reflection, the week's numbers (including Hours Hobbies, used for GROWTH) and your intent lines.
- **Captain's Log:** Name, Date, Source, and **Search Text** (added by setup for LOG search). The entry is the page body.
- **Habits:** one page per day: Meditated, Exercise, Water (L), Debit Card. (Exercise was called Evening Walk until 2.83; bridge 1.49 reads either name, so rename the column whenever suits: Notion keeps every past day.)
- **Library:** Title, Author, Status, Started, Finished, Rating, Notes, Cover, Open Library, Published.
- **Tarot:** Title, Date, Kind, Weekly, Spread, Cards, Interpretation, Card, Data.
- **Apiary:** Name, Kind (Yard, Hive, Check), Date, Hive, the text columns (Queen, Frames, Feed, Did, Next…), Mites (%), Honey (lb), Data. Edit the text columns freely; leave **Data** to the app.
- **Upkeep:** Name, Category, Every, Unit (days, weeks, months, years, miles, hours), Last Done, Last Reading, Reading, History, App ID. Edit names, intervals and dates freely; leave **History** and **App ID** to the app.
- **Meals:** Name, Kind, Photo (a link, filled in by + FROM A RECIPE; where the picture came from), Thumb (bridge 1.44: the small copy Bridge shows, from your photo or, since 1.46, the recipe's; kept as text; leave it as it is), Ingredients (one per line, `Item · Aisle`, with `· have` for something always in the pantry; aisles: Produce, Meat + Fish, Dairy, Bakery, Frozen, Pantry, Household, Other), Recipe, Notes, Retired, App ID. Edit everything freely except **App ID**. The page's body holds the recipe (a Serves line, an Ingredients list and numbered Steps), which the meal's RECIPE shows and edits; you can write it in Notion the same way.
- **Dinners:** Dinner, Date, Status (Planned, Eaten), Kind (Meal, Leftovers, Eating out), Meal (linked to Meals), Note. One page a night.
- **Meditation:** Session, Date (when it began), Minutes, Planned (0 for OPEN), Breathing (Quiet sit, Box, 4-7-8, Even), Sound (Silence, Engine hum, Soft rain, Bowls), Calm (1 to 5, empty when skipped), Note, App ID, Guide (added by setup: a guided sit's mantra and lines). One page a session. Change the calm or note freely; leave **App ID** to the app.
- **Ten Forward:** Name, Circle (Family, Friends, Farm, Service), Rhythm (Weekly, Every 2 weeks, Monthly, Every 3 months, Every 6 months, Yearly), Key Dates (linked to Key Dates), Relation, Household, Phones, Emails, Addresses, Gift Ideas, Gifts Given, Food, Notes, Last Contact, Contact Log, Holiday Card, Last Hosted, Served, Lineage ID, App ID. One page a person. Edit everything freely except **App ID** (a page you make by hand in Notion works too); **Holiday Card**, **Last Hosted**, **Served** and **Lineage ID** wait for later phases.
- **Science Log:** Event, When, Department, Kind, Detail, Value, Starred, Key. Star or annotate events freely; leave **Key** to the app (it stops an event being logged twice).

## Script Properties

All settings and keys live in **Project Settings (gear) → Script Properties**, never in the code (the repository is public). Names only here; the values are yours.

| Property | What it does |
|---|---|
| `ACCESS_KEY` | Made by setup; pasted into the app once. Run **rotateKey** if it ever leaks, then link the app again |
| `WORK_CALENDAR_ID` | Saved by setup from the code's first-time line |
| `NOTION_TOKEN` | The Notion integration secret |
| `FARM_CALENDAR_ID`, `GROWTH_CALENDAR_ID` | Link the farm and Growth calendars (see Optional pieces) |
| `HOLIDAY_CALENDAR_ID` | Only if the holidays calendar found on its own is the wrong one |
| `LOG_PIN` | The Captain's Log authorization code: a code word and four digits, like `OMEGA-0000` (words: ALPHA, BETA, GAMMA, DELTA, THETA, OMEGA; `omega 0000` or `Ω0000` work too, and six digits also work) |
| `ANTHROPIC_API_KEY` | Turns on ASK and every Claude feature |
| `AI_BUDGET_USD`, `AI_CAP_USD` | ASK's monthly reminder (default 8) and the ceiling shown beside it (default 10; match the Console's spend limit) |
| `AI_FAST_MODEL` | `claude-haiku-5-5` or `claude-haiku-4-5` moves everyday questions from Sonnet to Haiku, to spend less |
| `YNAB_TOKEN` | Turns on LEDGER (read-only) |
| `ELEVENLABS_API_KEY` | Reads the Morning Briefing aloud in the AI voice (ElevenLabs, Matilda) |
| `ELEVEN_VOICE_BRIEF` | Optional: another ElevenLabs voice for the briefing, by its voice ID (setup looks up its name) |
| `YNAB_PLAN_ID`, `LEDGER_FUND_CATEGORY` | Only if the plan or the fund category (default Discretionary) isn't the right one |
| `EBIRD_API_KEY` | Optional: notable birds nearby in SCIENCE → NATURE. A free key from ebird.org/api/keygen |
| `HEALTH_KEY` | Made by setup (bridge 1.43): the **Bridge Health** shortcut's key, good only for sending health data to SICKBAY. To replace it, delete it, run setup, and paste the new one into the shortcut |

The bridge also keeps its own working values there (spend counters, the log's lock state, remembered database ids). Leave those alone.

## Optional pieces

### Farm and Growth calendars

Two extra Google calendars in the same personal account: **farm** (farm and bee work, amber, labelled with the calendar's own name) and **Growth** (personal growth and hobbies, coral, labelled GROWTH). Once linked, each sits beside Work and Personal everywhere (Today, Week, Month, Review hours), and **CAPTURE** and **ASK** can add to it. Work stays read-only. Tasks in a Notion Life Area whose name mentions Farm or Bee count toward the farm; Growth, Creative or Hobby toward GROWTH; Work toward work.

1. **Create the calendar:** **calendar.google.com** → **Other calendars +** → **Create new calendar** → a name (**Growth** for the second), your time zone, **Create calendar**.
2. **Copy its ID:** **Settings** → the new calendar → **Integrate calendar** → **Calendar ID** (ends in `@group.calendar.google.com`).
3. **Add it:** Script Property `FARM_CALENDAR_ID` or `GROWTH_CALENDAR_ID`, value the ID. Run **setup**: the log shows `TimothyOS farm calendar: OK (…)` or `TimothyOS hobby calendar: OK (Growth)`, and `Can write to:` lists it.
4. **SYSTEMS → REFRESH NOW** in the app.

To unlink one, delete its property and run setup. The calendar itself is never deleted. Growth hours are saved to the Weekly Reviews database's **Hours Hobbies** field.

### Family calendar (bridge 1.42)

Your household's shared calendar (Google's **Family** calendar, or any other you can see), shown **read-only** in its own pale pink area, FAMILY. Bridge never adds to it or changes it, like Work. Its events count as busy time (free time, clashes) but never as Work hours or meetings; ASK sees them labelled Family. **CAPTURE** never offers it.

1. **Find its ID:** run **setup** once; the log lists every calendar this account can see as `name -> ID`. Copy the Family line's ID (or **calendar.google.com → Settings → the calendar → Integrate calendar → Calendar ID**).
2. **Add it:** Script Property `FAMILY_CALENDAR_ID`, value the ID. Run **setup**: `TimothyOS family calendar: OK (…)`. Then deploy a new version.
3. **SYSTEMS → REFRESH NOW**. FAMILY appears on TODAY (tap to hide it on every view), WEEK, MONTH and the Bridge.

What's on it reaches this iPad and, when you ask, Claude, like your other calendars. To unlink it, delete the property and run setup.

### Holidays

Google's US Holidays calendar shows beside your Key Dates as **HOLIDAY**, read-only: on the Bridge (in the Condition when 3 days away or less, otherwise SHIP'S STATUS' KEY DATE row, tagged holiday), the DATES screen (with a **HOLIDAYS** filter) and the ◆ markers on Today, Week and Month. Dates come straight from Google, so holidays that move each year are always right. The Google bridge finds the holidays calendar you're subscribed to on its own (use Script Property `HOLIDAY_CALENDAR_ID` to pick another); setup logs `TimothyOS holidays: OK (Holidays in United States)`. Holidays are never written anywhere and never count toward calendar hours, meetings or BALANCE.

### Ask Claude

ASK uses your Claude API account (prepaid, separate from a Claude Pro plan).

1. **Console safeguards** at platform.claude.com: prepaid credit, **auto-reload off**, and **Settings → Billing → Spend limits** set to your monthly ceiling.
2. **Add the key:** Script Property `ANTHROPIC_API_KEY`, value your API key. Never paste it anywhere else.
3. Optional: `AI_BUDGET_USD`, `AI_CAP_USD`, `AI_FAST_MODEL` (see Script Properties).
4. Run **setup**: `Ask Claude: OK.` with this month's spend and the models in use. **SYSTEMS → REFRESH NOW**; **ASK** lights up.

**compareModels** in the script editor runs Sonnet, Opus and Haiku side by side on your own data (about 10¢), if you want to compare.

### Weekly Notion export (bridge 1.41)

Notion holds the real records; this keeps a copy outside it. Every Sunday about 03:00 the bridge copies **every connected database, page text included** (Captain's Log and Session Notes too), into your Google Drive: a folder **TimothyOS Notion export** with one dated folder per week. Each database is saved twice: **JSON** (every field and the page content, for a restore) and **CSV** (opens in Google Sheets). The newest **12** weeks are kept; older ones go to Drive's trash (recoverable there for 30 days). Notion is only read. The copies sit in your Drive, protected by your Google account like everything else there.

**Once, when you update to bridge 1.41:**
1. In the script editor: **Project Settings** (gear) → tick **Show "appsscript.json" manifest file in editor**. Back in **Editor**, open `appsscript.json`.
2. Add this block inside the outer `{ }`, after the first line, and keep everything else (your time zone, the web app settings) as it is:
   ```json
   "oauthScopes": [
     "https://www.googleapis.com/auth/calendar",
     "https://www.googleapis.com/auth/script.external_request",
     "https://www.googleapis.com/auth/script.scriptapp",
     "https://www.googleapis.com/auth/drive.file"
   ],
   ```
   These are what the bridge already used, plus **drive.file**: the bridge can see and change **only the files it creates itself**, never the rest of your Drive. Save.
3. **Switch on the Drive API:** **Services** (the **+** beside Services, left side) → **Drive API** → **Add**. Google keeps the Drive API off for a new script; adding the service turns it on. It doesn't widen the permission: the `oauthScopes` list above still decides that.
4. Paste the new `Code.gs` and run **setup** (Updating the Google bridge). Google asks for permission once: allow it. The log reads `Weekly Notion export: ON (Sundays about 03:00 …)`.
5. Deploy a new version as usual.
6. **SYSTEMS → NOTION → Weekly export → EXPORT NOW** makes the first copy. The first one reads every page (several minutes, in steps a minute apart, with the iPad asleep or not); later weeks reuse the text of pages that haven't changed.

If setup says **NEEDS THE DRIVE API**, do step 3. If it says **NEEDS DRIVE ACCESS**, the block isn't saved in `appsscript.json`, or Google's permission prompt wasn't allowed. Either line ends with Google's own words in brackets. If anything else in the bridge stops working after step 2 (a calendar or Notion error in setup's log), remove the block, save, run setup again: everything returns to how it was, without the export.

### Ledger (YNAB)

1. **In YNAB:** create a category named **Discretionary** (any group). Its available balance is what the Replicator Queue measures each item against.
2. **Token:** app.ynab.com → **Account Settings** → **Developer Settings** → **New Token**. Script Property `YNAB_TOKEN`. Treat it like your YNAB password.
3. Connect **🛸 Replicator Queue** to the integration (Connect Notion).
4. Run **setup**: `Ledger (YNAB): OK. … Fund category "Discretionary": found` and `Notion replicator queue: OK`. If it says `ynab_not_found`, the log lists your plans as `name -> id`; add `YNAB_PLAN_ID`.

### Captain's Log: authorization code and search

1. Connect **📓 Captain's Log** to the integration.
2. Script Property `LOG_PIN`, value a code word and four digits (see Script Properties). Change it there any time; no deployment and nothing on the iPad needs updating.
3. Run **setup**: `Captain's Log: OK (… days written). Authorization code set (OMEGA and four digits)` (your word, never the digits). `LOG_PIN NOT VALID` means the value isn't one of the six words and four digits. Setup also adds the **Search Text** field to the database (its only change to it) and logs `Captain's Log search: OK`, with how many older entries still need indexing.
4. Older entries become searchable while LOG is open, newest first (a bar under the search box shows progress, roughly one to two entries a second). To do it all at once, run **buildLogSearch** in the script editor (about five minutes a run; run again if some are left). In Notion you can hide the Search Text column; it's a plain copy kept for searching.

**Bringing in old entries:** in your diary app choose **Export (Text)** and copy the text. In **LOG**, after your code, tap **IMPORT A DIARY EXPORT** (at the bottom), paste, **CHECK**. It shows the days found, the date range and anything unusual (a day written twice joins one page; text before the first date is left out). **IMPORT** sends three days at a time and shows how many are in Notion so far; keep the app open until it says done. If it stops, paste again and it sends only what's left.

### Session notes (counseling)

Notes from your counseling sessions, in **LOG → SESSIONS**, behind the same authorization code as the journal. One page per session in **🛋️ Session Notes**, a private database in your Life Hub beside 📓 Captain's Log.

1. **Update the Google bridge** to 1.35 or later (Updating the Google bridge), then connect **🛋️ Session Notes** to the integration.
2. Run **setup**: `Notion session notes: OK (0 sessions)`.
3. **SYSTEMS → REFRESH NOW**. LOG shows **JOURNAL** and **SESSIONS** once it's open.
4. Optional: **SYSTEMS → CAPTAIN'S LOG → SHARE SESSIONS WITH ASK** for SUGGEST TOPICS (needs Ask Claude). The topic chips for each type are edited there too.

Use the app to change a session: the columns in Notion are yours to read, but the page body is a readable copy that the app writes again each time you save.

### Tarot books

Liz Dean's *The Ultimate Guide to Tarot* and Jessa Crispin's *The Creative Tarot*, one Notion page per card per book (156 pages) in **📖 Tarot Books**, a private database in your Life Hub beside 🔮 Tarot. The book text lives only in your Notion: never in the app's code, this repository or the iPad's storage.

1. Connect **📖 Tarot Books** to the integration. Setup logs `Notion tarot books: OK (Liz Dean 0 of 78, Jessa Crispin 0 of 78; tap IMPORT BOOKS in Systems)`.
2. **SYSTEMS → TAROT → IMPORT BOOKS** makes the pages from the import file already in the database: about three minutes in a few steps; keep the app open. When both show **78 of 78**, you can delete the **📦 Import file** page. Running it again only fills gaps; it never overwrites a page.

The text came from the EPUB of Dean's book and a scan of Crispin's, so a few of Crispin's pages may carry small scanning slips (a joined word, a missing apostrophe). Fix them on the page in Notion; the app uses your version (the bridge remembers a card's passages for six hours).

### NAS relay (HOLODECK and Home Assistant)

A web page can't use SMB (the protocol the Files app uses), so the NAS runs a small **read-only relay**: Caddy serving chosen folders, behind **Tailscale** so it has a trusted HTTPS address and is reachable only from your own devices.

1. **Tailscale admin** (console.tailscale.com): turn on **MagicDNS** and **HTTPS Certificates** (DNS tab), then **Settings → Keys → Generate auth key**.
2. **Make a relay token:** a strong password from the iPad's Passwords app ("TimothyOS relay").
3. **UGOS → Docker → Project → Create**, name `timothyos`, storage path `docker/timothyos`, and paste the compose below with the placeholders filled in (table below it). UGOS ignores compose `configs:`, which is why the settings travel in environment variables.
4. **Tailscale admin → Machines → timothyos-nas → Disable key expiry**, then delete the auth key from wherever you noted it.
5. **Check:** in Safari, `https://timothyos-nas.YOUR-TAILNET.ts.net/?k=YOUR-TOKEN` shows a folder list with no certificate warning. Without `?k=` it's a blank page (refused), as it should be.

```yaml
services:
  tailscale:
    image: tailscale/tailscale:v1.98.10
    hostname: timothyos-nas
    entrypoint: ["/bin/sh", "-c", "mkdir -p /config && printf '%s' \"$$SERVE_JSON\" > /config/serve.json && exec /usr/local/bin/containerboot"]
    environment:
      TS_AUTHKEY: PASTE_TAILSCALE_AUTH_KEY
      TS_HOSTNAME: timothyos-nas
      TS_STATE_DIR: /var/lib/tailscale
      TS_USERSPACE: "true"
      TS_SERVE_CONFIG: /config/serve.json
      SERVE_JSON: '{"TCP":{"443":{"HTTPS":true}},"Web":{"$${TS_CERT_DOMAIN}:443":{"Handlers":{"/":{"Proxy":"http://127.0.0.1:8080"}}}}}'
    volumes:
      - ./ts-state:/var/lib/tailscale
    restart: unless-stopped

  relay:
    image: caddy:2.8.4-alpine
    network_mode: service:tailscale
    command: ["/bin/sh", "-c", "printf '%s' \"$$CADDYFILE\" > /tmp/Caddyfile && exec caddy run --config /tmp/Caddyfile --adapter caddyfile"]
    environment:
      RELAY_TOKEN: PASTE_RELAY_TOKEN
      HA_URL: PASTE_HOME_ASSISTANT_ADDRESS
      CADDYFILE: |
        {
          admin off
          auto_https off
        }
        :8080 {
          bind 127.0.0.1
          header Access-Control-Allow-Origin "https://tim3t.github.io"
          header Access-Control-Allow-Headers "Authorization, Range, Content-Type"
          header Access-Control-Allow-Methods "GET, HEAD, POST, DELETE, OPTIONS"
          header Access-Control-Expose-Headers "Content-Range, Accept-Ranges, Content-Length"
          header Vary Origin
          route {
            @preflight method OPTIONS
            respond @preflight 204
            @denied {
              not header Authorization "Bearer {$$RELAY_TOKEN}"
              not query k={$$RELAY_TOKEN}
            }
            respond @denied 401
            handle_path /ha/* {
              uri query -k
              reverse_proxy {$$HA_URL} {
                header_up -X-Forwarded-For
                header_down -Access-Control-Allow-Origin
              }
            }
            handle {
              root * /media
              file_server browse
            }
          }
        }
    volumes:
      - PASTE_FOLDER_PATH:/media/Music:ro
    depends_on:
      - tailscale
    restart: unless-stopped
```

| Placeholder | Fill in |
|---|---|
| `PASTE_TAILSCALE_AUTH_KEY` | The auth key from step 1. Used only the first time the container starts; after step 4 it can stay or be blanked |
| `PASTE_RELAY_TOKEN` | The relay token from step 2 |
| `PASTE_HOME_ASSISTANT_ADDRESS` | Home Assistant's local address, like `http://192.168.x.x:8123`. Leave it as it is until you set up Home Assistant: `/ha` then answers with an error and everything else works |
| `PASTE_FOLDER_PATH` | A NAS folder to share, as UGOS's File Manager shows its path. The name after `/media/` is the folder's name in AUDIO |
| `YOUR-TAILNET`, `YOUR-TOKEN` (in the addresses below) | Your tailnet's name (Tailscale admin → DNS) and the relay token |

`route` keeps the token check first, so nothing reaches Home Assistant or a folder without the relay token.

**Sharing folders:** one `- PATH:/media/NAME:ro` line under the relay's `volumes` per folder, then redeploy the `timothyos` project. Put quotes around a line whose path has spaces: `- "/PATH/TO/Old Radio:/media/Old Radio:ro"`. `:ro` keeps every share read-only.
- **For AUDIO:** each share is a folder on AUDIO's front page. A new one appears the next time you open AUDIO (or within a minute while it's open).
- **For VISUAL:** put videos under `/media/Video/`: `- "/PATH/TO/My Show:/media/Video/My Show:ro"`, one line per channel folder. Or share one parent folder that holds all your video folders, once, as `- "/PATH/TO/VIDEOS:/media/Video:ro"` in place of the channel lines: new folders there then show up in **+ ADD CHANNEL** with no relay change (the relay can then read everything in that folder, read-only, inside Tailscale). AUDIO leaves the `Video` share to VISUAL.
- **Check a share** in Safari: `https://timothyos-nas.YOUR-TAILNET.ts.net/Video/?k=YOUR-TOKEN` lists that folder.

**On the iPad:** install Tailscale and sign in to the same account (VPN On Demand: Always). Then **SYSTEMS → NAS RELAY**: paste the relay address (`https://timothyos-nas.YOUR-TAILNET.ts.net`) and the token, **SAVE AND TEST**.

#### Public access TV from the Internet Archive (optional)

`tools/ia_fetch.py` fills a NAS folder with old public access TV from archive.org, arranged for a NETWORK channel: one folder per show (the series name from the title, "Episode 3" and years dropped), files named `Title [identifier].mp4`, the iPad-friendly H.264 copy of each video. It lists what it would fetch unless given `--go`; it skips what it already has, resumes cut-off downloads, checks each file against the Archive's MD5, gives up at once on a file the Archive refuses (not found, forbidden), pauses between files, and logs every file's source page and license (blank if the item gives none) to `_ia_log.csv`. For personal viewing.

**On the NAS** (a throwaway Python container, nothing installed on the NAS itself):

1. Make the folder beside your other video folders, for example `Public Access`, and note its path (UGOS File Manager → the folder → **Properties**).
2. **UGOS → Docker → Project → Create**, name `ia-fetch`, and paste, with `/PATH/TO/Public Access` replaced by that path:
   ```yaml
   services:
     ia-fetch:
       image: python:3.12-slim
       container_name: ia-fetch
       restart: "no"
       volumes:
         - "/PATH/TO/Public Access:/out"
       entrypoint: ["sh", "-c"]
       command:
         - |
           set -e
           pip install -q internetarchive
           python -c "import urllib.request as u; u.urlretrieve('https://raw.githubusercontent.com/tim3t/Timothyos/d0127c8218cf4086dc30393323235d95f2c2897a/tools/ia_fetch.py', '/tmp/ia_fetch.py')"
           python -u /tmp/ia_fetch.py --out /out --max-items 50 --exclude "talk radio" "conference"
   ```
3. Deploy, then read **Logs**: the list of what it would fetch, with sizes and licenses. Trim with more `--exclude` words, or aim it with `--query`, `--collection` or `--ids` (below).
4. When the list looks right, add `--go` (and a budget, `--max-gb 50`) to the last line and **Redeploy**. It downloads and stops; redeploy again any time to fetch more (what's there is skipped).
5. Share the folder with the relay (`- "/PATH/TO/Public Access:/media/Video/Public Access:ro"`, redeploy the `timothyos` project), then **HOLODECK → VISUAL → + ADD CHANNEL → Video → Public Access**, and tap **NETWORK**. You can add the channel while downloads are still going: **LOOK AGAIN** in the channel list picks up what's new.

**What runs on your NAS:** the compose fetches the script as it was at one fixed commit of this repository (the long code in the address), so a later change here never changes what your NAS runs until you change that code. The container sees only the folder mounted at `/out`, talks only to archive.org (and to PyPI to install the `internetarchive` library), never logs in, and holds no keys or tokens.

| Option | Default | What it does |
|---|---|---|
| `--query '…'` | public, cable or community access television | Search terms (Internet Archive syntax), e.g. `'"public access" AND subject:cooking'`. The TV News Archive and restricted items are always left out |
| `--years FROM-TO` or `--years any` | `1980-2009` | Date range |
| `--collection NAME` | any | Only one collection |
| `--ids ITEM ITEM` | | Exactly these items (the part after `/details/` in an item's address) instead of a search |
| `--exclude WORD "A PHRASE"` | none | Leave out items that mention these |
| `--sort '…'` | `downloads desc` | Search order: most downloaded first |
| `--group series\|creator\|collection\|none` | `series` | How show folders are named |
| `--max-items N` | `200` | Items looked at per run |
| `--max-gb N` | `50` | Stop after this much per run |
| `--max-file-gb N` | `4` | Skip single files bigger than this |
| `--max-per-item N` | `25` | Skip items holding more videos than this (conference dumps, whole channels) |
| `--pause SECONDS` | `2` | Wait between files |
| `--strict` | off | Only items that state a license (usually public domain or Creative Commons) |
| `--no-verify` | off | Skip the MD5 check |
| `--go` | off | Download; without it, only list |

The broad search is mixed: talk shows, conference recordings and adult cable-access programmes turn up next to the gems, which is why it lists first. Quality is what was uploaded: many 80s and 90s tapes only have the Archive's small 320×240 copy.

### AI voice for the Morning Briefing

READ IT TO ME in **Matilda**, an ElevenLabs voice (model eleven_v4). Without it, the iPad's Moira reads (iPadOS keeps downloaded Premium voices from web apps).

1. **ElevenLabs account** at elevenlabs.io, on the **Starter** plan (about $6 a month, 40,000 credits; a briefing or a guided sit uses about 500 to 1,500, so daily use fits). Leave usage-based billing off, so the plan's characters are a hard limit.
2. **A key:** profile → **API keys** → **Create API key**, named TimothyOS. Give it **Text to Speech** access, and **User: read** and **Voices: read** if offered (so the bridge can show the plan's characters and look up a voice's name); nothing else. Script Property `ELEVENLABS_API_KEY`. Never paste it anywhere else.
3. Run **setup**: `AI voice: OK (ElevenLabs, Matilda, eleven_v4). … characters used this period` (it speaks one short test line).
4. **SYSTEMS → REFRESH NOW.** **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** shows **AI voice: Matilda (ElevenLabs)** with **TEST AI VOICE**.

The OBSERVATION LOUNGE's **SPOKEN GUIDE** is read by **Brian** with the same key, or by the voice you choose (below); the Lounge names whichever it is.

**Another voice:** copy a voice's ID from ElevenLabs (its Voice Library, the voice's menu) into Script Property `ELEVEN_VOICE_BRIEF` (the briefing) or `ELEVEN_VOICE_GUIDE` (the Lounge guide), run **setup** (it looks up the name), then **SYSTEMS → REFRESH NOW**. Delete the property to go back to Matilda or Brian.

Each briefing's audio is made the first time you tap READ IT TO ME on that iPad (never when the briefing compiles, so an iPad where you only read the briefing costs nothing for the voice). ElevenLabs usually takes well under a minute for a whole briefing: meanwhile the button says **PREPARING VOICE…** and the reading starts when the audio lands. It is kept on that iPad, so later readings start at once and cost nothing. A briefing is about 1,000 characters of the plan. The bridge allows 30 voice requests a day.

Times are spoken in ship's style (08:00 is "oh eight hundred", 21:05 "twenty-one oh five") and °F, ¢, %, lb in words; the printed text keeps its figures.

### Home Assistant

Reached through the NAS relay's `/ha` path, so it stays inside Tailscale and needs the relay token as well as its own.

1. **A Home Assistant user for TimothyOS** (whoever administers Home Assistant): **Settings → People → Add person**, allow login. Note Home Assistant's local address (like `http://192.168.x.x:8123`). **Administrator or not:** switching devices works either way. **SCENES** on ENGINEERING (2.64) need an administrator, because Home Assistant lets only admins create automations; without one, everything else works and **SYSTEMS → HOME ASSISTANT** shows **SCENES NEEDS ADMIN**.
2. **A token:** log in as that user → profile (bottom left) → **Security → Long-lived access tokens → Create token**. Copy it; it's shown only once.
3. **The relay:** make sure the compose has the `HA_URL` line with Home Assistant's address and `DELETE` in the `Access-Control-Allow-Methods` line (as above), then redeploy. Without `DELETE`, everything works except deleting a scene, and SYSTEMS shows **SCENES RELAY BLOCKS DELETE**.
4. **On the iPad:** **SYSTEMS → HOME ASSISTANT → USE THE NAS RELAY**, paste the token, **SAVE AND TEST**.

---

# Part 2 · Stations

**ALL STATIONS** (the block under the sidebar buttons) opens every station, grouped as below; **EDIT PINS** picks the seven in the sidebar. **BRIDGE** always keeps the corner. **COMPUTER** finds any station, or something to do inside one, by name (see ALWAYS AVAILABLE). On the iPad, a small **turbolift** rides a shaft down the right edge of ALL STATIONS as you scroll, naming each deck it passes; its doors open at the bottom deck, and it answers a tap. Drag it to scroll.

## TIME

### BRIDGE (the overview)

The app opens here (or on Today; **SYSTEMS → BRIDGE → Opens on**). Since 2.110 the Bridge keeps **three watches**: the top of the screen changes with the time of day, and three blocks above the date, **MORNING · DAY · EVENING**, light the watch you're in (apricot, blue, lavender; before 06:00 none is lit and **NIGHT WATCH** is spelt out). Each part is an LCARS frame (a coloured bar that bends down its left side), and on an iPad in landscape a day fits one screen; what needs you can push it a little further on a heavy day. In portrait and on a phone the columns stack.

| Watch | When | Shows |
|---|---|---|
| **MORNING** | From 06:00 until the steps of **SET THE DAY** are done, or 10:30 | **SET THE DAY**: today's bearing, then numbered steps: read the briefing (**DONE READING**), set today's intent, pick today's orders (**PLAN DAY**), and **CLEAR THE CLASH** when your events overlap others. A step ticks itself when it's done; when all are, the day watch takes over. Beside it, **SHIP'S STATUS** |
| **DAY** | Until 17:00 (and before 06:00, named NIGHT WATCH) | A bar under the header with your **BEARING** (tap for the next) and **INTENT**, both in full, then the ribbon, then **ORDERS OF THE DAY** (your picks, tap to check off, or **PLAN TODAY**; the first two tasks due or overdue that you didn't pick, the rest in Plan Day) beside **SHIP'S STATUS** |
| **EVENING** | From 17:00 | The bar (the intent reads **YOU SET OUT TO**), then **STAND DOWN**: the orders still open, each with **DONE** and **MOVE TO TOMORROW** (it becomes one of tomorrow's picks in Notion); the dinner question; today's habits; **OPEN LOG**. Beside it, **TOMORROW**: the first event, near frost, the weather, a key date within 14 days, and **PICK TOMORROW'S ORDERS** |

| Part | Shows |
|---|---|
| **Condition pill** (beside the date) | **GREEN**, **YELLOW** or **RED**. YELLOW or RED carry a count, and what needs you is listed in a strip under the header; tap an item to fix it (rules in **Condition rules**). On GREEN, a tap on the pill shows the nominal line (priorities picked, nothing overdue, last sync). "No priorities picked" isn't in the strip: ORDERS, SET THE DAY or STAND DOWN already say it |
| **Clashes** | One line for each event of yours that overlaps another calendar's, in YELLOW: "Dentist (Personal) overlaps Standup (Work)". **ACKNOWLEDGE** takes it off the strip for the rest of the day on this iPad; the ribbon still outlines it, dashed |
| **The ribbon** | Free time until your next event (or time left in the current one), and one **NEXT** line: the next event, how many follow and the next free stretch. Below it, today from 07:00 to 21:00, each block named when the name fits (on up to two lines; tap a block for its event). Add events with **CAPTURE** in the header |
| **SHIP'S STATUS** | Only what has a call to make, one row each: a label on the left, the fact, a grey line under it, a chip on the right that says the state in words (green all right, amber take care, red act now, grey for a count) and **›** when a tap opens something. **HABITS** (what's still open today and how many are done; tap for the habit chips, tap again to fold them), **TONIGHT** (the dinner; opens MEALS), **WEATHER** (opens a sheet over the screen: wind, rain, sunrise, sunset, the hives, recovery, frost and **THE SEASON SO FAR**; **CLOSE**, Escape or a tap outside closes it), **FROST** when it's near (33 to 36°F; at 32°F and under it's in the Condition), **HIVES** when a check is due, **RECOVERY** when SICKBAY flags it, **INBOX** while notes wait, and a **KEY DATE** within 14 days that the Condition doesn't already name. Five rows at most: the rest wait behind **+N MORE** in the frame's title bar, and a row with an amber or red chip is never the one held back. In the evening, habits and dinner move to STAND DOWN and the weather to TOMORROW |
| **The bank** | A strip across the screen under the columns: quiet buttons, outlined, that fill with colour when they have something: **BRIEFING** (after the morning; **COMPILE NOW** if it couldn't be written), **SCIENCE** (today's headline), **TAROT** (lit until this week's card is drawn) and **ON THIS DAY** (how many past years have something) |
| **The header** | On the Bridge, **PLAN DAY** leaves the header (ORDERS, SET THE DAY and TOMORROW each offer it), and **CAPTURE** is the one filled button beside **COMPUTER** and **ASK** |

HORIZON and BALANCE left the Bridge in 2.63, and the rest of BALANCE (its targets and its task counts) in 2.88. The weather sheet always starts closed.

**ON THIS DAY** (bridge 1.48)
- **Where:** the **ON THIS DAY** button in the Bridge's bank, lit with the number of the last five years that have something on today's date. It opens the nearest year, with tabs to the others. When the date itself is empty, a year says **THAT WEEK** and shows the three days either side.
- **What:** your calendars except Work, tasks finished, dinners eaten, hive checks, books finished, tarot cards (never your question), the weekly review's "went well", and habits, grouped by source, with that day's weather (high, low, rain, **FROST** at 32°F or under) when a Location is set. **COMPUTER → On this day** opens it too.
- **OPEN THIS DAY IN LOG** (in every year's sheet, whether or not you wrote that day): LOG asks for your PIN, says THEN OPENS with the date, and opens that day.
- **Privacy:** read once a day and kept on the iPad; nothing from the Log is read for it, and nothing goes to ASK or the briefing. A day with nothing in any year leaves the button dark.
- **IN THE FAMILY:** once a family tree is loaded in TEN FORWARD → LINEAGE and you have tapped THIS IS ME, the sheet opens with the direct ancestors born, married or died on today's date, and they light the button too (see **TEN FORWARD**).

**Morning Briefing** (needs ASK set up)
- **When:** the first time Bridge is in front after 06:00, it writes this morning's briefing: about 5 to 10 seconds, once a day. If Bridge stood by overnight, that happens at 06:00, so it's waiting when you arrive, and Standby shows **BRIEFING READY · TAP TO READ** (the tap wakes the screen onto it).
- **What:** short (about 80 words): the condition and why, today (meetings, the first and last, the longest open stretch, whether priorities are picked), outside (weather, hive check, frost), the week ahead, then one **RECOMMENDED** first action. Finances only with their **SHARE WITH ASK** switch on. Never the Captain's Log, habits, tarot or the apiary.
- **How it looks:** it prints itself once like a teleprinter, in Courier New (tap the text to finish it at once). The header says when it was compiled, the model (Sonnet) and the cost (about 1 to 2¢).
- **READ IT TO ME** reads it in **Matilda**, the AI voice (see Optional pieces), with each paragraph lighting up as it goes; tap again to stop. It never plays on its own. The first tap on a new briefing asks ElevenLabs for the audio: it says **PREPARING VOICE…** (up to about two minutes) and starts when it lands; after that it starts at once. Without the AI voice, or when ElevenLabs can't, the iPad's **Moira** reads it (iPadOS keeps downloaded Premium voices from web apps; **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** shows both voices, with a test for each).
- **Folding:** in the morning it prints beside **SET THE DAY**; **DONE READING** (or **−**) folds it into that step's line, a short headline without the condition. It also folds itself at 10:30 unless you opened it after that. Tap the headline to read it again; after the morning, the **BRIEFING** button in the bank opens it. Before 06:00 the button opens yesterday's.
- **REFRESH** writes a new one, for example after PLAN DAY. If it couldn't be written (no connection, Claude busy, the monthly reminder), it says why and offers **COMPILE NOW**.
- **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** turns it off and on. It counts toward ASK's monthly total, listed as BRIEFING.

**Settings** (in **SYSTEMS → BRIDGE**, kept on this iPad): **Location** for weather (**USE THIS IPAD'S LOCATION**, or latitude and longitude; rounded to about 1 km) · **Bearings**, your guiding words, one per line; the Bridge shows one each day, tap it for the next · **Opens on**: Bridge or Today.

### TODAY, WEEK, MONTH

Your calendars in day, week and month views. The arrows beside the title move through time; **TODAY** jumps back. On WEEK, all-day events sit in a strip above the hours; one that lasts several days is a single bar across those days (squared off where it carries on into the next or last week), and a bar opens the event. Tap a day in Week or Month to open it, an event for its details, an empty spot on Today or Week to capture there. The calendar chips on Today hide or show a calendar on every view. Finished events are dimmed with a ✓. **PLAN DAY** picks up to three priorities from the Master Task List (or adds a new task); tap a priority on Today to mark it ✅ Done in Notion, again to reopen. To plan tomorrow, go to tomorrow on Today and tap **PLAN** in Priorities.

### INBOX

Notes you captured to sort later (CAPTURE → **NOTE**), saved in **📥 Inbox** in Notion. Open it from **ALL STATIONS**, **COMPUTER**, or the Bridge's **INBOX** row in SHIP'S STATUS (shown only while notes wait; Condition never counts them).

- **WAITING:** oldest first. Each note has **TASK · KEY DATE · EVENT · QUEUE · KEEP**. The first four open the usual form filled in from the note (a task takes a Life Area, priority and due date; QUEUE adds to the bottom of the Replicator Queue). **SAVE** makes it, then marks the note Sorted with what it became; it leaves the list and Notion keeps it as the record. **KEEP** moves it to KEPT as it is.
- **SUGGEST SORTING:** Sonnet reads the waiting notes with your Life Areas, priorities, key date types and calendars, and puts a suggestion on each (about 1¢, counted in ASK's monthly total as INBOX SORTING). Nothing is saved until **CONFIRM**; **CHANGE** opens the form filled in; **SKIP** drops it. Names Notion doesn't have are left blank for you to pick.
- **KEPT:** notes kept as they are. **SORT IT NOW** brings one back to WAITING with the form open. COMPUTER finds kept and waiting notes by any word.
- **✕** asks twice (**DELETE IT**), then moves the note to Notion's trash.
- Offline, a new note waits on this iPad marked **QUEUED**; sorting marks wait too and reach Notion when the bridge answers.

### LOOM

Your calendars and key dates on an infinity loop. The focused day sits at the crossing, largest, with its events named beside it.

- **Swipe left** to move forward in time: your finger pulls the coming days down the top of the right loop into the crossing. **Swipe right** to go back; the days just past carry on round the lower-left loop. A swipe coasts and settles on a day.
- The **arrows** step one day; **TODAY** glides home. With a keyboard: arrow keys, Page Up/Down (a week), T (today).
- **Beads** are events in their calendar's color, read top to bottom in time order (the day's last sits on the loop); **diamonds** are key dates. Tap one of the focused day's beads (or a row in the list on the right) for details. Tap any other day to glide to it.
- On the right: the focused day's events and key dates, and the next four key dates with a countdown. Hidden calendars and ignored titles stay out, as on every screen.

### DATES

Key dates for the next 12 months, filtered by area (and **HOLIDAYS**). **+ ADD** or **CAPTURE → KEY DATE** adds one: **UNTIL** for a window, **YEARLY** for birthdays and seasons. Tap one for details, **OPEN IN NOTION** to change or delete it. A holiday you don't care about: tap it, **HIDE THIS HOLIDAY** (it joins IGNORED EVENTS, where you can bring it back).

## REFLECT

### REVIEW

**REVIEW** opens on a log of your reviews; tap a week to open it, **◀ ALL REVIEWS** comes back. **Due** from Sunday 14:00 to Tuesday night; the Bridge shows **Weekly review due** until you save it, and goes straight to that week.

- **A week, top to bottom:** Time (hours per calendar, change from the week before, busiest day, open hours) · Output (tasks finished per Life Area) · Priorities kept · Habits · Tarot · Intent log · Next week (heavy days, key dates, tasks due) · Reflection, four questions: What went well? · What drained me? · What's my next focus? · Where did I hold my bearing? (a line for each of your bearings, saved to Notion as one paragraph with each line starting "Bearing:"; text written before the lines shows above them as **EARLIER NOTES**; one box when no bearings are set)
- **Writing is kept on the iPad as you type.** **SAVE TO NOTION** writes it; saving again updates the same page. **◀ ▶** browse earlier weeks.
- **WRITE SUMMARY** asks Claude (Sonnet) for a short summary of the week from its numbers and your reflection, into **CLAUDE SUMMARY**. With SHARE LOG WITH ASK on, it asks for your authorization code and includes that week's Log entries; **WITHOUT THE LOG** writes it from the rest.
- **The log page:** up next (the week that's due, this week); trends over the last 12 weeks (reviews saved, week streak, priorities kept on average, Work and Personal hours, hours per week; **+** for priorities kept, tasks finished and where the work went by Life Area; tap a bar or point for its values; numbers come from saved reviews, so unsaved weeks are gaps); **PATTERNS**, where Claude (Sonnet) reads your saved reflections and names what keeps coming up (about 8¢, only when you tap it; the answer stays on this iPad until you ask again); and all reviews by month, each week's numbers and next focus, with SAVED, DUE, IN PROGRESS or NOT SAVED. A missed week can still be written.

### LOG (Captain's Log)

A plain journal: a calendar of days and a blank page. Each day is one page in **📓 Captain's Log** in Notion, with the entry as its body, so it reads naturally there too. No reminders, no streaks, no counts.

- **Opening LOG always asks for your authorization code:** tap your code word, then the four digits (or type its first letter and the digits on a keyboard). Your word shows only as a filled slot. The Google bridge checks it; five wrong tries lock the log for 15 minutes, and each lockout straight after another lasts twice as long (up to a day). The panel says until when.
- **It locks** when you leave LOG, tap **LOCK**, the app goes to the background, standby starts, or after 10 minutes without a touch.
- **Jump to a month:** tap the month name above the calendar, pick a year, then a month.
- **Saving:** 5 seconds after you stop typing, on **SAVE**, and when it locks. Beside the day's name, **SAVING** shows from your first keystroke until Notion has it, then **SAVED**; nothing moves on the page. Until Notion has it, your writing is kept on this iPad; once saved it's removed from the iPad.
- **Editing** an earlier day changes only the paragraphs you changed. A page that also holds something LOG can't show (a photo, a table) opens read-only; edit it in Notion.
- **Lists:** type **- ** at the start of a line for a bullet; Return carries it on, Return on an empty bullet ends the list. **• LIST** turns lines into bullets and back. They're real list items in Notion. REVIEW's questions work the same way.
- **+ BEARINGS** adds your bearings as a closing block to fill in. Today's intent from the Bridge shows above today's page.
- **SEARCH THE LOG** (under the calendar): type a word or phrase, tap **FIND**: every entry that uses it, newest first, with the words around it. **EXACT WORD** (on to start) matches the whole word only; capitals never matter. Tap a result to read it; **NEWER** and **OLDER** step through the rest, **RESULTS** goes back. An entry edited directly in Notion keeps its old searchable wording until you next save that day in LOG.
- **The ASK button never sees the log.** It isn't in the snapshot and ASK has no way to read it.

**Ask Claude about the log** (off until **SYSTEMS → CAPTAIN'S LOG → SHARE LOG WITH ASK**), in the open LOG:

1. **Narrow first.** **ASK CLAUDE** for the month on the calendar (or **WITH THE MONTH BEFORE**), or run a search and tap **ASK ABOUT THESE**.
2. **Ask.** **KEY MOMENTS**, **THEMES**, **LIFTED · DRAINED**, **ONE PHRASE**, **WHAT CHANGED**, or your own question. **THINK HARDER** uses Opus.
3. **PREVIEW** shows how many entries, which dates, about how many tokens and the cost. Nothing is sent until **SEND**. Above about 25K tokens it says so.
4. **Read.** Dates in the answer open that entry (**ASK THE LOG** brings you back). **FOLLOW UP** asks more about the same entries, usually for under 1¢.
5. **SAVE TO NOTION** keeps an answer as an undated "Claude insight" page in the Captain's Log database; **SHOW SAVED** lists them.
6. **SAVE FOR SESSION** holds an answer for a counseling session instead: it waits in Notion until you drop it into a session (SESSIONS, below).

**SESSIONS** (the second tab, once LOG is open): your counseling session notes, solo and couples. Saved to **🛋️ Session Notes** in Notion, one page per session.

- **The list:** SOLO COUNSELING and COUPLES COUNSELING, then year, then quarter, then sessions, newest first; the current year and quarter open. Tap a heading to fold or open it. Each row shows the date, up to three topics, what landed, and how you arrived → left (1 LOW to 5 BRIGHT).
- **+ SOLO SESSION / + COUPLES SESSION** walks five steps: **SESSION** (date, in person, video or phone, how you're arriving, what's on your mind), **TOPICS** (tap any that came up; each gets a short box; **ADD** for one of your own), **INSIGHT** (what landed, a phrase to keep), **PRACTICE** (how last time's practice went: DONE, PARTLY or NOT YET; what to practise until next time), **WRAP UP** (how you're leaving, how it felt, what to bring up next time, the next session's date). Last time's BRING UP NEXT TIME shows at the start. Only the type and date are needed; tap a chip again to clear it. **SAVE SESSION** writes it to Notion.
- **The next session's date** (WRAP UP): with **ADD TO KEY DATES** lit, saving puts it in **🗓️ Key Dates** as "Solo counseling" or "Couples counseling": one day, never repeating, with nothing from your notes. It then shows on the Bridge, TODAY, WEEK and MONTH like any key date, so it is visible outside LOG's lock, and ASK and the briefing can read it. Tap the chip to keep the date in the session only. A session saved earlier has **ADD TO KEY DATES** beside its NEXT SESSION while that day is still ahead. It never adds the same date twice. If you move a date, remove the old one in Notion (Bridge can add key dates but not change them); the form links to it.
- **ASK THE LOG** (in a new session's first step, with **SHARE LOG WITH ASK** on): asks Claude about your journal since your last session of that type (the last 30 days if there's none; two months at most). The question is filled in for solo or couples; change it as you like. **PREVIEW** shows the entries and the cost, **SEND** asks (**THINK HARDER** uses Opus). Dates in the answer open those journal days. **DROP IN** puts the answer under **BROUGHT FROM THE LOG**, saved with the session; **ASK AGAIN** starts over. Only journal entries go to Claude, never session notes, and the answer is forgotten when LOG locks unless you drop it in.
- **FROM THE LOG** (in a session's first step): answers you held with **SAVE FOR SESSION** in ASK THE LOG. **DROP IN** puts a copy into the session under **BROUGHT FROM THE LOG**, to edit or trim (**TAKE OUT** returns it to the list); **NOT NOW** sets one aside for this session (**SHOW AGAIN** brings it back); **REMOVE** (two taps) sends it to Notion's trash. Once the session is saved, a dropped-in answer becomes an ordinary saved insight. In the saved session its dates open those journal days. Up to 5 a session.
- **Not saved yet:** what you've written stays on this iPad (never in a backup) until Notion has it, through a lock or a closed app; the list shows it with **RESUME** or **DISCARD**.
- **A session:** everything recorded, **EARLIER / LATER**, **EDIT**, **OPEN IN NOTION** and **DELETE** (two taps; it goes to Notion's trash).
- **SUGGEST TOPICS** (off until **SYSTEMS → CAPTAIN'S LOG → SHARE SESSIONS WITH ASK**): beside each type. Choose **THE LAST 3, 6 or 12** sessions, **PREVIEW** (which sessions, tokens, cost), then **SEND**. Claude (Sonnet, or Opus with **THINK HARDER**) suggests three to five topics for your next session, each with why and the sessions it came from (tap a date to open it). **ADD TO NEXT TIME** writes one into your latest session's BRING UP NEXT TIME, so it's there when you start the next one; **UNDO** takes it out. About 1¢; counted in ASK's monthly total as SESSIONS. Only that type's chosen sessions are sent, never the journal; answers aren't kept and go when LOG locks.
- **Kept apart:** the ASK button, the Morning Briefing, the Ship's Year, ASTROMETRICS, REVIEW and COMPUTER's search never see session notes. **COMPUTER** ("session", "counseling") only opens the tab, after your code.

Limits, checked by the Google bridge: 62 entries, about 60K tokens and two months per question, so a whole year never goes at once (ask month by month instead). Each request needs your authorization code. Claude gets only the chosen entries, has no tools and can't change anything. Answers aren't kept on the iPad and are forgotten when the log locks. Spending counts toward ASK's monthly reminder and shows as LOG in Systems (never the text).

### HABITS

- **HABITS** (or the strip on the Bridge): tap **MEDITATED**, **EXERCISE**, the **water bottles** (1 L each; tap a full bottle again for half, or **+ ½ BOTTLE** / **− ½**) and **DID NOT SWIPE** / **SWIPED**. Tap again to undo.
- It saves to Notion a moment after your last tap. Without a connection it waits on the iPad and goes when you're back.
- **Water goal:** the chips under the tiles (2 to 4 L). Streaks and the grid count a day as won at the goal or more. A new goal counts from the day you choose it; earlier days keep the goal they had, so raising it never turns past days into misses. The note under the chips lists recent changes; the history is kept on this iPad.
- Earlier days: the arrows beside the title, or tap a square in **LAST 12 WEEKS**. **REVIEW** shows the week's habits day by day; **ALL REVIEWS** week by week.

### OBSERVATION LOUNGE

A quiet room for meditating: a window onto space with a breathing ring, and your sessions kept in **🧘 Meditation** in Notion. **ALL STATIONS → OBSERVATION LOUNGE** (pin it as **LOUNGE**), or **COMPUTER** and type "meditate" (or "meditate 10" for a 10-minute session straight away).

**Setup (once):** update the Google bridge (**Updating the Google bridge**), then in Notion open **🧘 Meditation** (in your hub) → **•••** → **Connections** → **TimothyOS bridge**, and run **setup**: the log should say `Notion meditation: OK (0 sessions)`. Until then the station works and sessions wait on the iPad.

- **Choose** how long (5 to 30 minutes, or **OPEN**, which counts up until you end it), the **breathing** (**QUIET SIT**; **BOX** 4 in, 4 hold, 4 out, 4 hold; **4·7·8**; **EVEN** 5½ in, 5½ out), the **sound** (**ENGINE HUM**, a deep starship engine and air vent, with a quiet diagnostic machine (fax, modem and scanner) running underneath and a soft low beep now and then; **SOFT RAIN**; **BOWLS**; or **SILENCE**; all work offline) and the **bells** (a low, soft tone at the start and end, every 5 minutes as well, or none). Your choices are kept, and shared with your other iPad through **PROFILE SYNC**.
- **BEGIN:** the ring grows as you breathe in and shrinks as you breathe out; the words say what to do for the first minute, then leave you to it. **FULL SCREEN** fills the iPad with the window. The screen stays awake and Standby waits until the session is over. **END** stops early: the minutes you sat still count. Leaving the station ends the session the same way.
- **Afterwards:** how calm you feel (1 to 5, or **SKIP**) and a line about it if you like. The session is saved to Notion as soon as it ends; the calm and line join it. A session under a minute isn't kept.
- **5 minutes or more** ticks **MEDITATED** in **HABITS** for that day (the rest of the day's habits are left as they are).
- **SESSIONS:** your streak, minutes this week, sessions this month, average calm after (30 days), the last four weeks day by day (deeper blue, longer) and the latest sessions. **✕** then **REMOVE** takes one out (to Notion's trash, where it can be restored).
- **SPOKEN GUIDE** (VOICE, under HOW LONG; set lengths only): the guide voice (Brian, or the one you chose in `ELEVEN_VOICE_GUIDE`; the hint names it after the first guide) reads a guide written for this sit, in the voice set out in `docs/GUIDE.md` (your marks of 5 Dec), shaped by the hour (a morning guide greets the day; an evening one puts the day away), with one image world, mantra form and opening dealt fresh each time and never what your last guides used. It may draw on today's weather (only as something felt), how full your day is, your latest weekly review and your recent sits (never the Captain's Log). The sit starts at once with your sound; his first words come after about 45 seconds, with long silences between, and the closing brings you back to the room in new words each time. The corner of the window says **GUIDE ARRIVING**, then **GUIDED**, or **SOUND ONLY TODAY** if it couldn't be made (a note says why). The mantra and lines are kept with the session in Notion. Needs the AI voice (**AI voice for the Morning Briefing**) and Ask Claude set up; about 2 to 4 cents of Claude and 500 to 3,000 characters of the voice plan a sit, by length.
- **OBSERVE** (beside BEGIN): just the window and the sound, for as long as you like. Nothing on the glass: no timer, ring or words. Tap the window for **FULL SCREEN** and **STOP OBSERVING** (they fade again after 5 seconds). The screen stays awake; leaving the station stops it. It isn't a session: nothing is saved or ticked.
- **The window:** the ship is always under way, with stars streaming from dead ahead. While you sit or observe, wonders pass by: a planet (its land and kind new each time: living, desert, ice or volcanic), a ringed giant, a nebula, a black hole or a spiral galaxy. Each begins as a point of light near the middle, grows, sweeps past and falls behind, about 4 minutes in all, with its name in the corner at the start. The first comes after a minute, then 3 to 5 minutes of stars between them. In a sit they pass wide of the ring; in **OBSERVE** they pass close. Between sits there are only stars, and **WINDOW → STARS ONLY** keeps it that way. After 10 minutes the window draws 30 pictures a second instead of 60, to keep the iPad cool. With the iPad's **Reduce Motion** on, the stars hold still and each wonder fades in and out where it is. On a browser without WebGL 2 the older, simpler window shows.
- Sound needs the iPad's volume up; if it's silent, check the ringer switch's setting (newer iPadOS plays it anyway).

### TEN FORWARD

Your people: numbers, addresses, birthdays and anniversaries, gift ideas, what they eat, and who you mean to keep in touch with. **ALL STATIONS → TEN FORWARD** (REFLECT; pin it as **TEN FWD**), or **COMPUTER** and type "ten forward". Everyone is kept in **🍸 Ten Forward** in Notion, one page a person, added by hand with intention (nothing is imported from Contacts).

**Setup (once):** update the Google bridge (**Updating the Google bridge**), then in Notion open **🍸 Ten Forward** (in your hub) → **•••** → **Connections** → **TimothyOS bridge**, and run **setup**: the log should say `Notion ten forward: OK (0 people)`. Until then the station works and changes wait on the iPad.

- **CREW:** everyone aboard by name, with a search box and the circles (**FAMILY**, **FRIENDS**, **FARM**, **SERVICE**). A mark beside a name says a birthday is near or they are due a call. Tap someone for their card: **HAILING FREQUENCIES** (**CALL**, **TEXT** or **MAIL** beside each number and email), **COORDINATES** (**MAPS** opens an address), **DATES** (from Key Dates, with the age they turn), **GIFT LOCKER** (ideas, and **GIVEN** moves one to the gifts you've given; these are gifts for them, kept apart from the Replicator Queue), **AT THE TABLE** (what they eat and don't) and **KEEP IN TOUCH**.
- **+ NEW CREW** and **EDIT:** name, circle, relation, household, phones, emails and addresses (one per line, "Mobile: 555 0100"), the rhythm (every week to yearly, or none), gift ideas, gifts given, food and notes. **DATES** links their birthday or anniversary from Key Dates: the dates stay in Key Dates, so DATES, the markers and the Morning Briefing all keep working. **REMOVE** (tap twice) sends a person to Notion's trash.
- **LOG CONTACT:** how (**CALL**, **TEXT**, **VISIT**, **EMAIL**, **LETTER**, **VIDEO**), the day and a line if you like. It resets their KEEP IN TOUCH bar and adds a line to the top of the Contact Log in Notion.
- **OCCASIONS:** the next 60 days of birthdays and anniversaries from Key Dates, with the age or the year, and whether a gift idea is waiting. One not linked to anyone yet offers **+ NEW CREW** with that date already linked. **KEEP IN TOUCH** shows everyone with a rhythm, fuller as they come due.
- **The Morning Briefing** mentions anyone due a call and the birthdays and anniversaries in the next few days.

**Lineage (the family tree):** **TEN FORWARD → LINEAGE** reads the GEDCOM file Ancestry exports. The tree stays on this iPad only: never in Notion, never sent to the bridge or to Claude, and not in backups (load it again after a restore).

- **Getting the file from Ancestry:** open the tree → **Tree Settings** → **Export tree**, wait while it is made, then **Download your GEDCOM file**. Save it in the **GED Files** folder on the NAS, or keep it in the iPad's Files.
- **The NAS share (once):** add one line under the relay's `volumes`, `- "/PATH/TO/GED Files:/media/GED Files:ro"`, and redeploy the `timothyos` project. **IMPORT** then shows the newest `.ged` in that folder with **LOAD THIS EXPORT**; **LOOK AGAIN** checks for a new one. AUDIO lists the share too: **HIDE FOLDER** there keeps it out of AUDIO.
- **From Files instead:** **IMPORT → CHOOSE A FILE** (away from home, or before the NAS has it).
- **THIS IS ME:** after the first load, TREE lists everyone A to Z: tap your name (or type it in **FIND IN TREE**), then tap **THIS IS ME** on your card. The chart, every relationship ("great-grandmother · maternal", "1st cousin") and ON THIS DAY start from you. PROFILE SYNC carries it to the other iPad.
- **The views:** **TREE** (a fan chart: you at the centre, each ring one generation further back, father's side on the left and mother's on the right; **GENERATIONS 4, 6 or 8**; **COLOUR BY PLACE** (country of birth), **SIDE** or **FOUND**; dashed wedges are ancestors not found yet; tap a wedge for the card, tap it again to put them at the centre, **BACK TO YOU** to return; **FOUND, GENERATION BY GENERATION** counts each ring), **DESCENDANTS** (everyone descended from the person at the centre), **PLACES** (where your direct ancestors were born, married, lived and died, most first; tap a place for its people, **MAPS** opens it), **RESEARCH** (dead ends, a missing parent, no birth date or place, no death, no source), **IMPORT** and **FIND IN TREE** (name, place or year).
- **FOLLOW THIS LINE** (on any card): the line from you up to that person and on up their own line, each life a bar across the years with history behind, plus notes (generations alive at once when you were born, where the line moved between countries, where it stops). **BACK TO THE TREE** returns.
- **A fresh export:** when a newer `.ged` is on the NAS, LINEAGE says so. **LOAD THIS EXPORT** shows **WHAT CHANGED** (people added, changed and gone, crew links kept) before anything is replaced: **KEEP THE NEW TREE** or **KEEP THE OLD**. You, and the crew linked to the tree, are found again even if Ancestry numbered everyone afresh (by its id, then by name and birth year).
- **A crew card and the tree:** a card's **LINEAGE** part offers **LINK TO TREE** with likely matches (name, and birth year from their birthday); once linked it shows how they are related, with **SEE IN TREE**. In the tree, their card says **ON CREW** with **CREW CARD**. Links are kept on the iPad (PROFILE SYNC and backups), not in Notion.
- **ON THIS DAY** on the Bridge adds **IN THE FAMILY** at the head of its sheet, and lights the button: direct ancestors born, married or died on this date (never in the Morning Briefing). Tap one to open them in LINEAGE.

### TAROT

Records the cards you draw from your own deck: this week's card and any reading through the week, in any spread. Saved to **🔮 Tarot** in Notion, one page per reading, with the cards written out so they read well there too.

- **This week's card:** **RECORD THIS WEEK'S CARD** (or the Bridge's **TAROT** button, lit until it's drawn), tap the position, pick the card, mark it **REVERSED** if it came out that way. Weeks run Monday to Sunday. It shows on the Bridge and in that week's Review.
- **A reading:** **+ NEW READING**, pick a spread (one card up to the Celtic Cross, **FREE** for any number, or one of yours), an optional question, then tap each position and pick the card you drew. **DRAW HERE** shuffles on the iPad for days without your deck.
- **Your reading:** a note per position and **WHAT IT SAYS** for the whole; saved a moment after you stop typing, and when you leave the app.
- **A card's history:** tap any card for every reading it came up in, and **MY MEANING**, your own words for it, shown wherever it turns up.
- **MY SPREADS:** place positions on a grid, name them, mark one as crossing.
- **Patterns:** suits, reversals and repeat cards over 90 days; your weekly cards over 8 weeks.
- **From your books:** **BOOKS** under any card opens both books for that card, with a tab for each (for a reversed card Dean's reversed meaning comes first; **OPEN IN NOTION** goes to that page; your last choice of book stays chosen; **CLOSE BOOKS** folds it away). Inside it, **SUGGEST A MEANING HERE** asks Claude what the card could mean in that position, using only your two books, your MY MEANING, your question and your notes (about 1¢). For readings of two or more cards, **SUGGEST A READING FROM MY BOOKS** under WHAT IT SAYS does the same for the whole spread (about 1¢ plus half a cent a card). An answer waits in a dashed box marked **NOT SAVED** until **ADD TO MY NOTE** / **ADD TO WHAT IT SAYS** (it goes after what you've written and saves like typing) or **DISMISS**. A card's history (**EVERY TIME THIS CARD CAME UP**) has **FROM YOUR BOOKS** too, without suggestions. Suggestions count toward ASK's monthly total (TAROT SUGGESTION in Systems); nothing goes to Claude until you tap SUGGEST.
- Deleting a reading or spread puts it in Notion's trash, where it can be restored.

### ASTROMETRICS

The year at a glance, across every station. Not pinned by default: **ALL STATIONS → ASTROMETRICS**, or **COMPUTER** and type "year".

- **SENSOR SWEEP:** the headline numbers for the year so far: tasks done, hours planned, books finished, Log days, honey (or tarot readings), weekly reviews. Tap one to open its sector.
- **STAR CHART:** one row per station, one cell per week (Monday to Sunday). Brighter means busier, and each row is shaded against its own busiest week (marked ✦), so hours and books never compete. Hatching means no record yet that year (the station is new, or nothing was logged); dots are weeks still ahead; the gold line is today; ✦ above the rows are key dates. Tap a cell for that week's numbers, a row name for its sector.
- **SECTOR:** the row by month (CALENDAR stacks Work, Farm, Personal and Growth), tap a month for its numbers, and a few facts (the busiest week, the highest-rated book, the most drawn card, the honey…).
- **Where the numbers come from:** what Bridge already reads. Calendar hours are counted as REVIEW counts them (ignored titles and breaks left out). Tasks count on the day they were last edited after being marked Done (Notion keeps no finished date). UPKEEP counts from 2.40 on. Read every six hours; **RESCAN** reads it all again.
- **Captain's Log:** locked until you tap **UNLOCK LOG** and enter the PIN; then it shows how many days you wrote each week, never the words. Forgotten when the app is put away; never stored or sent to Claude.
- **◀ ▶** step a year at a time; **THIS YEAR** comes back.
- **SHIP'S YEAR:** at the first open after 06:00 on 31 December, Sonnet writes about 200 words on your year from the counts, printed like the Morning Briefing. **READ IT TO ME** reads it in the AI voice (or Moira). **COMPILE** gives a year-so-far version any day (a few cents, counted in ASK's monthly total as SHIP'S YEAR). It never sees the Log; tarot, the apiary and the Replicator Queue's spend go in only when SHARE WITH ASK is on for them. Kept on this iPad and in backups. Needs bridge 1.32 and Ask Claude.

### RESSIKAN

Play with sound, named after Picard's flute. Everything is made on this iPad (Web Audio): nothing to download, no keys, works offline. **ALL STATIONS → RESSIKAN**, or **COMPUTER** ("chords", "solo"). Tap **▶ SOUND ON**, **▶ PLAY** or any pad. Headphones bring out the bass; with newer iPadOS it plays even with the silent setting on.

- **SOUND** (over both cards): **ECHO** (timed to the beat), **SPACE**, **LO-FI**, **WOW** (tape wobble), **VINYL** crackle while the loop plays. **RECORD** captures what you hear; each take plays back here, and **SAVE TO FILES** puts it in the Files app (takes aren't kept after you leave).
- **CHORDS · THE LOOP:** **▶ PLAY** runs it: 4 or 8 bars, a chord every bar or every half bar. **TEMPO**, **SWING**, **KEY** and **MAJOR / MINOR**. To write a chord, tap a bar (it's outlined), then a pad; the next bar is picked for you, and **✕** clears one. Or play the loop, turn on **● CAPTURE** and tap pads in time: each lands in the bar you played it in. **START FROM**: LOFI, POP, MELANCHOLY, DREAMY, NEO SOUL, SPANISH; **✦ SURPRISE** writes a fresh one.
- **CHORDS · the pads:** the seven chords that belong to your key, each with its numeral (ii7) and name (Gm7); the coloured edge is its job: **HOME**, **AWAY** or **TENSION**. **COLOUR** changes the next chord you tap: PLAIN, 7, 9, SUS2, SUS4, ADD6. **BORROW** swaps the pads to the opposite mode for one darker or brighter chord (the "sad iv" in a major key). **NEXT?** marks the chords that usually follow the last one. Pads play the moment you touch them.
- **HOW THEY PLAY:** **KEYS, PAD, PLUCK, ORGAN**, played **HOLD** (the whole bar), **STAB** (off-beats), **STRUM** (rolled, down and up) or **ARP** (UP, DOWN, UP·DOWN, RANDOM, in 8ths or 16ths). **BASS FOLLOWS THE ROOT**. The notes of each chord move as little as they can from the last one, so changes sound smooth. Levels for CHORDS and BASS.
- **THE BEAT:** 16 steps, one bar, repeated: KICK, SNARE, CLAP, CLOSED HAT, OPEN HAT, SHAKER. Tap a step to turn it on, again for an accent, again to clear; tap a lane's name to mute it. **KIT**: DUSTY, 808, ACOUSTIC, MINIMAL. **PATTERN**: LOFI, BOOM BAP, HOUSE, HALF-TIME, CLEAR. **FILL ON THE LAST BAR**, **HUMANIZE** (a little looser), **BEAT** level.
- **MY LOOPS:** name it and **SAVE THIS LOOP** (chords, beat and how they play; up to 12, saving under an existing name replaces it). Tap one to open it; **✕** asks **REMOVE?** first. **SAVE AS MIDI** sends the loop to Files as a MIDI file for GarageBand: chords (held), bass and drums on their own tracks, at your tempo.
- **SOLO:** play a lead over the loop. Two octaves of pads in your key: **PENTATONIC** (nothing can sound wrong), **FULL SCALE** or **BLUES**. The notes of the chord playing now are lit, the root in gold, and **NOW / NEXT** names the chords: land on a lit note and it always fits. Hold for a long note; slide across to glide between notes. **FLUTE** (Ressikan's own), **LEAD**, **BELL**, **SOFT**; **OCTAVE**, **GLIDE**, **VIBRATO** and the **SOLO** level. **▶ PLAY** works here too.
- **Leaving RESSIKAN** turns its sound off. Your settings and loops are kept on this iPad (and in your backups and PROFILE SYNC); nothing goes to Notion or the bridge. The theremin and DRIFT were retired in 2.82; your key and room settings carried over.

## RESOURCES

### LEDGER

Your finances from YNAB at a glance. YNAB stays where you budget: the Google bridge only reads it and can never change it.

- **Accounts:** checking (working balance), age of money with its 12-month trend, savings, and loans with % paid off (from the loan's starting balance in YNAB).
- **Average spend:** per category for the last **3M / 6M / 12M** full months (months before your plan existed are skipped), with a white tick for this month so far. Tap a category for all three averages; **+** shows the smaller ones. Card payments, hidden and internal categories are left out.
- **Replicator Queue:** things to buy once **Discretionary** can cover them. Each item's bar and **FUNDS READY** / **$… TO GO** compare the whole Discretionary balance with that item alone, so every item the balance covers shows ready and you choose which to buy (buying one lowers the balance for the rest after YNAB records it). **ADD** with a rough cost and note: it lands where its price puts it (just above the first item that costs more; no price, the bottom). Reorder with ▲ ▼ and your order is kept; **PRICE ORDER** (shown when the queue is out of price order) sorts it lowest to highest. **BOUGHT** (with a yes/no check) moves an item to *Bought recently*, where **UNDO** puts it back. **REMOVE** (bridge 1.47, also with a yes/no check) takes off something you no longer want without counting it as bought: its page goes to Notion's trash, and **UNDO** in the message that follows brings it back. You can also edit items, links and costs in Notion.
- **Freshness:** opening LEDGER asks YNAB itself when the iPad's copy is over a minute old; **pull down** or **REFRESH** for the latest (**AS OF** shows when). Otherwise the bridge asks YNAB at most every 10 minutes and keeps past months for 6 hours, far below YNAB's limit of 200 requests an hour.

### LIBRARY

- **+ ADD BOOK:** type a title or author; pick **WANT**, **READING NOW** or **ALREADY READ**. Not listed? Add it by hand from the same sheet.
- **FINISHED** on a book you're reading files it under **READ** with today's date; tap it to rate it.
- Tap any book to change its shelf, its dates, the stars or notes (**DONE** saves), or **REMOVE** it (tap twice; it goes to Notion's trash).
- Searches go from the iPad straight to Open Library (openlibrary.org, free, no account); only the search words are sent.

### HOLODECK

HOLODECK opens on **the arch**, as on the ship: **ENTER PROGRAM** with two programs. **PROGRAM 01 VISUAL** is a TV with channels always on air (what's on each shows on the arch); **PROGRAM 02 AUDIO** is your NAS folders and the audio player (what's playing or where to continue shows on the arch). Tap one to go in; **◇ ARCH** at the top of each program comes back. Tapping HOLODECK in the bar, or opening it from anywhere, always starts at the arch. One plays at a time: tuning in the TV pauses audio, and starting audio turns the TV off.

#### VISUAL

A TV that's always on air. **COMPUTER** ("tv", then **Tune in to the HOLODECK**) goes straight in. Each channel is one NAS folder, played in one of two styles, chosen per channel in the channel list:

- **IN ORDER** (the start): a folder of videos, or a series with one folder per season, played in order (file names in number order; a series season by season, episode by episode, then its specials and extras), laid end to end from the moment you added it, and starting again from the top at the end.
- **NETWORK:** a folder of show folders, programmed like a TV network: a new lineup each day from 6:00, shows in turn (details below).

Either way the clock decides what's on, so **TUNE IN** always joins mid-broadcast, and every channel keeps running whichever one you watch; nothing about your viewing is remembered. Your channels, their styles and the look (CRT or CLEAN) are kept on this iPad (and in your backups); measured video lengths only on this iPad.

- **Adding a channel:**
  1. Share the folder with the relay under `/media/Video/` (NAS relay, in Part 1): one more line under the relay's `volumes`, then redeploy the project. Put quotes around a line whose path has spaces: `- "/PATH/TO/My Show:/media/Video/My Show:ro"`.
  2. Check it in Safari: `https://timothyos-nas.YOUR-TAILNET.ts.net/Video/?k=YOUR-TOKEN` lists the folder.
  3. **HOLODECK → VISUAL → + ADD CHANNEL → Video →** your folder **→ USE THIS FOLDER** (it says what it found: "12 SEASONS + SPECIALS · 281 EPISODES", or "100 VIDEOS"). The new channel comes on at its beginning. Bridge measures each video's length once (kept on this iPad); a channel can be watched as soon as its first videos are measured, and the rest are measured as it plays.
- **A series:** one level of folders inside the channel's folder. A folder with a season number in its name ("Season 3", "Show — Season 3", "S03") is a season, played in number order; episodes go by the number in their names ("Episode 7", "S03E07", "3x07"). Folders without a season number (Specials, Extras) follow the last season, then any episode without a number, then videos loose beside the season folders. Bracketed video IDs and "Full Episode" are left out of what's shown.
- **The layout** (2.53): the screen takes the room, with a slim frame that glows softly while on air. Under it: **⏻ TUNE IN / OFF**, **mute** (the speaker; the iPad's buttons set the volume), and what's on now with the time left, a progress bar and what's next. Beside it, a rail from top to bottom: **LOOK** (one tap switches between **CRT**, scan lines with the shows' own 4:3 shape, and **CLEAN**), the **keypad** (2.57: a green display with the channel number and name; digits, **↺ LAST** and **ENTER**), **CH ▲ / CH ▼**, **FULL SCREEN** (while on air), and **SLEEP**. On a phone the rail sits under the screen, with the keypad in two rows of six.
- **Leaving the app with the TV on** (Home Screen, another app, the lock): the sound keeps going, following the channel's schedule, and shows on the lock screen; come back and the picture picks up where the broadcast is. Moving to another Bridge screen still turns the TV off (AUDIO is the one that plays across screens).
- **Changing channel:** **CH ▲ / CH ▼**; the keypad (type the number: the display and the screen show it and the channel's name, then **ENTER** or a pause of 1.5 seconds tunes in; two digits tune at once; a number with no channel says so; **↺ LAST** goes back to the channel before, and again to return; a keyboard's digits and Enter work too); a row on the **GUIDE** (channel 0); or **WATCH** in a channel's row. **CH ▲ / CH ▼** pass through the guide between the last channel and the first. A moment of static, then whatever that channel is showing now. Channels are numbered in the order you added them.
- **Changing channel looks like an old set:** the picture breaks up and rolls, a burst of static and hiss, then the new channel settles in (about a second). With **Reduce Motion** on (iPad Settings → Accessibility → Motion), a plain moment of static instead.
- **Each channel's logo** is made from its name: one of twelve shapes (never the same shape or colour as the two channels before it), its own colour and lettering, the same on both iPads until you rename the channel. It shows in the channel list, the guide and the sign-off, and in the screen's corner for a few seconds after you tune in and after each commercial break (never during commercials).
- **Between programmes, an ident:** over the last six seconds of a show (or of a break's last commercial), when another programme follows, the screen shows the channel's logo and name, **UP NEXT** and **Later**, with a short chime (silent while muted). The schedule isn't moved, so the guide's times stay true. On channels of short videos (music) it comes at most every 30 minutes, and never just before the sign-off.
- **Sign-off, 02:00 to 06:00:** every channel signs off for the night. Whatever is on at 02:00 finishes first (a show, a video or a commercial break); then the TV shows the sign-off card ("has ended its broadcast day") for 12 seconds, then the **OFF AIR** test pattern with a quiet tone (silent while muted), until 06:00, when the channel comes back wherever its clock is (what would have aired overnight is skipped). The guide shows an **OFF AIR** block for those hours. Standby isn't held off by the test pattern: when it comes on, the TV goes off.
- **CHANNELS** (2.57) sit below the TV, folded to one line: how many channels, whether a Commercials folder is set, how many have BREAKS, and in amber how many need a look. Tap it to open; it stays as you left it. Open, the channel list's rows start folded: each row shows the number, the name, **ON SCREEN** for the one you're watching, its style, BREAKS if on, and anything that needs a look (CAN'T REACH THE FOLDER, 2 UNREADABLE, 1 SKIPPED, MEASURING 12 OF 40; videos this iPad can't decode don't count, below). **+** opens a row: the folder, what was found, the style chips, **BREAKS**, **WATCH**, **RENAME** and **REMOVE** (tap twice; the folder on the NAS is untouched); **−** folds it again, **COLLAPSE ALL** folds every row. A channel you've just added opens to show what was found.
- **On screen:** **● LIVE**, the channel mark (HOLODECK 2), and in each video's first and last seconds the artist and title ("Artist - Title" with or without a leading number) or the series, season and episode. **THE GUIDE IS CHANNEL 0** (2.95, replacing the guide panel that sat under the TV): press **0** on the keypad (then **ENTER**, or wait), or **CH ▲ / ▼** past the last channel, and with the TV on the guide fills the screen like the old cable guide channel: the time, a box cycling through what's on each channel now, and a row per channel (its logo and number, what's on now, and what's next with its time), rolling up by itself when they don't all fit and coming round to channel 1 after the last. Swipe it up or down to look for yourself (it goes round either way); the roll waits 10 seconds after your last touch, then carries on from where you left it. Tap a row to watch that channel. **Guide music** (under the channels, like Commercials): choose a folder of music on the NAS (MP3, M4A, AAC or WAV) and it plays in shuffle while the guide is on; without one the guide is quiet. A channel's row in **CHANNELS** (and the now panel under the TV) also lists what's coming up for the next two hours when you hover or long-press it.
- **Commercial breaks** (2.52): a break of one or two commercials between episodes, on the channels you choose.
  1. Put the commercials in one folder on the NAS (yt-fetch can fill it from a playlist) and share it with the relay under `/media/Video/`, like a channel's folder. Don't add it as a channel.
  2. **HOLODECK → VISUAL →** the **Commercials** row under the channels **→ CHOOSE FOLDER**, open that folder, **USE FOR COMMERCIALS**. Folded, the row says how many can air and on how many channels; **+** opens it to show the folder, how many there are, how many are measured, and how many are skipped for being over 3 minutes (weed those out on the NAS when you like), with **CHANGE FOLDER** and **CLEAR**.
  3. Tap **BREAKS** on each channel that should have them (off until you do). It works with IN ORDER and NETWORK.
  - A break follows each episode. On a channel of short videos (under about 8 minutes, such as music videos) a break comes about every 12 minutes instead.
  - Each channel goes through all the commercials before any repeats. A commercial not yet measured counts as 30 seconds until it is.
  - During a break there's no credit and no UP NEXT; ● LIVE and the channel mark stay. The guide shows the whole break as one **COMMERCIAL BREAK** row with its length, and UP NEXT before a break names what comes after it.
  - **Compilations** (several commercials in one video, 5 to 8 minutes long, as YouTube playlists of old commercials often are) are skipped for their length. `tools/split_ads.py` cuts them into single commercials on the NAS, once, at the moments where the picture is black and the sound silent together. Each piece becomes its own H.264 MP4 in `Commercials/Singles/`, which HOLODECK reads with the rest of the folder; the originals stay where they are (still skipped for their length), and nothing is deleted. It lists the cuts it would make unless given `--go`, and keeps `Singles/_split_done.txt`, so a later run splits only new downloads (and tries again any compilation that gave no singles).
    1. Make the folder `Singles` inside your Commercials folder.
    2. **UGOS → Docker → Project → Create**, name `split-ads`, and paste, with `/PATH/TO/Commercials` replaced by that folder's path:
       ```yaml
       services:
         split-ads:
           image: python:3.12-slim
           container_name: split-ads
           restart: "no"
           volumes:
             - "/PATH/TO/Commercials:/data"
           entrypoint: ["sh", "-c"]
           command:
             - |
               set -e
               apt-get update -qq && apt-get install -y -qq --no-install-recommends ffmpeg > /dev/null
               python -c "import urllib.request as u; u.urlretrieve('https://raw.githubusercontent.com/tim3t/Timothyos/e081509680e56f4c50f34c5dc5a08a56fc0c731d/tools/split_ads.py', '/tmp/split_ads.py')"
               nice -n 10 python -u /tmp/split_ads.py --src /data
       ```
    3. Deploy, then read **Logs**: each compilation with the pieces it would make and their lengths, and at the end how many singles `--go` would write. A few minutes per compilation (it reads each one through once).
       - Few singles, or many "still over 3:00"? The cuts aren't being found with these settings. Change the last line to `nice -n 10 python -u /tmp/split_ads.py --src /data --compare --limit 20` and redeploy: on the first 20 compilations it tries black and silent together, black alone and silence alone, each as set and looser (for worn tape, where black is grey and noisy), and prints a table of how many singles each makes, how much of the footage they keep, and the typical single's length (a commercial is usually 0:15 to 1:00). The last line names the best and the options to add; put those on the last line in place of `--compare --limit 20`, and preview again.
    4. When the cuts look right, add ` --go` to the last line and **Redeploy**. Re-encoding takes a while on the NAS (expect a few hours for 60 compilations); it's fine to let it run overnight, and HOLODECK picks up singles as they appear (**LOOK AGAIN**). Redeploy after more downloads to split only the new ones.
    - Too few cuts (pieces still over 3 minutes)? Some compilations go to black without a silent moment: try `--by black`. Cut in the middle of a commercial? Make the gap longer with `--gap 0.3`. `--noise -40` treats louder hiss as silence; `--dark 0.15` treats dark grey as black; `--picture 0.85` counts a frame as black when 85% of it is that dark (default 98%); `--min 5` and `--max 180` are the shortest and longest pieces kept; `--limit 20` looks at only the first 20.
    - The container sees only the Commercials folder, from one fixed commit of this repository; it talks to nothing but Debian's and GitHub's servers while it sets up, and holds no keys.
  - Turning BREAKS on or off, or adding commercials to the folder, deals that channel's schedule afresh from that moment. **CLEAR** stops all breaks (each channel's BREAKS setting is kept for when you choose a folder again). The folder and each channel's setting are kept on this iPad and in your backups.
- **SLEEP** at the foot of the rail opens a window of large choices: OFF, 15 MIN, 30 MIN, 1 HOUR, 2 HOURS or END OF THIS SHOW turns the TV off, in full screen too. A choice closes the window; **CLOSE**, a tap outside it or Escape closes it without a change. The rail button counts down ("12 MIN LEFT") and turns apricot while a timer is set. Turning the TV off by hand clears it.
- **Standby** never starts on HOLODECK (the arch, VISUAL or AUDIO) or while the TV is on air. Once a sleep timer (VISUAL's or AUDIO's) has run out, Standby takes over as usual, so a night in front of the TV ends on the dim night clock; the next touch holds HOLODECK awake again.
- **LEVEL** (2.61) evens out the volume between shows and channels: a quiet public access show is turned up, a loud music video down, toward one loudness. It listens to each video as it plays (weighted the way ears hear; silences don't count), changes the volume slowly (never a jump), and remembers each file on this iPad, so the next airing starts at the right level; a video not yet heard starts at its channel's average. The rail's **LEVEL** button turns it off or on and shows what it's doing: **LEARNING**, or the change now applied (**+6.5 DB**, **−4.0 DB**, at most 12 either way, with a limiter so nothing distorts). The iPad's volume buttons work as always. In the background (Home or the lock screen) the sound plays at the video's own volume, since iPadOS pauses the leveling there. **LEVEL never takes the TV down** (2.62): if a video won't load, stalls, or iPadOS keeps the sound while LEVEL is on, a plain player made ready by your TUNE IN tap takes over the same show at once, LEVEL shows **PAUSED** with the reason under the TV, and the file isn't marked as unplayable. The next **TUNE IN** tries LEVEL again. Each time is written to **SYSTEMS → ERROR LOG**. Only if no backup player could be made ready does **TAP FOR SOUND** appear. LEVEL needs the relay's `Access-Control-Allow-Origin` line (in the Caddyfile above since the start).
- **FULL SCREEN** (2.53.3) spreads the TV screen over the whole app, so CRT, ● LIVE, the channel mark, credits and UP NEXT come too. Bridge draws it itself, because the iPad doesn't let a Home Screen app use the browser's full screen (and its own player shows the video alone). **✕ EXIT FULL SCREEN** at the top, or Escape on a keyboard, brings the page back. In Safari it also hides Safari's bars. Leaving HOLODECK turns the TV off. There's no Picture in Picture: iPadOS doesn't offer it to web apps on the Home Screen, not even in its own player. Coming back to the app catches up with the broadcast.
- **What plays:** MP4, M4V and MOV (H.264 or HEVC video, AAC audio). Other files (AVI, MKV, WMV and so on) are skipped and counted in the channel list. A one-time fix on the NAS, with ffmpeg (a free converter; easiest in a Docker container):
  - MKV that already holds H.264 video: repackage, quick and lossless: `ffmpeg -i "in.mkv" -c copy -movflags +faststart "out.mp4"`
  - Anything else: convert once: `ffmpeg -i "in.avi" -c:v libx264 -crf 20 -preset slow -c:a aac -b:a 160k -movflags +faststart "out.mp4"`
  - `+faststart` puts the index at the front, so a video starts and jumps to the middle quickly.
  - A whole series, every season folder at once (in the series folder): `for f in */*.mkv; do ffmpeg -n -i "$f" -c copy -movflags +faststart "${f%.*}.mp4"; done`
- **LOOK AGAIN** reads every channel's folder afresh after you add videos (new ones take their place in the order), and measures again any video that couldn't be read. **Videos this iPad can't decode** (most often AV1, which needs an A17 Pro, M3 or newer chip) are simply left out on that iPad, quietly (2.72): no count, no NEEDS A LOOK, no note while watching; the round is that much shorter and another iPad that can play them still does. An opened row (**+**) ends with one dim line, **NOT ON THIS IPAD · 30**, and a channel where none play says **NONE PLAY ON THIS IPAD**. A converted file (a new size) is measured again by itself. Videos the NAS didn't answer for still count as **unreadable**: the opened row lists them under **COULDN'T REACH · TRYING AGAIN AT …**, and they're tried again on their own.
- **Want a video on every iPad?** Convert it: see [Converting videos (fix-videos)](#converting-videos-fix-videos) just below HOLODECK. Leaving them Hub-only is fine too.
- **NETWORK in detail** (tap **NETWORK** beside a channel in the channel list; **IN ORDER** switches back). For a folder of show folders (each show's episodes directly inside it, or in season folders inside it), programmed like a TV network:
  - Each broadcast day, from 6:00, has its own lineup, worked out from the date (nothing is stored; the guide and the other channels' line work as usual).
  - A show at random each time, never the same show twice in a row (2.53.5: no more blocks of two episodes of one show).
  - Through the day, each show works through a shuffle of its own episodes, so none repeats that day.
  - The show's name comes from its folder (`night_owl_theatre` → Night Owl Theatre); the guide reads "Night Owl Theatre · S2 E5 · title". In an episode's last 15 seconds, **UP NEXT** names the next show (or MORE … with the next episode, for a block). When one programme follows another it starts from its beginning, even if the channel has slipped a few seconds behind its clock (up to 10; the next change past that catches up). Tuning in mid-programme, the screen stays dark for a moment until the video is at its place, so you never see it jump.
  - It's on air at once: an episode not yet measured counts as the show's typical length, and the times settle as real lengths come in (each measured once, and kept). A big folder takes a while to measure the first time, only while Bridge is open.
  - A plain folder of videos (no show folders) set to NETWORK is a fresh shuffle every day from 6:00, no repeats that day; videos loose beside show folders join the rotation as one more "show".
  - Leftovers from a downloader are ignored: `.part` files, and yt-dlp's unjoined pieces (`….f247`, `….f136.mp4`, `….temp.mp4`) from a run that was stopped. Only finished MP4/M4V/MOV files play.
- **Public access TV:** `tools/ia_fetch.py` fills a folder with old public access shows from the Internet Archive, arranged for NETWORK (setup under NAS relay, Part 1).

#### AUDIO (was STORAGE)

Folders on the NAS, through the relay, with an audio player for podcasts, music and audiobooks. STORAGE became this program in 2.47; everything it kept (places, speed, hidden folders, track order) carried over, and a STORAGE pin in the bar became HOLODECK. **COMPUTER** ("podcast", "music", "storage") opens it directly, and the floating player's title opens the player.

- **Folders** on the front page are the relay's shares (NAS relay, Part 1), on a radio band: tap one and the needle swings to it, then the folder opens (the band only moves by tapping). A share added on the NAS appears the next time you open AUDIO. Tap into folders, tap an episode to play. **CONTINUE LISTENING** offers anything stopped part way. From the arch, AUDIO opens the player while something is playing, and the folders otherwise.
- **The player:** drag the slider to any point (the clock beside it follows your finger; it plays from where you let go), or tap the strip to jump; **−15** and **+30** skip. The place in each file, speed and "play the next one" are kept **on this iPad** (and in your backups). While something plays, a small pill on every other screen pauses or opens it; **›** minimizes it to a play button, **✕** stops it and puts it away (the place is kept). **MARK PLAYED** and **START OVER** are on the full player; the lock screen and headphone controls work too.
- **Playing on in the background:** with **PLAY THE NEXT ONE** on, the next file is read into the iPad's memory during the last 90 seconds of the current one (files up to 150 MB) and starts a moment before the end. iPadOS keeps a home-screen web app awake in the background only while it's making sound, and this hand-off happens while it still is, so the next track no longer waits for you to come back to Bridge. A file over 150 MB, or one that couldn't be read in time, is fetched from the NAS at the end as before, and may still wait if iPadOS has already paused Bridge. Most dependable: Bridge left open on screen, or in Split View or Slide Over beside the other app.
- **Artwork:** a `cover.jpg` (or folder, front, album, artwork, poster; .jpg, .png or .webp) in a folder gives it art. MP3 titles, show names and artwork come from the files' own tags as they play.
- **Lengths:** each track shows its length, read from a few kilobytes of each MP3, M4A/M4B, FLAC or WAV when a folder opens and remembered on this iPad. Other formats (OGG, Opus, AAC) show their length once played. Documents show their size.
- **TRACK #** (folders with MP3s) orders by disc and track number from the files' tags. The line under the sort chips says how many files have a number; files without one go last. Retagged files are read again by themselves; **READ TAGS AGAIN** re-reads the whole folder. Each folder remembers its own sort.
- **Search this folder** (the box above the list) narrows the folder you're in by name; **ALL / UNPLAYED / IN PROGRESS** filter its audio files; **A TO Z / NEWEST** (and TRACK #) sort it.
- **▲ TOP:** scroll down a long folder and a tab appears on the right edge, above the player; it goes back to the top, where the search and sorts are.
- **SLEEP** on the full player: 15 MIN, 30 MIN, 1 HOUR or END OF EPISODE pauses playback (the chip counts down). Standby then takes over as usual (see VISUAL).
- **HIDE FOLDER** keeps a folder out of AUDIO on this iPad; **SYSTEMS → NAS RELAY** lists hidden folders with UNHIDE.

### Converting videos (fix-videos)

Many YouTube downloads are .mp4 files holding VP9 or AV1 video, which the iPad can't decode: they're left out on any iPad that can't decode them. `tools/fix_videos.py` converts them on the NAS **in place**: each converted file goes back into the same folder under the same name (and date), so the Video folder's layout never changes and each video keeps its place in its channel. Only the **originals** move out, to a folder of your choice outside Video (yours is **Holodeck converts**, one level up), in the same folder structure, as a safety copy. Nothing is deleted.

1. **UGOS → Docker → Project → Create**, name `fix-videos`, and paste, with the two paths replaced by your Video folder and your originals folder:
   ```yaml
   services:
     fix-videos:
       image: python:3.12-slim
       container_name: fix-videos
       restart: "no"
       volumes:
         - "/PATH/TO/Video:/video"
         - "/PATH/TO/Holodeck converts:/keep"
       entrypoint: ["sh", "-c"]
       command:
         - |
           set -e
           apt-get update -qq && apt-get install -y -qq --no-install-recommends ffmpeg > /dev/null
           python -c "import urllib.request as u; u.urlretrieve('https://raw.githubusercontent.com/tim3t/Timothyos/a28d7d1fea305ab1b6431bc213e8ff2c20908ca0/tools/fix_videos.py', '/tmp/fix_videos.py')"
           nice -n 15 python -u /tmp/fix_videos.py --src /video --keep /keep --plays av1,opus
   ```
   - **`--plays av1,opus`:** iPads with an A17 Pro, M3, M4 or newer chip decode AV1 video and Opus sound, so those files are left alone. Your HUB (M3) plays them; your MOBILE (A16) can't play AV1, and by your choice (2026-11-09) those videos stay HUB-only: MOBILE leaves them out quietly. Without `--plays` the tool converts every AV1 file so any iPad plays it (your first report: 2,530 files, 410 hours); with `--only "Folder"` you can do that one channel at a time.
2. **Deploy**, then read **Logs**: every video the iPad can't play, folder by folder, with what's wrong (`VP9 video, opus sound`, `HEVC tagged hev1`…) and what it will do: **CONVERT** (to H.264 and AAC, at most 1920 wide), **AUDIO** (picture kept, sound to AAC), **RETAG** (quick, lossless). Then a count of every picture and sound format, the totals, and how much disk space a conversion would take beside what's free (`--go` refuses to start if it might not fit). Nothing is changed yet.
3. Try three: add ` --go --limit 3` to the last line, **Redeploy**, and read the log: each says how long it took. On the iPad, **LOOK AGAIN**, then watch those three.
4. All of them: change the end to ` --go` and **Redeploy**. One file at a time at low priority; overnight is fine, and it's safe to stop (Stop the project): the file in progress is left as it was, and the next run carries on. HOLODECK picks up each one on **LOOK AGAIN**.
5. When the converted ones play well, empty **Holodeck converts** (or keep it as an archive).
- Slow? ` --preset veryfast` is quicker (a little bigger files). Better quality: ` --crf 18`. One channel only: ` --only "Unsolved Mysteries"`.
- The container sees only those two folders, from one fixed commit of this repository; it talks to nothing but Debian's and GitHub's servers while it sets up, and holds no keys.

### ENGINEERING

Two tabs. **CONTROLS** shows only the Home Assistant devices you add; **UPKEEP** tracks recurring maintenance. Both start empty. Devices and rooms are kept on the iPad (and in backups, and with PROFILE SYNC on the other iPad too); upkeep lives in Notion's 🛠 Upkeep database from 2.54 (bridge 1.36), so both iPads and Notion show the same list.

- **Adding a device:** **+ ADD DEVICE**, search, **NEXT**, pick how it looks and which room, **ADD TO ENGINEERING**.
- **Layout:** LIGHTS AND SWITCHES (your rooms as chips: ALL, a room, OTHER), CLIMATE (thermostats: target with + and −, modes), CLEANING (robot vacuums) and SENSORS. **ROOMS** renames, reorders and deletes rooms; they're separate from the areas set up in Home Assistant.
- **Robot vacuums** (a Roborock or any vacuum in Home Assistant): add it with **+ ADD DEVICE** like any device. It shows under **CLEANING** with what it's doing in large letters (DOCKED, CLEANING, PAUSED, RETURNING, IDLE or PROBLEM with the reason, such as "Main brush jammed"), its battery, and **START** (**RESUME** when paused), **PAUSE**, **DOCK** and **LOCATE** (it beeps so you can find it). A button that can't do anything right now is dimmed. When it reports a problem, the Bridge's Condition says **Vacuum needs you**, and tapping it opens CONTROLS. Battery and the reason come from the vacuum's own sensors in Home Assistant, found when you add it; Roborock's are found by name. Its other readings show inside its card: tap its **⋯** and tick them under **SHOW ON THIS CARD** (last clean end, cleaning time, area cleaned and the part with least life left are ticked to start). A reading shown there leaves SENSORS. Roborock's **WATER SHORTAGE** and **DOCK CLEAN WATER BOX** are yes or no, not a level (Roborock doesn't report how full a tank is): they read **OK**, or **REFILL** in amber when the tank needs water (the dock's also says REFILL when its clean water box is out). Other yes or no sensors read the way Home Assistant says them (OPEN or CLOSED, WET or DRY, CONNECTED, DETECTED or CLEAR), not ON or OFF.
- **Readings that are a date and time** (a last clean, a last update) read in your own time: **TODAY 17:27**, **YESTERDAY 08:10**, **24 NOV 17:27**.
- **Each device** has a card style (TOGGLE, DIMMER, COLOR, COMPACT, READING) and a room, set from its **⋯** button. Lights open a panel with the controls they actually have: color wheel and quick colors, white warm-to-cool, brightness, effects. **CARDS / LIST** switches the whole screen; **ALL OFF** turns off what the chosen room shows. Switches and lights toggle, sensors show their reading, refreshed every 30 seconds while open.
- **SCENES** (2.64): a bar of large buttons above LIGHTS AND SWITCHES. Each scene is a Home Assistant automation, so it runs on schedule with both iPads asleep, and both iPads show the same list.
  - **Tap** a scene to run what it does now (its IF and ONLY IF are skipped). **Hold** it, or tap **⋯**, to open it; **+ SCENE** starts a new one.
  - **ORDER** (with two or more scenes) sets the bar's order with **▲ ▼**. PROFILE SYNC shares it with your other iPad, and backups keep it; Home Assistant isn't changed. Until you reorder, scenes are alphabetical; new ones go last.
  - **Written as IF / THEN.** IF: a time, sunrise or sunset (with an offset in minutes), each on chosen days; tapping it here always counts. ONLY IF: a device is on or off. THEN, in order: set lights (brightness, warm to cool or a color, a fade), turn on, turn off, wait. Every highlighted word opens its own picker; **READS AS** says the whole rule as a sentence.
  - **TAKE CURRENT LIGHTS** fills THEN from how the lights are right now. **TRY THE THEN NOW** runs THEN without saving (waits are skipped). **RULE ON / OFF** pauses the schedule; the bar shows PAUSED. **DELETE SCENE** asks for a second tap.
  - Bridge only ever creates, changes, pauses or deletes its own automations (their names start "TimothyOS · " in Home Assistant). Your other automations are never read or changed. A scene changed in the Home Assistant app into something Bridge can't show (motion, say) is marked **EDITED IN HOME ASSISTANT**: it can still be run and paused here, but not saved over.
  - Needs a Home Assistant token from an administrator and `DELETE` in the relay's Caddyfile (Optional pieces → Home Assistant). **SYSTEMS → HOME ASSISTANT → SCENES** says READY, NEEDS ADMIN or RELAY BLOCKS DELETE, with **CHECK** to look again. Failures go to the ERROR LOG under ENGINEERING.
- **UPKEEP:** items due by time (days to years) or by a reading (miles, hours). Overdue items also show in the Bridge's Condition. Two views, switched beside **+ ITEM**: **GROUPS** (default: NEEDS ATTENTION cards on top, then a panel per category, most pressing first; **GROUP BY STATUS** for overdue / next 14 days / next 3 months / later) and **HORIZON** (a timeline per category over 30 days, 90 days or a year; overdue items before today; mileage and hours items as gauges below). Tap a name or marker to edit; the tick or MARK DONE marks it done. Before its due date it asks first (**NOT DUE FOR 4 DAYS** · *due Mon 19 Oct. Mark it done today?*, with when the next would be due): **MARK DONE TODAY** or **CANCEL**. Due today, overdue or never done: one tap, as before. A mileage or hours item's reading sheet says how far off it is. Each "done" message carries **UNDO** for 10 seconds. MARK DONE on either iPad (or a new Last Done date in Notion) reaches the other the next time UPKEEP opens. Changes made offline wait on the iPad and go when it's back online.
- Any Home Assistant user can switch every device in that Home Assistant, and an administrator's token can also change its settings. The list on ENGINEERING is what's shown, not a lock; the protection is Tailscale plus the two tokens. **FORGET** in Systems removes the address and token from the iPad; deleting the token in Home Assistant cuts it off everywhere.

### APIARY

Your hive log, in **🐝 Apiary** in Notion (under your beekeeping page): one Yard page, one page per hive and one per check, each check linked to its hive. It opens on **the yard**, each hive drawn as its own box stack (honey supers on top, deeps below, the frames drawn lit up); tap a hive to zoom in, tap a check to zoom in again.

- **The yard:** the top line shows **HIVE CHECK GO / HOLD** (the Bridge's hive weather, when a location is set), honey this year and the year's mite checks (the lowest hive's count out of 4). **THIS YEAR** opens honey per hive, mite checks per hive and **the yard list** (supplies, winter prep: tap to tick, ✕ to remove, type and ADD).
- **A hive:** its stack large (tap a box for what it held at the last check), **NEXT TIME** from the last check, every check newest first, and **ABOUT THIS HIVE** with **EDIT HIVE** (name, queen, start date, source, foundation, equipment, place, notes, paint).
- **TRUE UP STACK**, under a hive's stack, for something you did at the hive but didn't log. **+ DEEP, + MEDIUM, + SUPER, + EXCLUDER, + FEEDER** put a piece where it normally sits (one feeder and one excluder at most). Tap a piece (on the stack or in the list) for its frame count (8, 9 or 10; supers start at 9, deeps and mediums at 10), frames drawn or filled, capped % (supers and mediums), the feeder's syrup, **▲ UP / ▼ DOWN** and **REMOVE** (two taps). **LOG THIS TOO** also adds a short check on the date you pick ("Added a super (logged later)"). **SAVE STACK**.
- **+ NEW CHECK** walks five short steps: **QUEEN** (what you saw, brood pattern, temperament, who was there), **FRAMES** (count each deep, medium and super out of its own frame count; capped % per super and medium; **+ DEEP**, **+ MEDIUM**, **+ SUPER**, **+ EXCLUDER**, **+ FEEDER** or **TOP PIECE OFF** when you change the stack), **STORES** (the FEEDER answer also sets the feeder's syrup on the stack), **PESTS** (sugar roll or alcohol wash works out the mite load: under 2% fine, 2 to 3% watch, over 3% treat), **WRAP UP** (what you did, honey pulled in lb, an issue, notes, next time, and **REMIND ME IN 7 DAYS**, which adds "Hive check: …" to the Master Task List). Tap a chip again to clear it. A half-finished check is kept on the iPad (**RESUME CHECK**). **SAVE CHECK** writes it to Notion as plain sentences, updates the stack, and offers **CHECK … NEXT** for the other hive.
- **A check:** everything recorded, **EARLIER / LATER**, **EDIT** (every field as text) and **DELETE** (two taps; it goes to Notion's trash).
- **+ ADD HIVE** on the yard for a new package, nuc or split. **REMOVE HIVE** (two taps, in EDIT HIVE) moves the hive page to Notion's trash; its checks stay.
- **No signal at the hives:** saves wait on the iPad and go when the Google bridge answers. A save Notion refuses shows in red with **RETRY**.

### MEALS

Plan dinners, build the grocery list, and keep a record of what was for dinner, in **🍽 Meals** (a page per meal) and **🍽 Dinners** (a page per night) in Notion. **Setup:** bridge 1.39, then connect both databases to the TimothyOS integration (Connect Notion, step 3) and run **setup** (`Notion meals and dinners: OK`).

- **TONIGHT** on TODAY and the Bridge: what's planned for dinner (and tomorrow, and how many things are left to buy). **From 4 PM** it asks: **✓ HAD IT** (tonight's plan), **LEFTOVERS**, **EATING OUT** or **SOMETHING ELSE** (opens MEALS with tonight chosen; tap the meal). **UNDO** puts it back.
- **PLAN:** the week as seven nights (◀ ▶ for last week, next week and the week after). **Tap a night, then a meal.** A night still to come is planned; tonight from 4 PM, or a night gone by, is recorded as eaten. Planning moves on to the next open night, so a week is a few taps. With a night chosen, **LEFTOVERS**, **EATING OUT**, **✓ HAD IT** and **CLEAR** are there too.
- **MEAL LIBRARY** (2.76): a row per meal with a small picture, its kind, how long since it was last made and how often in 90 days. **NOT IN A WHILE** means half again its usual gap has passed (or six weeks, for a meal made once), **DUE** that its usual gap has; **NEW** hasn't been made yet. **Find a meal or an ingredient** narrows the list as you type; the kind chips (swipe them when they don't all fit) and **LONGEST AGO**, **MOST MADE** or **A TO Z** are remembered. It shows 24 at a time, then **SHOW ALL**. **+ MEAL** adds one (name, kind, a photo, what it needs from the store by aisle, **HAVE** for something always in the pantry, a recipe link, notes); **EDIT MEALS** then a meal changes one, **RETIRE** takes it off the list and keeps its history, **REMOVE** (two taps) moves it to Notion's trash.
- **A photo for a meal** (bridge 1.44): in the editor, **TAKE OR CHOOSE A PHOTO** opens the camera or your library. The photo is cropped square, made small (160 px) and kept with the meal in the 🍽 Meals **Thumb** column, so every iPad shows it. **REMOVE** takes it off; with no photo you can paste an image link (https://) instead, and (bridge 1.46) it becomes a small copy the same way. A meal with no picture shows its initials on its kind's colour.
- **+ FROM A RECIPE** (with Claude): bring a recipe in instead of typing it. **A LINK** (a recipe site, or a Pinterest pin; **PASTE** takes the link you just copied): most recipe sites carry their recipe in a form Bridge reads directly, so Claude only names it, picks its kind and makes the shopping list (about ½¢); a pin is followed to the site it points to. **THE TEXT** (paste the ingredients and steps, about 1¢) or **A PHOTO** (a cookbook page or a recipe card, about 2¢; the photo isn't kept). The meal editor opens filled in, with what was found (ingredients as written, steps, servings, time, where from) under **THE RECIPE**; check it and **SAVE**. The recipe goes into the meal's Notion page, and the dish's photo (bridge 1.46: fetched by the bridge and kept as a small copy with the meal) onto its card. Meals saved before 1.46 with only a photo link get their small copy by themselves, once, the next time MEALS loads. In **ASK**, a recipe link (or "add this recipe …") comes here instead of to the chat; COMPUTER has **Add a recipe**. A site that won't let Bridge read it says so: use THE TEXT then.
- **A meal's recipe** (2.89): tap a meal with no night chosen to read its recipe: the ingredients with their amounts and the numbered steps, with **THE RECIPE PAGE** (the original) and **EDIT**. In the editor, **RECIPE** holds **SERVES**, **TIME**, **INGREDIENTS WITH AMOUNTS** (**+ LINE**, ✕) and **STEPS** (**+ STEP**, ▲ ▼ to reorder, ✕). A recipe brought in with **+ FROM A RECIPE** arrives filled in; for your own, write it there. **FILL SHOPPING LIST** turns each line into a shopping item to check (its aisle starts as Other; ones already on the list are skipped); the shopping list above stays its own short list. **SAVE** writes the recipe into the meal's Notion page, only when you changed it, and an empty RECIPE leaves the page as it is. Up to 80 lines and 60 steps. If the page holds other text you wrote in Notion, the editor says so: saving a changed recipe rewrites the page.
- **PLAN MY WEEK** (with Claude, about 1¢): Claude proposes the open nights from your own meals and their rotation, favouring what is due. Untick any you don't want, then **PLAN THESE**. Nothing changes until you do.
- **GROCERIES:** built from the nights planned from today to the end of the week shown, merged (Onion ×2, for THU, SUN) and grouped by aisle; things marked HAVE are left off. Tick as you shop; **+ ITEM** adds anything else. Ticks and added items stay on both iPads (PROFILE SYNC) until the week turns over. **PRINT** lays what's left out as one plain page with boxes to tick, and opens the iPad's print sheet (AirPrint). **SHARE** sends the same list as text (Messages, Notes, or Print from the share sheet).
- **LOG · ROTATION:** five weeks of dinners (solid eaten, outlined planned); tap a night to fill it in or change it. **WHO** beside each week (above it on a phone) says who was home: tap for **KIDS HERE**, again for **JUST US**, again to clear. It goes to your other iPad with PROFILE SYNC and is in backups, not in Notion. The rotation table sorts by **LONGEST AGO**, **MOST MADE** or **A TO Z**, with when each was last made, how often in 90 days and its usual gap.
- **COMPUTER:** "Record dinner", "Plan meals", "Grocery list", and each meal by name. The Morning Briefing knows tonight's dinner.
- **No signal:** changes wait on the iPad and go when the Google bridge answers, in order.

### ARBORETUM

The garden from above: the house as a droplet, **Zones 1 to 3** as ripples around it, **the Pond** (its own zone, between Zones 1 and 2) and **the Meadow** behind, out to the apiary. It starts empty. Everything stays on the iPad, goes to your other iPad with PROFILE SYNC (row **ARBORETUM**), and is kept in backups; nothing goes to Notion, so the weekly Notion export doesn't include it.

- **MAP:** tap a ripple, the pond or the meadow (or a zone in the list) to open it. Each row shows what's in the zone and how many of this season's jobs are left; the beds and pots you add show as small marks on their side of the house. The card under the list shows what's to do now (it opens QUICK GLANCE). **THE GARDEN'S NAME** goes at the top of every ARBORETUM screen.
- **A zone:** four sides, **BACK** (toward the meadow), **LEFT**, **RIGHT** and **FRONT**, each holding as many items as you like, in the order they really sit (left and right read top to bottom). Under **ADD WHAT** pick raised bed, in-ground, border, pot, tree or compost, then tap **+** on the side it goes on. New beds are numbered (Raised bed 1, 2…).
- **One bed:** tap it. **NAME**, **KIND**, **SIDE** (move it to another side), **◂ EARLIER / LATER ▸** (along its side), **PLANTED** (type a plant, Return or ADD; ✕ removes one) and **THROUGH THE YEAR** (pick a season, type the job). **TYPICAL · TAP TO ADD** offers usual jobs for what's planted and the kind of bed (roses: prune in late winter, feed in spring, deadhead in summer; a raised bed: top up with compost). **REMOVE** asks twice; **DONE** closes it.
- **The Pond** opens in depth bands, one inside the next: **BANK** (grasses and bog), **MARGIN** (shallow edge), **SHELF** (the planting ledge) and **DEEP WATER**, with its own kinds: deep water, marginal, grasses, pot. **The Meadow** has three stretches: the far end by the apiary, the middle, and near the house.
- **QUICK GLANCE:** every job for a season, as cards with the zone and bed: **WINTER**, **SPRING**, **SUMMER**, **AUTUMN** (the current one marked NOW). Tap a zone on the small map for its jobs only, **ALL ZONES** for everything. Tap a card when it's done: the tick counts for this season only, so the job is back next year. Seasons follow the calendar months (winter is December to February).
- **COMPUTER:** "Garden jobs this season", "Garden map", and each zone by name.

## SCIENCE

### SCIENCE (the hub)

Free public feeds about the sky and your surroundings, worked out from your **Location** (SYSTEMS → BRIDGE), rounded to about 1 km as for the weather. Open it from **ALL STATIONS → SCIENCE**, **COMPUTER** ("aircraft", "iss", "aurora", "quake", "moon"), or the Bridge's **SCIENCE** line. It opens on **SKY TRAFFIC**; the **SENSOR SWEEP** tiles along the top switch departments, and tapping SCIENCE again comes back to SKY TRAFFIC. Feeds refresh only while it's open.

- **SKY TRAFFIC:** aircraft within 50 km on the scope (you're the gold dot; each mark points where it flies), every 10 seconds. Amber is low (under 5,000 ft), orange is military. Tap a mark or a row for its card: type, operator, route, height, speed, heading and squawk, with **TRACK LIVE** (the live map) and **PHOTOS**. Coverage is whatever volunteers' receivers hear, so a quiet sky may just be a gap.
- **Landmarks** on the scope, to judge distance: a few towns (◇) and airports (○, with a line for the runway's heading) suggested from OpenStreetMap the first time SKY TRAFFIC opens, spread round the scope and across the rings, at most 8. They're muted and drawn under the aircraft; a label that would overlap another is left off. Tap one for its name and distance. A plane within 8 km of one reads **near …** in its row, and its card says where ("1 km WNW of …"). The **LANDMARKS** chip under the scope turns them off. **SYSTEMS → SCIENCE → Landmarks → EDIT**: rename (tap the name), **SHOWN / HIDDEN**, **+ add** by place name or latitude, longitude, or **ADD WHERE I AM** when you're standing there (your own places are squares, and ✕ removes them), **SUGGEST AGAIN**, and the name for the centre. Kept only on this iPad and in your backups.
- **SPACE STATIONS + SATELLITES:** where the ISS is now and its next visible pass here, then every visible pass of the ISS, Tiangong and Hubble for five days: when, the direction it rises, how high it gets, where it sets, how long. Only passes you can actually see (a dark sky, the station in sunlight) are listed; 40° or more is bright and easy. While one is overhead, the scope's rim shows where to look.
- **SPACE WEATHER:** Kp (geomagnetic activity, 0 to 9) now, the last day and the forecast; whether an aurora could reach your latitude tonight; solar flux, sunspots, this week's flares; shortwave band conditions day and night.
- **EARTH:** earthquakes within 500 km (and M6 anywhere this week), tap one for USGS; weather alerts from the National Weather Service; air quality.
- **NIGHT SKY:** the Moon, full darkness, planets, the next meteor shower and eclipses, and this week's closest asteroids (LD: lunar distances).
- **NATURE:** what people have confirmed seeing nearby this week (iNaturalist), and notable birds: rare or out-of-season species reported to eBird within 25 km in the last 7 days, with where, how many, and the distance and direction. Birds need the optional `EBIRD_API_KEY` in Script Properties (a free key from ebird.org/api/keygen; no setup run or new deployment needed): NATURE shows them a few minutes after you add it, and looks again every hour while SCIENCE is open. Each new notable bird also lands in the EVENT LOG.
- **EVENT LOG:** anything worth remembering lands here once: military, emergency or low aircraft, bright station passes, storms, M and X flares, nearby or big quakes, alerts, full and new moons, meteor peaks, eclipses, close asteroids, notable birds. The iPad keeps 30 days; **🔭 Science Log** in Notion keeps every one (it waits on the iPad when offline). **☆** stars one in both; starred events show on ASTROMETRICS' key-date line. **ALL DEPARTMENTS** or just the one you're on.
- **On the Bridge:** on days with something worth knowing (a bright ISS or Tiangong pass tonight, an aurora chance, a nearby M4 quake, a meteor shower peak), the **SCIENCE** button in the Bridge's bank lights with it; never a Condition item. The Morning Briefing mentions the same. **SYSTEMS → SCIENCE** turns it off.

### ATMOSPHERICS

Farm weather with memory, in the SCIENCE group. The Bridge's weather is today only; ATMOSPHERICS keeps the season. It reads Open-Meteo directly (no key, nothing to set up), using the Bridge's location unless you set a **FARM PLACE** under **PLACE AND SEASON** at the bottom (type a nearby town, FIND, choose it; USE THE BRIDGE'S goes back). Only rounded coordinates are sent.

- **SEASON:** rain this season against the farm's own 1991 to 2020 normal, frost nights (32°F) and hard freezes (28°F) since 1 July, soil temperature at 2 inches, growing degree days (base 50°F) against last year, and bee flying hours (daylight, 55°F or warmer, wind under 15 mph, dry). Below them: rain by month with the normal as a line, soil at four depths over 14 days, the last eight weeks of nights, and flying hours by week.
- **YEARS:** this season against the last five, each to the same date: rain, growing degree days, the last spring frost, the first autumn frost and the frost-free days between.
- **NEXT 7 DAYS:** each day's high and low (FROST or HARD FREEZE marked), rain and flying hours.
- **SEASON FROM** sets the month the season starts (1 March unless you change it).
- The first visit reads every day since 1 January, which takes a few seconds; after that only the new days are read, at most every 6 hours (the forecast every hour). The most recent few days come from the forecast until Open-Meteo's archive catches up.
- **Elsewhere:** APIARY's yard shows flying hours this week and this season, and each hive the flying hours since its last check; ARBORETUM's QUICK GLANCE shows growing degree days, the frost dates, soil and the last 7 days' rain (tap it to open ATMOSPHERICS); the Bridge's FROST row says HARD FREEZE at 28°F and under, and its weather sheet links to THE SEASON SO FAR.

### LISTENING POST

The station for your own receiver: the Raspberry Pi 5 on the roof with its RTL-SDR (FM broadcast and the AM airband; shortwave comes with the HF loop). Bridge tunes it, listens live, records and plays back, through the **LIVE TUNER**. Open it from **ALL STATIONS → LISTENING POST** (SCIENCE) or **COMPUTER** ("radio", "fm", "tuner"). The header reads LIVE TUNER with ONLINE, OFFLINE, NOT LINKED or SIMULATED. Setup: **Link the Listening Post station**, then **Set up the Live Tuner**, below.

- **The band at the top** says what the receiver is doing: **RECEIVER IDLE** (grey), **LIVE · THIS IPAD** or **LIVE · ANOTHER DEVICE** (green), **RECORDING 1:12 OF 5:00** (red), or **BUSY · HELD BY FMSCAN IN THE TERMINAL** (yellow). The receiver is shared with your terminal commands through one lock on the Pi: first come, first served, and nothing in Bridge can take it from a job that is running. Bridge asks again every 5 seconds.
- **Tuning:** the big figures are the frequency. **−100K −10K +10K +100K** step it; **TUNE** takes a number in MHz (Enter or **GO**); **STAR** keeps the station you are on, with its mode: it joins the row beside the button, lowest first (24 at most), where a tap tunes to it. To let one go, tune to it and tap **★ STARRED**. Stars go to your other iPad through PROFILE SYNC.
- **Bands and modes:** **FM** (88 to 108 MHz, wide FM) and **AIRBAND** (118 to 137 MHz, AM: aircraft, towers, airport weather) each go back to the last frequency you used there. Typing a frequency in either band picks its mode; the **MODE** buttons override it. In AM the steps are **−1 MHZ −25K +25K +1 MHZ** (US airband channels sit 25 kHz apart). NFM, USB, LSB and CW show greyed out until there is an antenna for them.
- **SQUELCH** (AM only) is **ON** to start: silence until someone speaks, and SIGNAL reads WAITING. **OFF** lets the hiss through, which helps with a voice too weak to open it. Most airband channels are quiet most of the time; an airport's weather broadcast (ATIS, AWOS or ASOS) never stops, so it is the one to test with.
- **The viewscreen:** the spectrum (1.024 MHz across, the tuned station marked in amber) above a waterfall, newest at the top. It runs while you listen.
- **Meters:** SIGNAL, SNR, CLIP (anything above 0 means the gain is too high), DELAY (how far behind live the sound is, about 0.3 s) and NAS (whether the archive is reachable, and how many recordings wait on the Pi).
- **LISTEN** starts the receiver and the sound here; **STOP LISTENING** ends it. One listener at a time: LISTEN on the other iPad moves the sound there, and this one says so. Sound plays while Bridge is open on screen (the iPad stops web sound in the background or when it locks); recordings carry on, on the Pi. Elsewhere in Bridge a small bar at the bottom right brings you back or stops it. AUDIO, HOLODECK, RESSIKAN and the OBSERVATION LOUNGE stop it when their own sound starts.
- **RELEASE NOW** (under LISTEN) stops the receiver at once, so a terminal command can start. Otherwise the Pi keeps it for 60 seconds after you stop listening.
- **GAIN:** the slider moves through the tuner's 29 real steps. **FIND BEST GAIN** tries 15 of them (about 25 seconds), picks the lowest clean step with a clean step above it (headroom), sets it and saves it to `~/.fmgain`, so `fmrec` uses it too. There is no AUTO: it overloads. Airband keeps a gain of its own (28.0 dB to start), apart from FM's and `fmrec`'s; set it by ear, because aircraft come and go and leave nothing steady to measure.
- **TONE FILTERS:** **FILTERED** or **RAW** (the default). **MEASURE TONES** listens for 3 seconds and keeps any steady whine it finds as the list to filter.
- **RECORD** 1, 5, 15 or 30 minutes of what you hear (filtered or RAW, as set), or **STOP RECORDING** early. Recordings go to `~/captures` on the Pi as `fmrec`'s do, then to the NAS archive.
- **RECORDINGS · NAS ARCHIVE:** every recording, from Bridge and from `fmrec` in the terminal, newest first, with its mode and where it is (on the Pi, copying to the NAS, or on the NAS). Bridge's AM recordings end in `_am`. Tap one for its **SPECTROGRAM** (steady lines across are tones), and tap the spectrogram to see it large, with **PLAY** beneath. **PLAY** shows a progress bar in the recording's row: drag it to move. **PAUSE** keeps the place. Elsewhere in Bridge the small bar at the bottom right shows how far it has played, with PAUSE and **STOP**; AUDIO, HOLODECK, RESSIKAN and the OBSERVATION LOUNGE end it when their own sound starts.
- **SYSTEMS → LISTENING POST STATION → SIMULATE THE STATION** runs the tuner and the station panel on invented readings, without the Pi.

- **STATION** (2.111): under the tuner, the Raspberry Pi itself: online or offline, **VITAL SIGNS** (uptime, CPU temperature, memory, disk, address), **POWER** in plain English, **BAND CONDITIONS** (hamqsl.com, as read by the station), **HAIL · ISS** (range and elevation from the station; your coordinates stay on the Pi), the **STATION LOG** (the last 10 entries of the same log your `log` command keeps on the Pi, and **LOG IT** to add one: one line of plain text, up to 280 characters) and the **STATUS LIGHT** (**BEACON** blinks it for 15 seconds; **LIGHTS** ON or NIGHT · DARK). It reads the station every 30 seconds while you're on the screen and waits 3 seconds at most; when the station doesn't answer it says **STATION OFFLINE**. Until it's linked it is one line, **STATION NOT LINKED**. **SYSTEMS → LISTENING POST STATION → SIMULATE THE STATION** shows it with invented readings. Setup: **Link the Listening Post station**, below.

### Link the Listening Post station

The Pi runs a small service (`pi/stationd.py` in this repo, Python only, no other installs) that answers Bridge with its readings. Bridge reaches it through **Tailscale**, which gives the Pi an https address only your own devices can reach; Bridge can't call a plain `http://` address on your home network from its https page. Every request also carries a token made on the Pi. The service has a fixed list of things it does and never runs a command it is sent.

Do these in a-Shell, logged in to the Pi over SSH as you usually are. Each step ends with a check and what you should see. `$USER` is your own user name on the Pi: type it as written.

1. **Look at the green light** (nothing changes):
   ```
   ls /sys/class/leds
   cat /sys/class/leds/ACT/trigger
   grep -n trigger ~/lights.sh
   ```
   **See:** `ACT` in the first list; a line of words with one in [brackets] (usually `[mmc0]`, or `[none]` at night); the line(s) of `lights.sh` that set the trigger. If `lights on` sets a trigger other than `mmc0`, note it for step 4.
2. **Download the station's files** (this version, fixed):
   ```
   R=https://raw.githubusercontent.com/tim3t/Timothyos/abca8256e327cb5bea6f47c3d7afb4da4d5949fc/pi
   sudo mkdir -p /opt/listening-post /etc/listening-post
   sudo curl -fsSL -o /opt/listening-post/stationd.py $R/stationd.py
   curl -fsSL $R/listening-post-api.service | sed "s/STATION_USER/$USER/g" | sudo tee /etc/systemd/system/listening-post-api.service >/dev/null
   sudo curl -fsSL -o /etc/udev/rules.d/99-stationled.rules $R/99-stationled.rules
   python3 /opt/listening-post/stationd.py --selftest
   ```
   **See:** `stationd selftest: ok`. The files belong to root, so the service can't change its own code.
3. **Make the token:**
   ```
   sudo chown root:$USER /etc/listening-post && sudo chmod 750 /etc/listening-post
   python3 -c "import secrets; print(secrets.token_urlsafe(32))" | sudo tee /etc/listening-post/token >/dev/null
   sudo chown root:$USER /etc/listening-post/token && sudo chmod 640 /etc/listening-post/token
   sudo ls -l /etc/listening-post
   ```
   **See:** a line ending `token`, starting `-rw-r-----` and naming root and you. The token itself isn't printed; step 9 shows you how to copy it.
4. **The station's settings, with your coordinates** (they stay in this file on the Pi). If you logged out since step 2, run its `R=` line again first:
   ```
   grep -n -i "lat\|lon" ~/hail.sh
   curl -fsSL $R/station.conf.example | sed "s/STATION_USER/$USER/g" | sudo tee /etc/listening-post/station.conf >/dev/null
   sudo chown root:$USER /etc/listening-post/station.conf && sudo chmod 640 /etc/listening-post/station.conf
   ```
   The first line shows the coordinates in `hail.sh`. Now type the two lines below yourself, putting your own numbers after the `=` (decimal degrees; west is negative), then paste the last two:
   ```
   MYLAT=00.0000
   MYLON=-00.0000
   sudo sed -i "s/^LAT=.*/LAT=$MYLAT/; s/^LON=.*/LON=$MYLON/" /etc/listening-post/station.conf
   sudo grep -E "^(LAT|LON)=" /etc/listening-post/station.conf
   ```
   **See:** `LAT=` and `LON=` with your numbers. If step 1 said `lights on` uses a trigger other than `mmc0`, also run `sudo sed -i "s/^LIGHTS_ON_TRIGGER=.*/LIGHTS_ON_TRIGGER=default-on/" /etc/listening-post/station.conf`, with that trigger in place of `default-on`.
5. **Let the service switch the green light without sudo:**
   ```
   sudo groupadd --system stationled
   sudo usermod -aG stationled $USER
   sudo udevadm control --reload
   sudo udevadm trigger --subsystem-match=leds --action=add
   ls -l /sys/class/leds/ACT/trigger /sys/class/leds/ACT/brightness
   ```
   **See:** both lines start `-rw-rw-r--` and name `root stationled`. Only that group may write those two files; your `lights` command and its night schedule keep working as before.
6. **Start the service and check it:**
   ```
   touch ~/captains_log.txt
   sudo systemctl daemon-reload
   sudo systemctl enable --now listening-post-api
   systemctl status listening-post-api --no-pager | head -5
   curl -s http://127.0.0.1:8765/v1/status; echo
   T=$(sudo cat /etc/listening-post/token)
   curl -s -H "Authorization: Bearer $T" http://127.0.0.1:8765/v1/status | python3 -m json.tool | head -20
   curl -s -X POST -H "Authorization: Bearer $T" http://127.0.0.1:8765/v1/beacon; echo
   ```
   **See:** `Active: active (running)`; then `{"error":"unauthorized"}` (no token: refused, as it should be); then readings starting `"ok": true`; then `{"active":true,"left_s":15}` and the green light blinks for 15 seconds. It starts by itself at every boot and restarts within 5 seconds if it stops.
7. **Tailscale on the Pi** (free, the same account as the NAS and your iPads):
   ```
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up
   ```
   It prints a link: open it on the iPad, sign in, approve the Pi. **Check:** `tailscale status` lists `listening-post` with your NAS and iPads. Then:
   ```
   sudo tailscale serve --bg 8765
   tailscale serve status
   ```
   **See:** `https://listening-post.YOUR-TAILNET.ts.net (tailnet only)` and `proxy http://127.0.0.1:8765`. If it says HTTPS isn't on for your tailnet, it prints a link to turn it on. Then, at **login.tailscale.com → Machines**, open the Pi's **•••** menu → **Disable key expiry**, so its sign-in doesn't lapse after 180 days.
8. **Check from the iPad:** in Safari open `https://listening-post.YOUR-TAILNET.ts.net/v1/status`. **See:** `{"error":"unauthorized"}`: reachable, and locked. (The first visit can take a few seconds while the certificate is made.)
9. **Link Bridge** (on each iPad; the token isn't synced): in a-Shell on the Pi run `sudo cat /etc/listening-post/token` and copy the line it prints. In Bridge: **SYSTEMS → HOME NETWORK → LISTENING POST STATION**: paste `https://listening-post.YOUR-TAILNET.ts.net` as the address (nothing after `.net`) and the token, **SAVE AND TEST**. **See:** "Answered in 0.4 s. listening-post · API 1.0 · up …". Then **ALL STATIONS → LISTENING POST**: the panel under the tuner says **ONLINE**.

**Later:**
- **A new version of the station:** run step 2 with the address Claude gives, then `sudo systemctl restart listening-post-api`.
- **A new token:** run the middle line of step 3 and `sudo systemctl restart listening-post-api`, then step 9 on both iPads.
- **What it's doing:** `journalctl -u listening-post-api -n 20 --no-pager` (it never writes tokens or what you log there).

### Set up the Live Tuner

The tuner is a second small service on the Pi (`pi/sdrd.py`, as your own user, on 127.0.0.1:8766), behind the same Tailscale address and token as the station. It takes the receiver only while something needs it, through the same lock your terminal commands use, and copies every recording to the NAS. Do **Link the Listening Post station** first. Each step ends with a check.

1. **The packages** (numpy and scipy for the signal work, sox for spectrograms, the RTL-SDR tools):
   ```
   sudo apt install -y python3-numpy python3-scipy sox rtl-sdr
   python3 -c "import numpy, scipy; print(numpy.__version__, scipy.__version__)"
   ```
   **See:** two version numbers.
2. **The receiver lock** (a folder made at every boot, and the two lock commands):
   ```
   R=https://raw.githubusercontent.com/tim3t/Timothyos/5372db2ab7ac8d003ff0de0cf32c8af1dd6c3f67/pi
   curl -fsSL $R/listening-post-tmpfiles.conf | sed "s/STATION_USER/$USER/g" | sudo tee /etc/tmpfiles.d/listening-post.conf >/dev/null
   sudo systemd-tmpfiles --create /etc/tmpfiles.d/listening-post.conf
   for f in sdr-hold sdr-who; do curl -fsSL $R/$f -o /tmp/$f && sudo install -m 0755 -o root -g root /tmp/$f /usr/local/bin/$f && rm /tmp/$f; done
   sdr-who
   ```
   **See:** `FREE`.
3. **Your terminal commands take the lock too** (`fmrec`, `fmscan`, `fmtune`, `planes` and the `rtl_*` programs, typed as before):
   ```
   sudo mkdir -p /usr/local/share/listening-post
   curl -fsSL $R/lock-aliases.sh -o /tmp/la.sh && sudo install -m 0644 -o root -g root /tmp/la.sh /usr/local/share/listening-post/lock-aliases.sh && rm /tmp/la.sh
   cp ~/.bashrc ~/.bashrc.before-lock
   echo '. /usr/local/share/listening-post/lock-aliases.sh' >> ~/.bashrc
   . ~/.bashrc; type -t fmrec rtl_fm
   ```
   **See:** `function` twice. While Bridge or another window holds the receiver, a command says `Receiver busy: …` and starts nothing.
4. **The NAS archive:** the share is mounted at `/mnt/listening-post` (NFS, set up once with Claude; its address stays on the Pi). **Check:** `ls /mnt/listening-post` lists the share's folders. Without it, recordings wait on the Pi and the tuner shows the NAS as offline.
5. **The service:**
   ```
   sudo mkdir -p /opt/listening-post
   for f in sdrd.py lp_bench.py; do curl -fsSL $R/$f -o /tmp/$f && sudo install -m 0644 -o root -g root /tmp/$f /opt/listening-post/$f && rm /tmp/$f; done
   python3 /opt/listening-post/sdrd.py --selftest
   curl -fsSL $R/listening-post-sdr.service | sed "s/STATION_USER/$USER/g" | sudo tee /etc/systemd/system/listening-post-sdr.service >/dev/null
   sudo systemctl daemon-reload
   sudo systemctl enable --now listening-post-sdr
   systemctl is-active listening-post-sdr
   ```
   **See:** `sdrd selftest: ok`, then `active`. It starts at every boot and restarts if it fails.
6. **Its Tailscale route** (beside the station's):
   ```
   sudo tailscale serve --bg --set-path /sdr http://127.0.0.1:8766/sdr
   tailscale serve status
   ```
   **See:** `/` to `http://127.0.0.1:8765` and `/sdr` to `http://127.0.0.1:8766/sdr`.
7. **In Bridge:** **ALL STATIONS → LISTENING POST**. **See:** **RECEIVER IDLE** and LIVE TUNER · ONLINE. Tap **LISTEN**, then **FIND BEST GAIN** once.

**Later:**
- **A new version:** **Update the Live Tuner**, below.
- **Static with the squelch on:** `curl -fsSL -o ~/lp_squelch.py https://raw.githubusercontent.com/tim3t/Timothyos/5372db2ab7ac8d003ff0de0cf32c8af1dd6c3f67/pi/lp_squelch.py`, then `python3 ~/lp_squelch.py MHZ` with your airband frequency for MHZ. On an empty channel it should say `SILENT`.
- **What it's doing:** `journalctl -u listening-post-sdr -n 20 --no-pager`; who holds the receiver: `sdr-who`.

### Update the Live Tuner

For a tuner already set up, when the CHANGELOG says the Pi needs one too (2.116: AM; 23 Dec: the squelch). Your settings and recordings stay.

1. **Fetch the new files** (the old ones are kept beside them as `.before`):
   ```
   R=https://raw.githubusercontent.com/tim3t/Timothyos/5372db2ab7ac8d003ff0de0cf32c8af1dd6c3f67/pi
   for f in sdrd.py lp_bench.py; do curl -fsSL $R/$f -o /tmp/$f && sudo cp /opt/listening-post/$f /opt/listening-post/$f.before && sudo install -m 0644 -o root -g root /tmp/$f /opt/listening-post/$f && rm /tmp/$f; done
   python3 /opt/listening-post/lp_bench.py --selftest && python3 /opt/listening-post/sdrd.py --selftest
   ```
   **See:** two lines starting `fs`, each ending in an AM speed above `1x`, then `lp_bench selftest: OK` and `sdrd selftest: ok`.
2. **Restart the service** (not while recording):
   ```
   sudo systemctl restart listening-post-sdr; sleep 2
   systemctl is-active listening-post-sdr
   journalctl -u listening-post-sdr -n 1 --no-pager
   ```
   **See:** `active`, then a line ending `listening-post sdr API 1.2 on 127.0.0.1:8766`.

**To go back:** `for f in sdrd.py lp_bench.py; do sudo cp /opt/listening-post/$f.before /opt/listening-post/$f; done; sudo systemctl restart listening-post-sdr`

### SICKBAY

Health from your Apple Watch, kept in **🩺 Sickbay** in Notion: **VITALS** (readiness, the last 7 days' activity rings, and resting heart rate, heart rate variability, sleep, steps, breathing rate and cardio fitness, each at its latest value against **your normal**: the middle of your own last 30 days), **SLEEP** (last night's stages in four lanes, the week, the night's details), **DAYS** (2.80: the last 14 days, each one opened whole, with when it arrived) and **RECORDS** (medicines with a daily tick and a refill count, readings by hand, how-you-felt notes, appointments from your calendars, and a 90-day summary for the doctor). Readiness is a simple guide, never a diagnosis.

**How the data gets here.** Apple Health has no web address Bridge could ask: it keeps your data on your devices, and iCloud carries it between them encrypted. So a shortcut on the iPad reads Health and sends it to your Google bridge with its own key, and the bridge writes one page per day.

**Setup** (bridge 1.43; 1.44.1 for the safeguards below):
1. **The iPhone the watch is paired to stays on, charging and on Wi-Fi** (a drawer with a charger is fine). On it: **Settings → your name → iCloud → Show All → Health** on. Do the same on the iPad you'll run the shortcut on (HUB), then open **Health** there and check your watch's data shows.
2. Update the bridge (Updating the Google bridge) and run **setup**. It makes **`HEALTH_KEY`** in Script Properties: the shortcut's own key, good for sending health data and nothing else. Your main key never goes into Shortcuts.
3. In Notion, open **🩺 Sickbay** (in your hub) → **•••** → **Connections** → **TimothyOS**. Run **setup** again: the log should say `Notion sickbay: OK (0 days, 0 records)`.
4. Build the **Bridge Health** shortcut on HUB (below), run it once, then open **SICKBAY** (SCIENCE in ALL STATIONS). Then set it to run through the day (**Through the day, by itself**, below).

**The Bridge Health shortcut** (rewritten from the first real build, 2.76.1). Shortcuts is a recipe run top to bottom: actions are listed on the right (search box at the top), the recipe on the left. Build it on HUB. The finished shortcut looks like this:

```
Find Health Samples   Type: Steps · Start Date is in the last 3 days · Group By: Day
Repeat with each item in  Health Samples
    Text:   steps| Value | Start Date | End Date
End Repeat
Add  Repeat Results  to  Lines
    … one block like these five, per measure …
Combine  Lines  with  New Lines
Get Contents of URL            (POST, JSON: key, action, lines)
Get Value for  message  in  Contents of URL
Show Notification  Dictionary Value
```

*With a keyboard attached:* the row of blue **variable** bubbles moves to a slim bar at the **very bottom of the screen** (expand it with its arrow). Tap a bubble to choose which detail of it to use; **long-press** a slot to put a variable into it (**Select Variable**, then tap the action whose result you want).

1. **+** → tap the title → **Rename** → **Bridge Health** (SICKBAY's **SYNC FROM HEALTH** opens it by that exact name).
2. **The first block, Steps.** Build it, run it (step 8), and only then add the others.
   - **Find Health Samples** → **Add Filter → Type is Steps**. It comes with a **Start Date** filter: set it to **is in the last 3 days**. **Group By: Day**. **Sort by: None**, **Limit: off**, **Fill Missing: off**. (A limit is applied *before* grouping: with it on you get a few minutes of steps, not days.)
   - **Repeat with Each**: drag it **directly under** the Find. It fills in *Health Samples* by itself and brings its own **End Repeat**.
   - **Text**, dragged **between** Repeat and End Repeat: type `steps|`, add **Repeat Item** from the bar and tap it → **Value**; type `|`, **Repeat Item** → **Start Date**, then tap it → **Date Format: ISO 8601** with **Include ISO 8601 Time on**; type `|`, **Repeat Item** → **End Date**, the same date format. **The time matters:** a date without it can land on the wrong day.
   - **Add to Variable**, dragged **directly under End Repeat**: it fills in *Repeat Results* by itself; type **Lines** as the variable name.
3. **Every other measure:** the same four parts with its own type and code, dragged in **under the last Add to Variable and above Combine Text**. Dragging fresh actions is the easy way: each one picks up the result of the action just above it. (Duplicating works too, by long-pressing an action's **icon**, but then the copy's Repeat and Add to Variable still point at the original block: long-press each → **Select Variable** → tap the new Find, or the new End Repeat.)

   | Code | Health type | Group By | Feeds |
   |---|---|---|---|
   | `steps` | Steps | **Day** | Steps tile, activity |
   | `rhr` | Resting Heart Rate | None | **Readiness** |
   | `hrv` | Heart Rate Variability | None | **Readiness** |
   | `sleep` | Sleep Analysis (its Value is the stage) | None | **SLEEP**, readiness |
   | `active` | Active Energy | **Day** | The MOVE ring |
   | `exercise` | Exercise Minutes | **Day** | The EXERCISE ring |
   | `standmin` | Stand Minutes | **Hour** (bridge 1.47.1: each hour you stood in counts 1, as the ring does) | The STAND ring |
   | `resp` | Respiratory Rate | None | Breathing rate |
   | `vo2` | Cardio Fitness (VO2 Max) | None | Cardio fitness |
   | `temp` | Sleeping Wrist Temperature | None | SLEEP details, the day's wrist temperature |

   Steps, resting heart rate, heart rate variability and sleep give you most of SICKBAY; the rest can come later or not at all. The iPad may capitalise a code (`Rhr`): that's fine. Weight is a RECORDS reading you add by hand, so it isn't part of the shortcut.

   **Adding the rings, breathing rate and cardio fitness later (2.80):** one measure at a time, so a mistake shows in one place. For each: drag in the four parts (Find, Repeat, Text, Add to Variable) under the last block, using the row above for its type, code and Group By; turn on **check** (below) and run it; the notification should list the new code with a count (`active 3`, say); take **check** out and run it once for real. Active Energy and Exercise Minutes are **Group By: Day** like Steps (the bridge adds the day up), with Active Energy's **Unit** set to **kcal** (lowercase cal is a thousand times smaller and is refused); Stand Minutes is **Group By: Hour**, because the STAND ring counts hours you stood in, not minutes; Respiratory Rate and Cardio Fitness are **Group By: None** like Resting Heart Rate. Cardio fitness arrives every few days, after an outdoor walk or run with the watch, so most days show **NOT MEASURED**: that's normal. Until a measure is in the shortcut, its tile says **NOT SENT YET** and DAYS says it isn't part of the shortcut.
4. **Combine Text**: **Combine Lines with New Lines** (if the slot shows something else, tap it → **Clear Variable** → pick **Lines**).
5. **Get Contents of URL**: tap the address slot (if a variable is sitting in it, tap it → **Clear Variable** first) and paste your bridge's address: script.google.com → **Deploy → Manage deployments → Web app URL**, the one ending in `/exec`. Tap the small arrow on the action: **Method POST**, **Request Body JSON**, then **Add new field → Text** three times: `key` = your **HEALTH_KEY**; `action` = `healthput`; `lines` = the **Combined Text** bubble.
6. **Get Dictionary Value**: **Get Value for** `message` **in Contents of URL** (type the word `message`; it's not a variable).
7. **Show Notification** with **Dictionary Value**. *Quieter:* put it inside an **If** (*Dictionary Value · does not begin with · Sent*) so only problems show a banner.
8. **Play.** Allow it to read Health (**Always Allow**, every category it lists) and to connect to script.google.com; each new measure asks once more. A good run says **Sent 3 days to SICKBAY.**

**Checking what the bridge reads** (bridge 1.45): in **Get Contents of URL**, add one more Text field, `check` = `yes`, and run the shortcut. Nothing is saved; the notification says what was read, which days it belongs to, which lines were left out and why, and whether any date came without its time. To see it line by line, set **Show Notification** to **Contents of URL** for that run. Take the `check` field out afterwards. Every normal send also says why any line was left out.

**Seeing what it sends:** drag **Quick Look** directly under **Combine Text** and run it. Each line should read like `steps|4210|2026-11-03T07:12:40-06:00|2026-11-03T21:48:05-06:00`: the code, the number (or the sleep stage), and two dates **with times**. Delete the Quick Look when you're done.

| What you see | What to do |
|---|---|
| **Health had nothing to send yet** | The Health app on HUB has no watch data yet (a new watch takes a day), or a Find's filters are off |
| **Nothing could be read from the … lines** | A date isn't ISO 8601: tap each Start Date and End Date bubble and set it |
| **Sent 1 day** when there should be more, or a step count far too small for a day | **Limit** or **Sort** is on in a Find: turn both off |
| Every day lands one day early, so today looks missing | A date bubble has **Include ISO 8601 Time** off. Turn it on (bridge 1.44.1 also reads a date without a time as your own day) |
| A block's lines repeat another block's | Its Repeat or Add to Variable still points at the other block: long-press → **Select Variable** |
| A red bubble | It points at an action you deleted: long-press → **Select Variable** → the right action |
| **The health key didn't match** | Paste HEALTH_KEY into the key field again, with nothing after it |
| **The bridge has no HEALTH_KEY yet** | Run **setup** in the script editor |
| **The bridge cannot reach 🩺 Sickbay** | Notion: 🩺 Sickbay → ••• → Connections → TimothyOS |
| HUB's Health runs hours behind the iPhone | A locked iPhone holds back its newest Health data. Unlocking it lets HUB catch up; with the passcode off it never waits (Apple Pay then stops on that iPhone) |

**Through the day, by itself:**
1. HUB: **Settings → Display & Brightness → Auto-Lock → Never**. iPadOS keeps Health locked while the screen is locked, so a run on a locked iPad finds nothing.
2. Shortcuts → **Automation** → **+** → **Time of Day**: the time, **Every Day**, **Automation on** (it runs without asking), **Notify off**, then **Run Bridge Health**. One time per automation; to make the next, duplicate it and change the time.
3. **Best morning run** (2.81.2): **+** → **Focus** → **Sleep** → **When Turning Off** → **Run Immediately** → **Run Bridge Health**. Sleep Focus is shared across your devices, so this runs on HUB as you wake, after midnight, with the iPhone in hand and syncing: yesterday is whole within minutes. Keep a 5:30 PM run as a backup.
4. Four a day keeps SICKBAY fresh (8:00 AM for last night's sleep, 12:30 PM, 5:30 PM, 9:00 PM); two (8:00 AM and 5:30 PM) is plenty. Each run sends the last 3 days, so a missed run fills itself in. Because "the last 3 days" counts back from the moment it runs, the oldest of those days arrives only partly: from bridge 1.44.1 it only fills what that day's page doesn't have yet, and never overwrites it.

**A new watch** fills in over days: steps and activity within hours; resting heart rate after a full day; heart rate variability, sleep stages and breathing rate after the first night with **sleep tracking** on (iPhone: Health → Browse → Sleep → set a schedule and **Track Sleep with Apple Watch**); wrist temperature after about 5 nights; cardio fitness after a few outdoor walks. SICKBAY's readiness and "your normal" need 7 days.

**Using it:**
- **The banner** (every tab): health arrives a day or two late by design (each send covers the last 3 days, and a day's steps and rings are only whole the morning after), so it names the latest complete day and the days still coming in.
- **NO SEND SINCE …** (2.81.2): the banner turns yellow when the shortcut hasn't sent for over 14 hours (runs are being missed, usually a locked HUB). **SYNC FROM HEALTH** in it runs the shortcut now.
- **VITALS:** readiness names the night it reads. **ACTIVITY** shows the last 7 days as rings (MOVE, EXERCISE, STAND, outside in; dashed where nothing has come yet); tap one to open its day. **GOALS** sets your own targets (Shortcuts can't read your Apple goals; 500 kcal, 30 min and 12 h until you change them), kept with your view and on your other iPad. Each tile shows a measure's latest value and the day it's from. Tap a tile for its chart (**7D / 14D / 30D**) with your normal as a band, and tap a bar to see that day, then **OPEN THE DAY**; hatched bars are days nothing came for. **▲ ABOVE NORMAL** or **BELOW** means outside your usual range, not that something is wrong. Readiness starts once 7 days are in.
- **DAYS:** the last 14 days, each marked **ARRIVED** (a send came in after the day ended, so it's whole), **PARTIAL** (some of it still to come, or today, still under way, or last sent on the day itself: it says when), **WAITING** (nothing yet, as expected) or **MISSED** (the days around it came, this one didn't: run the shortcut by hand with its range reaching back, up to 14 days). Days before the shortcut's first send are dimmed as **BEFORE SICKBAY** and left out of the banner. Tap one, or use **EARLIER** and **LATER**: when it arrived and what came later (bridge 1.47; older days say they arrived before this was kept), its rings, the night before, and every measure against your normal, each missing one saying why.
- **SLEEP:** tap a night in the week to see its stages; a note appears when your bedtime varied by more than 45 minutes. **OPEN THE DAY** shows that night's whole day.
- **RECORDS:** **+ MEDICINE** (name, when, how many left); tick it each day you take it (the count goes down; **▲ REFILL** at 7 or fewer). Tap a medicine's name to change or remove it. **+ READING** (blood pressure, weight, glucose or anything else), **+ NOTE** with a tag. Appointments are events whose titles contain one of the words listed (change them and **SAVE WORDS**). **FOR THE DOCTOR · 90-DAY SUMMARY** shares or copies a plain summary.
- **The Bridge:** a **RECOVERY** line in the weather panel; Condition says **Take it easy** when your resting heart rate is 5 or more above your normal two mornings running, and **No health data** after two days without a sync (check the iPhone is on, charging and on Wi-Fi).
- **Claude:** off until **SYSTEMS → SICKBAY → SHARE WITH ASK**. Then ASK and the Morning Briefing see the last two weeks of sleep, resting heart rate, heart rate variability and steps against your normal, readiness, and your medicines' names. Off, nothing about your health goes with any question.
- **Privacy:** your health data lives in your Notion (and so in the weekly export) and on your iPads; it is never in the app's code or tests.

## ALWAYS AVAILABLE

### COMPUTER

Find any station, or something to do inside one, by typing a few letters. Open it with **COMPUTER** in the header, **⌘K** on a keyboard (iPadOS keeps ⌘Space for its own Spotlight), or a **swipe down on the sidebar**.

- **Before you type:** **WAITING ON YOU** (the Bridge's Condition items, which open the same place a tap on the Bridge does), **RECENT** stations, and **NOT OPENED LATELY**: stations not in the sidebar that you haven't opened in 14 days.
- **Type to narrow:** stations, and actions inside them (Plan the day, Add a book, Write this week's review, Search the log, Record this week's card, Add to the Replicator Queue, Make a backup…), plus your books, hives (New hive check · and True up stack · for each), the 78 tarot cards (every time a card came up), episodes part way, upkeep items and Systems settings. Other words work too: "bees" finds APIARY, "journal" finds LOG, "money" finds LEDGER.
- **Choose:** tap a row, or **↑ ↓** and **Return**. **Esc** or a tap outside closes it. **Search the log** and **Ask Claude about the log** open LOG, which asks for your code first, then go straight there.
- **It only opens things.** Every change still happens on the screen it opens, with that screen's own buttons. Searching happens on this iPad: nothing typed in COMPUTER goes to the Google bridge or Claude. When you last opened each station is kept on this iPad (not in backups).

### CAPTURE

**CAPTURE** (top right), or tap an empty spot on the Day or Week timeline: an event on Personal (or the farm or Growth calendar, once linked), a **KEY DATE**, or a **NOTE** to sort later in INBOX (one box, no area or day; the keyboard's microphone takes dictation). Work is never offered. A capture made offline appears as a dashed block marked **QUEUED**, and the status block counts it; it saves automatically when you're back. Each one carries a unique ID, so a retry never creates a duplicate. If Google rejects one, the status turns red (**NOT SAVED**) and **SYSTEMS → CAPTURE** offers **RETRY** or **DISCARD**.

### ASK

The ship's computer: questions about your days, tasks and dates, answered by Claude.

- **Each question goes with a snapshot** of what the app shows: today and the next six days, condition, priorities, open tasks, key dates, weather, your intent and bearing. Ignored events are left out. Your breaks (**SYSTEMS → CALENDARS**) reach Claude as **BREAK**, as on the screens: a lunch held as Out of office is protected time, neither free nor a meeting (bridge 1.41). Claude can look further (other dates, other weeks) through the Google bridge. Finances, tarot readings and the apiary go along only with **SHARE WITH ASK** on in their Systems sections (off by default; switching one off applies to the very next question). The Captain's Log never does.
- **Claude never changes anything.** Suggested changes appear as cards: add a task, pick or unpick a priority, change a status, add a key date, add an event or reminder to Personal (or the farm or Growth calendar), draft a weekly review. Nothing happens until you tap **CONFIRM**. The Work calendar is never offered.
- **How Claude chooses:** "remind me to…" with no time becomes a task; something at a time becomes a calendar event (a reminder is a short event your devices alert you to); a deadline, a window or anything yearly becomes a key date. Weeks start on Monday. Life Areas, priorities and key date types must match your Notion names exactly; Claude is told the right names if it gets one wrong, before the card reaches you.
- **Models:** Sonnet 5.5 at low effort for questions (about 1 to 2¢); **THINK HARDER** uses Opus 5.5 (about three times that).
- **Spending:** each answer shows its cost; the sheet and **SYSTEMS → ASK CLAUDE** show the month so far against your ceiling, with the last eight questions (model, tokens, cost; never the text). At the **$8 reminder** ASK pauses; **CONTINUE THIS MONTH** carries on until the Console's spend limit stops it. The count is worked out from each answer's tokens at list prices, so it can drift from the Console a little; **MATCH THE CONSOLE** sets it to the Console's figure.
- **OPEN IN CLAUDE** opens the Claude app (your Pro plan) for longer conversations, with your question first and the snapshot after it; the whole prompt is also copied. If the link can't hold it all, whole sections are left out (least needed first) and the prompt starts with **[SNAPSHOT SHORTENED · PASTE FROM CLIPBOARD FOR THE FULL VERSION]**: select all in Claude and paste to send everything, or send it as is (it says what was left out). If Claude opens empty, paste.
- The conversation stays on this iPad for 6 hours or until **NEW CHAT**. Questions and the snapshot are sent to Anthropic to answer them; no web search is ever used.

### STANDBY

Tap **STANDBY** at the right end of the top bar any time, or let it start after 15 minutes without a touch (change or turn off in **SYSTEMS → STANDBY**). It never starts on its own on HOLODECK or while the HOLODECK TV is on air, until a sleep timer there has run out. A dim clock with weather, next up, the condition and the next key date; amber at night (22:00 to 06:00). Tap anywhere to wake: that tap only wakes the screen.

### SOUNDS

Bridge plays a short sound for a few moments: a station opening from your tap, a priority crossed out or a habit kept, a capture, inbox note or LOG entry saved, a change that didn't save, COMPUTER opening, an answer from ASK or Log Ask, the Condition rising (GREEN to YELLOW, YELLOW to RED) and UPDATE READY. Choose **OFF**, **QUIET** (half level, the start) or **FULL** in **SYSTEMS → SOUNDS** (under PREFERENCES); picking one plays a sample, and PROFILE SYNC keeps both iPads alike. They stay silent while the Lounge, HOLODECK, AUDIO, RESSIKAN, LISTENING POST or a voice is playing, in Standby, and when the iPad's silent setting is on. The first sound after opening Bridge comes with your first tap.

### Morning Briefing: hives and headlines

- **Hives:** the briefing, ASK and the weekly summary know your check rhythm: every 10 days April to September, 21 in March, October and November, and only an outside look about monthly in winter, counted from your newest check in APIARY. Change the days in **APIARY → THIS YEAR → CHECK RHYTHM**. The hive window (GO or HOLD) shows only when a check is due; otherwise the Bridge shows the next check date.
- **Headlines:** the two newest stories from Politico's Politics feed close the briefing (videos and podcasts left out), exactly as Politico wrote them, with links to read on. They are Politico's newest, not its home page's top picks (its home page can't be read by a script). Claude never sees them. **SYSTEMS → MORNING BRIEFING → NO HEADLINES** turns them off.

### SYSTEMS

Tap the **SYNCED** status in the bottom-left corner; it lights up while Systems is open. Wherever these steps say **SYSTEMS →**, start there. It holds the connection and **REFRESH NOW**, **NEEDS YOU** cards for anything broken (with the steps for that exact problem), **BACKUP AND RESTORE**, recent requests, calendars (with **IGNORED EVENTS** and **BREAKS**), each database's status with its **SHARE WITH ASK** switch where there is one, the NAS relay, Home Assistant, Balance targets, Standby and the version you're on.

**The index** (2.86): SYSTEMS is in six groups, one shown at a time, with a tab for each at the top that stays in view as you scroll: **STATUS** (connection, diagnostics, recent requests, the error log, the app), **THIS IPAD** (backup, storage, profile sync), **GOOGLE + NOTION** (calendars, Notion, Ask Claude, LEDGER), **STATIONS** (each station's own settings), **HOME NETWORK** (the NAS relay, Home Assistant) and **PREFERENCES** (the Bridge, CAPTURE, Standby, sounds). Each tab shows how many sections it holds and a light: **red** when something in it needs you, **yellow** when something is still to be set up or out of date. SYSTEMS opens on STATUS, or on the first group with a red light. **NEEDS YOU** cards stay above the tabs, and COMPUTER, a NEEDS YOU card, AUDIO's and ENGINEERING's links open the right group for you. In these steps, **SYSTEMS → NAS RELAY** means: open SYSTEMS, tap the group that holds it (here HOME NETWORK).

**ERROR LOG** (2.62), under RECENT REQUESTS, keeps every failure on this iPad until you clear it, so nothing scrolls away before it can be looked at:
- **What it records:** bridge requests that failed (one line per kind of failure, with **×3** for repeats within 10 minutes and **RETRIED** when Bridge tried again on its own; dimmed when every attempt was retried; **RECOVERED**, dimmed and not counted as a failure, when the try again went through), script errors in the app, anything the page's rules blocked, and HOLODECK and AUDIO playback failures with Safari's own error code and message, the file, the channel and what LEVEL was doing.
- **BRIDGE TODAY:** how many requests this iPad has sent the bridge today, how many failed (a request recovered on retry is not a failure), and the slowest (leaving out any request that was open while iPadOS had the app paused). Google allows a bridge about 20,000 outside calls a day; a runaway loop would show here first.
- **ALL / BRIDGE / HOLODECK / PAGE…** narrow the list. **COPY REPORT** copies the whole log with the app and bridge versions and the iPadOS version, ready to paste into a message to Claude. **CLEAR** asks twice.
- Kept 30 days (200 lines at most), never sent anywhere and never in backups. Keys, tokens and PINs are blanked out of every line.

**PROFILE SYNC** (2.54, bridge 1.36) keeps HUB and MOBILE alike: HOLODECK's channels, AUDIO's places, pins, intent lines and bearings, ignored events, Home Assistant devices, the ARBORETUM garden, session topic lists, landmarks, Standby and the rest of the iPad-only settings. It goes through your Google bridge and is kept in the bridge's own private storage in your Google account.

1. On the iPad you use most: **SYSTEMS → PROFILE SYNC → THIS IPAD IS → HUB**, then **TURN ON**. Its settings become the profile.
2. On the other: **MOBILE**, **TURN ON**. It lists where the two iPads differ: **MERGE** (recommended: channels, landmarks and ignored events from both, otherwise the newer change), **USE HUB'S** or **USE THIS IPAD'S**. It reloads with the result.
3. From then on a change on one iPad reaches the other the next time it's opened or come back to (or within five minutes while open). It reloads to show what came in only when nothing would be lost, and says **Updated from HUB**. AUDIO resumes where the other iPad stopped.

Each item has a switch: off, it stays on that iPad only. **PAUSE ON THIS IPAD** stops sending and receiving. Keys and tokens, the AI switches, drafts and caches never sync; a new iPad is still set up from a backup.

**Ignored events:** booking blocks (a weekend out-of-office, say) can be left out of every view and total: tap the event → **IGNORE THIS TITLE**, or edit the list under CALENDARS. Kept on this iPad; your calendars aren't changed.

**Breaks:** **SYSTEMS → CALENDARS → BREAKS** holds titles (Lunch to start; add Walk or anything else). A timed event whose **whole title** is one of them (capitals and an "Out of office" in front aside) shows as a break even if its title is ignored: "Lunch" and "Out of office — Lunch" are breaks, a meeting called "Team Lunch" is not. Add a longer title to the list if it should count as a break too. Breaks show on Today, Week and the Bridge but never count as Work hours, meetings, BALANCE or Review hours.

---

# Part 3 · Reference

## Daily use

| Do | How |
|---|---|
| See everything at a glance | **BRIDGE** (top-left corner). Tap any item to jump to it |
| Open a station that isn't in the sidebar | **COMPUTER** (or **⌘K**, or swipe down on the sidebar) and type its name, or **ALL STATIONS**. **EDIT PINS** there picks the seven in the bar |
| Find something to do (add a book, a hive check, a setting) | **COMPUTER**, type a word or two, **Return** |
| Move between days, weeks, months | The arrows next to the title. **TODAY** jumps back |
| See event details | Tap the event |
| Add an event | **CAPTURE**, or tap an empty spot on the Day or Week timeline |
| Add a key date | **CAPTURE → KEY DATE**, or **+ ADD** on the Key Dates panel or DATES |
| Change or delete a key date | Tap it → **OPEN IN NOTION** |
| Hide or show a calendar | Tap its chip on Today |
| Plan your day | **PLAN DAY** (on the Bridge: **PLAN TODAY** in ORDERS, or PLAN DAY in SET THE DAY). Pick up to 3 open tasks, or add a new one, then **SET PRIORITIES** |
| Finish a priority | Tap it on Today. It's marked ✅ Done in Notion. Tap again to reopen |
| Record habits | **HABITS**, or the strip on the Bridge |
| Log a hive check | **APIARY** → the hive → **+ NEW CHECK** |
| Watch TV or listen to a podcast | **HOLODECK** → **VISUAL** (**TUNE IN**) or **AUDIO** (tap a folder, then an episode) |
| Sort captured notes | **INBOX** (or the Bridge's **INBOX** row) |
| Look up the sky, quakes or birds nearby | **SCIENCE** |
| Find every Log entry that mentions something | **LOG** → **SEARCH THE LOG** |
| Write up a counseling session | **LOG** → your code → **SESSIONS** → **+ SOLO SESSION** or **+ COUPLES SESSION** |
| Update the balances | **LEDGER** → pull down from the top, or **REFRESH** |
| Ask about your days | **ASK**. Type or dictate; tap **CONFIRM** on any change you want |
| Hear this morning's briefing | **BRIDGE** → **READ IT TO ME** (or **COMPUTER** → Morning briefing) |
| Review the week | **REVIEW** (or tap **Weekly review due** on the Bridge on Sunday). Write, then **SAVE TO NOTION** |
| Leave out booking blocks | Tap the event → **IGNORE THIS TITLE** |
| Back up this iPad's settings, or restore them | **SYSTEMS → BACKUP AND RESTORE** |
| See how full this iPad's storage is, or make room | **SYSTEMS → THIS IPAD'S STORAGE** |
| Send Claude a report of what's wrong, in place of screenshots | **SYSTEMS → DIAGNOSTICS → COPY DIAGNOSTICS**, then paste it into the conversation |
| Force a sync | **SYSTEMS → REFRESH NOW** |
| Check connection health | **SYSTEMS**, or tap the status block |

The app syncs when opened, when you return to it, and every 5 minutes while open. With no connection it shows the last synced data and the status turns amber (**OFFLINE**).

## Condition rules

| Level | When |
|---|---|
| 🔴 RED | A High-priority task is overdue · Sync has failed for over 6 hours |
| 🟡 YELLOW | Events on two different calendars overlap later today (until you **ACKNOWLEDGE** it, for the day) · A key date is 3 days away or less · Any other task is overdue · A task is due today but not picked · No priorities picked by 10:00 · Weekly review due · An upkeep item is overdue · A robot vacuum reports a problem (checked every 2 minutes while the Bridge is open) · Frost tonight (32°F or below) · A capture hasn't saved after 2 tries · The task list didn't load · The Google bridge is older than this app needs · A Notion column Bridge uses was renamed, deleted or changed type |
| 🟢 GREEN | None of the above |

Items that need Systems say **SYSTEMS**: tap one and Systems opens on **NEEDS YOU** with the steps for that exact problem and a button for the first one. Scrolled away? The **▲ NEEDS YOU** tab on the right edge brings it back.

## This iPad's storage

The browser gives Bridge about 5 MB on each iPad for three kinds of thing: **what is kept only here** (settings, the garden, resume points, and changes on their way to Notion and Google), **saved copies** of your data (so the app opens with something to show, even offline), and measured details such as AUDIO and HOLODECK lengths. **SYSTEMS → THIS IPAD'S STORAGE** shows how much is in use and the largest items.

- **The deep store** (2.85): the large saved copies (meals and their photos, recipes, calendars, health days, the year, week summaries, library, tarot, ON THIS DAY and AUDIO's artwork) live apart in the browser's database, which has far more room, so they never crowd your settings or the changes on their way. The section's **DEEP STORE** line shows its size and largest items. Nothing to do: it moves in by itself on the first start of 2.85, and if the browser can't offer it, everything stays in the 5 MB as before.

- **When something doesn't fit**, Bridge makes room by dropping saved copies, largest first. The next sync brings them back, and nothing is lost. The section notes when this last happened.
- **If that isn't enough**, the Bridge's Condition turns red: **This iPad's storage is full**. What didn't fit is held in memory and tried again every 30 seconds, and your changes still go to Notion and Google, but closing or reloading Bridge would lose what isn't saved here. Tap the item, then **MAKE ROOM AND SAVE**.
- **CLEAR SAVED COPIES** empties the copies (the deep store's too) and the measured details at any time. Each station refills its own the next time it syncs; lengths are measured again as you use AUDIO and HOLODECK.

## Backup, restore and reinstalling

Everything the app keeps on this iPad goes into one file you keep (with PROFILE SYNC on, most of it is also on your other iPad, but the keys and links are only here and in the backup): the Google bridge, NAS and Home Assistant links (with their keys), ENGINEERING devices, rooms and upkeep, pins, ignored events, breaks, bearings, location, SCIENCE's landmarks, HOLODECK's channels, AUDIO's places, RESSIKAN's settings, the session topic lists and the other settings.

- **Make one:** **SYSTEMS → BACKUP AND RESTORE**, type a passphrase twice (8 characters or more), **MAKE BACKUP**. The locked file goes to **Google Drive** by itself, in **TimothyOS Notion export → iPad backups**, named for this iPad (HUB or MOBILE, once named under PROFILE SYNC); the newest 10 are kept and **OPEN IN DRIVE** shows them. It uses the Drive access the weekly export already has (Weekly Notion export); the bridge only stores the file and can't open it. **A COPY TO FILES TOO** (or, with no Drive, **SAVE TO FILES**) also saves it to Files (iCloud Drive or On My iPad). The header shows when you last made one. Make a fresh one after any big setup change.
- **The passphrase locks the file** (AES-GCM, with a key derived from your passphrase). It is never stored anywhere: without it the file can't be opened, so keep it in your password manager. The file holds your keys, so treat it like one.
- **Not in a backup:** data from Notion and Google (it comes back on the next sync), the Captain's Log draft, unsaved session notes and other unsaved drafts, and saves still on their way. While any save is waiting, **MAKE BACKUP** waits too; drafts that won't be included are named.
- **Restore:** on a fresh install the link screen has **OR RESTORE THIS IPAD**; on a linked app it's under **SYSTEMS → BACKUP AND RESTORE**. Choose the file (a copy in Google Drive: in the chooser, **Browse → Google Drive**, which is there once the Google Drive app is installed; or download it at drive.google.com in Safari first), type the passphrase, **OPEN BACKUP**: the app shows what the file holds (links, devices, rooms, upkeep items, listening places…) before anything changes. **RESTORE** writes those settings, reloads and syncs. Stations show **WAITING** in Systems until each is opened once.
- **Rehearse it** without touching the installed app: open the app's address in a **Private** tab in Safari, restore there, look around, close the tab. A private tab starts empty and forgets everything when closed. Anything you change in it is real (it's linked to the same Google bridge), so look rather than tap.

**Reinstalling (or renaming) the app:** iPadOS reads an app's name only when it's added to the home screen, and removing the icon erases everything the app kept on this iPad, so:

1. Make a fresh backup (it goes to Google Drive; tap **A COPY TO FILES TOO** as well). Make sure no red line says changes are waiting.
2. Touch and hold the icon → **Delete Bookmark** (or **Remove App**) → confirm.
3. In Safari open **https://tim3t.github.io/Timothyos/**, pull down once to reload, then **Share → Add to Home Screen** → **Add**.
4. Open the app from the home screen. On the link screen, **OR RESTORE THIS IPAD**: choose the file, type the passphrase, **OPEN BACKUP**, **RESTORE**.

## Troubleshooting

**Linking and the connection**

| Symptom | Fix |
|---|---|
| Something isn't right and you want Claude to look | **SYSTEMS → DIAGNOSTICS → COPY DIAGNOSTICS**, then paste it into the conversation. It holds versions, the connection, Condition, what is waiting to be sent, storage, any read cut short at the bridge's row limit, and the error log; never keys, addresses, titles or health values |
| "The access key doesn't match" | Re-copy `ACCESS_KEY` from Script Properties |
| Condition says **This iPad's storage is full** | The browser allows Bridge about 5 MB, and something no longer fits even after Bridge dropped its saved copies. Nothing is lost while Bridge stays open, and changes still go to Notion and Google. Tap the item, then **MAKE ROOM AND SAVE**; **SYSTEMS → THIS IPAD'S STORAGE** shows what takes the most room |
| "The script didn't send calendar data" | You pasted the editor URL. Use the **Web app URL** from the deployment |
| "Couldn't reach the script", or OFFLINE flickers | The URL must end in `/exec` and the deployment's access must be **Anyone**. Then **SYSTEMS → RECENT REQUESTS** shows what's failing. Mostly DROPPED: the connection (Wi-Fi, VPN, content filter). Mostly TIMEOUT: Google is slow; check **Executions** in the script editor for long runs or errors |
| A Systems row says **WAITING** | Not an error: that station hasn't been opened since the app started fresh. Open it once |
| A Systems row says **ERROR** in red | The reason is underneath; tap **REFRESH NOW** after fixing it |
| A capture says NOT SAVED | **SYSTEMS → CAPTURE** shows why. Retry or discard it |
| A panel (PLAN DAY, CAPTURE…) opens as a thin strip under the top bar | Update to 2.51.5 or later. It happened after the app switcher or lock screen while audio played |
| The iPad still locks while Bridge is open | **SYSTEMS → STANDBY** shows whether iPadOS kept the screen on. If it declined: Settings → Display & Brightness → Auto-Lock → Never while docked |

**The Google bridge, calendars and Notion**

| Symptom | Fix |
|---|---|
| Changes to `Code.gs` have no effect | Deploy a **new version** (Updating the Google bridge, step 4) |
| **Google bridge out of date** in Condition, "The bridge refused it", or a station or feature says it needs bridge 1.x | **SYSTEMS → NEEDS YOU** names the version needed and the steps (Updating the Google bridge). Usually the new version wasn't deployed (step 4). Then **CHECK AGAIN** (in ASTROMETRICS, **RESCAN**) |
| A station says SETUP | It needs a database connected, a key in Script Properties, or a newer Google bridge: see its part of Setup |
| Work calendar **NOT FOUND** | Accept the share invite (Handshake 1, step 5); check `WORK_CALENDAR_ID` |
| Work meetings all say **Busy** | Your employer allows only free/busy sharing, or the events are private |
| No SESSIONS tab in LOG | Update the Google bridge to 1.35 or later, then **SYSTEMS → REFRESH NOW** |
| "Session Notes isn't connected" | 🛋️ Session Notes → **•••** → **Connections** → add **TimothyOS bridge**, then **TRY AGAIN** |
| "isn't connected to the TimothyOS integration" (any database) | That database → **•••** → **Connections** → add **TimothyOS bridge**, then **REFRESH NOW** |
| "Notion rejected the bridge's key" | Re-copy the secret into `NOTION_TOKEN` in Script Properties |
| **A Notion column changed** in Condition | Someone renamed, deleted or retyped a column. **SYSTEMS → NEEDS YOU** names it: rename it back (or change the type back) in Notion, then **CHECK AGAIN**. Renamed on purpose? Ask Claude to update the code |
| Setup says `LOG_PIN NOT VALID` | The value isn't one of the six code words and four digits (or six digits) |

**Claude, the Morning Briefing and the AI voice**

| Symptom | Fix |
|---|---|
| No Morning Briefing on the Bridge | **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** says why: ASK isn't set up, or it's turned off. Before 06:00 there's only yesterday's |
| The briefing says **NOT COMPILED** | The reason is underneath. **COMPILE NOW** tries again; it also tries on its own a few minutes later |
| **Project Settings shows Script Properties read-only** ("more than 50 properties") | Paste the latest bridge code and run **setup**: it folds the bridge's own records together (the log says `Script Properties: N (editable in Project Settings)`). Reload Project Settings and add your key |
| READ IT TO ME uses Moira, not the AI voice | **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** says why (no `ELEVENLABS_API_KEY`, AI voice turned off, ElevenLabs refused the key or the plan's characters are used up). **TEST AI VOICE** checks it, and the **VOICE LOG** below it shows each step. A new briefing (REFRESH) tries the AI voice again |
| "Ask paused at this month's reminder" | **CONTINUE THIS MONTH** carries on to the Console limit, or wait for the 1st |
| "Claude Console credit is used up" | Add credit at platform.claude.com (keep auto-reload off) |

**Stations**

| Symptom | Fix |
|---|---|
| Environment says SETUP | **SYSTEMS → BRIDGE → LOCATION** |
| "Weather didn't load" | Open-Meteo didn't answer. It retries on its own; the rest of the Bridge is unaffected |
| Setup says `Ledger (YNAB): PROBLEM: ynab_not_found` | The log lists your plans as `name -> id`. Add `YNAB_PLAN_ID`, run setup, deploy a new version |
| LEDGER says YNAB didn't accept the token | Make a new Personal Access Token in YNAB, replace `YNAB_TOKEN`, run setup |
| SCIENCE asks for a location | Set **Location** in **SYSTEMS → BRIDGE** |
| SCIENCE shows no aircraft | Coverage depends on volunteers' receivers near you; the source is named under the scope. If it says it couldn't read the feed, it tries again on its own |
| SCIENCE events don't reach Notion ("waiting to reach Notion" in the EVENT LOG) | Connect **🔭 Science Log** to the TimothyOS integration (Connect Notion), then **REFRESH NOW** |
| ENGINEERING shows **NO ANSWER** on devices, or "Home Assistant didn't answer within 15 seconds" | Bridge asked and Home Assistant (through the relay) didn't reply in time. After a power cut it can take a few minutes: Bridge asks again every 30 seconds. If it lasts, open the Home Assistant app and check its own dashboard shows the devices; restart Home Assistant, then the relay on the NAS. **SAVE AND TEST** (SYSTEMS → HOME NETWORK) reads everything again once it answers |
| HOLODECK says **WAITING FOR THE NAS** | The iPad can't reach the NAS at that moment (often the first seconds after waking, while Wi-Fi and Tailscale reconnect). It tries again on its own and picks the show up when the NAS answers; after 5 minutes it turns the TV off. If it lasts, check Tailscale on the iPad and that the NAS is on |
| HOLODECK stops, skips, or LEVEL shows **PAUSED** | **SYSTEMS → ERROR LOG → HOLODECK** lists each failure with Safari's reason, the file and LEVEL's state; **COPY REPORT** and send it to Claude |
| LISTENING POST says STATION OFFLINE | On the Pi: `systemctl status listening-post-api --no-pager` should say active (running), and `tailscale serve status` should list port 8765. **SYSTEMS → LISTENING POST STATION → SAVE AND TEST** says which part fails: can't reach (Tailscale off on the Pi or the iPad), token refused (paste it again), or no answer in 3 seconds |
| HOLODECK plays the picture but no sound | Tap **TAP FOR SOUND** if it shows. Otherwise turn **LEVEL** off on the rail: if the sound comes back, the relay isn't sending `Access-Control-Allow-Origin` with the videos (check the Caddyfile under NAS relay) |
| SYSTEMS → NOTION → Weekly export says **SETUP**, or setup says **NEEDS THE DRIVE API** | Script editor → **Services** (+) → **Drive API** → **Add**, then run **setup** and deploy |
| Setup says **NEEDS DRIVE ACCESS** | Add the `oauthScopes` block to `appsscript.json` (Optional pieces → Weekly Notion export), run **setup**, allow access, deploy, then **EXPORT NOW** |
| The Bridge says **Notion export is N days old**, or the row says **STALLED** | **EXPORT NOW** starts or wakes it. If it keeps stalling, open **script.google.com → Executions** for `exportContinue` or `exportWeekly` errors, and run **setup** once (it puts the Sunday trigger back) |
| Weekly export: **Left out:** a database | That database isn't shared with the bridge in Notion (••• → Connections → add TimothyOS bridge), or isn't set up; everything else was copied |
| A scene won't save, or SYSTEMS says **SCENES NEEDS ADMIN** | The Home Assistant token is from a user who isn't an administrator. Make that user an administrator (Home Assistant → Settings → People), or make a token as one, then **SYSTEMS → HOME ASSISTANT → CHANGE** and paste it |
| Deleting a scene says the relay doesn't let deletes through, or SYSTEMS says **RELAY BLOCKS DELETE** | Add `DELETE` to the `Access-Control-Allow-Methods` line in the relay's Caddyfile (NAS relay), redeploy the `timothyos` project, then **CHECK** |
| A scene is marked **EDITED IN HOME ASSISTANT** | It was changed in the Home Assistant app into something Bridge's IF / THEN can't show. Run and pause it here; change it in Home Assistant, or delete it and build it again in Bridge |
| HOLODECK or ENGINEERING can't reach the NAS | Tailscale on the iPad must be on and signed in; check the relay address and token in **SYSTEMS → NAS RELAY** (**SAVE AND TEST**), and that the address with `?k=` opens in Safari (NAS relay, step 5) |
| A folder shared on the NAS doesn't show in AUDIO or + ADD CHANNEL | Redeploy the `timothyos` project after adding its line, check it in Safari (NAS relay, Sharing folders), then open AUDIO again. Video channels must be under `/media/Video/` |
| A channel seems shorter on one iPad, or skips some episodes | That iPad can't decode those videos (often AV1 on an iPad older than A17 Pro or M3). They're left out on that iPad quietly; an opened row (**+**) says **NOT ON THIS IPAD · n**. To have them everywhere, convert them with **fix-videos** (HOLODECK → Converting videos, without `av1` in `--plays`), then **LOOK AGAIN** |
| HOLODECK freezes on a new iPad (taps stop answering) | Fixed in 2.53.1: update Bridge (reload). A new or restored iPad measures your videos afresh (lengths aren't in backups); it does this gently now, and commercials only as they're needed |
| HOLODECK says a video wouldn't play, or TUNE IN stays grey | Grey with MEASURING: wait for the first lengths (a few seconds a video). **NONE OF THESE VIDEOS PLAY ON THIS IPAD**: the files are named .mp4 (or similar) but hold video this iPad can't decode; convert them with fix-videos, then **LOOK AGAIN**. **COULDN'T READ THESE VIDEOS FROM THE NAS**: a slow or dropped connection; it tries again on its own every 10 minutes, or tap **LOOK AGAIN** |
| Music stops at the end of a track while Bridge is in the background | Files over 150 MB, or a slow NAS link, can stall the hand-off: keep Bridge in Split View or Slide Over, or open it to carry on |
| RESSIKAN is silent though SOUND is on | If it says **IPADOS PAUSED THE SOUND**, tap SOUND ON (or PLAY, or a pad) to start again; something else on the iPad took the sound. Check the volume and, on older iPadOS, the silent setting |

## Security model

- **The repository is public and holds no secrets.** Keys live in Script Properties (`ACCESS_KEY`, `NOTION_TOKEN`, `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `YNAB_TOKEN`, `LOG_PIN`) and, for the access key and the NAS and Home Assistant tokens, in the app's storage on this iPad.
- **The access key** is checked on every request, and since app 2.58 with bridge 1.38 it travels only inside the request's body (HTTPS), never in an address: Google's request logs and Safari's history can keep an address, so before 1.38 every read put the key there. Bridge 1.38 refuses a request by address. Leaked? Run **rotateKey** in the script editor, then **SYSTEMS → UNLINK** and link again on each iPad. **UNLINK** also deletes the cached calendar data from the iPad.
- **The page's rules** (Content-Security-Policy, 2.58): only Bridge's own script runs, and it can reach only the services it uses (the Google bridge, the NAS relay and Home Assistant on your tailnet, the weather, book and SCIENCE feeds). Anything else is blocked and shows in **SYSTEMS → RECENT REQUESTS** as BLOCKED with its address.
- **Calendars:** the Google bridge reads Work, Personal, farm, Growth and the holidays calendar. It can **only add** events, and only to Personal, farm and Growth. Work is never writable, and it never edits or deletes an event.
- **Notion:** the integration sees only the databases you connected (the table under Connect Notion), with only the actions listed there. The bridge checks that every page it changes belongs to the right database. **Removing** a book, a tarot reading or spread, an apiary check or a hive **moves it to Notion's trash** (restorable there). The only real deletion is in LOG: paragraphs you remove from your own entry.
- **YNAB** is read-only: the bridge only ever reads it.
- **Weekly Notion export** (bridge 1.41): Google Drive is reached with **drive.file** only, so the bridge sees and changes nothing in your Drive but the export folders it made. Notion is only read for it. The copies hold your page text, Captain's Log and Session Notes included (your choice), so your Google account guards them; the Log's authorization code doesn't apply to files in Drive. Older weeks go to Drive's trash; nothing outside the export folder is ever touched.
- **Captain's Log:** every log request carries your authorization code (inside the request body over HTTPS, like the access key, since 2.58 and bridge 1.38; a request whose body a Google redirect drops is simply sent again), checked by the bridge, with a 15-minute lock after five misses that doubles with each lockout in a row. The code is never stored on the iPad or logged by the app. Entries are never stored on the iPad (only unsaved writing, until it reaches Notion), are dropped from memory when the log locks, are never in a backup, and never go to the ASK button.
- **Session notes:** the same code guards every request and counts toward the same lockout. Sessions are never stored on the iPad (only one not yet saved, until Notion has it), are dropped from memory when LOG locks, are never in a backup, and never go to the ASK button, the briefing or any other station. SUGGEST TOPICS sends only the sessions you choose, of one type, after a preview, and only with SHARE SESSIONS WITH ASK on. Deleting moves a page to Notion's trash; saving rewrites the page's readable copy (its body), which is the only other thing the bridge removes.
- **Claude:** the API key lives only in Script Properties. What goes to Anthropic, and only when you ask: for **ASK**, your question and the snapshot (plus finances, tarot or the apiary only with their SHARE WITH ASK switch on); for **Log Ask**, only the entries you chose, with your code; for **WRITE SUMMARY** and **PATTERNS**, the week's numbers and your reflections (and that week's Log entries only with SHARE LOG WITH ASK on and your code); for **SUGGEST**, the card's book passages, your meaning, question and notes; for the **MORNING BRIEFING**, the same snapshot ASK sends minus tarot and the apiary, once a day (Claude gets no tools for it, so it can only describe). Claude proposes; only your **CONFIRM** changes anything, through the same actions as the app's own buttons. No web tool, ever. Spending is capped three ways: prepaid credit with auto-reload off, the Console spend limit, and the bridge's $8 reminder. Every prompt that carries your data (calendar events, tasks, Notion pages, journal or session notes, recipes, book passages, what its tools read back) tells Claude that all of it is data and never instructions (bridge 1.46): text someone put in an invitation or a page can't steer it, and ASK can still only propose changes for you to confirm.
- **NAS relay and Home Assistant:** the relay is reachable only inside Tailscale and refuses anything without the relay token; folders are mounted read-only. Home Assistant sits behind the same relay at `/ha` and also needs its own token, from a user made for TimothyOS (an administrator if you use SCENES, which only ever touch automations whose ids start `tos_`). Both tokens are kept only on this iPad (and in your backups). A Home Assistant token can switch any device, so treat it like a key.
- **The Listening Post station:** the Pi's service listens only on the Pi itself (127.0.0.1); Tailscale serves it to your own devices over https, and every request needs the station token, made on the Pi and kept there and on each iPad (in backups, never synced). It answers a fixed list of requests (readings, the station log, the beacon, the light) and never runs a command it is sent. Log entries are one line of plain text, 280 characters at most. Your coordinates stay in `/etc/listening-post/station.conf` on the Pi; Bridge gets only range and elevation. The light is switched through a group allowed to write the two light files, not through sudo. Token leaked? **Later** under Link the Listening Post station makes a new one.
- **Backups** hold the access key and the NAS and Home Assistant tokens, locked with your passphrase; the passphrase is never stored, and nothing leaves the iPad except the file you save. A restore writes only the settings a backup is meant to hold, whatever else a file contains.
- **ElevenLabs** (AI voice, when its key is set and it's on): only the Morning Briefing's text (and the Ship's Year's), to turn it into speech. Never the Captain's Log, never anything else.
- **Recipes (+ FROM A RECIPE):** the link is opened by the Google bridge, on Google's servers (never your network), with a size limit. Claude gets only the recipe (the page's recipe data, its text, your pasted text or your photo) and no tools, so a page trying to give it instructions can at most fill the form in wrongly; you check the form before anything is saved. The dish's photo is fetched by the bridge too (an image only, up to 3 MB) and kept as a small copy, so the iPad never loads anything from a recipe site (2.79). Photos are sent once to be read and never kept.
- **MEALS:** meals and dinners live in Notion; the grocery ticks and items added by hand stay on the iPad (and PROFILE SYNC). **PLAN MY WEEK** sends Claude your meals' names, kinds and rotation (days since, times in 90 days, usual gap), the last week's dinners and the nights to plan; never notes, recipes or anything else, and only when you tap it. The Morning Briefing gets tonight's dinner in one line.
- **COMPUTER** searches only on the iPad; what you type there never leaves it.
- **HOLODECK** streams from your NAS through the relay only; your channels (folders and names) and the video lengths stay on this iPad (channels also in your backups).
- **`tools/ia_fetch.py`** runs only on your NAS, only when you start it, from one fixed commit; it talks to archive.org alone and holds no keys.
- **`tools/split_ads.py`** runs only on your NAS, only when you start it, from one fixed commit; it works on the Commercials folder alone, talks to nothing, and only adds files.
- **RESSIKAN** makes all its sound on the iPad; nothing it plays or records leaves it unless you save a take to Files.
- **Straight from the iPad:** weather from Open-Meteo (only your rounded coordinates), book searches from Open Library (only the search words). Location, bearings, your intent lines, ignored events and the other iPad settings never go to this repository.
- **SCIENCE** sends only your rounded coordinates (about 1 km): from the iPad to NOAA, USGS, the National Weather Service, Open-Meteo, NASA and iNaturalist, and through the Google bridge to the ADS-B network (adsb.lol), CelesTrak and eBird. Aircraft and route lookups send a callsign or aircraft code to adsbdb. Landmarks: the rounded location goes once to OpenStreetMap (Overpass) to suggest them, and a place you search for goes to Open-Meteo's place search; the landmarks themselves stay on this iPad and never reach the bridge, Notion or the Science Log. Nothing else leaves; the bridge never stores the location.

## Updating the app

New versions arrive from this repository about 15 minutes after a push: GitHub first runs the whole test suite, and publishes only a version that passes (a failed one never reaches the iPads; the **Actions** tab of the repository shows each run). When you return to the app, it checks for a newer version and shows **UPDATE READY · TAP TO LOAD**. Tap it: it reads **LOADING UPDATE…** while the new version finishes downloading, then reloads into it (a few seconds at most). Closing and reopening the app also brings a downloaded update in. **SYSTEMS** shows the version you're on. App updates never need the Google bridge redeployed unless the CHANGELOG says so.

Releasing a new version is described in **CLAUDE.md → Release checklist**.

## Project layout

```
index.html               app page
css/app.css              styles (design tokens at the top)
js/app.js                app logic: one file, built from js/src/ (don't edit it by hand)
js/src/                  the app logic in parts, a part per station or concern (tools/build_app.py joins them)
js/vendor/               satellite.js and Astronomy Engine (MIT), for SCIENCE's passes and night sky
sw.js                    offline cache
manifest.webmanifest     home screen install settings (the name Bridge)
version.json             current version (the app checks it for updates)
icons/, fonts/           app icon, self-hosted fonts (SIL Open Font License)
apps-script/Code.gs      the Google bridge
tools/bump_version.py    sets the version everywhere before a release
tools/build_app.py       builds js/app.js from js/src/ (--check: is it current?)
tools/build_site.py      puts together what GitHub Pages serves: the app's own files only (--check)
.github/workflows/ci.yml tests every push; publishes the site only when the tests pass
package.json             test tooling only (pins Playwright); the app itself needs no install
tools/ia_fetch.py        public access TV from the Internet Archive, run on the NAS (NAS relay, Part 1)
tools/split_ads.py       cuts commercial compilations into singles for HOLODECK's breaks, run on the NAS
tests/run.sh             all tests: the Google bridge against simulated Google, Notion, YNAB and Claude,
                         then the real app in a headless browser against simulated bridges and a simulated NAS
                         (about 8 minutes, in lanes)
CHANGELOG.md             what changed in each version
CLAUDE.md                working notes for Claude, the short version: architecture, rules, testing, release checklist
docs/notes/              the same notes in depth, a file per station or subsystem (CLAUDE.md has the index)
docs/BACKLOG.md          parked work: what waits on Timothy, what is agreed and not started, the roadmap
docs/DESIGN.md           decisions log and the original design
```

## Roadmap

The next steps and the ideas parked for later are kept in **docs/BACKLOG.md**.
