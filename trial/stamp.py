#!/usr/bin/env python3
"""Write the list of page files, each with its fingerprint, and a version made from them into sw.js.
Run after any change in trial/."""
import hashlib, json, pathlib, re
D = pathlib.Path(__file__).resolve().parent
SKIP = {'sw.js', 'stamp.py', 'pull_main.py'}


def stamp():
    names = sorted(p.relative_to(D).as_posix() for p in D.rglob('*') if p.is_file() and p.name not in SKIP and '__pycache__' not in p.parts)
    files = {f: hashlib.sha256((D / f).read_bytes()).hexdigest()[:16] for f in names}
    sw = (D / 'sw.js').read_text(encoding='utf-8')
    rest = re.sub(r"const (VERSION|FILES) = .*;", "", sw)
    v = hashlib.sha256((rest + json.dumps(files)).encode()).hexdigest()[:12]
    sw = re.sub(r"const VERSION = .*;", f"const VERSION = '{v}';", sw)
    sw = re.sub(r"const FILES = .*;", lambda m: "const FILES = " + json.dumps(files) + ";", sw)
    (D / 'sw.js').write_text(sw, encoding='utf-8', newline='\n')
    return v, len(files)


if __name__ == '__main__':
    print(*stamp(), 'files')
