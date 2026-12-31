#!/usr/bin/env python3
"""Write the list of page files and a version made from their content into sw.js. Run after any change in trial/."""
import hashlib, json, pathlib, re
D = pathlib.Path(__file__).parent
files = sorted(str(p.relative_to(D)) for p in D.rglob('*') if p.is_file() and p.name not in ('sw.js', 'stamp.py') and '__pycache__' not in p.parts)
sw = (D / 'sw.js').read_text()
rest = re.sub(r"const (VERSION|FILES) = .*;", "", sw)
h = hashlib.sha256(rest.encode())
for f in files: h.update(f.encode()); h.update((D / f).read_bytes())
sw = re.sub(r"const VERSION = .*;", f"const VERSION = '{h.hexdigest()[:12]}';", sw)
sw = re.sub(r"const FILES = .*;", "const FILES = " + json.dumps(['./'] + [f for f in files if f != 'index.html']) + ";", sw)
(D / 'sw.js').write_text(sw); print(h.hexdigest()[:12], len(files), 'files')
