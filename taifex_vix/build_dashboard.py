"""Generate the standalone TXO VIX page and the backwards-compatible data feed."""
import csv
import json
import math
import os
import sys
from pathlib import Path
from datetime import datetime, timezone, timedelta

HERE = Path(__file__).resolve().parent
TPL = HERE / "dashboard"
DEFAULT_OUT = HERE / "vix_dashboard.html"
TENORS = (7, 14, 30)


def number(v):
    if v is None or str(v).strip().lower() in ("", "none", "nan", "na", "<na>"):
        return None
    x = float(v)
    return x if math.isfinite(x) else None


def forward(r, n, m):
    a, b = number(r[f"vix{n}"]), number(r[f"vix{m}"])
    if a is None or b is None:
        return None, "missing"
    variance = (m*b*b - n*a*a)/(m-n)
    if min(a, b) <= 0 or variance < 0:
        return None, "invalid"
    codes = [tuple(str(r.get(f"vix{k}_code{i}") or "") for i in (1, 2)) for k in (n, m)]
    quality = "ok"
    if any(r.get(f"vix{k}_mode") == "extrap" for k in (n, m)):
        quality = "extrap"
    elif all(codes[0]) and codes[0] == codes[1]:
        quality = "shared"
    elif max(number(r.get(f"vix{k}_span")) or 0 for k in (n, m)) >= 21:
        quality = "wide"
    return math.sqrt(variance), quality


def make_payload(rows):
    rows = sorted(rows, key=lambda r: str(r["trade_date"]))
    if not rows:
        raise ValueError("empty daily data")
    dates = [str(r["trade_date"])[:10] for r in rows]
    if len(set(dates)) != len(dates):
        raise ValueError("duplicate trading dates")
    for date in dates:
        datetime.strptime(date, "%Y-%m-%d")
    px = [number(r.get("close_0050")) for r in rows]
    # Correct legacy close-ratio adjustment for display only. A true 4:1 series is unchanged.
    if "2025-06-10" in dates and "2025-06-18" in dates:
        before, after = (px[dates.index(day)] for day in ("2025-06-10", "2025-06-18"))
        if all(x is not None and abs(x - 47.57) < 1e-7 for x in (before, after)):
            px = [round(x * (188.65 / 4) / 47.57, 6)
                  if x is not None and d < "2025-06-18" else x for x, d in zip(px, dates)]
    data = {"d": dates, "px": px, "schema": "txo-vix-3",
            "ba": [number(r.get("ba_ratio")) for r in rows],
            "built": datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M")}
    for k in TENORS:
        data[f"v{k}"] = [number(r[f"vix{k}"]) for r in rows]
        data[f"m{k}"] = [str(r.get(f"vix{k}_mode") or "") for r in rows]
        data[f"s{k}"] = [number(r.get(f"vix{k}_span")) for r in rows]
    for n, m in [(7, 14), (14, 30)]:
        v, q = zip(*(forward(r, n, m) for r in rows))
        data[f"f{n}"] = list(v)
        data[f"q{n}"] = list(q)
    data["source"] = ["public_daily" if r.get("source") == "public_daily" else "txo" for r in rows]
    if not any(data[f"v{k}"][-1] is not None for k in TENORS):
        raise ValueError("no valid VIX on latest date")
    return data


def build_payload(df):
    return make_payload(df.to_dict("records"))


def generate(csv_file, out_path, verbose=True):
    with open(csv_file, encoding="utf-8-sig", newline="") as f:
        payload = make_payload(csv.DictReader(f))
    head = (TPL / "template_head.html").read_text(encoding="utf-8-sig")
    tail = (TPL / "template_tail.js").read_text(encoding="utf-8-sig")
    blob = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", "\\u003c")
    html = head + "\n<script>\nlet DATA = " + blob + ";\n" + tail + "\n</script>\n</body></html>\n"
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    for file, text in ((out.with_name("data.json"), blob), (out, html)):
        tmp = file.with_name(file.name + ".tmp")
        tmp.write_bytes(text.encode("utf-8"))
        os.replace(tmp, file)
    if verbose:
        print(f"TXO VIX | {len(payload['d'])} sessions through {payload['d'][-1]} | {out}")
    return str(out)


def build(out_path=None, verbose=True):
    if __package__:
        from . import config
    else:
        sys.path.insert(0, str(HERE.parent))
        from taifex_vix import config
    return generate(config.OUT_CSV, out_path or DEFAULT_OUT, verbose)


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    build(args[0] if args else None)
    return 0


if __name__ == "__main__":
    sys.exit(main())
