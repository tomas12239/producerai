#!/usr/bin/env python3
"""
translate-i18n.py - Translate i18n JSON files using Chat Completions API.
Uses marker-based approach (flat string list) for faster processing.
"""
import argparse, copy, json, os, re, sys, time, traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MESSAGES_ROOT = ROOT / "i18n" / "messages"
LANDING_ROOT = ROOT / "i18n" / "pages" / "landing"
SOURCE = "en"

API_KEY = os.getenv("OPENAI_API_KEY", "")
BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

LANG_NAMES = {
    "pt-br": "Brazilian Portuguese",
    "nl": "Dutch",
    "ko": "Korean",
    "de": "German",
    "th": "Thai",
    "es": "Spanish",
}

BRANDS = [
    "producer ai", "producer ai AI", "producer ai APP",
    "Google producer ai",
    "YouTube", "TikTok", "Instagram", "Spotify", "MP3", "WAV", "MP4",
]

PLACEHOLDER_RE = re.compile(r"\{[^{}]+\}")


def call(messages, timeout=300):
    import urllib.request
    if not API_KEY:
        raise RuntimeError("OPENAI_API_KEY is required")
    body = json.dumps({"model": MODEL, "messages": messages, "max_tokens": 65536}).encode()
    req = urllib.request.Request(
        f"{BASE_URL}/chat/completions", data=body,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {API_KEY}"},
        method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode())
    content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
    if content:
        content = re.sub(r'^```[\w]*\n?', '', content.strip())
        content = re.sub(r'\n?```$', '', content)
        return content.strip()
    raise RuntimeError(f"No content: {json.dumps(data)[:200]}")


def collect(data, path=None):
    if path is None: path = []
    if isinstance(data, str):
        return [{"p": path[:], "v": data}] if data.strip() else []
    if isinstance(data, dict):
        return [x for k, v in data.items() for x in collect(v, path + [k])]
    if isinstance(data, list):
        return [x for i, v in enumerate(data) for x in collect(v, path + [i])]
    return []


def assign(data, path, val):
    c = data
    for p in path[:-1]: c = c[p]
    c[path[-1]] = val


def check_struct(a, b, p="$"):
    if isinstance(a, list):
        assert isinstance(b, list), f"{p}: not list"
        assert len(a) == len(b), f"{p}: len diff"
        for i, (x, y) in enumerate(zip(a, b)): check_struct(x, y, f"{p}[{i}]")
    elif isinstance(a, dict):
        assert isinstance(b, dict), f"{p}: not dict"
        assert set(a) == set(b), f"{p}: keys differ: {set(a)^set(b)}"
        for k in a: check_struct(a[k], b[k], f"{p}.{k}")
    else:
        assert type(a) == type(b), f"{p}: type mismatch"


NON_TRANSLATABLE_SUFFIXES = {'template', 'theme', 'url', 'src', 'icon', 'target', 'variant', 'name'}


