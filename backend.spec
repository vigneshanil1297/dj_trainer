# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all, collect_submodules

datas = []
binaries = []
hiddenimports = []

# Collect all packages that use dynamic imports or entry_points
for pkg in ('uvicorn', 'fastapi', 'starlette', 'anyio', 'h11', 'websockets', 'wsproto', 'mido', 'rtmidi'):
    d, b, h = collect_all(pkg)
    datas += d
    binaries += b
    hiddenimports += h

hiddenimports += [
    # mido MIDI backend — dynamically imported at runtime
    'mido.backends.rtmidi',
    'rtmidi',
    'rtmidi._rtmidi',
    # Backend modules
    'backend.main',
    'backend.database',
    'backend.midi_listener',
    'backend.clock_listener',
    'backend.scoring',
    'backend.lessons_data',
    'backend.mapping',
    'backend.presets',
    # uvicorn explicit
    'uvicorn.lifespan.on',
    'uvicorn.logging',
    'uvicorn.loops',
    'uvicorn.loops.auto',
    'uvicorn.loops.asyncio',
    'uvicorn.protocols',
    'uvicorn.protocols.http',
    'uvicorn.protocols.http.auto',
    'uvicorn.protocols.http.h11_impl',
    'uvicorn.protocols.websockets',
    'uvicorn.protocols.websockets.auto',
    'uvicorn.protocols.websockets.websockets_impl',
    'uvicorn.protocols.websockets.wsproto_impl',
    # stdlib
    'email.mime.text',
    'email.mime.multipart',
    'email.mime.base',
]

a = Analysis(
    ['run_backend.py'],
    pathex=['.'],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter', 'matplotlib', 'numpy', 'PIL'],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name='dj-trainer-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,  # no terminal window when launched from Electron
    onefile=True,
)
