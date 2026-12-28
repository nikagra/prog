#!/usr/bin/env python3
"""Tworzy dane przykładowe, odtwarzając 180 dni w rdzeniu referencyjnym.

    python data/generate.py

Osoby i treści są zmyślone. Prawdziwych danych nie dodawaj do repozytorium.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "reference"))
from prog_core import Gone, World  # noqa: E402

DAYS = 180
GUESTS = {
    "owner": "Ty", "babcia": "Babcia", "dziadek": "Dziadek", "ciocia": "Ciocia", "kuzyn": "Kuzyn",
    "ola": "Ola z dawnej pracy", "klub": "Klub fotograficzny", "rekruter_a": "Rekruter, firma A",
    "rekruter_b": "Rekruter, firma B", "agent": "Agent AI",
}
THINGS = {
    "lato": ("Album: lato", "album", 64, ["lato-1.jpg", "lato-2.jpg"]),
    "ogrod": ("Album: ogród", "album", 52, ["ogrod-1.jpg", "ogrod-2.jpg"]),
    "urodziny": ("Album: urodziny", "album", 38, ["urodziny-1.jpg", "urodziny-2.jpg"]),
    "gory": ("Album: góry", "album", 120, ["gory-1.jpg", "gory-2.jpg"]),
    "cv": ("CV", "file", 1, ["cv.md"]),
    "przepisy": ("Przepisy", "notes", 24, ["przepisy.md"]),
    "kalendarz": ("Kalendarz", "calendar", 180, ["kalendarz.json"]),
    "umowa": ("Skan umowy", "file", 1, ["umowa.md"]),
    "lektury": ("Lista lektur", "notes", 9, ["lektury.md"]),
}


def every(start, step, end):
    return list(range(start, end + 1, step))


# id, gość, rzecz, dzień otwarcia, life, przekroczenia, wyniesienia, dzień zamknięcia, po co ten przypadek
THRESHOLDS = [
    ("t01", "owner", "lato", 0, 60, every(25, 25, 175), [], None, "właściciel wraca co jakiś czas"),
    ("t02", "babcia", "lato", 0, 60, every(7, 7, 175), [], None, "stały gość"),
    ("t03", "dziadek", "lato", 0, 60, [20, 40, 60, 70], [], None, "przestaje wracać"),
    ("t04", "ciocia", "lato", 0, 60, [3, 63], [], None, "jedna wizyta; druga spóźniona o dzień"),
    ("t05", "owner", "ogrod", 0, 60, [40, 85], [], None, "właściciel zapomina, ale t06 żyje dalej"),
    ("t06", "babcia", "ogrod", 0, 60, every(10, 10, 180), [], None, "babcia pamięta za właściciela"),
    ("t07", "klub", "ogrod", 10, 60, [11, 14, 20], [12], None, "wyniesiono, potem zapomniano"),
    ("t08", "owner", "urodziny", 30, 60, [30, 75, 130], [], None, "właściciel wraca rzadko"),
    ("t09", "babcia", "urodziny", 30, 60, [31, 45, 104] + every(111, 7, 180), [], None, "uratowany w ostatnim dniu (45 + 59)"),
    ("t10", "ciocia", "urodziny", 30, 60, [33, 55], [], 50, "zamknięty przez właściciela; wizyta 55 odrzucona"),
    ("t11", "kuzyn", "urodziny", 30, 60, [90], [], None, "nigdy nieodwiedzony; próba w dniu zniknięcia"),
    ("t12", "owner", "gory", 0, 60, every(30, 30, 180), [], None, "największy album"),
    ("t13", "ola", "gory", 0, 60, every(15, 15, 60), [], None, "znajomość, która wygasa"),
    ("t14", "kuzyn", "gory", 100, 60, every(107, 7, 180), [], None, "otwarty późno"),
    ("t15", "owner", "cv", 0, 60, [20, 70, 125], [], None, "właściciel"),
    ("t16", "rekruter_a", "cv", 20, 30, [20, 24], [21], None, "krótki próg z wyniesieniem"),
    ("t17", "rekruter_b", "cv", 22, 30, [], [], None, "nikt nie otworzył"),
    ("t18", "owner", "przepisy", 0, 60, every(7, 7, 175), [], None, "używany co tydzień"),
    ("t19", "babcia", "przepisy", 5, 60, every(17, 12, 173), [29], None, "wyniesiony, a nadal odwiedzany"),
    ("t20", "agent", "przepisy", 40, 14, every(41, 1, 70), [], None, "agent, z którego zrezygnowano"),
    ("t21", "owner", "kalendarz", 0, 60, every(2, 2, 180), [], None, "używany stale"),
    ("t22", "agent", "kalendarz", 40, 14, every(41, 1, 120), [], None, "szeroki dostęp agenta, porzucony"),
    ("t23", "owner", "umowa", 10, 60, [60], [], None, "dokument, o którym się zapomina"),
    ("t24", "owner", "lektury", 0, 60, [50, 109], [], None, "uratowany w ostatnim dniu (50 + 59), potem ginie"),
    ("t25", "ola", "lektury", 5, 60, [64, 123], [], None, "dwa razy uratowany w ostatnim dniu"),
]


def main():
    world, events, expected = World(), [], {}
    for day in range(DAYS + 1):
        if day:
            world.tick()                                                        # 1. starzenie
        for tid, guest, thing, opened, life, visits, takes, closed, _ in THRESHOLDS:   # 2. zdarzenia
            if day == opened:
                world.open_threshold(THINGS[thing][0], thing.encode(), guest, THINGS[thing][2], life, tid)
                events.append({"day": day, "type": "open", "threshold": tid, "ok": True})
            for kind, days, action in (("cross", visits, world.cross), ("take", takes, world.take)):
                if day in days:
                    try:
                        action(tid, guest)
                        ok = True
                    except Gone:
                        ok = False
                    events.append({"day": day, "type": kind, "threshold": tid, "ok": ok})
            if day == closed:
                world.close(tid)
                events.append({"day": day, "type": "close", "threshold": tid, "ok": True})
        if day % 10 == 0:                                                       # 3. obraz na koniec dnia
            expected[str(day)] = {
                r["id"]: ({"stage": "gone", "gone_on": r["gone_on"], "taken": r["taken"]} if r["stage"] == "gone" else
                          {"stage": r["stage"], "vividness": round(r["vividness"], 4), "last": r["last"], "taken": r["taken"]})
                for r in world.look()}

    doc = {
        "days": DAYS,
        "guests": [{"id": k, "name": v} for k, v in GUESTS.items()],
        "things": [{"id": k, "name": n, "kind": kind, "items": items, "media": [f"media/{m}" for m in media]}
                   for k, (n, kind, items, media) in THINGS.items()],
        "thresholds": [{"id": t, "guest": g, "thing": th, "opened": o, "life": life, "note": note}
                       for t, g, th, o, life, _, _, _, note in THRESHOLDS],
    }
    (HERE / "world.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    (HERE / "events.jsonl").write_text("".join(json.dumps(e) + "\n" for e in events))
    (HERE / "expected_states.json").write_text(json.dumps(expected, indent=1) + "\n")
    last = expected[str(DAYS)]
    counts = {s: sum(v["stage"] == s for v in last.values()) for s in ("alive", "fading", "crumbling", "gone")}
    print(f"{len(events)} zdarzeń, odrzucone: {[(e['threshold'], e['day']) for e in events if not e['ok']]}")
    print(f"dzień {DAYS}: {counts}")


if __name__ == "__main__":
    main()
