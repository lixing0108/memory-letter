#!/usr/bin/env python3
"""Compile a local plan to a self-contained studio. PDF export optionally drives a browser."""
import argparse
import base64
import json
import math
from pathlib import Path
import sys
import tempfile

STUDIO = Path(__file__).resolve().parents[1] / 'assets' / 'studio.html'
THEMES = ('sea', 'box', 'orange')
BUILTINS = {'@' + t + '-' + part for t in THEMES for part in ['photo', 'paper']}
ATTRS = {
    'theme', 'paper', 'photos', 'text', 'scan', 'rect', 'zone',
    'font', 'size', 'accents', 'roses', 'mode', 'strength',
    'pattern', 'opacity', 'density', 'variant', 'smart', 'autoFlow', 'stamp'
}
MARKER = '<script type="application/json" id="project">null</script>'


def valid_number(value, lo, hi):
    return type(value) in (float, int) and math.isfinite(value) and lo <= value <= hi


def asset(root, value):
    if not isinstance(value, str) or not value:
        raise ValueError('A picture needs a relative path')
    if value in BUILTINS:
        return value
    # Never follow a plan outside its own directory or open a network reference.
    if value.startswith(('/', '\\')) or ':' in value or '..' in value.replace('\\', '/').split('/'):
        raise ValueError('Use local image paths inside the plan folder')
    target = (root / value).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        raise ValueError('Image missing or outside the plan folder')
    data = target.read_bytes()
    if data.startswith(b'\x89PNG\r\n\x1a\n'):
        kind = 'png'
    elif data.startswith(b'\xff\xd8\xff'):
        kind = 'jpeg'
    elif data.startswith(b'RIFF') and data[8:12] == b'WEBP':
        kind = 'webp'
    else:
        raise ValueError('Use a JPEG, PNG or WebP image')
    return f'data:image/{kind};base64,' + base64.b64encode(data).decode('ascii')


def sheet(root, spec):
    if not isinstance(spec, dict) or set(spec) - ATTRS:
        raise ValueError('Unexpected page field. See references/studio.md')
    page = spec.copy()
    for key, options in {
        'theme': THEMES, 'zone': (*THEMES, 'full'),
        'font': ('script', 'classic', 'modern'), 'mode': ('multiply', 'blue', 'raw'),
        'pattern': ('auto', 'sea', 'box', 'orange', 'post', 'dots', 'rules', 'grid', 'off', 'custom')
    }.items():
        if key in page and page[key] not in options:
            raise ValueError('Invalid ' + key)
    for key in ('text', 'accents', 'roses'):
        if key in page and not isinstance(page[key], str):
            raise ValueError(key + ' must be a string')
    if not valid_number(page.get('size', 5.65), 3.3, 8.3):
        raise ValueError('Size must be 3.3–8.3 mm')
    if not valid_number(page.get('strength', 50), 0, 100):
        raise ValueError('Strength must be 0–100')
    for field, lower, upper in [('opacity', 0, 35), ('density', 60, 150), ('variant', 0, 999999)]:
        if field in page and not valid_number(page[field], lower, upper):
            raise ValueError(f'{field} must be {lower}–{upper}')
    if type(page.get('variant', 0)) is not int:
        raise ValueError('Use a whole number for variant')
    for key in ('smart', 'autoFlow'):
        if key in page and type(page[key]) is not bool:
            raise ValueError(key + ' must be a boolean')
    if page.get('autoFlow') and (not page.get('text', '').strip() or page.get('scan')):
        raise ValueError('autoFlow needs typed text. Use the desk for scan reflow.')
    rect = page.get('rect')
    if rect is not None:
        if not isinstance(rect, list) or len(rect) != 4 or not all(valid_number(n, 0, 210) for n in rect):
            raise ValueError('Use [x, y, width, height] in mm')
        x, y, w, h = rect
        if min(w, h) < 12 or x + w > 148 or y + h > 210:
            raise ValueError('Writing area must fit the sheet and be at least 12 mm per side')
    if page.get('scan') and page.get('text'):
        raise ValueError('Use either scan or text on a sheet to avoid hidden text')
    if page.get('stamp') is not None:
        page.setdefault('pattern', 'custom')
    if page.get('pattern') == 'custom' and not page.get('stamp'):
        raise ValueError('A custom pattern needs a stamp file')
    for key in ('paper', 'scan', 'stamp'):
        if page.get(key) is not None:
            page[key] = asset(root, page[key])
    if 'paper' in page and not page['paper']:
        page.setdefault('zone', 'full')
    refs = page.get('photos', [])
    if not isinstance(refs, list) or len(refs) > 4:
        raise ValueError('Use an array of up to four back photos')
    page['photos'] = [asset(root, ref) for ref in refs]
    return page


