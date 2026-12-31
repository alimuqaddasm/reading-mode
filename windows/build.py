"""Builds "Reading Mode.exe" with the C# compiler that comes with Windows.
python build.py <unpacked Microsoft.Web.WebView2 package> <output folder>"""
import pathlib, struct, subprocess, sys, tempfile
here = pathlib.Path(__file__).resolve().parent; pkg, out = map(pathlib.Path, sys.argv[1:3]); out.mkdir(parents=True, exist_ok=True)
png = (here.parent / 'trial/icons/192.png').read_bytes()
ico = pathlib.Path(tempfile.mkdtemp()) / 'app.ico'
ico.write_bytes(struct.pack('<HHHBBBBHHII', 0, 1, 1, 192, 192, 0, 0, 1, 32, len(png), 22) + png)
net = pkg / 'lib/net462'; dll = [net / 'Microsoft.Web.WebView2.Core.dll', net / 'Microsoft.Web.WebView2.WinForms.dll']; load = pkg / 'runtimes/win-x64/native/WebView2Loader.dll'
exe = out / 'Reading Mode.exe'
subprocess.run([r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe', '/nologo', '/codepage:65001', '/target:winexe', '/platform:x64', '/optimize+', f'/out:{exe}', f'/win32icon:{ico}',
    f'/win32manifest:{here / "app.manifest"}', '/r:System.dll', '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', *[f'/r:{d}' for d in dll], *[f'/resource:{d},{d.name}' for d in [*dll, load]], str(here / 'ReadingMode.cs')], check=True)
print(exe, exe.stat().st_size)