def translate_file(src_path, dst_path, locale):
    print(f"  {src_path.name} -> {locale}", flush=True)
    with open(src_path) as f: src = json.load(f)
    dst = copy.deepcopy(src)
    leaves = collect(src)

    # Filter out non-translatable leaves
    leaves = [l for l in leaves if l["p"][-1] not in NON_TRANSLATABLE_SUFFIXES]

    if not leaves:
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        with open(dst_path, "w") as f: json.dump(src, f, ensure_ascii=False, indent=2); f.write("\n")
        return

    lang = LANG_NAMES[locale]

    batch_size = 100
    for bi in range(0, len(leaves), batch_size):
        batch = leaves[bi:bi+batch_size]
        # Protect brand names
        protected = []
        for item in batch:
            val = item["v"]
            placeholders = PLACEHOLDER_RE.findall(val)
            for idx, placeholder in enumerate(placeholders):
                val = val.replace(placeholder, f"__PLACEHOLDER_{idx}__")
            for b in BRANDS:
                val = val.replace(b, f"«{b}»")
            protected.append(val)

        payload = "\n".join(f"‹{i}›{protected[i]}›{i}›" for i in range(len(batch)))

        user = (
            f"Translate the following English text segments into {lang}. "
            "Keep brand names (producer ai, YouTube, MP3 etc), placeholders ({{count}}), and markers (‹N›...›N›) unchanged. "
            "Do not treat Generator as a brand word; translate music generator / song generator / AI generator naturally for Google SEO in the target language.\n\n"
            f"{payload}"
        )

        resp = call([
            {"role": "system", "content": "You are a translator. Return only the translated segments with their original markers. No explanations, no JSON, no markdown."},
            {"role": "user", "content": user}
        ])

        # Parse: ‹0›Hallo›0›
        parts = re.findall(r'‹(\d+)›(.*?)›\d+›', resp, re.DOTALL)
        if len(parts) != len(batch):
            # Try alternative parsing
            parts2 = re.findall(r'‹(\d+)›(.*?)(?:›\d+›|$)', resp, re.DOTALL)
            if len(parts2) >= len(batch):
                parts = parts2[:len(batch)]
            else:
                # Accept partial results, fill missing with original
                existing_indices = {int(p[0]) for p in parts}
                for i, item in enumerate(batch):
                    if i not in existing_indices:
                        parts.append((str(i), item["v"]))
                if len(parts) != len(batch):
                    print(f"    batch {bi//200+1}: {len(batch)-len(existing_indices)} missing, filled with original", flush=True)

        mapped = {}
        for idx, text in parts:
            mapped[int(idx)] = text.strip()

        for i, item in enumerate(batch):
            translated = mapped.get(i, "")
            # Unprotect brand names — strip any remaining «» markers
            if '«' in translated:
                translated = re.sub(r'«([^»]*)»', r'\1', translated)
            placeholders = PLACEHOLDER_RE.findall(item["v"])
            for idx, placeholder in enumerate(placeholders):
                translated = translated.replace(f"__PLACEHOLDER_{idx}__", placeholder)
                translated = translated.replace(f"__placeholder_{idx}__", placeholder)
            assign(dst, item["p"], translated)

        dst_path.parent.mkdir(parents=True, exist_ok=True)
        with open(dst_path, "w") as f:
            json.dump(dst, f, ensure_ascii=False, indent=2)
            f.write("\n")

        print(f"    batch {bi//batch_size+1}: {len(batch)} items ✓", flush=True)

    check_struct(src, dst)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with open(dst_path, "w") as f:
        json.dump(dst, f, ensure_ascii=False, indent=2); f.write("\n")
    print(f"    ✓", flush=True)


def source_files():
    files = []
    f = MESSAGES_ROOT / f"{SOURCE}.json"
    if f.exists(): files.append(("messages", f, MESSAGES_ROOT))
    td = MESSAGES_ROOT / "tools"
    if td.exists():
        for d in sorted(td.iterdir()):
            if d.is_dir():
                sf = d / f"{SOURCE}.json"
                if sf.exists(): files.append((f"tools/{d.name}", sf, d))
    lf = LANDING_ROOT / f"{SOURCE}.json"
    if lf.exists(): files.append(("landing", lf, LANDING_ROOT))
    return files


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--locales", required=True)
    p.add_argument("--files", help="Filter by name")
    p.add_argument("--skip-existing", action="store_true", help="Skip files that already exist")
    args = p.parse_args()
    locales = [l.strip() for l in args.locales.split(",") if l.strip()]

    files = source_files()
    if args.files:
        wanted = set(args.files.split(","))
        files = [(r, sp, dp) for r, sp, dp in files if any(w in r for w in wanted)]

    print(f"Target: {', '.join(locales)}")
    print(f"Files: {len(files)}")
    for r, sp, _ in files: print(f"  - {r}")
    print()

    failed = []
    for locale in locales:
        print(f"\n{'='*40}\n{locale} ({LANG_NAMES[locale]})\n{'='*40}", flush=True)
        for rel, src, dst_root in files:
            dst = dst_root / f"{locale}.json"
            if args.skip_existing and dst.exists():
                print(f"  {rel}: exists, skipping", flush=True)
                continue
            try:
                translate_file(src, dst, locale)
            except Exception as e:
                print(f"  ✗ {rel}: {e}", flush=True)
                traceback.print_exc()
                failed.append(f"{locale}/{rel}: {e}")

    if failed:
        print("\nFAILED:")
        for f in failed: print(f"  - {f}")
        sys.exit(1)
    print("\n✓ All done!", flush=True)


if __name__ == "__main__":
    main()
