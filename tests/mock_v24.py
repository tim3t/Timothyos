# Simulated bridge 1.25 (after ?action=tbmode&on=1): tarot books with placeholder passages (never real book text), IMPORT BOOKS in steps, scripted SUGGEST.
# Simulated bridge 1.24: mock_v23 plus Tarot (readings, the week's card, meanings, spreads; invented, dated relative to today). Port 8105.
# Simulated bridge 1.23: mock_v22 plus a linked Growth calendar (area "hobby"), an hour every evening, and holidays (invented dates relative to today). Port 8104.
# Simulated bridge 1.16/1.17: everything in 1.14, plus Captain's Log search and its index (invented sample entries), and
# (after ?action=pincode) a code-word authorization like OMEGA-1701 with timed lockouts. Port 8103.
import json, datetime as dt
import os as _os, re as _re
# The bridge version every answer reports: the one in Code.gs, so the app (2.38) sees an up-to-date bridge. e2e49 lowers it (setversion).
BV = _re.search(r"var VERSION = '([\d.]+)'", open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "..", "apps-script", "Code.gs")).read()).group(1)
VER = {"v": BV}
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
from zoneinfo import ZoneInfo
TZ = ZoneInfo("America/Chicago"); KEY = "k" * 64
def ev(area, d, sh, sm, eh, em, title, busy=False, loc=""):
    s = dt.datetime(d.year, d.month, d.day, sh, sm, tzinfo=TZ); e = dt.datetime(d.year, d.month, d.day, eh, em, tzinfo=TZ)
    return {"id": f"{area}:{title}:{s.timestamp()}", "area": area, "title": title or "Busy", "busy": busy, "allDay": False, "location": loc,
            "start": s.astimezone(dt.timezone.utc).isoformat().replace("+00:00","Z"), "end": e.astimezone(dt.timezone.utc).isoformat().replace("+00:00","Z")}
def events(f, t):
    out = []; d = dt.datetime.fromtimestamp(f/1000, TZ).date(); end = dt.datetime.fromtimestamp(t/1000, TZ).date()
    while d < end:
        wd = d.weekday()
        if wd < 5:
            out.append(ev("work", d, 8, 30, 9, 0, "Standup"))
            if wd in (0, 2): out.append(ev("work", d, 10, 0, 11, 0, "Roadmap review", loc="Zoom"))
            if wd == 1: out += [ev("work", d, 13, 0, 14, 30, "Sprint planning"), ev("work", d, 14, 0, 15, 0, "", busy=True)]
            if wd == 3: out.append(ev("work", d, 15, 0, 16, 0, "Vendor call"))
            out.append(ev("work", d, 12, 0, 13, 0, "Out of office — Lunch"))   # 2.23: a break, kept despite the ignored "Out of office"
            if wd == 2: out.append(ev("work", d, 16, 0, 16, 30, "Out of office"))   # stays ignored
        if wd == 1: out.append(ev("personal", d, 13, 30, 14, 0, "Pharmacy pickup"))
        if wd == 1: out.append(ev("personal", d, 18, 0, 19, 30, "Dinner with Sam", loc="Luna Cafe"))
        if wd == 5: out.append(ev("personal", d, 7, 0, 13, 0, "Saturday market"))
        if wd == 6: out.append(ev("personal", d, 15, 0, 16, 0, "Call Mom"))
        if wd == 5:  # a 48-hour work block over the weekend that only exists to stop bookings
            s0 = dt.datetime(d.year, d.month, d.day, 0, 0, tzinfo=TZ); e0 = s0 + dt.timedelta(days=2)
            out.append({"id": f"work:away:{d}", "area": "work", "title": "Away block (auto-decline)", "busy": False, "allDay": False, "location": "",
                        "start": s0.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z"), "end": e0.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z")})
        if wd == 1: out.append(ev("farm", d, 16, 0, 17, 30, "Hive inspection"))
        if wd == 5: out.append(ev("farm", d, 14, 0, 16, 0, "Bed prep"))
        out.append(ev("hobby", d, 20, 0, 21, 0, "Evening reading"))
        if d.day == 8: out.append({"id": f"personal:allday:{d}", "area": "personal", "title": "Garlic planting window", "busy": False, "allDay": True, "location": "", "start": str(d), "end": str(d + dt.timedelta(days=2))})
        if d.day == 16: out.append({"id": f"work:allday:{d}", "area": "work", "title": "Q4 planning offsite", "busy": False, "allDay": True, "location": "", "start": str(d), "end": str(d + dt.timedelta(days=1))})
        d += dt.timedelta(days=1)
    if FAMILY["on"]:   # 2.67 (bridge 1.42): an invented trip from this week's Friday to next Monday, and a school concert on Wednesdays
        today = dt.datetime.now(TZ).date(); fri = today - dt.timedelta(days=today.weekday()) + dt.timedelta(days=4)
        s0, e0 = dt.datetime.fromtimestamp(f/1000, TZ).date(), dt.datetime.fromtimestamp(t/1000, TZ).date()
        if fri < e0 and fri + dt.timedelta(days=4) > s0:
            out.append({"id": "family:trip", "area": "family", "title": "Sample trip", "busy": False, "allDay": True, "location": "", "start": str(fri), "end": str(fri + dt.timedelta(days=4))})
        d = s0
        while d < e0:
            if d.weekday() == 2: out.append(ev("family", d, 18, 0, 19, 30, "School concert"))
            d += dt.timedelta(days=1)
    return out
FAMILY = {"on": 0}   # ?action=familymode&on=1
def cals(): return CALS + ([{"area": "family", "ok": True, "name": "Family"}] if FAMILY["on"] else [])
CREATED = []
import uuid
def T(title, status, pri, area, due=None, focus=None):
    return {"id": uuid.uuid4().hex, "url": "", "title": title, "status": status, "priority": pri, "area": area, "due": due, "focus": focus}
TASKS = [
  T("Order spring bulbs", "⬜ To Do", "🔴 High", "🌿 Hollow Oak Farm", "2026-10-04", "2026-10-05"),
  T("Send Q4 deck draft", "🔄 In Progress", "🟡 Medium", "🎯 Work Desk", "2026-10-08"),
  T("Sugar syrup for Hive 2", "⬜ To Do", "🔴 High", "🐝 Bee Yard", "2026-10-06"),
  T("Book furnace service", "⬜ To Do", "🟢 Low", "🏡 House Upkeep", "2026-10-02"),
  T("Renew passport", "🚫 Blocked", "🟡 Medium", "🏡 House Upkeep"),
  T("Read chapter 4", "⬜ To Do", "🟢 Low", "🌱 Growth Lab"),
  T("Renew registration", "✅ Done", "🟢 Low", "🏡 House Upkeep", "2026-10-01", "2026-10-06"),
  T("Plan Saturday market display", "⬜ To Do", None, "🌿 Hollow Oak Farm", "2026-10-20"),
]
AREAS = ["💰 Finances", "👨‍👩‍👧‍👦 Kin", "🌱 Growth Lab", "🌿 Hollow Oak Farm", "🐝 Bee Yard", "🙏 Quiet Hours", "🏥 Health", "🎯 Work Desk", "🏡 House Upkeep"]
PRIS = ["🔴 High", "🟡 Medium", "🟢 Low"]
TCIDS = {}
def KDt(title, start, end=None, area=None, typ=None, yearly=False, notes=""):
    return {"id": uuid.uuid4().hex, "url": "https://www.notion.so/" + uuid.uuid4().hex, "title": title, "start": start, "end": end, "area": area, "type": typ, "yearly": yearly, "notes": notes}
# 2026-11-12: dates still ahead are set from today, so the passing of real time can't make them collide with a test's
# expectations (see mock_v23, D79). Both stay well after anything a test puts within a few days.
_KD0 = dt.date.today()
_KDAHEAD = lambda n: (_KD0 + dt.timedelta(days=n)).isoformat()
_KDBDAY = (_KD0 + dt.timedelta(days=25)).strftime("%m-%d").replace("02-29", "03-01")
KDATES = [
  KDt("First frost risk", "2026-10-12", None, "🌿 Hollow Oak Farm", "⏰ Deadline", False, "Cover the dahlias the night before"),
  KDt("Mom's birthday", "1958-" + _KDBDAY, None, "👨‍👩‍👧‍👦 Kin", "🎂 Birthday", True),
  KDt("Garlic planting window", "2026-10-01", "2026-10-25", "🌿 Hollow Oak Farm", "🌦️ Window"),
  KDt("Q4 roadmap due", "2026-10-30", None, "🎯 Work Desk", "⏰ Deadline"),
  KDt("Mite treatment", _KDAHEAD(20), None, "🐝 Bee Yard", "🔔 Reminder"),
  KDt("Old past thing", "2026-09-01", None, "🏡 House Upkeep", "📍 Event"),
]
KTYPES = ["⏰ Deadline", "🌦️ Window", "🎂 Birthday", "💍 Anniversary", "📍 Event", "🔔 Reminder"]
DCIDS = {}
RPOSTS = []; UNSHARED = []
def R(week, title, hw, hp, done, picked, kept, well, drained, focus, bearing, by):
    return {"id": "rev-" + week, "url": "https://www.notion.so/rev" + week.replace("-", ""), "saved": week + "T21:00:00Z", "week": week, "title": title,
            "wentWell": well, "drained": drained, "nextFocus": focus, "bearing": bearing, "intents": "", "byArea": by, "summary": "",
            "hoursWork": hw, "hoursPersonal": hp, "hoursFarm": None, "hoursHobbies": None, "tasksDone": done, "picked": picked, "pickedDone": kept}
# saved history (sample data): weeks 39, 38, 37 and 35 saved, 36 skipped; 40 (last week) is due, 41 in progress
REVIEWS = {
  "2026-09-21": R("2026-09-21", "Week 39 · 21 to 27 Sep", 36, 8, 7, 5, 4, "Shipped the deck two days early", "Evening calls", "Hive winter prep", "Kept mornings for deep work", "Work Desk 4 · Bee Yard 2 · House Upkeep 1"),
  "2026-09-14": R("2026-09-14", "Week 38 · 14 to 20 Sep", 41, 6, 5, 6, 3, "The launch held", "Back-to-back meetings", "Protect two evenings", "Said no to one extra call", "Work Desk 3 · Health 2"),
  "2026-09-07": R("2026-09-07", "Week 37 · 07 to 13 Sep", 38, 10, 9, 5, 5, "Every pick done", "Late nights", "Launch prep", "Walked every morning", "Work Desk 5 · Bee Yard 3 · Health 1"),
  "2026-08-24": R("2026-08-24", "Week 35 · 24 to 30 Aug", 33, 7, 4, 6, 2, "Honey harvest", "Evening calls again", "Fewer picks, finished", "", "Bee Yard 3 · Work Desk 1"),
}
QUEUE = [
  {"id": "q1", "title": "New glasses", "cost": 280, "priority": 10, "note": "Prescription changed in August", "link": "", "bought": None, "created": "2026-10-01"},
  {"id": "q2", "title": "Honey extractor", "cost": 450, "priority": 20, "note": "", "link": "https://example.com/extractor", "bought": None, "created": "2026-10-02"},
  {"id": "q3", "title": "Rain barrels", "cost": None, "priority": 30, "note": "", "link": "", "bought": None, "created": "2026-10-03"},
  {"id": "q4", "title": "Hive tool", "cost": 25, "priority": 5, "note": "", "link": "", "bought": "2026-09-20", "created": "2026-09-01"}]
QCIDS = {}; QPOSTS = []
BATCHES = []
PIN = "135790"; CODE = []; LOCKS = [0]; LOGFAIL = [0]; FLAKY = [0]; NOKEY = [0]; LOGVIA = []; LOGSAVES = []; LOGACTS = []
LOG = {"2026-10-05": "Planted the garlic.\n\nQuiet evening.", "2026-09-14": "A September page. Homework with the kids after supper, then the long division sheet.", "2026-10-01": "Added in Notion with a photo.", "2025-11-13": "The very first page.",
       "2026-09-02": "First homework night of the school year. The kids groaned; I did too.\n\nLater: more homework, a spelling list this time.", "2025-12-04": "No homework tonight, so we watched a film.", "2025-11-20": "Homeworks and chores. Busy.", "2024-03-11": "Helped with homework. Science fair poster."}
