"""Build auditable ZIPs from named public files. Do not walk a photo project or a Git checkout."""
import argparse
import hashlib
from pathlib import Path
import zipfile
from build import ROOT, OUT, build

VERSION = '0.2.0'
SKILL = 'skills/memory-letter/'
SKILL_FILES = (
    'SKILL.md', 'agents/openai.yaml', 'assets/studio.html',
    'references/story.md', 'references/studio.md',
    'scripts/letter.py', 'scripts/prepare.py',
)
FILES = (
    'README.md', 'README.zh-CN.md', 'LICENSE', 'THIRD-PARTY.txt', 'CONTRIBUTING.md',
    '.gitignore', '.gitattributes', 'dev-requirements.txt', 'index.html',
    '.github/ISSUE_TEMPLATE/bug.md', '.github/ISSUE_TEMPLATE/design.md',
    'src/studio.html', 'src/studio.css', 'src/app.js', 'src/render.js',
    'src/engines.js', 'src/design.js', 'src/flow.js', 'src/layout-ui.js',
    'vendor/digests.json', 'vendor/ort-browser.mjs.gz', 'vendor/ort-loader.mjs.gz',
    'vendor/ort-simd.wasm.gz', 'vendor/pdfjs.mjs.gz', 'vendor/pdfjs-worker.mjs.gz',
    'vendor/rec-v5.onnx.gz', 'docs/Memory-Letter-Lite.html', 'tests/test_layout.py',
    'docs/proof-zh.jpg', 'docs/proof-en.jpg', 'docs/patterns-zh.jpg', 'docs/patterns-en.jpg',
    'examples/en.json', 'examples/zh.json', 'examples/prompts.md',
    'tools/build.py', 'tools/release.py', 'tests/test_plan.py', 'tests/test_desk.py',
    *(SKILL + f for f in SKILL_FILES),
    *(f'src/demo/{k}-{s}.jpg' for k in ('sea','box','orange') for s in ('paper','photo')),
    *(f'docs/{kind}-{l}.jpg' for kind in ('cover','desk','sheets') for l in ('en','zh')),
    'docs/flip-en.webp', 'docs/flip-zh.webp',
)


def public_file(relative):
    p = ROOT / relative
    if p.is_symlink() or p.resolve() != p or not p.is_file():
        raise SystemExit(f'Expected a regular release file: {relative}')
    return p.read_bytes()


def write_zip(path, entries):
    with zipfile.ZipFile(path, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=7) as z:
        for target, source in sorted(entries.items()):
            info = zipfile.ZipInfo('memory-letter/'+target, (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, public_file(source))
    with zipfile.ZipFile(path) as z:
        if len(z.namelist()) != len(entries) or z.testzip() is not None:
            raise SystemExit('Broken archive')
        for target, source in entries.items():
            if z.read('memory-letter/'+target) != public_file(source):
                raise SystemExit(f'Content mismatch in {target}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=ROOT/'dist')
    out = parser.parse_args().out
    if OUT.read_bytes() != build() or public_file('docs/Memory-Letter-Lite.html') != build(light=True):
        raise SystemExit('Run python tools/build.py before packaging')
    out.mkdir(parents=True, exist_ok=True)
    source = out / f'memory-letter-{VERSION}-source.zip'
    skill = out / f'memory-letter-{VERSION}-skill.zip'
    desk = out / 'Memory-Letter.html'
    lite = out / 'Memory-Letter-Lite.html'
    sums = out / 'SHA256SUMS.txt'
    if any(p.exists() or p.is_symlink() for p in [source,skill,desk,lite,sums]):
        raise SystemExit('Choose a fresh output folder with --out')
    write_zip(source, {n:n for n in FILES})
    write_zip(skill, {'LICENSE':'LICENSE','THIRD-PARTY.txt':'THIRD-PARTY.txt', **{n:SKILL+n for n in SKILL_FILES}})
    desk.write_bytes(public_file(SKILL+'assets/studio.html'))
    lite.write_bytes(public_file('docs/Memory-Letter-Lite.html'))
    with sums.open('x', encoding='ascii', newline='\n') as o:
        for p in (desk,lite,skill,source):
            print(p.name, p.stat().st_size)
            o.write(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n')


if __name__ == '__main__':
    main()
