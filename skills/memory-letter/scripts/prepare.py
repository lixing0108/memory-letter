#!/usr/bin/env python3
"""Optional local photo contact sheets and PDF scan preparation. Never writes to the inputs."""
import argparse
import json
from pathlib import Path
import sys

PHOTO = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'}


def new_folder(path):
    path.mkdir(exist_ok=False, parents=True)


def album(source, out):
    from PIL import Image, ImageDraw, ImageOps
    if not source.is_dir():
        raise ValueError('Choose a photo folder')
    if out.resolve().is_relative_to(source.resolve()):
        raise ValueError('Keep the output outside the input album')
    try:
        from pillow_heif import register_heif_opener
        register_heif_opener()
    except ImportError:
        pass
    paths = [p for p in sorted(source.rglob('*')) if p.is_file() and not p.is_symlink()
             and p.resolve().is_relative_to(source.resolve())
             and '__MACOSX' not in p.parts and not p.name.startswith('._')
             and p.suffix.lower() in PHOTO]
    if not paths:
        raise ValueError('No supported pictures found')
    new_folder(out)
    records = {}
    skipped = []
    for offset in range(0, len(paths), 24):
        board = Image.new('RGB', (6 * 216, 4 * 196), '#f5f2ea')
        pen = ImageDraw.Draw(board)
        for j, path in enumerate(paths[offset:offset+24]):
            tag = f'P{offset+j+1:04}'
            x, y = (j % 6) * 216, (j // 6) * 196
            try:
                with Image.open(path) as src:
                    src.thumbnail((200, 163))
                    thumb = ImageOps.exif_transpose(src).convert('RGB')
                    thumb.thumbnail((200, 163))
                    board.paste(thumb, (x + (216-thumb.width)//2, y + (170-thumb.height)//2))
            except (OSError, ValueError, Image.DecompressionBombError):
                skipped.append(path.relative_to(source).as_posix())
                pen.text((x+65, y+80), 'Skipped', fill='#a14735')
                continue
            pen.text((x+86, y+171), tag, fill='#173837')
            records[tag] = path.relative_to(source).as_posix()
        board.save(out / f'sheet-{offset//24+1:03}.jpg', quality=88)
    index = {'pictures': records, 'skipped': skipped}
    (out / 'index.local.json').write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'{len(records)} indexed, {len(skipped)} skipped. Keep the contact sheets and index private.')
    if not records:
        raise ValueError('No decodable pictures. HEIC needs pillow-heif.')


def scans(source, out, dpi, crop):
    import pypdfium2 as pdf
    if not (96 <= dpi <= 600):
        raise ValueError('Choose 96–600 dpi')
    if crop:
        x, y, w, h = crop
        if not (x >= 0 and y >= 0 and w > 0 and h > 0 and x+w <= 1 and y+h <= 1):
            raise ValueError('Crop uses x y width height as fractions of the page')
    doc = pdf.PdfDocument(str(source))
    try:
        if len(doc) < 1:
            raise ValueError('No pages')
        new_folder(out)
        for i in range(len(doc)):
            pg = doc[i]
            try:
                scale = dpi / 72
                if pg.get_width()*pg.get_height()*scale*scale > 55_000_000:
                    raise ValueError('Very large page. Use a lower --dpi')
                raster = pg.render(scale=scale)
                try:
                    im = raster.to_pil().convert('RGB')
                    if crop:
                        box = (round(im.width*x), round(im.height*y),
                               round(im.width*(x+w)), round(im.height*(y+h)))
                        im = im.crop(box)
                    im.save(out / f'ink-{i+1:03}.png')
                finally:
                    raster.close()
            finally:
                pg.close()
        print(f'{len(doc)} scans rendered. Verify margins, line crossings and signatures against the original.')
    finally:
        doc.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='mode', required=True)
    for mode in ('album', 'scan'):
        p = sub.add_parser(mode)
        p.add_argument('source', type=Path)
        p.add_argument('out', type=Path, help='Separate new private directory')
        if mode == 'scan':
            p.add_argument('--dpi', type=int, default=250)
            p.add_argument('--crop', type=float, nargs=4, metavar=('X', 'Y', 'W', 'H'))
    args = parser.parse_args()
    try:
        if args.mode == 'album':
            album(args.source, args.out)
        else:
            scans(args.source, args.out, args.dpi, args.crop)
    except ImportError as err:
        print(f'Missing optional dependency {err.name}. See references/studio.md.', file=sys.stderr)
        return 1
    except (ValueError, OSError, RuntimeError) as err:
        print(f'Cannot prepare sources: {err}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