LEDGERCALLS = []; YCACHE = []; YAT = ["2026-10-10T20:00:00-05:00"]
UNINDEXED = ["2024-03-11", "2025-11-13", "2025-11-20"]; IDXRUNS = []; LOGASKS = []; INSIGHTS = []
LOGOTHER = {"2026-10-01"}
# LOG → SESSIONS (bridge 1.35): invented counseling sessions, behind the same code as the log.
PROF = {"cap": 0, "items": {}, "rev": 0, "puts": [], "fail": ""}   # 2.54: profile sync (bridge 1.36), off unless profmode cap=1
UPK = {"cap": 0, "items": [], "saves": [], "removes": [], "fail": ""}   # 2.54: Upkeep in Notion
TF = {"cap": 0, "people": [], "saves": [], "contacts": [], "removes": [], "reads": 0, "fail": ""}   # 2.103: TEN FORWARD people in Notion (bridge 1.58)
MED = {"cap": 0, "sessions": [], "saves": [], "removes": [], "reads": 0, "fail": "", "guide": 0, "gfail": "", "gslow": 0, "gasks": []}   # 2.99: guide = the meditationguide capability (bridge 1.57)   # 2.96: OBSERVATION LOUNGE sessions in Notion (bridge 1.55)
# 2.59 (bridge 1.39): MEALS. ?action=mealmode&cap=1&seed=1 turns it on with invented meals and dinners around today.
def _png(w, h):
    import zlib, struct, base64
    raw = b"".join(b"\x00" + b"".join((b"\xc8\x84\x44" if x < w // 2 else b"\xff\xff\xff") for x in range(w)) for y in range(h))
    ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")).decode()
PIC = _png(80, 60)   # a recipe's picture as the bridge returns it (1.46)
# 2.81 (bridge 1.48): ON THIS DAY, off unless ?action=otdmode&cap=1. Invented history around today's date in past years:
# last year on the date itself; two years back only in the week around it; four years back on the date. empty=1: none.
OTD = {"cap": 0, "empty": 0, "reads": 0}
def otd_years(today, n):
    t = dt.date.fromisoformat(today); out = []
    for y in range(1, n + 1):
        try: d = t.replace(year=t.year - y)
        except ValueError: d = t.replace(year=t.year - y, day=28)
        iso = lambda k: (d + dt.timedelta(days=k)).isoformat()
        r = {"year": d.year, "date": d.isoformat(), "from": iso(-3), "to": iso(3), "events": [], "tasks": [], "dinners": [], "checks": [], "books": [], "tarot": [], "review": None, "habits": []}
        if not OTD["empty"] and y == 1:
            r["events"] = [{"date": iso(0), "area": "farm", "title": "Sample hay delivery", "allDay": False, "time": "10:00"}, {"date": iso(0), "area": "personal", "title": "Sample dentist", "allDay": False, "time": "15:30"}]
            r["tasks"] = [{"date": iso(0), "title": t2, "area": "Sample Home"} for t2 in ("Clean the gutters", "Order winter feed", "Swap the furnace filter")]
            r["dinners"] = [{"date": iso(0), "name": "Sample white chili"}]
            r["checks"] = [{"date": iso(0), "hive": "Hive One", "did": "Winter wrap on", "honey": None}]
            r["habits"] = [{"date": iso(0), "med": False, "walk": True, "water": 2.5}]
        if not OTD["empty"] and y == 2:
            r["events"] = [{"date": iso(-2), "area": "hobby", "title": "Sample woodworking class", "allDay": False, "time": "18:00"}]
            r["books"] = [{"date": iso(-2), "title": "The Sample Orchard", "rating": 4}]
            r["review"] = {"week": iso(-3), "wentWell": "The garden beds got mulched before the cold"}
        if not OTD["empty"] and y == 4:
            r["events"] = [{"date": iso(0), "area": "family", "title": "Sample school concert", "allDay": False, "time": "14:00"}]
            r["tarot"] = [{"date": iso(0), "spread": "Weekly spread", "cards": [{"id": "M17", "rev": False}]}]
        out.append(r)
    return out
MEAL = {"cap": 0, "meals": [], "dinners": [], "posts": [], "plans": 0, "full": {}}   # 2.60: full = recipes saved as page bodies
def meal_day(off):
    import datetime as _dt
    from zoneinfo import ZoneInfo
    return (_dt.datetime.now(ZoneInfo("America/Chicago")).date() + _dt.timedelta(days=off)).isoformat()
def meal_seed():
    I = lambda *x: [{"n": a, "a": b, "have": bool(c[0]) if c else False} for a, b, *c in x]
    MEAL["meals"] = [
        {"id": "m-tacos", "page": "pg-tacos", "name": "Sample tacos", "kind": "Beef + Pork", "ing": I(("Ground beef", "Meat + Fish"), ("Tortillas", "Bakery"), ("Onion", "Produce"), ("Rice", "Pantry", 1)), "recipe": "", "notes": "", "retired": False},
        {"id": "m-soup", "page": "pg-soup", "name": "Sample soup", "kind": "Meatless", "ing": I(("Lentils", "Pantry"), ("Onion", "Produce"), ("Carrots", "Produce")), "recipe": "https://example.com/soup", "notes": "", "retired": False},
        {"id": "m-fish", "page": "pg-fish", "name": "Sample fish", "kind": "Fish", "ing": I(("Cod", "Meat + Fish"), ("Lemons", "Produce")), "recipe": "", "notes": "", "retired": False},
        {"id": "m-pasta", "page": "pg-pasta", "name": "Sample pasta", "kind": "Beef + Pork", "ing": I(("Spaghetti", "Pantry"), ("Ground beef", "Meat + Fish")), "recipe": "", "notes": "", "retired": False},
        {"id": "m-curry", "page": "pg-curry", "name": "Sample curry", "kind": "Chicken", "ing": I(("Chicken thighs", "Meat + Fish"), ("Coconut milk", "Pantry")), "recipe": "", "notes": "", "retired": False}]
    MEAL["full"]["m-curry"] = {"lines": ["1 lb chicken thighs", "1 can coconut milk"], "steps": ["Brown the chicken.", "Add the coconut milk and simmer."], "servings": "4", "time": "40 min", "source": "https://curry.example/sample", "extra": ["A sample note kept in the page"]}   # 2.89: a page with a recipe, and other text
    ate = [(-2, "m-tacos"), (-9, "m-tacos"), (-16, "m-tacos"), (-60, "m-soup"), (-90, "m-soup"), (-5, "m-fish"), (-20, "m-pasta"), (-3, "out")]
    MEAL["dinners"] = sorted([meal_dinner(meal_day(o), "eaten", "out" if m == "out" else "meal", None if m == "out" else m) for o, m in ate] + [meal_dinner(meal_day(1), "planned", "meal", "m-fish")], key=lambda d: d["date"])
def meal_dinner(date, status, kind, meal):
    m = next((x for x in MEAL["meals"] if x["id"] == meal), None)
    return {"date": date, "status": status, "kind": kind, "meal": meal if kind == "meal" else None, "name": m["name"] if m else ("Leftovers" if kind == "leftovers" else "Eating out"), "note": ""}
NEWS = {"cap": 0, "fail": 0, "n": 0}
# 2.65 (bridge 1.41): the weekly Notion export's status. ?action=exportmode&cap=1&state=none|ok|old|failed|running|stalled|unscheduled[&err=code]
# [&nowerr=code makes EXPORT NOW fail] [&finish=1 ends a run well]. Nothing real is exported here.
EXPORT = {"cap": 0, "st": None, "now": 0, "nowerr": ""}
BKD = {"cap": 0, "fail": "", "saves": []}   # 2.91: iPad backups to Drive (bridge 1.53), off unless bkdmode cap=1
def exp_last(days, ok=True, err=""):
    t = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days)).isoformat()
    return {"ok": True, "at": t, "done": t, "name": "2026-11-01 03.00", "folder": "fold-1", "root": "root-1", "pages": 1234, "bytes": 5400000, "dbs": 15, "of": 16, "failed": ["Tarot Books (notion_not_shared)"], "runs": 3} if ok else {"ok": False, "at": t, "error": err}
def exp_state(name, err):
    run = lambda stalled: {"since": dt.datetime.now(dt.timezone.utc).isoformat(), "db": "Captain's Log", "n": 5, "of": 16, "pages": 230, "stalled": stalled}
    last = None if name in ("none", "unscheduled") else exp_last(15) if name == "old" else exp_last(0, False, err or "drive_scope") if name == "failed" else exp_last(2)
    return {"weekly": name != "unscheduled", "keep": 12, "last": last, "running": run(name == "stalled") if name in ("running", "stalled") else None}   # 2.56: headlines for the briefing (bridge 1.37), off unless newsmode cap=1
NEWS_ITEMS = [{"title": "Sample council approves the new river crossing", "link": "https://www.politico.com/news/2026/11/02/sample-crossing-1", "at": "Mon, 02 Nov 2026 15:00:00 -0500"},
              {"title": "Sample storm brings early snow to the plains", "link": "https://www.politico.com/news/2026/11/02/sample-snow-2", "at": "Mon, 02 Nov 2026 14:00:00 -0500"},
              {"title": "A third sample headline", "link": "https://www.politico.com/news/2026/11/02/third-3", "at": "Mon, 02 Nov 2026 13:00:00 -0500"}]
def prof_put(items):
    ch = 0
    for k, it in items.items():
        cur = PROF["items"].get(k)
        if k == "tos.plays.v1" and cur and isinstance(cur.get("v"), dict) and isinstance(it.get("v"), dict):
            v = dict(cur["v"])
            for pk, e in it["v"].items():
                if isinstance(e, dict) and (pk not in v or e.get("at", 0) > (v[pk] or {}).get("at", 0)): v[pk] = e
            PROF["items"][k] = {"v": v, "at": max(cur.get("at", 0), it["at"]), "by": it.get("by", "") if it["at"] >= cur.get("at", 0) else cur.get("by", "")}; ch += 1
        elif not cur or it["at"] > cur.get("at", 0): PROF["items"][k] = {"v": it.get("v"), "at": it["at"], "by": it.get("by", "")}; ch += 1
    if ch: PROF["rev"] += 1
SES = {"cap": 0, "list": [], "posts": [], "suggests": [], "nexts": [], "fail": "", "n": 0}
def ses_seed():
    SES["n"] = 0; SES["posts"].clear(); SES["suggests"].clear(); SES["nexts"].clear(); SES["fail"] = ""
    def mk(t, d, **k):
        SES["n"] += 1
        base = {"id": "ses-" + str(SES["n"]).zfill(28), "url": "https://www.notion.so/ses" + str(SES["n"]), "type": t, "day": d, "where": "", "felt": "", "arriving": None, "leaving": None, "next": None,
                "landed": "", "phrase": "", "nextTime": "", "topics": [], "onMind": "", "practice": [], "carried": [], "saved": "2026-10-28T12:00:00Z"}
        base.update(k); return base
    SES["list"] = [
        mk("solo", "2026-10-22", where="In person", arriving=2, leaving=3, felt="Heavy but useful", onMind="A loud week at the bench.", topics=[{"name": "STRESS + WORK", "note": "Saying yes before checking the plate."}, {"name": "BOUNDARIES", "note": "Practised a script."}],
           landed="A fast yes dodges the discomfort of letting someone down.", phrase="Check the plate first.", practice=["Pause one breath before agreeing", "Phone out of the bedroom three nights"], carried=[{"text": "Note one thing done well each evening", "did": "y"}], nextTime="How the pause went.", next="2026-11-05"),
        mk("solo", "2026-10-08", where="Video", arriving=3, leaving=3, felt="Steady", topics=[{"name": "MOOD", "note": "Flat rather than sad."}], landed="Flat follows weeks of only urgent things.", practice=["Note one thing done well each evening"]),
        mk("solo", "2026-07-23", arriving=4, leaving=4, topics=[{"name": "GOALS + DIRECTION", "note": ""}], landed="Fewer things, done properly."),
        mk("solo", "2025-11-20", arriving=3, leaving=4, topics=[{"name": "FAMILY OF ORIGIN", "note": "Holiday plans."}], landed="I can choose how long I stay."),
        mk("couples", "2026-10-14", where="In person", arriving=3, leaving=4, felt="Lighter", topics=[{"name": "CONFLICT + REPAIR", "note": "The weekend argument."}, {"name": "ROLES + LOAD", "note": "Who tracks the calendar."}],
           landed="It is about who carries the planning.", practice=["Sunday ten-minute check-in"], nextTime="The holidays.")]
ses_seed()
def ses_clean(x):
    if x.get("type") not in ("solo", "couples") or not str(x.get("day", ""))[:4].isdigit(): return None
    for k in ("arriving", "leaving"):
        v = x.get(k)
        if v is not None and v not in (1, 2, 3, 4, 5): return None
    if len(x.get("topics") or []) > 20: return None
    return x
def sesact(act, b):
    if SES["fail"] and act != "logsessions": return dict(zip(("ok", "error", "ncode"), [False] + SES["fail"].split(":", 1)))   # "notion_error:validation_error": Notion's own code too (bridge 1.53)
    if act == "logsessions": return {"ok": True, "sessions": sorted(SES["list"], key=lambda s: s["day"], reverse=True), "url": "https://www.notion.so/sessions"}
    if act == "logsessionsave":
        x = ses_clean(dict(b.get("session") or {}))
        if not x: return {"ok": False, "error": "bad_request"}
        SES["posts"].append(x)
        if len(x.get("prep") or []) > 5: return {"ok": False, "error": "bad_request"}
        keep = {k: x.get(k) for k in ("type", "day", "where", "felt", "arriving", "leaving", "next", "landed", "phrase", "nextTime", "topics", "onMind", "practice", "carried", "prep")}
        keep["prep"] = keep["prep"] or []
        for pp in keep["prep"]:   # 2.90: filed as an ordinary insight once the session is saved
            hx = next((i for i in INSIGHTS if i["id"] == pp.get("id")), None)
            if hx: hx["held"] = False
        for k in ("where", "felt"): keep[k] = keep[k] or ""
        for k in ("landed", "phrase", "nextTime", "onMind"): keep[k] = keep[k] or ""
        if x.get("id"):
            cur = next((s for s in SES["list"] if s["id"] == x["id"]), None)
            if not cur: return {"ok": False, "error": "not_writable"}
            cur.update(keep); return {"ok": True, "session": cur}
        dup = next((s for s in SES["list"] if s.get("cid") == x.get("cid")), None)
        if dup: return {"ok": True, "session": dup, "duplicate": True}
        SES["n"] += 1
        s = {"id": "ses-" + str(SES["n"]).zfill(28), "url": "https://www.notion.so/ses" + str(SES["n"]), "cid": x.get("cid"), "saved": "2026-10-28T13:00:00Z"}; s.update(keep)
        SES["list"].append(s); return {"ok": True, "session": s}
    if act == "logsessionnext":
        cur = next((s for s in SES["list"] if s["id"] == b.get("id")), None)
        if not cur: return {"ok": False, "error": "not_writable"}
        cur["nextTime"] = b.get("text", ""); SES["nexts"].append(b.get("text", "")); return {"ok": True, "session": cur}
    if act == "logsessionremove":
        cur = next((s for s in SES["list"] if s["id"] == b.get("id")), None)
        if not cur: return {"ok": False, "error": "not_writable"}
        SES["list"].remove(cur); return {"ok": True, "removed": cur["id"]}
    if act == "logsessionsuggest":
        ids = b.get("ids") or []
        chosen = sorted([s for s in SES["list"] if s["id"] in ids and s["type"] == b.get("type")], key=lambda s: s["day"])
        if not chosen or len(ids) > 12: return {"ok": False, "error": "bad_request"}
        info = {"count": len(chosen), "dates": [s["day"] for s in chosen], "tokens": 700 + 300 * len(chosen), "usd": {"fast": 0.009, "deep": 0.041}}
        if b.get("preview"): return {"ok": True, "preview": info}
        SES["suggests"].append({"type": b.get("type"), "ids": ids, "mode": b.get("mode")})
        newest = chosen[-1]["day"]
        return {"ok": True, "topics": [{"title": "How the pause went", "why": "You set it as practice and flagged it for next time.", "dates": [newest]},
                                       {"title": "Energy and what is yours", "why": "Flat weeks follow weeks of only urgent things.", "dates": [chosen[0]["day"]]}],
                "model": "claude-opus-5-5" if b.get("mode") == "deep" else "claude-sonnet-5-5", "cost": 0.011, "spend": SPEND, "info": info}
    return {"ok": False, "error": "unknown_action"}
def logcanon(t):
    # the bridge's 1.19 block rules: blank lines between paragraphs, "• " / "- " lines are list items, one per line
    import re
    out, prev = "", None
    def put(kind, text):
        nonlocal out, prev
        if prev: out += "\n" if kind == "b" and prev == "b" else "\n\n"
        out += ("• " + text) if kind == "b" else text; prev = kind
    for chunk in re.split(r"\n[ \t]*\n+", t.replace("\r\n", "\n")):
        run = []
        def flush():
            p = "\n".join(run).lstrip("\n").rstrip()
            if p: put("p", p)
            run.clear()
        for line in chunk.split("\n"):
            m = re.match(r"^[ \t]*[•\-][ \t]+(.*)$", line)
            if not m: run.append(line); continue
            flush()
            if m.group(1).rstrip(): put("b", m.group(1).rstrip())
        flush()
    return out
def logparas(t): return [p.strip("\n").rstrip() for p in __import__("re").split(r"\n[ \t]*\n+", t.replace("\r\n", "\n")) if p.strip()]
def logact(b):
    act = b.get("action"); LOGACTS.append(act)
    if NOKEY[0] > 0: NOKEY[0] -= 1; return {"ok": False, "error": "no_key"}
    if LOGFAIL[0] >= 5: return {"ok": False, "error": "log_locked", **({"until": LOCKS[0]} if CODE else {})}
    if b.get("pin") != PIN:
        LOGFAIL[0] += 1
        if LOGFAIL[0] >= 5 and CODE: LOCKS[0] = int(__import__("time").time() * 1000) + 900000
        return {"ok": False, "error": "log_locked" if LOGFAIL[0] >= 5 else "bad_pin", "left": max(0, 5 - LOGFAIL[0]), **({"until": LOCKS[0]} if CODE and LOGFAIL[0] >= 5 else {})}
    LOGFAIL[0] = 0
    if str(act).startswith("logsession"): return sesact(act, b)
    if act in ("logunlock", "logdates"): return {"ok": True, "dates": sorted(LOG)}
    if act == "logday":
        d = b.get("date"); t = LOG.get(d)
        return {"ok": True, "date": d, "entry": None if t is None else {"id": "pg-" + d, "url": "https://www.notion.so/log" + d.replace("-", ""), "text": t, "saved": "2026-10-06T02:00:00Z", "other": d in LOGOTHER}}
    if act == "logsave":
        d = b.get("date"); LOGSAVES.append([d, b.get("text")])
        if d in LOGOTHER: return {"ok": False, "error": "log_edit_in_notion"}
        c = logcanon(b.get("text", ""))
        if c: LOG[d] = c
        elif d in LOG: LOG[d] = ""
        return {"ok": True, "date": d, "created": True, "saved": "2026-10-07T13:20:00Z"}
    if act == "logsearch":
        import re
        q = " ".join(str(b.get("q", "")).split()); whole = str(b.get("whole", "1")) != "0"
        if len(q) < 2: return {"ok": False, "error": "bad_request"}
        body = r"\s+".join(re.escape(w) for w in q.split(" "))
        rx = re.compile((r"(?<![\w])" + body + r"(?![\w])") if whole else body, re.I)
        out, men = [], 0
        for d in sorted(LOG, reverse=True):
            if d in UNINDEXED: continue
            t = " ".join(LOG[d].split()); ms = list(rx.finditer(t))
            if not ms: continue
            sn, shown = [], 0
            for m in ms:
                if len(sn) >= 2 or m.start() < shown: continue
                a = max(0, m.start() - 70); e = min(len(t), m.end() + 90); win = t[a:e]
                parts, last = [], 0
                for mm in rx.finditer(win): parts += [win[last:mm.start()], mm.group(0)]; last = mm.end()
                parts.append(win[last:]); parts[0] = ("…" if a > 0 else "") + parts[0]; parts[-1] += "…" if e < len(t) else ""
                sn.append(parts); shown = e
            men += len(ms); out.append({"date": d, "count": len(ms), "snips": sn})
        return {"ok": True, "q": q, "whole": whole, "entries": out, "mentions": men, "left": len(UNINDEXED), "more": False}
    if act == "logask":
        import datetime as _d
        sc = b.get("scope") or {}
        if "dates" in sc:
            ds = sorted(set(sc["dates"]))
            if len(ds) > 62: return {"ok": False, "error": "log_ask_too_big", "count": len(ds)}
        else:
            f, t = sc.get("from", ""), sc.get("to", "")
            if (_d.date.fromisoformat(t) - _d.date.fromisoformat(f)).days + 1 > 62: return {"ok": False, "error": "log_ask_too_big", "days": True}
            ds = [d for d in sorted(LOG) if f <= d <= t]
        ents = [d for d in ds if d in LOG and LOG[d].strip()]
        mode = b.get("mode") or "fast"
        if not ents and mode != "summary": return {"ok": False, "error": "log_ask_empty"}
        chars = sum(len(LOG[d]) + 40 for d in ents) + len(b.get("context") or "")
        tokens = chars // 3 + 900
        info = {"count": len(ents), "from": ents[0] if ents else None, "to": ents[-1] if ents else None, "tokens": tokens, "usd": {"fast": round(tokens * 2.5e-6 + 0.009, 4), "deep": round(tokens * 5e-6 + 0.03, 4)}}
        if b.get("preview"): return {"ok": True, "preview": info}
        msgs = b.get("messages") or []
        LOGASKS.append({"mode": mode, "count": len(ents), "turns": len(msgs), "scope": sc, "context": (b.get("context") or "")[:200]})
        if mode == "summary": reply = "A week of homework nights and early frost prep; the log shows steady evenings."
        elif len(msgs) > 1: reply = "The first school night stood out most [" + ents[0] + "]."
        else: reply = "Key moments:\n- " + ("\n- ".join("a moment [" + d + "]" for d in ents[:3]))
        cost = 0.031 if mode == "deep" else 0.012 if len(msgs) == 1 else 0.004
        return {"ok": True, "reply": reply, "model": "claude-opus-5-5" if mode == "deep" else "claude-sonnet-5-5", "cost": cost, "spend": SPEND, "info": info}
    if act == "logasksave":
        ins = b.get("insight") or {}
        if not ins.get("title") or not ins.get("text"): return {"ok": False, "error": "bad_request"}
        rec = {"id": "ins-" + str(len(INSIGHTS) + 1).zfill(24), "title": ins["title"], "url": "https://www.notion.so/ins", "created": "2026-10-10T21:00:00Z", "text": "Question: " + ins.get("question", "") + "\n\nEntries: " + ins.get("scope", "") + "\n\n" + ins["text"].replace("\n- ", "\n• ")}
        rec["held"] = bool(ins.get("hold")); rec["question"] = ins.get("question", ""); rec["scope"] = ins.get("scope", ""); rec["answer"] = ins["text"]   # 2.90: held for a session
        INSIGHTS.insert(0, rec); return {"ok": True, "insight": dict({k: rec[k] for k in ("id", "title", "url", "created")}, held=rec["held"])}
    if act == "loginsights": return {"ok": True, "insights": [{k: x[k] for k in ("id", "title", "url", "created")} for x in INSIGHTS if not x.get("held")]}
    if act == "logpreps" and SES["fail"]: return sesact(act, b)
    if act == "logpreps": return {"ok": True, "preps": [{"id": x["id"], "title": x["title"], "question": x["question"], "scope": x["scope"], "text": x["answer"], "created": x["created"]} for x in INSIGHTS if x.get("held")]}
    if act == "logprepset":
        x = next((x for x in INSIGHTS if x["id"] == b.get("id")), None)
        if b.get("to") not in ("trash", "insight"): return {"ok": False, "error": "bad_request"}
        if not x: return {"ok": False, "error": "not_writable"}
        if b["to"] == "trash": INSIGHTS.remove(x)
        else: x["held"] = False
        return {"ok": True, "id": x["id"], "to": b["to"]}
    if act == "loginsight":
        x = next((x for x in INSIGHTS if x["id"] == b.get("id")), None)
        return {"ok": True, "insight": x} if x else {"ok": False, "error": "not_writable"}
    if act == "logindex":
        if not b.get("run"): return {"ok": True, "did": 0, "left": len(UNINDEXED)}
        __import__("time").sleep(0.6); IDXRUNS.append(1); did = UNINDEXED[:1]; del UNINDEXED[:1]
        return {"ok": True, "did": len(did), "left": len(UNINDEXED), "busy": False}
    if act == "logimport" and FLAKY[0] > 0:
        FLAKY[0] -= 1; return {"ok": False, "error": "unauthorized"}
    if act == "logimport":
        cr, sk = [], []
        for e in b.get("entries", []):
            if e["date"] in LOG or not e["text"].strip(): sk.append(e["date"])
            else: LOG[e["date"]] = "\n\n".join(logparas(e["text"])); cr.append(e["date"])
        return {"ok": True, "created": cr, "skipped": sk}
    return {"ok": False, "error": "unknown_action"}
MONTHS = ["2025-10-01", "2025-11-01", "2025-12-01", "2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01"]
def c(id, name, group, m, now): return {"id": id, "name": name, "group": group, "m": m, "now": now}
YNAB = {"month": "2026-10-01", "months": MONTHS,
  "checking": [{"id": "a1", "name": "Checking", "type": "checking", "balance": 4812.37, "original": None}],
  "savings": [{"id": "a2", "name": "Emergency Fund", "type": "savings", "balance": 8250.0, "original": None}, {"id": "a3", "name": "Savings", "type": "savings", "balance": 2140.55, "original": None}],
  "loans": [{"id": "a4", "name": "Truck Loan", "type": "autoLoan", "balance": -11420.18, "original": 18400.0}],
  "age": [{"month": m, "days": d} for m, d in zip(MONTHS + ["2026-10-01"], [41, 44, 47, 49, 52, 50, 55, 58, 57, 60, 61, 62, 62])],
  "cats": [c("g", "Groceries", "Everyday", [0, 0, 590, 600, 580, 610, 620, 600, 640, 570, 590, 604], 214),
           c("f", "Fuel", "Everyday", [0, 0, 240, 250, 230, 236, 240, 250, 220, 210, 230, 220], 74),
           c("e", "Electric", "Bills", [0, 0, 200, 210, 190, 170, 160, 180, 190, 170, 160, 175], 0),
           c("b", "Bee Supplies", "Hollow Oak", [0, 0, 60, 80, 200, 220, 140, 90, 120, 80, 95, 110], 38),
           c("d", "Discretionary", "Fun", [0, 0, 40, 30, 20, 60, 50, 40, 30, 20, 25, 35], 0),
           c("h", "Household", "Everyday", [0, 0, 90, 95, 100, 88, 92, 97, 85, 90, 88, 86], 23),
           c("m", "Medical", "Health", [0, 0, 0, 120, 0, 60, 0, 75, 0, 60, 0, 60], 15),
           c("x", "Gifts", "Fun", [0, 0, 300, 20, 0, 0, 60, 0, 40, 0, 0, 52], 0),
           c("p", "Phone", "Bills", [0, 0, 145, 145, 145, 145, 145, 145, 145, 145, 145, 145], 145)],
  "fundName": "Discretionary", "fund": {"name": "Discretionary", "balance": 340.0}}
def qrows():
    w = sorted([q for q in QUEUE if not q["bought"]], key=lambda q: (q["priority"] if q["priority"] is not None else 1e9, q["created"]))
    b = sorted([q for q in QUEUE if q["bought"]], key=lambda q: q["bought"], reverse=True)[:10]
    return {"items": w, "bought": b}
RLISTS = []; ASKS = []; SPEND = {"month": "2026-10", "usd": 0.42, "calls": 20, "budget": 8}
# Morning Briefing (bridge 1.29): the capability can be withheld (an older bridge), a call can fail or come back in the wrong shape
BRIEF = {"cap": 0, "fail": 0, "shape": 0, "n": 0, "ctx": "", "ignore": None}
# AI voice (bridge 1.30): capability off by default; each speak call is kept; it can fail or be slow
VOICE = {"cap": 0, "fail": "", "slow": 0, "calls": [], "el": 1}   # 1.56: el=1 answers as ElevenLabs (Matilda), el=0 as OpenAI (Nova)
# Notion schema check (bridge 1.31): every database fine unless e2e50 breaks one (schemamode)
SCHEMA_DBS = [["tasks", "Master Task List"], ["dates", "Key Dates"], ["reviews", "Weekly Reviews"], ["queue", "Replicator Queue"], ["log", "Captain's Log"], ["habits", "Habits"], ["library", "Library"], ["tarot", "Tarot"], ["tarotbooks", "Tarot Books"], ["apiary", "Apiary"]]
SCHEMA = {"bad": 0, "calls": 0}
# ASTROMETRICS (bridge 1.32): ?action=astromode&cap=1 turns on the year read and the Ship's Year; invented tasks done and queue buys
ASTRO = {"cap": 0, "fail": 0, "n": 0, "ctx": "", "years": [], "ask": ""}
YDONE = [{"area": a, "at": "2026-%02d-%02dT15:00:00Z" % (m, d)} for (a, m, d) in [("🎯 Work Desk", 1, 6), ("🌿 Hollow Oak Farm", 3, 3), ("🌿 Hollow Oak Farm", 3, 4), ("🐝 Bee Yard", 5, 12), ("🐝 Bee Yard", 5, 13), ("🐝 Bee Yard", 5, 14),
         ("🏡 House Upkeep", 7, 1), ("🎯 Work Desk", 8, 18), ("🎯 Work Desk", 8, 19), ("🎯 Work Desk", 8, 20), ("🎯 Work Desk", 8, 21), ("🌱 Growth Lab", 9, 9), ("🏥 Health", 10, 2)]]
YBOUGHT = [{"day": "2026-04-11", "cost": 40}, {"day": "2026-09-20", "cost": 25}]
# INBOX (bridge 1.33): ?action=inboxmode&cap=1 turns it on; invented notes. Sort suggestions refer to them by id.
INBOX = {"cap": 0, "fail": "", "ctx": "", "n": 0, "cids": {}, "posts": []}
def _inote(i, text, at, status="new", as_=None): return {"id": "%032d" % i, "url": "https://www.notion.so/%032d" % i, "text": text, "at": at, "status": status, "as": as_}
def inbox_seed():
    INBOX["notes"] = [_inote(1, "Get a quote for the north fence before winter", "2026-10-19T07:42:00.000-05:00"),
                      _inote(2, "Juniper felt light on stores. Heft again after the cold snap", "2026-10-21T17:10:00.000-05:00"),
                      _inote(3, "Truck registration runs out 30 Nov", "2026-10-22T12:05:00.000-05:00"),
                      _inote(4, "Look into a second honey extractor", "2026-10-23T20:31:00.000-05:00"),
                      _inote(11, "Book idea: a sequel set in the salt orchard", "2026-10-12T22:40:00.000-05:00", "kept")]
    INBOX["next"] = 20
inbox_seed()
SORT_REPLY = {"items": [
    {"id": "%032d" % 1, "kind": "task", "title": "Get a quote for the north fence", "life_area": "🏡 House Upkeep", "priority": "🟡 Medium", "due": "2026-11-06", "why": "Something to do before winter"},
    {"id": "%032d" % 2, "kind": "event", "title": "Heft Juniper", "calendar": "farm", "day": "2026-10-28", "start_time": "16:00", "minutes": 30, "why": "A hive job after the cold snap"},
    {"id": "%032d" % 3, "kind": "date", "title": "Truck registration renewal", "date": "2026-11-30", "type": "Not a type", "yearly": True, "why": "A fixed yearly date"},
    {"id": "%032d" % 4, "kind": "queue", "title": "Second honey extractor", "cost": 450, "why": "Something to buy"},
    {"id": "not-a-note", "kind": "task", "title": "Invented", "why": "x"}]}
# SCIENCE (bridge 1.34): ?action=scimode&cap=1&log=1 turns it on (log=1: the Science Log in Notion too). Invented
# aircraft and logged events; the real ISS orbit sci_sky.test.js checks. ?action=scistats shows what reached the log.
SCI = {"cap": 0, "log": 0, "fail": "", "posts": [], "events": [], "next": 1, "sky": 0, "birds": 0}
SCI_TLE = {"iss": {"name": "ISS", "l1": "1 25544U 98067A   26297.20915682  .00007800  00000+0  14938-3 0  9991", "l2": "2 25544  51.6335  21.6229 0006884 302.9098  57.1228 15.49030149591752"}}
SCI_AC = [{"hex": "a7c0de", "cs": "", "reg": "N42JB", "type": "C172", "alt": 1500, "gs": 98, "track": 260, "km": 6, "dir": 140, "sq": "1200", "mil": False, "emergency": "", "cat": "A1"},
          {"hex": "a1b2c3", "cs": "TST101", "reg": "N101TS", "type": "B738", "alt": 34000, "gs": 452, "track": 75, "km": 12, "dir": 300, "sq": "4521", "mil": False, "emergency": "", "cat": "A3"},
          {"hex": "ae0f11", "cs": "RCH411", "reg": "05-5140", "type": "C17", "alt": 21000, "gs": 410, "track": 190, "km": 28, "dir": 20, "sq": "1255", "mil": True, "emergency": "", "cat": "A5"}]   # nearest first, as the bridge sends them
def sci_ev(i, key, at, dept, kind, title, starred=False): return {"id": "e%031d" % i, "url": "https://www.notion.so/e%031d" % i, "key": key, "at": at, "dept": dept, "kind": kind, "title": title, "detail": "", "value": None, "starred": starred}
def sci_seed():
    SCI["events"] = [sci_ev(901, "eq:old1", "2026-03-14T09:10:00-05:00", "earth", "quake", "M 3.1 earthquake, 120 km SW", True),
                     sci_ev(902, "moon:full:2026-08-28", "2026-08-28T05:40:00-05:00", "night", "moon", "Full moon"),
                     sci_ev(903, "met:Perseids:2026", "2026-08-12T03:00:00-05:00", "night", "meteors", "Perseids meteor shower peaks tonight", True)]
    SCI.update(posts=[], next=1)
sci_seed()
YEAR_REPLY = {"paras": [{"label": "", "text": "Captain, the year so far."}, {"label": "THE YEAR", "text": "Thirteen tasks closed and the calendars full."}, {"label": "KEPT", "text": "Four weekly reviews saved."}], "action": "Keep the weekly review going into November."}
SILENT_MP3 = "SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU="
BRIEF_REPLY = {"headline": "Condition yellow · 4 meetings from 09:00 · hive check GO 11:00 to 15:00",
  "paras": [{"label": "", "text": "Good morning, Captain. Friday 23 October. Condition yellow: one high-priority task is overdue."},
            {"label": "TODAY", "text": "Four meetings, the first at 09:00 and the last ending at 16:30. Your longest open stretch is 13:00 to 15:00."},
            {"label": "OUTSIDE.", "text": "41°F rising to 58°F, dry. Hive check is GO from 11:00 to 15:00."},
            {"label": "AHEAD", "text": "Tuesday is heavy, 7.5 hours booked."}],
  "action": "Pick today's priorities before 10:00."}
WEEKDONE = {"2026-10-05": [
  {"id": "w1", "title": "Send Q4 deck draft", "area": "🎯 Work Desk", "status": "✅ Done", "at": "2026-10-07T18:00:00Z"},
  {"id": "w2", "title": "Inspect Hive 1", "area": "🐝 Bee Yard", "status": "✅ Done", "at": "2026-10-09T18:00:00Z"},
  {"id": "w3", "title": "Renew registration", "area": "🏡 House Upkeep", "status": "✅ Done", "at": "2026-10-06T15:00:00Z"}]}
# finished tasks (area + last edit only, like the real bridge): Farm has been quiet for 12 days, Growth for 40
DONE = [
  {"area": "🎯 Work Desk", "at": "2026-10-05T20:00:00Z"}, {"area": "🎯 Work Desk", "at": "2026-10-02T15:00:00Z"},
  {"area": "🎯 Work Desk", "at": "2026-09-29T15:00:00Z"}, {"area": "🏡 House Upkeep", "at": "2026-10-04T15:00:00Z"},
  {"area": "🏥 Health", "at": "2026-10-01T15:00:00Z"}, {"area": "🌿 Hollow Oak Farm", "at": "2026-09-24T15:00:00Z"},
]

HABITS = {}
# ---- Tarot (bridge 1.24)
_T0 = dt.datetime.now(TZ).date(); _MON = _T0 - dt.timedelta(days=_T0.weekday())
def _pos(*ls): return [{"l": l, "x": i, "y": 0, "c": 0} for i, l in enumerate(ls)]
TAROT = [
    {"id": "tr-w0", "kind": "reading", "day": _MON.isoformat(), "spread": "one", "sname": "ONE CARD", "q": "", "title": "Card for the week: Eight of Pentacles", "pos": _pos("THE CARD"), "cards": [{"id": "P8", "rev": False}], "notes": [""], "sum": "Slow work, steady hands.", "weekly": True},
    {"id": "tr-w1", "kind": "reading", "day": (_MON - dt.timedelta(days=7)).isoformat(), "spread": "one", "sname": "ONE CARD", "q": "", "title": "Card for the week: The Star", "pos": _pos("THE CARD"), "cards": [{"id": "M17", "rev": False}], "notes": [""], "sum": "", "weekly": True},
    {"id": "tr-w2", "kind": "reading", "day": (_MON - dt.timedelta(days=14)).isoformat(), "spread": "one", "sname": "ONE CARD", "q": "", "title": "Card for the week: Eight of Pentacles", "pos": _pos("THE CARD"), "cards": [{"id": "P8", "rev": True}], "notes": [""], "sum": "", "weekly": True},
    {"id": "tr-r1", "kind": "reading", "day": (_T0 - dt.timedelta(days=2)).isoformat(), "spread": "ppf", "sname": "PAST · PRESENT · FUTURE", "q": "Sample question about the garden", "title": "Sample question about the garden", "pos": _pos("PAST", "PRESENT", "FUTURE"), "cards": [{"id": "W8", "rev": False}, {"id": "M7", "rev": False}, {"id": "P4", "rev": True}], "notes": ["Fast start", "", ""], "sum": "Momentum, then hold loosely.", "weekly": False},
]
TMEAN = {"P8": "Practice. The small reps."}
TSPREADS = []
TSAVES = []; TCID = {}
for _anchor in (dt.date(2026, 10, 7), dt.datetime.now(TZ).date()):   # the fixed past for tests on a fixed clock, and the 59 days before today (2026-11-06: the 30-day rate had run out of days)
  for i in range(1, 60):
    d = (_anchor - dt.timedelta(days=i)).isoformat()
    if i % 13 == 0 or d in HABITS or (_anchor != dt.date(2026, 10, 7) and d <= "2026-10-07"): continue   # a few days never recorded; the fixed past stays exactly as it was
    HABITS[d] = {"date": d, "med": i % 5 != 0, "walk": i % 3 != 0, "water": [3, 2.5, 3.5, 2, 3][i % 5], "card": "swiped" if i % 4 == 0 else "kept"}
HSETS = []; HFAIL = [0]; TFAIL = [0, "notion_busy"]; TSLOW = [0]
BOOKS = [
  {"id": "bk1", "url": "https://www.notion.so/bk1", "title": "The Quiet Orchard", "author": "Ada Example", "status": "reading", "started": "2026-09-20", "finished": None, "rating": None, "notes": "", "cover": "", "ol": "", "year": 2019, "created": "2026-09-20T12:00:00Z"},
  {"id": "bk2", "url": "https://www.notion.so/bk2", "title": "Field Notes on Bees", "author": "Ben Sample", "status": "want", "started": None, "finished": None, "rating": None, "notes": "", "cover": "", "ol": "", "year": 2021, "created": "2026-09-01T12:00:00Z"},
  {"id": "bk3", "url": "https://www.notion.so/bk3", "title": "Winter Garden", "author": "Ada Example", "status": "read", "started": "2026-08-01", "finished": "2026-08-15", "rating": 4, "notes": "", "cover": "", "ol": "", "year": 2015, "created": "2026-08-01T12:00:00Z"},
  {"id": "bk4", "url": "https://www.notion.so/bk4", "title": "Long River", "author": "Ada Example", "status": "read", "started": "2026-05-01", "finished": "2026-05-30", "rating": 5, "notes": "", "cover": "", "ol": "", "year": 2010, "created": "2026-05-01T12:00:00Z"},
  {"id": "bk5", "url": "https://www.notion.so/bk5", "title": "An Older Story", "author": "Cy Placeholder", "status": "read", "started": "2025-11-02", "finished": "2025-11-20", "rating": 3, "notes": "", "cover": "", "ol": "", "year": 1999, "created": "2025-11-02T12:00:00Z"},
]
BCIDS = {}; BSAVES = []
BUSY = [0]   # the next n tarotsaves answer "busy" (?action=busysave&n=…), like Apps Script's lock timing out
SLOW = [0]   # ms each tarotsave takes (?action=slowsave&ms=…), so saves overlap typing
TB = {"on": False, "made": 0, "file": True, "imports": 0, "reads": [], "suggests": [], "fail": None}
def tb_books(card):
    if TB["made"] < 156: return []
    nm = card
    return [{"book": "dean", "name": "Liz Dean", "title": "The Ultimate Guide to Tarot", "source": "Chapter 4, page 1", "url": "https://www.notion.so/tb-dean-" + card,
             "sections": [{"h": "AT A GLANCE", "p": ["• Key Meanings: sample keywords for " + nm]}, {"h": "UNDERSTANDING THE CARD", "p": ["Sample description of " + nm + "."]},
                          {"h": "UPRIGHT MEANING", "p": ["Sample upright passage for " + nm + ".", "• Home: sample line"]}, {"h": "REVERSED MEANING", "p": ["Sample reversed passage for " + nm + "."]}]},
            {"book": "crispin", "name": "Jessa Crispin", "title": "The Creative Tarot", "source": "The Cards, page 2", "url": "https://www.notion.so/tb-crispin-" + card,
             "sections": [{"h": "THE CARD", "p": ["Sample picture of " + nm + "."]}, {"h": "HER READING", "p": ["Sample creative reading of " + nm + "."]}]}]
def tb_counts(): return {"dean": min(78, TB["made"]), "crispin": max(0, TB["made"] - 78)}

# Apiary (bridge 1.26), sample hives and checks, all invented. ?action=apmode&on=1 turns the capability on.
AP = {"on": False, "saves": [], "removes": [], "cids": {}, "n": 0, "fail": 0}
def _d(n): return (_T0 - dt.timedelta(days=n)).isoformat()
AHIVES = [
    {"id": "ap-h1", "kind": "hive", "name": "Juniper", "day": "2026-03-21", "queen": "Ivy", "notes": "Sample hive note.", "created": "2026-03-21T12:00:00Z", "url": "https://www.notion.so/ap-h1",
     "data": {"order": 1, "paint": "#2f4a8f", "paint2": "#b4423c", "boxes": [{"k": "super", "fill": None}, {"k": "deep", "drawn": None}, {"k": "deep", "drawn": 8}], "about": {"source": "Package", "foundation": "Sample foundation", "place": "Left"}}},
    {"id": "ap-h2", "kind": "hive", "name": "Bramble", "day": "2026-03-21", "queen": "Fern", "notes": "", "created": "2026-03-21T12:00:01Z", "url": "https://www.notion.so/ap-h2",
     "data": {"order": 2, "paint": "#9c2f2a", "paint2": "#c99a2e", "boxes": [{"k": "super", "fill": 0.5}, {"k": "deep", "drawn": 6}, {"k": "deep", "drawn": 9}]}},
]
ACHECKS = [
    {"id": "ap-c1", "kind": "check", "hive": "ap-h1", "day": _d(30), "who": "Solo", "queen": "Eggs and larvae", "frames": "8/10 drawn", "stores": "", "feed": "Topped off", "mood": "Calm", "pests": "", "did": "Added the second deep", "issue": "Traps left on the lower box", "next": "Move the traps up", "notes": "", "mites": None, "honey": None, "data": {}, "created": "2026-09-01T12:00:00Z"},
    {"id": "ap-c2", "kind": "check", "hive": "ap-h1", "day": _d(44), "who": "Solo", "queen": "Queen seen", "frames": "6/10 drawn", "stores": "", "feed": "", "mood": "Calm", "pests": "", "did": "Frame check only", "issue": "", "next": "", "notes": "", "mites": 1.3, "honey": None, "data": {}, "created": "2026-08-01T12:00:00Z"},
    {"id": "ap-c3", "kind": "check", "hive": "ap-h2", "day": _d(20), "who": "Solo", "queen": "", "frames": "Super 90% capped", "stores": "", "feed": "", "mood": "", "pests": "", "did": "Pulled 6 super frames", "issue": "", "next": "Watch the super", "notes": "", "mites": None, "honey": 18, "data": {}, "created": "2026-09-10T12:00:00Z"},
]
AYARD = {"id": "ap-y", "kind": "yard", "name": "Sample Yard", "day": None, "notes": "Sample site note.", "created": "2026-03-21T12:00:00Z", "data": {"facing": "SE", "list": [{"t": "Buy two beetle traps", "done": False}, {"t": "Stage the second deeps", "done": True}]}}
SEEN = {}
POSTS = []
CALS = [{"area": "work", "ok": True, "name": "Work Calendar"}, {"area": "personal", "ok": True, "name": "personal@example.com"}, {"area": "farm", "ok": True, "name": "Hilltop"}, {"area": "hobby", "ok": True, "name": "Growth"}]
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        q = {k: v[0] for k, v in parse_qs(urlparse(self.path).query).items()}
        if q.get("action") == "batch" and q.get("key") == KEY:
            calls = json.loads(q.get("calls", "[]")); BATCHES.append([c.get("action") for c in calls])
            body = {"ok": True, "version": VER["v"], "results": [self.answer(dict(c, key=KEY)) for c in calls]}
        else: body = self.answer(q)
        b = json.dumps(body).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers(); self.wfile.write(b)
    def answer(self, q):
        if q.get("key") != KEY: body = {"ok": False, "error": "unauthorized"}
        elif q.get("action") == "holidays":
            import datetime as _dt
            from zoneinfo import ZoneInfo
            t0 = _dt.datetime.now(ZoneInfo("America/Chicago")).date()   # the browser tests' own day, not the server's UTC one
            HOL = [(t0 + _dt.timedelta(days=3), "Veterans Day"), (t0 + _dt.timedelta(days=10), "Daylight Saving Time ends"), (t0 + _dt.timedelta(days=40), "Thanksgiving Day")]
            body = {"ok": True, "version": VER["v"], "calendar": "Holidays in United States", "holidays": [{"date": d.isoformat(), "title": t} for d, t in HOL if q["from"] <= d.isoformat() <= q["to"]]}
        elif q.get("action") == "ping": body = {"ok": True, "version": VER["v"], "capabilities": ["read", "create", "tasks", "dates", "done", "reviews", "reviewlog", "queue", "ask", "ledger", "log", "logpin", "logsearch", "logask", "habits", "library", "holidays", "tarot"] + (["logcode"] if CODE else []) + (["tarotbooks", "tarotsuggest"] if TB["on"] else []) + (["apiary"] if AP["on"] else []) + (["brief"] if BRIEF["cap"] else []) + ((["voice"] + (["voiceel"] if VOICE["el"] else [])) if VOICE["cap"] else []) + ["schema"] + (["year", "shipsyear"] if ASTRO["cap"] else []) + (["inbox", "inboxsort"] if INBOX["cap"] else []) + ((["science"] + (["sciencelog"] if SCI["log"] else [])) if SCI["cap"] else []) + (["sessions", "sessionsuggest", "sessionprep"] if SES["cap"] else []) + (["profile"] if PROF["cap"] else []) + (["upkeep"] if UPK["cap"] else []) + (["news"] if NEWS["cap"] else []) + (["meals", "mealplan", "recipes", "mealimport", "mealimg"] if MEAL["cap"] else []) + (["onthisday"] if OTD["cap"] else []) + (["export"] if EXPORT["cap"] else []) + (["backup"] if BKD["cap"] else []) + (["meditation"] if MED["cap"] else []) + (["meditationguide"] if MED["guide"] else []) + (["tenforward"] if TF["cap"] else []), "calendars": cals()}
        elif q.get("action") == "events": body = {"ok": True, "version": VER["v"], "capabilities": ["read", "create", "tasks", "dates", "done", "reviews", "reviewlog", "queue", "ask", "ledger", "log", "logpin", "logsearch", "logask", "habits", "library", "holidays", "tarot"] + (["logcode"] if CODE else []) + (["tarotbooks", "tarotsuggest"] if TB["on"] else []) + (["apiary"] if AP["on"] else []) + (["brief"] if BRIEF["cap"] else []) + ((["voice"] + (["voiceel"] if VOICE["el"] else [])) if VOICE["cap"] else []) + ["schema"] + (["year", "shipsyear"] if ASTRO["cap"] else []) + (["inbox", "inboxsort"] if INBOX["cap"] else []) + ((["science"] + (["sciencelog"] if SCI["log"] else [])) if SCI["cap"] else []) + (["sessions", "sessionsuggest", "sessionprep"] if SES["cap"] else []) + (["profile"] if PROF["cap"] else []) + (["upkeep"] if UPK["cap"] else []) + (["news"] if NEWS["cap"] else []) + (["meals", "mealplan", "recipes", "mealimport", "mealimg"] if MEAL["cap"] else []) + (["onthisday"] if OTD["cap"] else []) + (["export"] if EXPORT["cap"] else []) + (["backup"] if BKD["cap"] else []) + (["meditation"] if MED["cap"] else []) + (["meditationguide"] if MED["guide"] else []) + (["tenforward"] if TF["cap"] else []), "calendars": cals(), "events": events(int(q["from"]), int(q["to"])) + CREATED}
        elif q.get("action") == "setversion": VER["v"] = q.get("v") or BV; body = {"ok": True, "v": VER["v"]}
        elif q.get("action") == "briefmode":
            for k in ("cap", "fail", "shape"):
                if k in q: BRIEF[k] = int(q[k])
            if "reset" in q: BRIEF["n"] = 0; BRIEF["ctx"] = ""
            body = {"ok": True}
        elif q.get("action") == "schema":
            SCHEMA["calls"] += 1
            dbs = [{"key": k, "name": n, "missing": [], "wrong": []} for k, n in SCHEMA_DBS]
            if SCHEMA["bad"]:
                dbs[0]["missing"] = [{"name": "Focus Date", "type": "date"}]
                dbs[6]["wrong"] = [{"name": "Rating", "want": "number", "got": "rich_text"}]
            body = {"ok": True, "version": VER["v"], "at": "2026-10-23T18:00:00Z", "dbs": dbs}
        elif q.get("action") == "profmode":
            if "cap" in q: PROF["cap"] = int(q["cap"])
            if "fail" in q: PROF["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "reset" in q: PROF.update(items={}, rev=0, puts=[], fail="")
            body = {"ok": True, "rev": PROF["rev"], "items": PROF["items"], "puts": PROF["puts"]}
        elif q.get("action") == "newsmode":
            for k in ("cap", "fail"):
                if k in q: NEWS[k] = int(q[k])
            if "reset" in q: NEWS["n"] = 0
            body = {"ok": True, "n": NEWS["n"]}
        elif q.get("action") == "news" and NEWS["cap"]:
            NEWS["n"] += 1
            body = {"ok": False, "error": "news_unavailable"} if NEWS["fail"] else {"ok": True, "version": VER["v"], "source": "POLITICO", "items": NEWS_ITEMS}
        elif q.get("action") == "familymode":
            if "on" in q: FAMILY["on"] = int(q["on"])
            body = {"ok": True, "on": FAMILY["on"]}
        elif q.get("action") == "bkdmode":
            if "cap" in q: BKD["cap"] = int(q["cap"])
            if "fail" in q: BKD["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "reset" in q: BKD["saves"].clear()
            body = {"ok": True, "saves": BKD["saves"]}
        elif q.get("action") == "exportmode":
            if "cap" in q: EXPORT["cap"] = int(q["cap"])
            if "state" in q: EXPORT["st"] = exp_state(q["state"], q.get("err", ""))
            if "nowerr" in q: EXPORT["nowerr"] = "" if q["nowerr"] == "0" else q["nowerr"]
            if "reset" in q: EXPORT["now"] = 0
            if "finish" in q: EXPORT["st"] = dict(EXPORT["st"], running=None, last=exp_last(0))
            body = {"ok": True, "now": EXPORT["now"], "st": EXPORT["st"]}
        elif q.get("action") == "exportstatus" and EXPORT["cap"]: body = {"ok": True, "version": VER["v"], "export": EXPORT["st"]}
        elif q.get("action") == "otdmode":
            for k in ("cap", "empty"):
                if k in q: OTD[k] = int(q[k])
            if "reset" in q: OTD["reads"] = 0
            if "logday" in q: LOG[q["logday"]] = "A sample entry."   # a Log entry on that past date (OPEN THIS DAY IN LOG)
            body = {"ok": True, "reads": OTD["reads"]}
        elif q.get("action") == "onthisday" and OTD["cap"]:
            OTD["reads"] += 1
            body = {"ok": True, "version": VER["v"], "today": q.get("today"), "side": 3, "years": otd_years(q.get("today"), int(q.get("years", 5))), "problems": []}
        elif q.get("action") == "mealmode":
            if "cap" in q: MEAL["cap"] = int(q["cap"])
            if "reset" in q: MEAL.update(meals=[], dinners=[], posts=[], plans=0, full={})
            if "seed" in q: meal_seed()
            if "tonight" in q: MEAL["dinners"] = sorted([d for d in MEAL["dinners"] if d["date"] != meal_day(0)] + [meal_dinner(meal_day(0), "planned", "meal", q["tonight"])], key=lambda d: d["date"])   # 2.63: tonight's dinner, for the ribbon's pin
            body = {"ok": True, "meals": MEAL["meals"], "dinners": MEAL["dinners"], "posts": MEAL["posts"], "plans": MEAL["plans"]}
        elif q.get("action") == "mealrecipe" and MEAL["cap"]:
            m = next((x for x in MEAL["meals"] if x["id"] == q.get("id")), None); fu = MEAL["full"].get(q.get("id")) or {}
            body = {"ok": False, "error": "not_found"} if not m else {"ok": True, "version": VER["v"], "id": m["id"], "lines": fu.get("lines", []), "steps": fu.get("steps", []),
                    "other": ([" · ".join([x for x in [("Serves " + fu["servings"]) if fu.get("servings") else "", fu.get("time", "")] if x])] + (["From " + fu["source"].split("//")[-1].split("/")[0]] if fu.get("source") else []) + list(fu.get("extra", [])) if fu else []), "recipe": m.get("recipe", ""), "photo": m.get("photo", "")}   # as mealBody_ writes it (2.89)
            body["other"] = [x for x in body.get("other", []) if x] if body["ok"] else None
        elif q.get("action") == "meals" and MEAL["cap"]:
            body = {"ok": True, "version": VER["v"], "meals": sorted(MEAL["meals"], key=lambda x: x["name"]), "dinners": MEAL["dinners"], "url": "https://www.notion.so/meals", "dinnersUrl": "https://www.notion.so/dinners"}
        elif q.get("action") == "medmode":
            if "cap" in q: MED["cap"] = int(q["cap"])
            if "fail" in q: MED["fail"] = q["fail"]
            if "reset" in q: MED.update(sessions=[], saves=[], removes=[], reads=0, fail="")
            if "seed" in q: MED["sessions"][:] = json.loads(q["seed"])
            if "guide" in q: MED["guide"] = int(q["guide"])
            if "gfail" in q: MED["gfail"] = q["gfail"]
            if "gslow" in q: MED["gslow"] = int(q["gslow"])
            if "reset" in q: MED.update(gasks=[])
            body = {"ok": True, "sessions": MED["sessions"], "saves": MED["saves"], "removes": MED["removes"], "reads": MED["reads"], "gasks": MED["gasks"]}
        elif q.get("action") == "tfmode":
            if "cap" in q: TF["cap"] = int(q["cap"])
            if "fail" in q: TF["fail"] = "" if q["fail"] == "none" else q["fail"]
            if "reset" in q: TF.update(people=[], saves=[], contacts=[], removes=[], reads=0, fail="")
            if "seed" in q: TF["people"][:] = json.loads(q["seed"])
            body = {"ok": True, "people": TF["people"], "saves": TF["saves"], "contacts": TF["contacts"], "removes": TF["removes"], "reads": TF["reads"]}
        elif q.get("action") == "tenforward" and TF["cap"]:
            TF["reads"] += 1
            body = {"ok": False, "error": TF["fail"]} if TF["fail"] else {"ok": True, "version": VER["v"], "people": sorted(TF["people"], key=lambda x: x["name"]), "url": "https://www.notion.so/tenforward"}
        elif q.get("action") == "meditation" and MED["cap"]:
            MED["reads"] += 1
            body = {"ok": False, "error": MED["fail"]} if MED["fail"] else {"ok": True, "version": VER["v"], "from": q.get("from", ""), "sessions": sorted(MED["sessions"], key=lambda x: x["at"], reverse=True), "url": "https://www.notion.so/meditation"}
        elif q.get("action") == "upkmode":
            if "cap" in q: UPK["cap"] = int(q["cap"])
            if "reset" in q: UPK.update(items=[], saves=[], removes=[], fail="")
            body = {"ok": True, "items": UPK["items"], "saves": UPK["saves"], "removes": UPK["removes"]}
        elif q.get("action") == "profile" and PROF["cap"]: body = {"ok": False, "error": PROF["fail"]} if PROF["fail"] else {"ok": True, "version": VER["v"], "rev": PROF["rev"], "items": PROF["items"]}
        elif q.get("action") == "upkeep" and UPK["cap"]: body = {"ok": True, "version": VER["v"], "items": sorted(UPK["items"], key=lambda x: x["name"]), "url": "https://www.notion.so/upkeep"}
        elif q.get("action") == "sesmode":
            if "cap" in q: SES["cap"] = int(q["cap"])
            if "fail" in q: SES["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "reset" in q: ses_seed()
            body = {"ok": True}
        elif q.get("action") == "scimode":
            for k in ("cap", "log", "birds"):
                if k in q: SCI[k] = int(q[k])
            if "fail" in q: SCI["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "reset" in q: sci_seed(); SCI["sky"] = 0
            body = {"ok": True}
        elif q.get("action") == "scistats": body = {"ok": True, "events": SCI["events"], "posts": SCI["posts"], "sky": SCI["sky"]}
        elif q.get("action") == "sky" and SCI["cap"]:
            SCI["sky"] += 1
            body = {"ok": True, "version": VER["v"], "at": "2026-10-24T20:00:00Z", "source": "adsb.lol", "aircraft": SCI_AC}
        elif q.get("action") == "sciencefeeds" and SCI["cap"]:
            body = {"ok": True, "version": VER["v"], "tle": SCI_TLE, "ebird": bool(SCI["birds"]),
                    "bands": {"flux": "91", "sunspots": "64", "bands": [{"name": n, "time": t, "cond": c} for n, t, c in [("80m-40m", "day", "Fair"), ("30m-20m", "day", "Good"), ("17m-15m", "day", "Good"), ("12m-10m", "day", "Poor"), ("80m-40m", "night", "Good"), ("30m-20m", "night", "Good"), ("17m-15m", "night", "Fair"), ("12m-10m", "night", "Poor")]]}}
            if SCI["birds"]: body["birds"] = [{"id": "S1:snobun", "name": "Snow Bunting", "sci": "Plectrophenax nivalis", "at": "2026-10-23 08:15", "loc": "Test Lake dam", "count": 3, "km": 18, "dir": 330}]
        elif q.get("action") == "sciencelog" and SCI["log"]:
            body = {"ok": True, "version": VER["v"], "events": sorted([e for e in SCI["events"] if q["from"] <= e["at"][:10] <= q["to"]], key=lambda e: e["at"], reverse=True), "url": "https://www.notion.so/science"}
        elif q.get("action") == "inboxmode":
            if "cap" in q: INBOX["cap"] = int(q["cap"])
            if "fail" in q: INBOX["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "reset" in q: inbox_seed(); INBOX.update(ctx="", n=0, cids={}, posts=[])
            body = {"ok": True}
        elif q.get("action") == "inboxstats": body = {"ok": True, "notes": INBOX["notes"], "ctx": INBOX["ctx"], "n": INBOX["n"], "posts": INBOX["posts"], "tasks": [[t["title"], t["area"], t["priority"], t.get("due")] for t in TASKS], "queue": [[x["title"], x["cost"]] for x in QUEUE], "dates": [[d["title"], d["start"], d["type"], d["yearly"]] for d in KDATES], "created": [[e["title"], e["area"], e["start"]] for e in CREATED]}
        elif q.get("action") == "inbox" and INBOX["cap"]:
            ns = INBOX["notes"]
            body = {"ok": True, "version": VER["v"], "waiting": sorted([n for n in ns if n["status"] == "new"], key=lambda n: n["at"]), "kept": sorted([n for n in ns if n["status"] == "kept"], key=lambda n: n["at"], reverse=True), "url": "https://www.notion.so/inbox"}
        elif q.get("action") == "astromode":
            for k in ("cap", "fail"):
                if k in q: ASTRO[k] = int(q[k])
            if "reset" in q: ASTRO.update(n=0, ctx="", years=[], ask="")
            body = {"ok": True}
        elif q.get("action") == "astrostats": body = {"ok": True, "n": ASTRO["n"], "ctx": ASTRO["ctx"], "years": ASTRO["years"], "ask": ASTRO["ask"]}
        elif q.get("action") == "year" and ASTRO["cap"]:
            f, t = q.get("from", ""), q.get("to", ""); ASTRO["years"].append([f, t])
            fd = dt.datetime.fromisoformat(f.replace("Z", "+00:00")); td = dt.datetime.fromisoformat(t.replace("Z", "+00:00"))
            inr = lambda s: fd <= dt.datetime.fromisoformat(s.replace("Z", "+00:00")) < td
            body = {"ok": True, "version": VER["v"], "from": f, "to": t, "done": [d for d in YDONE if inr(d["at"])], "bought": [b for b in YBOUGHT if f[:10] <= b["day"] < t[:10]]}
        elif q.get("action") == "schemamode":
            if "bad" in q: SCHEMA["bad"] = int(q["bad"])
            body = {"ok": True, "calls": SCHEMA["calls"]}
        elif q.get("action") == "voicemode":
            if "cap" in q: VOICE["cap"] = int(q["cap"])
            if "fail" in q: VOICE["fail"] = "" if q["fail"] == "0" else q["fail"]
            if "slow" in q: VOICE["slow"] = int(q["slow"])
            if "reset" in q: VOICE["calls"] = []
            if "el" in q: VOICE["el"] = int(q["el"])
            body = {"ok": True}
        elif q.get("action") == "voicestats": body = {"ok": True, "calls": VOICE["calls"]}
        elif q.get("action") == "briefstats": body = {"ok": True, "n": BRIEF["n"], "ctx": BRIEF["ctx"], "ignore": BRIEF["ignore"], "ask": BRIEF.get("ask", "")}
        elif q.get("action") == "pincode":
            global PIN
            PIN = "OMEGA-1701"; CODE[:] = [1]; LOGFAIL[0] = 0; body = {"ok": True}
        elif q.get("action") == "idxhold": UNINDEXED[:] = ["2024-03-11", "2025-11-13", "2025-11-20"]; body = {"ok": True}
        elif q.get("action") == "tfail": TFAIL[0] = int(q.get("n", "1")); TFAIL[1] = q.get("code", "notion_busy"); body = {"ok": True}
        elif q.get("action") == "tslow": TSLOW[0] = float(q.get("s", "0")); body = {"ok": True}
        elif q.get("action") == "tasks" and TFAIL[0] > 0:
            TFAIL[0] -= 1; body = {"ok": False, "error": TFAIL[1]}
        elif q.get("action") == "tasks":
            d = q.get("day")
            if TSLOW[0]: __import__("time").sleep(TSLOW[0])
            body = {"ok": True, "version": VER["v"], "day": d, "focus": [t for t in TASKS if t["focus"] == d], "open": sorted([t for t in TASKS if t["status"] != "✅ Done"], key=lambda t: t["due"] or "9999"), "areas": AREAS, "priorities": PRIS}
        elif q.get("action") == "week":
            wk = q.get("week", ""); nxt = (dt.date.fromisoformat(wk) + dt.timedelta(days=7)).isoformat()
            body = {"ok": True, "version": VER["v"], "week": wk, "done": WEEKDONE.get(wk, []),
                    "picked": [t for t in TASKS if t["focus"] and wk <= t["focus"] < nxt],
                    "review": None if UNSHARED else REVIEWS.get(wk), "reviewsError": "notion_not_shared" if UNSHARED else None}
        elif q.get("action") == "aispend":
            body = {"ok": True, "ai": SPEND}
        elif q.get("action") == "unshare":
            UNSHARED.append(1); body = {"ok": True}
        elif q.get("action") == "done":
            body = {"ok": True, "version": VER["v"], "days": 30, "done": DONE}
        elif q.get("action") == "dates":
            body = {"ok": True, "version": VER["v"], "dates": KDATES, "areas": AREAS, "types": KTYPES}
        elif q.get("action") == "ledger":
            # bridge 1.21: the bridge's copy of YNAB is kept 10 minutes; fresh=1 goes to YNAB itself
            LEDGERCALLS.append(q.get("fresh") == "1")
            if q.get("fresh") == "1" or not YCACHE: YCACHE[:] = [json.loads(json.dumps(dict(YNAB, at=YAT[0])))]
            body = {"ok": True, "version": VER["v"], "ynab": YCACHE[0], "queue": qrows()}
        elif q.get("action") == "ynabset":
            YNAB["checking"][0]["balance"] = float(q.get("bal")); YAT[0] = q.get("at", YAT[0]); body = {"ok": True}
        elif q.get("action") == "reviews":
            body = {"ok": True, "version": VER["v"], "reviews": [] if UNSHARED else [REVIEWS[k] for k in sorted(REVIEWS, reverse=True)]}
            if UNSHARED: body = {"ok": False, "error": "notion_not_shared"}
            RLISTS.append(1)
        elif q.get("action") == "habits":
            f, t = q.get("from", ""), q.get("to", "")
            body = {"ok": True, "version": VER["v"], "from": f, "to": t, "days": [h for d, h in sorted(HABITS.items()) if f <= d <= t]}
        elif q.get("action") == "library": body = {"ok": True, "version": VER["v"], "books": BOOKS}
        elif q.get("action") == "tarot":
            rs = sorted([r for r in TAROT if q["from"] <= r["day"] <= q["to"]], key=lambda r: r["day"], reverse=True)
            body = {"ok": True, "version": VER["v"], "readings": rs, "meanings": [{"id": "m-" + k, "kind": "meaning", "card": k, "text": v} for k, v in TMEAN.items() if v], "spreads": TSPREADS}
        elif q.get("action") == "tbmode":
            TB["on"] = q.get("on") == "1"; TB["fail"] = q.get("fail") or None
            if "made" in q: TB.update(made=int(q["made"]), imports=0, reads=[], suggests=[])
            body = {"ok": True}
        elif q.get("action") == "tarotbooks" and TB["on"]:
            body = {"ok": True, "version": VER["v"], "books": tb_counts(), "per": 78, "file": TB["file"], "url": "https://www.notion.so/tarotbooks"}
        elif q.get("action") == "tarotbook" and TB["on"]:
            TB["reads"].append([q.get("card"), q.get("fresh")])
            body = {"ok": True, "version": VER["v"], "card": q.get("card"), "books": tb_books(q.get("card", ""))}
        elif q.get("action") == "tbstats": body = {"ok": True, "tb": TB}
        elif q.get("action") == "apmode": AP["on"] = q.get("on", "1") == "1"; AP["fail"] = int(q.get("fail", "0")); body = {"ok": True}
        elif q.get("action") == "apstats": body = {"ok": True, "saves": AP["saves"], "removes": AP["removes"], "hives": AHIVES, "checks": ACHECKS, "yard": AYARD}
        elif q.get("action") == "apiary" and AP["on"]: body = {"ok": True, "version": VER["v"], "yard": AYARD, "hives": AHIVES, "checks": sorted(ACHECKS, key=lambda c: c["day"], reverse=True), "url": "https://www.notion.so/apiary"}
        elif q.get("action") == "slowsave": SLOW[0] = int(q.get("ms", "0")); body = {"ok": True}
        elif q.get("action") == "busysave": BUSY[0] = int(q.get("n", "0")); body = {"ok": True}
        elif q.get("action") == "hfail": HFAIL[0] = int(q.get("n", "1")); body = {"ok": True}
        elif q.get("action") == "nokey": NOKEY[0] = int(q.get("n", "1")); body = {"ok": True}
        elif str(q.get("action", "")).startswith("log"): LOGVIA.append("GET " + q["action"]); body = logact(q)
        elif q.get("action") == "flaky": FLAKY[0] = int(q.get("n", "1")); body = {"ok": True}
        elif q.get("action") == "stats": body = {"ok": True, "posts": len(POSTS), "created": [e["title"] for e in CREATED], "tasks": [[t["title"], t["status"], t["focus"]] for t in TASKS], "dates": [[d["title"], d["start"], d["end"], d["area"], d["type"], d["yearly"]] for d in KDATES], "reviews": REVIEWS, "reviewPosts": len(RPOSTS), "reviewLists": len(RLISTS), "asks": ASKS, "spend": SPEND, "created": [e["title"] for e in CREATED], "createdAreas": [[e["title"], e["area"]] for e in CREATED], "queue": [[q["title"], q["priority"], q["bought"]] for q in QUEUE], "qposts": len(QPOSTS), "log": LOG, "logsaves": LOGSAVES, "logfails": LOGFAIL[0], "logactions": LOGACTS, "logvia": LOGVIA, "unindexed": UNINDEXED, "logasks": LOGASKS, "ledgercalls": LEDGERCALLS, "insights": [[x["title"], x["text"]] for x in INSIGHTS], "idxruns": len(IDXRUNS), "batches": BATCHES, "habits": HABITS, "hsets": HSETS, "books": [[b["title"], b["status"], b.get("rating"), b.get("finished")] for b in BOOKS], "bsaves": BSAVES, "tarot": TAROT, "tmean": TMEAN, "tspreads": TSPREADS, "tsaves": TSAVES, "ses": SES}
        else: body = {"ok": False, "error": "unknown_action"}
        return body
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); raw = self.rfile.read(n).decode()
        POSTS.append(self.headers.get("Content-Type"))
        try: b = json.loads(raw)
        except Exception: b = None
        if b is None: body = {"ok": False, "error": "bad_request"}
        elif b.get("key") != KEY: body = {"ok": False, "error": "unauthorized"}
        else:
            it = b.get("item", {})
            act = b.get("action")
            tk = next((t for t in TASKS if t["id"] == b.get("id")), None)
            if str(act or "").startswith("log"): body = logact(b)
            elif act == "tarotsave":
                if SLOW[0]: import time; time.sleep(SLOW[0] / 1000)
                r = dict(b.get("reading") or {}); TSAVES.append(r)
                if BUSY[0]: BUSY[0] -= 1; body = {"ok": False, "error": "busy"}
                elif r.get("cid") in TCID: body = dict(TCID[r["cid"]], duplicate=True)
                elif r.get("id") and not any(x["id"] == r["id"] for x in TAROT): body = {"ok": False, "error": "not_writable"}
                else:
                    rid = r.get("id") or "tr-n" + str(len(TSAVES))
                    rec = {"id": rid, "kind": "reading", "day": r["day"], "spread": r["spread"], "sname": r.get("sname", ""), "q": r.get("q", ""), "title": r.get("q") or "Open reading", "pos": r["pos"], "cards": r["cards"], "notes": r.get("notes", []), "sum": r.get("sum", ""), "weekly": bool(r.get("weekly"))}
                    if rec["weekly"]:
                        d0 = dt.date.fromisoformat(rec["day"]); m0 = d0 - dt.timedelta(days=d0.weekday())
                        for x in TAROT:
                            if x["weekly"] and x["id"] != rid and m0.isoformat() <= x["day"] <= (m0 + dt.timedelta(days=6)).isoformat(): x["weekly"] = False
                    TAROT[:] = [x for x in TAROT if x["id"] != rid] + [rec]
                    body = {"ok": True, "version": VER["v"], "reading": rec}
                    if r.get("cid"): TCID[r["cid"]] = body
            elif act == "tarotbookimport" and TB["on"]:
                TB["imports"] += 1; before = TB["made"]; TB["made"] = min(156, TB["made"] + 60)
                body = {"ok": True, "version": VER["v"], "made": TB["made"] - before, "books": tb_counts(), "left": 156 - TB["made"]}
            elif act == "tarotsuggest" and TB["on"]:
                TB["suggests"].append({k: b.get(k) for k in ("mode", "at", "q", "sname", "sum", "cards")})
                if TB["fail"]: body = {"ok": False, "error": TB["fail"], "spend": SPEND}
                else:
                    cs = b.get("cards") or []; tgt = cs[b.get("at")]["id"] if b.get("mode") == "card" else "the whole spread"
                    body = {"ok": True, "version": VER["v"], "mode": b.get("mode"), "text": "Sample suggestion for " + tgt + ".\nA second line.", "model": "claude-sonnet-5-5", "cost": 0.0091, "spend": SPEND}
            elif act == "tarotmeaning":
                TMEAN[b.get("card")] = b.get("text") or ""; body = {"ok": True, "card": b.get("card"), "meaning": {"card": b.get("card"), "text": b.get("text")} if b.get("text") else None}
            elif act == "tarotspread":
                sp = b.get("spread") or {}; rec = {"id": "sp-" + str(len(TSPREADS) + 1), "kind": "spread", "title": sp.get("nm", "").upper(), "pos": sp.get("pos", [])}
                TSPREADS.append(rec); body = {"ok": True, "spread": rec}
            elif act == "apiarysave" and AP["on"]:
                it2 = dict(b.get("item") or {}); AP["saves"].append(json.loads(json.dumps(it2))); kind = it2.get("kind")
                lists = {"hive": AHIVES, "check": ACHECKS}
                if AP["fail"]: AP["fail"] -= 1; body = {"ok": False, "error": "notion_error"}
                elif it2.get("cid") in AP["cids"]: body = dict(AP["cids"][it2["cid"]], duplicate=True)
                elif kind not in ("hive", "check", "yard") or (kind == "check" and not any(h["id"] == it2.get("hive") for h in AHIVES)): body = {"ok": False, "error": "not_writable"}
                else:
                    boxes = it2.pop("boxes", None); it2.pop("cid", None)
                    if kind == "yard":
                        AYARD.update(it2); AYARD["id"] = "ap-y"; rec = AYARD
                    else:
                        rid = it2.get("id")
                        cur = next((x for x in lists[kind] if x["id"] == rid), None) if rid else None
                        if rid and not cur: body = {"ok": False, "error": "not_writable"}; rec = None
                        else:
                            AP["n"] += 1
                            rec = cur or {"id": "ap-n" + str(AP["n"]), "created": "2026-10-20T12:00:%02dZ" % AP["n"], "url": "https://www.notion.so/new"}
                            rec.update(it2); rec["id"] = rec.get("id") if cur else rec["id"]
                            if not cur: lists[kind].append(rec)
                    if rec is not None:
                        hv = None
                        if kind == "check" and boxes:
                            hv = next(h for h in AHIVES if h["id"] == rec["hive"]); hv["data"] = dict(hv["data"], boxes=boxes)
                        body = {"ok": True, "version": VER["v"], "item": rec, "hive": hv}
                        if b["item"].get("cid"): AP["cids"][b["item"]["cid"]] = body
            elif act == "apiaryremove" and AP["on"]:
                rid = b.get("id"); AP["removes"].append(rid); n0 = len(AHIVES) + len(ACHECKS)
                AHIVES[:] = [x for x in AHIVES if x["id"] != rid]; ACHECKS[:] = [x for x in ACHECKS if x["id"] != rid]
                body = {"ok": True, "removed": rid} if len(AHIVES) + len(ACHECKS) < n0 else {"ok": False, "error": "not_writable"}
            elif act == "tarotremove":
                rid = b.get("id"); before = len(TAROT) + len(TSPREADS)
                TAROT[:] = [x for x in TAROT if x["id"] != rid]; TSPREADS[:] = [x for x in TSPREADS if x["id"] != rid]
                body = {"ok": True, "removed": rid} if len(TAROT) + len(TSPREADS) < before else {"ok": False, "error": "not_writable"}
            elif act == "focus":
                if not tk: body = {"ok": False, "error": "not_writable"}
                else: tk["focus"] = b.get("day"); body = {"ok": True, "task": tk}
            elif act == "status":
                if not tk: body = {"ok": False, "error": "not_writable"}
                elif b.get("status") not in ["⬜ To Do", "🔄 In Progress", "✅ Done", "🚫 Blocked"]: body = {"ok": False, "error": "bad_request"}
                else: tk["status"] = b["status"]; body = {"ok": True, "task": tk}
            elif act == "speak":
                VOICE["calls"].append(b.get("texts"))
                if VOICE["slow"]: import time; time.sleep(VOICE["slow"] / 1000)
                if VOICE["fail"]: body = {"ok": False, "error": VOICE["fail"]}
                elif VOICE["el"]: body = {"ok": True, "provider": "elevenlabs", "voice": "Matilda", "model": "eleven_v4", "clips": [SILENT_MP3 for _ in b.get("texts", [])], "est": 0, "spend": {"month": "2026-10", "usd": 0, "calls": len(VOICE["calls"]), "chars": 1300}, "quota": {"tier": "starter", "used": 1300, "limit": 75000, "reset": 1799452800000}}
                else: body = {"ok": True, "provider": "openai", "voice": "Nova", "model": "gpt-4o-mini-tts", "clips": [SILENT_MP3 for _ in b.get("texts", [])], "est": 0.004, "spend": {"month": "2026-10", "usd": 0.0123, "calls": len(VOICE["calls"])}}
            elif act == "backupsave" and BKD["cap"]:
                if BKD["fail"]: body = {"ok": False, "error": BKD["fail"]}
                else:
                    x = b.get("backup") or {}; BKD["saves"].append(x)
                    body = {"ok": True, "version": VER["v"], "backup": {"name": x.get("name"), "id": "bk" + str(len(BKD["saves"])), "size": len(json.dumps(x.get("file"))), "kept": min(len(BKD["saves"]), 10), "keep": 10, "folder": "https://drive.google.com/drive/folders/sample-backups"}}
            elif act == "exportnow" and EXPORT["cap"]:
                EXPORT["now"] += 1
                if EXPORT["nowerr"]: body = {"ok": False, "error": EXPORT["nowerr"]}
                else:
                    st = EXPORT["st"] or exp_state("none", "")
                    if not st.get("running") or st["running"].get("stalled"): st = dict(st, running={"since": dt.datetime.now(dt.timezone.utc).isoformat(), "db": "Master Task List", "n": 1, "of": 16, "pages": 0, "stalled": False})
                    EXPORT["st"] = st; body = {"ok": True, "version": VER["v"], "export": st}
            elif act == "ask":
                msgs = b.get("messages", []); last = msgs[-1]["text"] if msgs else ""; mode = b.get("mode")
                ASKS.append({"mode": mode, "turns": len(msgs), "last": last, "ctx": b.get("context", "")[:20000], "ignore": b.get("ignore"), "breaks": b.get("breaks")})
                model = "claude-haiku-4-5" if mode == "fast" else "claude-sonnet-5-5"; cost = 0.012 if mode == "fast" else 0.035
                props = []
                if mode == "year" and ASTRO["fail"] > 0: ASTRO["fail"] -= 1; body = {"ok": False, "error": "ai_unavailable", "detail": "overloaded"}
                elif mode == "brief" and BRIEF["fail"] > 0: BRIEF["fail"] -= 1; BRIEF["n"] += 1; body = {"ok": False, "error": "ai_unavailable", "detail": "overloaded"}
                elif "BUDGET" in last: body = {"ok": False, "error": "ai_budget", "spend": dict(SPEND, usd=8.0)}
                else:
                    if mode == "brief":
                        import time; time.sleep(1.2)   # long enough to see COMPILING
                        BRIEF["n"] += 1; BRIEF["ctx"] = b.get("context", ""); BRIEF["ignore"] = b.get("ignore"); BRIEF["ask"] = last
                        reply = "Not JSON at all." if BRIEF["shape"] else "```json\n" + json.dumps(BRIEF_REPLY) + "\n```"
                    elif mode == "sort":
                        import time; time.sleep(0.6)
                        INBOX["n"] += 1; INBOX["ctx"] = b.get("context", "")
                        reply = json.dumps(SORT_REPLY)
                    elif mode == "year":
                        import time; time.sleep(0.8)   # long enough to see COMPILING
                        ASTRO["n"] += 1; ASTRO["ctx"] = b.get("context", ""); ASTRO["ask"] = last
                        reply = json.dumps(YEAR_REPLY)
                    elif mode == "patterns": reply = "- Evening calls drain you in weeks 39 and 35.\n- Weeks with fewer picks finish more of them.\n- Try one call-free evening next week."
                    elif mode == "summary": reply = "A steady week, Captain. The deck shipped and the hives were checked; bulbs slipped again."
                    elif "hive" in last.lower():
                        reply = "Proposed a farm calendar block."; props.append({"kind": "add_event", "input": {"title": "Feed the hives", "calendar": "farm", "date": "2026-10-10", "start_time": "09:00", "minutes": 60}})
                    elif "remind" in last.lower():
                        reply = "Proposed a reminder for Thursday at 15:00."; props.append({"kind": "add_event", "input": {"title": "Call the vet", "date": "2026-10-08", "start_time": "15:00", "minutes": 15}})
                    elif "task" in last.lower():
                        reply = "Proposed a new task."; props.append({"kind": "add_task", "input": {"title": "Order hive frames", "life_area": "🐝 Bee Yard", "priority": "🟡 Medium"}})
                    elif "pick" in last.lower():
                        t = next(t for t in TASKS if t["title"] == "Book furnace service")
                        reply = "Proposed picking it for today."; props.append({"kind": "set_focus", "input": {"task_id": t["id"], "task_title": t["title"], "day": "2026-10-06"}})
                    elif "date" in last.lower():
                        reply = "Proposed a key date."; props.append({"kind": "add_key_date", "input": {"title": "Seed order deadline", "start": "2026-11-02", "life_area": "🌿 Hollow Oak Farm", "type": "⏰ Deadline"}})
                    elif "review" in last.lower():
                        reply = "Drafted your review."; props.append({"kind": "review_draft", "input": {"week_start": "2026-10-05", "went_well": "Shipped the deck", "next_focus": "Hive winter prep"}})
                    else: reply = "Order spring bulbs first, Captain. It is two days overdue and High priority."
                    SPEND["usd"] = round(SPEND["usd"] + cost, 4); SPEND["calls"] += 1
                    body = {"ok": True, "reply": reply, "proposals": props, "model": model, "cost": cost, "spend": SPEND}
            elif act == "savereview":
                r = b.get("review", {}); RPOSTS.append(1)
                if UNSHARED: body = {"ok": False, "error": "notion_not_shared"}
                elif not r.get("week"): body = {"ok": False, "error": "bad_request"}
                else:
                    created = r["week"] not in REVIEWS
                    REVIEWS[r["week"]] = dict(REVIEWS.get(r["week"], {}), **r, id="rev-" + r["week"], url="https://www.notion.so/rev" + r["week"].replace("-", ""), saved="2026-10-11T20:05:00Z")
                    body = {"ok": True, "created": created, "review": REVIEWS[r["week"]]}
            elif act == "habitset":
                d = b.get("day", {}); HSETS.append(d)
                if HFAIL[0] > 0: HFAIL[0] -= 1; body = {"ok": False, "error": "notion_busy"}
                elif d.get("water") is not None and (d["water"] * 2) % 1: body = {"ok": False, "error": "bad_request"}
                else:
                    HABITS[d["date"]] = {"date": d["date"], "med": bool(d.get("med")), "walk": bool(d.get("walk")), "water": d.get("water"), "card": d.get("card")}
                    body = {"ok": True, "day": dict(HABITS[d["date"]], id="h-" + d["date"])}
            elif act == "booksave":
                bk = b.get("book", {}); BSAVES.append(bk)
                if bk.get("id"):
                    cur = next((x for x in BOOKS if x["id"] == bk["id"]), None)
                    if not cur: body = {"ok": False, "error": "not_writable"}
                    else:
                        for k, v in bk.items():
                            if k != "id": cur[k] = v
                        body = {"ok": True, "book": cur}
                elif bk.get("cid") in BCIDS: body = dict(BCIDS[bk["cid"]], duplicate=True)
                else:
                    nb = {"id": "bk" + str(len(BOOKS) + 10), "url": "https://www.notion.so/new", "title": bk["title"], "author": bk.get("author", ""), "status": bk.get("status", "want"),
                          "started": bk.get("started"), "finished": bk.get("finished"), "rating": None, "notes": "", "cover": bk.get("cover", ""), "ol": bk.get("ol", ""), "year": bk.get("year"), "created": "2026-10-07T12:00:00Z"}
                    BOOKS.append(nb); body = {"ok": True, "book": nb}; BCIDS[bk["cid"]] = body
            elif act == "bookremove":
                cur = next((x for x in BOOKS if x["id"] == b.get("id")), None)
                if not cur: body = {"ok": False, "error": "not_writable"}
                else: BOOKS.remove(cur); body = {"ok": True, "removed": cur["id"]}
            elif act == "queueadd":
                it2 = b.get("item", {}); QPOSTS.append(1)
                if it2.get("cid") in QCIDS: body = dict(QCIDS[it2["cid"]], duplicate=True)
                elif not str(it2.get("title", "")).strip(): body = {"ok": False, "error": "bad_title"}
                else:
                    last = max([q["priority"] or 0 for q in QUEUE if not q["bought"]] + [0])
                    nq = {"id": "q" + str(len(QUEUE) + 1), "title": it2["title"], "cost": it2.get("cost"), "priority": last + 10, "note": it2.get("note", ""), "link": "", "bought": None, "created": "2026-10-07"}
                    QUEUE.append(nq); body = {"ok": True, "item": nq}; QCIDS[it2["cid"]] = body
            elif act == "queueorder":
                ids = b.get("ids", []); QPOSTS.append(1)
                waiting = {q["id"]: q for q in QUEUE if not q["bought"]}
                if any(i not in waiting for i in ids): body = {"ok": False, "error": "not_writable"}
                else:
                    for i, qid in enumerate(ids): waiting[qid]["priority"] = (i + 1) * 10
                    body = {"ok": True, "queue": qrows()}
            elif act == "queuebought":
                qq = next((q for q in QUEUE if q["id"] == b.get("id")), None); QPOSTS.append(1)
                if not qq: body = {"ok": False, "error": "not_writable"}
                else: qq["bought"] = b.get("day"); body = {"ok": True, "queue": qrows()}
            elif act == "adddate":
                d = b.get("date", {})
                if d.get("cid") in DCIDS: body = dict(DCIDS[d["cid"]], duplicate=True)
                elif d.get("end") and d["end"] < d["start"]: body = {"ok": False, "error": "bad_time"}
                else:
                    nd = KDt(d["title"], d["start"], d.get("end"), d.get("area"), d.get("type"), bool(d.get("yearly"))); KDATES.append(nd)
                    body = {"ok": True, "date": nd}; DCIDS[d["cid"]] = body
            elif act in ("sciencelogadd", "sciencestar"):
                SCI["posts"].append(act)
                byid = {e["id"]: e for e in SCI["events"]}; bykey = {e["key"]: e for e in SCI["events"]}
                if SCI["fail"]: body = {"ok": False, "error": SCI["fail"]}
                elif act == "sciencestar":
                    if b.get("id") not in byid: body = {"ok": False, "error": "not_writable"}
                    else: byid[b["id"]]["starred"] = b.get("starred") is True; body = {"ok": True, "event": byid[b["id"]]}
                else:
                    added, skipped = [], []
                    for e in b.get("events") or []:
                        if e["key"] in bykey: skipped.append({"key": e["key"], "id": bykey[e["key"]]["id"]}); continue
                        ne = sci_ev(SCI["next"], e["key"], dt.datetime.fromisoformat(e["at"].replace("Z", "+00:00")).astimezone(TZ).isoformat(), e["dept"], e["kind"], e["title"], e.get("starred") is True); SCI["next"] += 1
                        ne.update(detail=e.get("detail", ""), value=e.get("value")); SCI["events"].append(ne); bykey[e["key"]] = ne; added.append({"key": e["key"], "id": ne["id"]})
                    body = {"ok": True, "added": added, "skipped": skipped}
            elif act == "profileput" and PROF["cap"]:
                PROF["puts"].append(sorted((b.get("items") or {}).keys()))
                if PROF["fail"]: body = {"ok": False, "error": PROF["fail"]}
                else: prof_put(b.get("items") or {}); body = {"ok": True, "version": VER["v"], "rev": PROF["rev"], "items": PROF["items"]}
            elif act == "upkeepsave" and UPK["cap"]:
                u = dict(b.get("item") or {}); UPK["saves"].append(u.get("id"))
                if not u.get("id") or not str(u.get("name", "")).strip(): body = {"ok": False, "error": "bad_request"}
                else:
                    u["page"] = "pg-" + u["id"]; UPK["items"][:] = [x for x in UPK["items"] if x["id"] != u["id"]] + [u]
                    body = {"ok": True, "version": VER["v"], "item": u}
            elif act in ("mealsave", "mealremove", "dinnerset", "mealplan", "mealimport", "mealimg", "mealthumb") and MEAL["cap"]:
                MEAL["posts"].append([act, b.get("meal") or b.get("id") or b.get("dinner") or b.get("nights") or b.get("url") or (b.get("text") or "")[:40] or (b.get("mime") or "")])
                if act == "mealimport":   # scripted: a link reads the page's recipe data; text and photo go "to Claude"
                    url = b.get("url") or ""
                    if "blocked" in url: body = {"ok": False, "error": "recipe_blocked"}
                    elif url or b.get("text") or b.get("image"):
                        via = "page" if url else "text" if b.get("text") else "photo"
                        body = {"ok": True, "version": VER["v"], "via": via, "cost": 0.005, "recipe": {"name": "Sample skillet chicken", "kind": "Chicken",
                            "ing": [{"n": "Chicken thighs", "a": "Meat + Fish", "have": False}, {"n": "Rice", "a": "Pantry", "have": True}, {"n": "Onion", "a": "Produce", "have": False}],
                            "lines": ["2 lb chicken thighs", "1 cup rice", "1 onion, diced"], "steps": ["Dice the onion.", "Brown the chicken.", "Add the rice and simmer."],
                            "servings": "4 servings", "time": "45 min", "notes": "", "source": url, "photo": "https://img.example/skillet.jpg" if url else ""}}
                        if url and "nopic" not in url: body["recipe"]["photoData"] = PIC   # 1.46: the picture, fetched by the bridge
                    else: body = {"ok": False, "error": "bad_request"}
                elif act == "mealimg":   # 1.46: a picture fetched by the bridge; "gone" can't be had
                    u = b.get("url") or ""
                    body = {"ok": False, "error": "bad_request"} if not u.startswith("https://") else {"ok": False, "error": "photo_unreachable"} if "gone" in u else {"ok": True, "version": VER["v"], "data": PIC}
                elif act == "mealthumb":   # 1.46: only the picture changes
                    m = next((x for x in MEAL["meals"] if x["id"] == b.get("id")), None)
                    if not m: body = {"ok": False, "error": "not_found"}
                    elif not str(b.get("thumb", "")).startswith("data:image/jpeg;base64,"): body = {"ok": False, "error": "bad_request"}
                    else: m["thumb"] = b["thumb"]; body = {"ok": True, "version": VER["v"], "meal": m}
                elif act == "mealsave":
                    m = dict(b.get("meal") or {})
                    if not m.get("id") or not str(m.get("name", "")).strip(): body = {"ok": False, "error": "bad_request"}
                    else:
                        if m.get("full"): MEAL["full"][m["id"]] = m.pop("full")
                        m["page"] = "pg-" + m["id"]; MEAL["meals"][:] = [x for x in MEAL["meals"] if x["id"] != m["id"]] + [m]; body = {"ok": True, "version": VER["v"], "meal": m}
                elif act == "mealremove": MEAL["meals"][:] = [x for x in MEAL["meals"] if x["id"] != b.get("id")]; body = {"ok": True, "removed": b.get("id")}
                elif act == "dinnerset":
                    d = b.get("dinner") or {}
                    MEAL["dinners"][:] = [x for x in MEAL["dinners"] if x["date"] != d.get("date")]
                    if d.get("kind") == "meal" and not any(x["id"] == d.get("meal") for x in MEAL["meals"]): body = {"ok": False, "error": "not_found"}
                    elif d.get("kind") == "none": body = {"ok": True, "version": VER["v"], "dinner": {"date": d.get("date"), "kind": "none"}}
                    else:
                        x = meal_dinner(d["date"], "planned" if d.get("status") == "planned" else "eaten", d.get("kind"), d.get("meal")); MEAL["dinners"].append(x); MEAL["dinners"].sort(key=lambda y: y["date"])
                        body = {"ok": True, "version": VER["v"], "dinner": x}
                else:   # PLAN MY WEEK, scripted: the meals made longest ago, one a night
                    MEAL["plans"] += 1; pool = ["m-curry", "m-soup", "m-pasta", "m-tacos", "m-fish"]
                    pool = [p for p in pool if any(m["id"] == p for m in MEAL["meals"])]
                    body = {"ok": True, "version": VER["v"], "plan": [{"date": n, "meal": pool[i % len(pool)], "name": next(m["name"] for m in MEAL["meals"] if m["id"] == pool[i % len(pool)]), "why": "not in a while"} for i, n in enumerate(b.get("nights") or [])],
                            "cost": 0.004, "spend": {"month": "2026-11", "usd": 0.5, "calls": 3, "budget": 8, "cap": 10, "cont": False}}
            elif act == "meditationsave" and MED["cap"]:
                m = dict(b.get("session") or {}); MED["saves"].append(m)
                if MED["fail"]: body = {"ok": False, "error": MED["fail"]}
                elif not m.get("id") or not isinstance(m.get("min"), int) or m.get("br") not in ("quiet", "box", "478", "even") or m.get("snd") not in ("none", "hum", "rain", "bowls"): body = {"ok": False, "error": "bad_request"}
                else:
                    MED["sessions"][:] = [x for x in MED["sessions"] if x["id"] != m["id"]] + [m]
                    body = {"ok": True, "version": VER["v"], "session": m}
            elif act == "meditationguide" and MED["guide"]:
                MED["gasks"].append({k: b.get(k) for k in ("len", "br", "snd", "ctx")})
                if MED["gslow"]: import time; time.sleep(MED["gslow"] / 1000)
                n = {5: 6, 10: 8, 15: 11, 20: 12, 30: 15}.get(b.get("len"))
                if MED["gfail"]: body = {"ok": False, "error": MED["gfail"], "detail": "Sample words from the service."}
                elif not n: body = {"ok": False, "error": "bad_request"}
                else: body = {"ok": True, "mantra": "Sample mantra, steady", "theme": "a sample theme", "opening": "a sample sound", "deal": "world=sea form=question move=sound ship=yes", "hour": "morning", "voice": "Sample Voice", "lines": [{"at": round(i / (n + 1), 3), "text": "Sample guide line %d." % (i + 1), "clip": SILENT_MP3} for i in range(n)], "closing": {"text": "Sample closing, back to the room.", "clip": SILENT_MP3}, "cost": 0.02}
            elif act == "tfsave" and TF["cap"]:
                m = dict(b.get("person") or {}); TF["saves"].append(m)
                if TF["fail"]: body = {"ok": False, "error": TF["fail"]}
                elif not m.get("id") or not str(m.get("name") or "").strip() or m.get("circle") not in ("", "Family", "Friends", "Farm", "Service") or not isinstance(m.get("dates"), list): body = {"ok": False, "error": "bad_request"}
                else:
                    was = next((x for x in TF["people"] if x["id"] == m["id"]), None)
                    base = {"last": None, "log": "", "card": False, "hosted": None, "served": "", "lineage": "", "page": m["id"], "url": "https://www.notion.so/tf-" + m["id"]}
                    base.update(was or {}); base.update(m); m = base
                    m["rhythm"] = m.get("rhythm") or None; m["circle"] = m.get("circle") or None
                    TF["people"][:] = [x for x in TF["people"] if x["id"] != m["id"]] + [m]
                    body = {"ok": True, "version": VER["v"], "person": m}
            elif act == "tfcontact" and TF["cap"]:
                c = dict(b.get("contact") or {}); TF["contacts"].append(c)
                was = next((x for x in TF["people"] if x["id"] == c.get("id")), None)
                if TF["fail"]: body = {"ok": False, "error": TF["fail"]}
                elif not was: body = {"ok": False, "error": "not_found"}
                elif c.get("how") not in ("Call", "Text", "Visit", "Email", "Letter", "Video"): body = {"ok": False, "error": "bad_request"}
                else:
                    line = c["day"] + " · " + c["how"] + (" · " + c["note"] if c.get("note") else "")
                    was["log"] = line + ("\n" + was["log"] if was.get("log") else "")
                    if not was.get("last") or c["day"] > was["last"]: was["last"] = c["day"]
                    body = {"ok": True, "version": VER["v"], "person": was}
            elif act == "tfremove" and TF["cap"]:
                TF["removes"].append(b.get("id")); TF["people"][:] = [x for x in TF["people"] if x["id"] != b.get("id")]; body = {"ok": True, "removed": b.get("id")}
            elif act == "meditationremove" and MED["cap"]:
                MED["removes"].append(b.get("id")); MED["sessions"][:] = [x for x in MED["sessions"] if x["id"] != b.get("id")]; body = {"ok": True, "removed": b.get("id")}
            elif act == "upkeepremove" and UPK["cap"]:
                UPK["removes"].append(b.get("id")); UPK["items"][:] = [x for x in UPK["items"] if x["id"] != b.get("id")]; body = {"ok": True, "removed": b.get("id")}
            elif act in ("inboxadd", "inboxset", "inboxremove"):
                INBOX["posts"].append(act)
                byid = {n["id"]: n for n in INBOX["notes"]}
                if INBOX["fail"]: body = {"ok": False, "error": INBOX["fail"]}
                elif act == "inboxadd":
                    nt = b.get("note", {})
                    if nt.get("cid") in INBOX["cids"]: body = dict(INBOX["cids"][nt["cid"]], duplicate=True)
                    elif not str(nt.get("text", "")).strip(): body = {"ok": False, "error": "bad_title"}
                    else:
                        n = _inote(INBOX["next"], nt["text"].strip(), nt.get("at") or "2026-10-24T12:00:00Z"); INBOX["next"] += 1; INBOX["notes"].append(n)
                        body = {"ok": True, "note": n}; INBOX["cids"][nt["cid"]] = body
                elif b.get("id") not in byid: body = {"ok": False, "error": "not_writable"}
                elif act == "inboxremove": INBOX["notes"].remove(byid[b["id"]]); body = {"ok": True, "removed": b["id"]}
                else: byid[b["id"]].update(status=b.get("status"), **{"as": b.get("as")}); body = {"ok": True, "note": byid[b["id"]]}
            elif act == "addtask":
                t = b.get("task", {})
                if t.get("cid") in TCIDS: body = dict(TCIDS[t["cid"]], duplicate=True)
                else:
                    nt = T(t["title"], "⬜ To Do", t.get("priority"), t.get("area"), t.get("due"), t.get("day")); TASKS.append(nt)
                    body = {"ok": True, "task": nt}; TCIDS[t["cid"]] = body
            elif it.get("area") not in ("personal", "farm", "hobby"): body = {"ok": False, "error": "not_writable"}
            elif it.get("title") == "FAILME": body = {"ok": False, "error": "bad_title"}
            elif it.get("cid") in SEEN: body = dict(SEEN[it["cid"]], duplicate=True)
            else:
                ev = {"id": it["area"] + ":new:" + it["cid"], "area": it["area"], "title": it["title"], "busy": False, "allDay": bool(it.get("allDay")), "location": "", "start": it["start"], "end": it["end"]}
                CREATED.append(ev); body = {"ok": True, "version": VER["v"], "event": ev}; SEEN[it["cid"]] = body
        out = json.dumps(body).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers(); self.wfile.write(out)
import mock_post_reads; mock_post_reads.wrap(H)   # bridge 1.38: reads by POST
import sys as _sys
HTTPServer(("127.0.0.1", int(_sys.argv[1]) if len(_sys.argv) > 1 else 8105), H).serve_forever()   # run.sh starts one per lane that needs it
