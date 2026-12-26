"""Run the dependency-free checks with python -m unittest discover -s tests."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'memory-letter'
sys.path.insert(0, str(SKILL / 'scripts'))
sys.path.insert(0, str(ROOT / 'tools'))
import letter
import build


class Plans(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.plan = self.folder / 'plan.json'

    def write(self, pages):
        self.plan.write_text(json.dumps({'version': 1, 'pages': pages}), encoding='utf-8')
        return letter.compile_plan(self.plan)

    @staticmethod
    def project(html):
        return json.loads(html.split('id="project">', 1)[1].split('</script>', 1)[0])

    def test_studio_artifact_matches_source(self):
        self.assertEqual(letter.STUDIO.read_bytes(), build.build())

        self.assertEqual(build.LITE.read_bytes(), build.build(light=True))
        self.assertNotIn(b'id="local-rec-v5.onnx"', build.LITE.read_bytes())

    def test_pattern_and_auto_options(self):
        config = {'text': 'An exact letter.', 'autoFlow': True, 'smart': False, 'pattern': 'post',
                  'density': 109, 'opacity': 9, 'variant': 428}
        page = self.project(self.write([config]))['pages'][0]
        self.assertTrue(config.items() <= page.items())
        sample = self.project(self.write([{'stamp': '@sea-paper'}]))['pages'][0]
        self.assertEqual(sample['pattern'], 'custom')
        with self.assertRaises(ValueError):
            self.write([{'pattern': 'custom'}])
        for change in ({'pattern': 'invalid'}, {'smart': 1}, {'opacity': 37}, {'density': 0},
                       {'variant': 1.5}, {'autoFlow': 'yes'}, {'text': ' '}):
            with self.subTest(params=change), self.assertRaises(ValueError):
                self.write([{**config, **change}])

    def test_batch_scan_paths(self):
        valid = self.folder / 'page.pdf'
        valid.write_bytes(b'%PDF')
        self.assertEqual(letter.scan_path(self.folder.resolve(), 'page.pdf'), valid.resolve())
        for path in ('../page.pdf', '/private/out.pdf', 'https://example.com/page.pdf', 'unknown.pdf'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                letter.scan_path(self.folder.resolve(), path)

    def test_public_examples(self):
        for lang in ('zh', 'en'):
            plan = ROOT / 'examples' / f'{lang}.json'
            pj = self.project(letter.compile_plan(plan))
            self.assertEqual(pj['lang'], lang)
            self.assertEqual(len(pj['pages']), 3)
            self.assertTrue(all(p['photos'] == ['@'+p['theme']+'-photo'] for p in pj['pages']))

    def test_text_round_trip_and_no_script_breakout(self):
        content = '  Dear 朋友，\n\n一起。\n</ScRiPt><script>attack()</script>✨\u2028&'
        html = self.write([{'text': content, 'paper': None}])
        self.assertNotIn('attack()</script>', html)
        p = self.project(html)['pages'][0]
        self.assertEqual(p['text'], content)
        self.assertEqual(p['zone'], 'full')
        self.assertEqual(p['photos'], [])

    def test_no_network_or_parent_references(self):
        for path in ('../photo.jpg', 'sub/../../pic', 'file:/a', 'https://example.com',
                     r'\\server\share\p.jpg', 'data:image/png;base64,xyz', '/photo', '@not-supplied'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                self.write([{'photos': [path]}])

    def test_reject_ambiguous_or_malformed_inputs(self):
        for p in [{'size': True}, {'size': 3}, {'font': 'bogus'}, {'zone': 'other'},
                  {'rect': [12, 14, 142, 100]}, {'rect': [0, 1, 143, 0]}, {'size': float('nan')},
                  {'scan':'@sea-photo','text':'hidden'}, {'photos':['@sea-photo']*5},
                  {'text':23}, {'theme':'sea', 'extra':'no'}, {'photos':True}]:
            with self.subTest(field=list(p)), self.assertRaises(ValueError):
                self.write([p])
        with self.assertRaises(ValueError):
            self.write([])

    def test_keeps_unicode_and_drops_filenames(self):
        name = 'private-name-橘子.jpg'
        (self.folder/name).write_bytes((ROOT/'src/demo/orange-photo.jpg').read_bytes())
        html = self.write([{'photos':[name]}])
        self.assertNotIn(name, html)
        self.assertTrue(self.project(html)['pages'][0]['photos'][0].startswith('data:image/jpeg;base64,'))

    def test_revisions_are_non_destructive(self):
        self.write([{'text':'original'}])
        directory = self.folder/'proof'
        letter.build(self.plan, directory, [])
        self.write([{'text':'new'}])
        with self.assertRaises(ValueError):
            letter.build(self.plan, directory, [])
        self.assertEqual(self.project((directory/'letter.local.html').read_text(encoding='utf-8'))['pages'][0]['text'], 'original')


if __name__ == '__main__':
    unittest.main()
