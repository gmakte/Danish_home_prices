"""Turns a BM010 download from Finans Danmark into the website's data files.

    pip install openpyxl
    python scripts/update_data.py source/BM010.xlsx

Choose "Realiseret handelspris", houses and flats, and one or more areas when you
download the table. "Hele landet" updates data/national.json. Any municipalities in
the file update data/municipalities.json and data/history.json.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

DATA = Path(__file__).resolve().parent.parent / "data"
FIRST_YEAR = 2018
NAMES = {"Århus": "Aarhus"}  # spelling in the table: spelling on the site
TYPES = {"Parcel-/rækkehus": "house", "Ejerlejlighed": "flat"}


def read_table(path):
    """Returns {(area, type): {"2018-Q1": price}}. Merged label cells are filled down."""
    rows = list(openpyxl.load_workbook(path, data_only=True).active.iter_rows(values_only=True))
    is_quarter = lambda v: isinstance(v, str) and re.fullmatch(r"\d{4}K[1-4]", v)
    header = next((i for i, row in enumerate(rows) if any(map(is_quarter, row))), None)
    if header is None:
        sys.exit("No quarters such as 2018K1 found. Download the table with quarters as columns.")
    columns = {i: v.replace("K", "-Q") for i, v in enumerate(rows[header]) if is_quarter(v)}
    first = min(columns)
    labels, table = [None] * first, {}
    for row in rows[header + 1:]:
        labels = [new if new is not None else old for new, old in zip(row[:first], labels)]
        if any(isinstance(v, str) and "udbudspris" in v for v in labels):
            continue  # asking prices, not sale prices
        kind = next((TYPES[v] for v in labels if v in TYPES), None)
        area = next((v for v in labels if v and v not in TYPES and "handelspris" not in v), None)
        if kind and area:
            table[NAMES.get(area, area), kind] = {q: row[i] if isinstance(row[i], (int, float)) and row[i] > 0 else None for i, q in columns.items()}
    return table


def change(series, quarter):
    """Percentage change from the same quarter a year earlier."""
    before = series.get(f"{int(quarter[:4]) - 1}{quarter[4:]}")
    now = series.get(quarter)
    return round((now / before - 1) * 100, 1) if now and before else None


def write_national(table):
    house, flat = table["Hele landet", "house"], table["Hele landet", "flat"]
    quarters = [q for q in sorted(house) if int(q[:4]) >= FIRST_YEAR]
    path = DATA / "national.json"
    national = json.loads(path.read_text(encoding="utf-8"))
    national["houseChange"], national["flatChange"] = change(house, quarters[-1]), change(flat, quarters[-1])
    # json.dumps writes a missing price as null rather than Python's None.
    rows = ",\n".join(f'    {{ "quarter": "{q}", "house": {json.dumps(house[q])}, "flat": {json.dumps(flat[q])} }}' for q in quarters)
    national["quarters"] = "@@"
    text = json.dumps(national, indent=2, ensure_ascii=False).replace('"@@"', f"[\n{rows}\n  ]")
    path.write_text(text + "\n", encoding="utf-8")
    print(f"national.json: {quarters[0]} to {quarters[-1]}")


def write_municipalities(table):
    path = DATA / "municipalities.json"
    areas = json.loads(path.read_text(encoding="utf-8"))
    key = lambda name: name.lower().replace("-", " ").strip()
    found = {(key(area), kind): series for (area, kind), series in table.items()}
    # Start from the existing history, so areas missing from this download keep theirs.
    history_path = DATA / "history.json"
    history = {}
    if history_path.exists():
        old = json.loads(history_path.read_text(encoding="utf-8"))
        for name, kinds in old["areas"].items():
            history[name] = {kind: dict(zip(old["quarters"], values)) for kind, values in kinds.items()}
    updated = 0
    for area in areas:
        for kind in ("house", "flat"):
            series = found.get((key(area["name"]), kind))
            if series:
                latest = max(series)
                area[kind], area[f"{kind}Change"] = series[latest], change(series, latest)
                updated += 1
                history.setdefault(area["name"], {}).setdefault(kind, {}).update(series)
    if updated:
        lines = ",\n".join(json.dumps(a, ensure_ascii=False, separators=(",", ":")) for a in areas)
        path.write_text(f"[\n{lines}\n]\n", encoding="utf-8")
        quarters = sorted({q for kinds in history.values() for series in kinds.values() for q in series})
        rows = ",\n".join(
            f"{json.dumps(n, ensure_ascii=False)}:{json.dumps({k: [s.get(q) for q in quarters] for k, s in v.items()}, separators=(',', ':'))}"
            for n, v in history.items())
        (DATA / "history.json").write_text(f'{{"quarters":{json.dumps(quarters)},\n"areas":{{\n{rows}\n}}}}\n', encoding="utf-8")
    print(f"municipalities.json: {updated} price series updated")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    prices = read_table(sys.argv[1])
    if ("Hele landet", "house") in prices and ("Hele landet", "flat") in prices:
        write_national(prices)
    write_municipalities(prices)