def compile_plan(path):
    doc = json.loads(path.read_text(encoding='utf-8-sig'))
    if not isinstance(doc, dict) or set(doc) - {'version', 'lang', 'pages'}:
        raise ValueError('Expected a version, lang and pages')
    if type(doc.get('version')) is not int or doc['version'] != 1 or doc.get('lang', 'en') not in ('zh', 'en'):
        raise ValueError('Expected version 1 and language en or zh')
    if not isinstance(doc.get('pages'), list) or not doc['pages']:
        raise ValueError('Add at least one sheet')
    for number, page in enumerate(doc['pages'], 1):
        try:
            doc['pages'][number-1] = sheet(path.resolve().parent, page)
        except ValueError as exc:
            raise ValueError(f'Sheet {number}: {exc}') from exc
    return render_project(doc)


def render_project(doc):
    data = json.dumps(doc, ensure_ascii=True, separators=(',', ':'), allow_nan=False)
    # script[type=application/json] still uses HTML's raw text tokenizer.
    data = data.replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
    html = STUDIO.read_text(encoding='utf-8')
    if html.count(MARKER) != 1:
        raise ValueError('The studio must be the bundled unmodified template')
    return html.replace(MARKER, MARKER.replace('>null<', '>' + data + '<'))


def browser_for(driver):
    for channel in ['chrome', 'msedge', None]:
        try:
            return driver.chromium.launch(channel=channel, headless=True)
        except Exception:
            pass
    raise RuntimeError('Use Chrome, Edge or a Playwright Chromium installation, or export from the HTML')


def export_pdfs(html_file, formats):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as err:
        raise RuntimeError('Optional PDF automation needs playwright. You can also open the HTML and click Download.') from err
    with sync_playwright() as driver:
        browser = browser_for(driver)
        try:
            tab = browser.new_page(offline=True, accept_downloads=True, reduced_motion='reduce')
            tab.goto(html_file.resolve().as_uri(), wait_until='load')
            tab.wait_for_selector('body[data-ready]', timeout=90000)
            if tab.locator('body').get_attribute('data-ready') != 'yes':
                raise ValueError('Check the plan’s images, layout and writing area.')
            if set(formats) - {'blank'}:
                bad = tab.evaluate("""() => pages.flatMap((p,i) =>
                    !p.scan && layout(el('front').getContext('2d'),p).overflow ? [i+1] : [])""")
                if bad:
                    raise ValueError('Split text on overflowing sheets ' + ', '.join(map(str, bad)))
            count = tab.evaluate('pages.length')
            for name in formats:
                tab.select_option('#format', name)
                with tab.expect_download(timeout=30000 + 30000 * count) as info:
                    tab.click('#export')
                info.value.save_as(html_file.parent / f'{name}.pdf')
                print(f'Exported {name}.pdf')
        finally:
            browser.close()


def scan_path(root, value):
    """Resolve an explicitly named scan inside the same private directory as the plan."""
    if not value or value.startswith(('/', '\\')) or ':' in value or '..' in value.replace('\\', '/').split('/'):
        raise ValueError('Name each scan relative to the plan folder')
    path = (root / value).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError('A scan is missing or outside the plan folder')
    if path.suffix.lower() not in ('.pdf', '.jpeg', '.jpg', '.png', '.webp'):
        raise ValueError('Scans must be PDF, PNG, JPEG or WebP')
    return path


