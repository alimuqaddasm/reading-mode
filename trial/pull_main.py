#!/usr/bin/env python3
"""Bring changes made to the present Reading Mode (origin/main) into the trial, keeping the offline parts.
app.js is joined three ways (the version the trial was made from, the trial, main now); style.css and badge.js are plain
copies. Stops without writing anything if a change cannot be joined by itself. Never writes outside trial/."""
import pathlib, re, subprocess, sys, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from stamp import D, stamp

REF = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
git = lambda *a: subprocess.run(['git', '-C', str(D), *a], capture_output=True, check=True).stdout
show = lambda ref, f: git('show', f'{ref}:{f}').replace(b'\r\n', b'\n')
app = (D / 'app.js').read_bytes().replace(b'\r\n', b'\n')
base = re.search(rb'\(from main ([0-9a-f]{7,40})\)', app)[1].decode()
new = git('rev-parse', '--short=7', REF).decode().strip()
if show(base, 'index.html') != show(REF, 'index.html'):
    sys.exit('index.html changed on main: join it into trial/index.html by hand. Nothing written.')
with tempfile.TemporaryDirectory() as t:
    names = []
    for n, b in (('trial', app), ('base', show(base, 'app.js')), ('main', show(REF, 'app.js'))):
        q = pathlib.Path(t, n); q.write_bytes(b); names.append(str(q))
    m = subprocess.run(['git', 'merge-file', '-p', *names], capture_output=True)
if m.returncode:
    sys.exit(f'app.js: {m.returncode} place(s) changed both on main and in the trial. Nothing written.')
(D / 'app.js').write_bytes(m.stdout.replace(f'(from main {base})'.encode(), f'(from main {new})'.encode(), 1))
(D / 'style.css').write_bytes(show(REF, 'style.css')); (D / 'badge.js').write_bytes(show(REF, 'kit/badge.js'))
print(f'joined {base} -> {new}; page version', *stamp())