def arrange_scans(html, directory, scans, sheets=None, strategy='auto', no_ocr=False, keep_margins=False,
                  keep_rules=False):
    """Use the same offline preview as the browser. Return a standalone proof without OCR text."""
    try:
        from playwright.sync_api import sync_playwright, Error as BrowserError
    except ImportError as err:
        raise RuntimeError('Install Playwright for scan automation or use Import scans in the desk.') from err
    if sheets is not None and not 1 <= sheets <= 200:
        raise ValueError('Choose 1–200 target sheets')
    if sheets and strategy == 'whole':
        raise ValueError('Whole pages keep their own count. Omit --sheets.')
    with tempfile.TemporaryDirectory(prefix='letter-proof-', dir=directory) as folder:
        file = Path(folder) / 'layout.html'
        file.write_text(html, encoding='utf-8')
        with sync_playwright() as driver:
            browser = browser_for(driver)
            try:
                tab = browser.new_page(offline=True, reduced_motion='reduce')
                tab.goto(file.resolve().as_uri(), wait_until='load', timeout=90000)
                tab.wait_for_selector('body[data-ready]', timeout=90000)
                if tab.locator('body').get_attribute('data-ready') != 'yes':
                    raise ValueError('The private template could not be opened')
                if tab.evaluate("pages.some(p=>p.scan||p.text.length)"):
                    raise ValueError('Use empty fronts in the plan with --scans. Back photos are allowed.')
                n = tab.evaluate('pages.length')
                if sheets and sheets < n:
                    raise ValueError('Choose at least one sheet per prepared template')
                target = sheets or (n if n > 1 and strategy != 'whole' else None)
                tab.evaluate('el("batch").onchange=null')
                tab.set_input_files('#batch', scans, timeout=90000)
                options = {'target': target, 'method': strategy, 'noOCR': no_ocr,
                           'trim': not keep_margins, 'fade': not keep_rules}
                tab.evaluate('o=>launchFlow([...el("batch").files],false,o)', options)
                tab.wait_for_selector('#flowDialog[data-result]', timeout=1200000)
                if tab.locator('#flowDialog').get_attribute('data-result') != 'ready':
                    raise ValueError(tab.inner_text('#flowStatus'))
                if tab.evaluate('flowSession.results.length') < n:
                    raise ValueError('There are more templates than scanned pages. Reduce the template count.')
                print(tab.inner_text('#flowStatus'))
                print(tab.inner_text('#flowCaution'))
                tab.click('#applyFlow')
                # Transfer one sheet at a time. A long letter can exceed a single browser message.
                count = tab.evaluate('pages.length')
                project = {'version': 1, 'lang': tab.evaluate('lang'),
                           'pages': [tab.evaluate('i=>pages[i]', i) for i in range(count)]}
            except BrowserError as err:
                raise RuntimeError('Scan preview failed. Check the file in the browser desk.') from err
            finally:
                browser.close()
    return render_project(project)


def build(path, directory, formats, scans=None, **options):
    html = compile_plan(path)
    directory.mkdir(parents=True, exist_ok=True)
    out = directory / 'letter.local.html'
    targets = [out, *(directory / f'{name}.pdf' for name in formats)]
    if any(p.exists() or p.is_symlink() for p in targets):
        raise ValueError('Output already exists. Choose a new folder for the revision.')
    if scans:
        explicit = [scan_path(path.resolve().parent, item) for item in scans]
        html = arrange_scans(html, directory, explicit, **options)
    with out.open('x', encoding='utf-8', newline='\n') as f:
        f.write(html)
    print('Created letter.local.html. Keep this editable file private.')
    if formats:
        export_pdfs(out, formats)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('plan', type=Path, help='UTF-8 JSON plan with relative image references')
    ap.add_argument('directory', type=Path, help='New, private folder for this version')
    ap.add_argument('--pdf', nargs='+', choices=['a5', 'a4', 'blank'], default=[])
    ap.add_argument('--scans', nargs='+', help='PDF or images, in order, relative to the plan folder')
    ap.add_argument('--sheets', type=int, help='Target A5 count for line reflow')
    ap.add_argument('--strategy', choices=['auto', 'rows', 'whole'], default='auto')
    ap.add_argument('--no-ocr', action='store_true', help='Skip phrase recognition and auto tinting')
    ap.add_argument('--keep-margins', action='store_true', help='Keep content outside double rules')
    ap.add_argument('--keep-rules', action='store_true', help='Skip automatic rule fading')
    args = ap.parse_args()
    if not args.scans and (args.sheets is not None or args.strategy != 'auto' or args.no_ocr or
                           args.keep_margins or args.keep_rules):
        ap.error('The handwriting options require --scans')
    try:
        build(args.plan, args.directory, list(dict.fromkeys(args.pdf)), scans=args.scans,
              sheets=args.sheets, strategy=args.strategy, no_ocr=args.no_ocr,
              keep_margins=args.keep_margins, keep_rules=args.keep_rules)
    except (OSError, RuntimeError, ValueError) as err:
        print(f'Memory Letter: {err}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
