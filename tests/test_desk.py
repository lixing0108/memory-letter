"""Browser acceptance checks. Install dev-requirements.txt and a Chromium browser for these."""
import json
import sys
import tempfile
import hashlib
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills" / "memory-letter"
sys.path.insert(0, str(SKILL / "scripts"))
import letter

try:
    from playwright.sync_api import sync_playwright, expect
    from pypdf import PdfReader
    from PIL import Image
    import pypdfium2 as pdfium
except ImportError:
    sync_playwright = None


@unittest.skipUnless(sync_playwright, 'Install dev-requirements.txt for browser checks')
class Desk(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.driver = sync_playwright().start()
        cls.browser = letter.browser_for(cls.driver)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.driver.stop()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.out = Path(self.temp.name)
        self.web = self.browser.new_page(offline=True, accept_downloads=True, reduced_motion="reduce",
                                         locale='en-US', viewport={'width': 1280, 'height': 860})
        self.addCleanup(self.web.close)
        self.urls = []
        self.errors = []
        self.web.on('request', lambda request: self.urls.append(request.url))
        self.web.on('pageerror', lambda error: self.errors.append(str(error)))
        self.web.goto(letter.STUDIO.as_uri())
        self.web.wait_for_selector('body[data-ready=yes]')

    def tearDown(self):
        self.assertFalse([url for url in self.urls if url.startswith(('http:', 'https:'))])
        self.assertEqual(self.errors, [])

    def download(self, button):
        with self.web.expect_download(timeout=90000) as action:
            self.web.click(button)
        dest = self.out / action.value.suggested_filename
        action.value.save_as(dest)
        return dest

    def test_odd_even_duplex(self):
        for n in (1,2,3,5,6,11,12,23,24,79,100):
            a4 = self.web.evaluate("n=>imposition(n,'a4')", n)
            self.assertEqual(len(a4), 2*((n+1)//2))
            seen = []
            for i in range(0,len(a4),2):
                for front,back in zip(a4[i],reversed(a4[i+1])):
                    if front is None:
                        self.assertIsNone(back)
                    else:
                        self.assertEqual(front[1], 'front')
                        self.assertEqual(back, [front[0],'back'])
                        seen.append(front[0])
            self.assertEqual(seen,list(range(n)))

    def test_mobile_both_languages_and_flip(self):
        page = self.web
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            for _ in range(2):
                page.click("#locale")
                self.assertTrue(page.evaluate("document.documentElement.scrollWidth<=window.innerWidth"))
                for i in range(3):
                    page.locator('#samples button').nth(i).click()
                    self.assertEqual(page.inner_text('#warning'),'')
                    page.click('#turn')
                    self.assertEqual(page.get_attribute('#flip','aria-pressed'),'true')
                    page.click('#flip')
                    self.assertEqual(page.get_attribute('#flip','aria-pressed'),'false')

    def test_draft_keeps_private_text_on_reload(self):
        p = self.web
        p.click('#begin')
        self.assertEqual(p.input_value('#message'),'')
        self.assertEqual(p.evaluate('current().photos.length'),0)
        text='Keep my exact text.\n</script>  一起去散步 🌻'
        p.fill('#message',text)
        with p.expect_file_chooser() as fc:
            p.click('#photo')
        fc.value.set_files([ROOT/'src/demo/sea-photo.jpg',ROOT/'src/demo/box-photo.jpg'])
        expect(p.locator('#photoPreview')).to_be_visible()
        p.click('#samples button:nth-child(3)')
        p.click('#locale')
        f=self.download('#save')
        saved=json.loads(f.read_text(encoding='utf-8'))
        self.assertEqual(saved['pages'][0]['text'],text)
        self.assertNotIn('sea-photo.jpg',f.read_text(encoding='utf-8'))
        p.reload()
        p.wait_for_selector('body[data-ready=yes]')
        p.set_input_files('#read', f)
        expect(p.locator('#message')).to_have_value(text)
        self.assertEqual(p.input_value('#message'),text)
        self.assertEqual(p.evaluate('current().theme'), 'orange')

    def test_split_overflow_preserves_every_character(self):
        p=self.web
        p.click('#begin')
        value='Ferry #6   每一个标点都留下。🌊\n' * 60
        p.fill('#message',value)
        self.assertNotEqual(p.inner_text('#warning'),'')
        overflow=p.evaluate("""async()=>{try{await makePDF(pages,'a5');return false}
                              catch(e){return e.message}}""")
        self.assertEqual(overflow,'overflow#1')
        for _ in range(20):
            if not p.inner_text('#warning'):
                break
            p.click('#split')
        self.assertEqual(p.inner_text('#warning'),'')
        self.assertEqual(p.evaluate("pages.map(p=>p.text).join('')"),value)
        self.assertGreater(p.evaluate("pages.length"),1)

    def test_prompts_are_position_aware_and_do_not_include_content(self):
        p=self.web
        p.click('#begin')
        p.fill('#message','UnsharedPrivateText123')
        p.click('#promptLink')
        prompt=p.input_value('#promptText')
        self.assertNotIn('UnsharedPrivateText123',prompt)
        self.assertNotIn('data:image',prompt)
        self.assertIn('12% to 89%',prompt)
        p.select_option('#paintStyle','2')
        self.assertNotEqual(p.input_value('#promptText'),prompt)
        p.click('#hidePrompt')
        p.click('#samples button:nth-child(3)')
        p.click('#promptLink')
        self.assertIn('8% to 73%',p.input_value('#promptText'))
        self.assertEqual(p.input_value('#message'),'UnsharedPrivateText123')

    def test_blue_grid_intersection_and_original(self):
        # Deliberately place a long horizontal ink stroke directly on a blue rule.
        p=self.web
        p.click('#begin')
        p.click('#hand summary')
        scan=p.evaluate("""() => {
          const a=canvas(700,350),c=a.getContext('2d');
          c.fillStyle='white';c.fillRect(0,0,700,350);
          c.fillStyle='rgb(140,190,245)';c.fillRect(0,149,700,6);
          c.fillStyle='rgb(27,31,37)';c.fillRect(100,149,270,6);
          c.fillRect(189,92,6,150);c.fillRect(437,128,5,5);
          return a.toDataURL();
        }""")
        import base64
        p.set_input_files('#pick',[])
        with p.expect_file_chooser() as fc:
            p.click('#scan')
        fc.value.set_files({'name':'scan.png','mimeType':'image/png','buffer':base64.b64decode(scan.split(',')[1])})
        expect(p.locator('#compare')).to_be_enabled()
        p.select_option('#mode','blue')
        p.click('#compare')
        alphas=p.evaluate("""() => { const c=el('cleaned').getContext('2d');
            return [[50,150],[112,150],[191,150],[438,130]].map(([x,y])=>c.getImageData(x,y,1,1).data[3]);}""")
        self.assertLess(alphas[0],15)
        self.assertTrue(all(x>210 for x in alphas[1:]))
        p.click('#close')
        p.select_option('#mode','raw')
        self.assertTrue(p.evaluate('ink(current())===bitmaps.get(current().scan)'))
        p.click('#unscan')
        self.assertIsNone(p.evaluate('current().scan'))

    def test_rendered_print_file_sizes_order_and_privacy(self):
        p=self.web
        p.evaluate("() => {pages=[0,1,2].map(i=>example(i));refresh()}")
        decoded={}
        for fmt,n,mm,flip in [('a5',6,(148,210),'LongEdge'),('a4',4,(297,210),'ShortEdge')]:
            p.select_option('#format',fmt)
            f=self.download('#export')
            doc=PdfReader(f,strict=True)
            self.assertEqual(len(doc.pages),n)
            self.assertIsNone(doc.metadata)
            self.assertEqual(doc.trailer['/Root']['/ViewerPreferences']['/Duplex'],'/DuplexFlip'+flip)
            faces=[]
            for pg in doc.pages:
                size=(round(float(pg.mediabox.width)*25.4/72), round(float(pg.mediabox.height)*25.4/72))
                self.assertEqual(size,mm)
                self.assertFalse(pg.extract_text().strip())
                faces.append({key:hashlib.sha256(value.get_object().get_data()).digest() for key,value in pg['/Resources']['/XObject'].items()})
            decoded[fmt]=faces
            src=pdfium.PdfDocument(str(f))
            for pg in src:
                bmp=pg.render(scale=.22)
                self.assertLess(bmp.to_pil().convert('L').getextrema()[0],180)
                bmp.close()
                pg.close()
            src.close()
        a=[x['/I0'] for x in decoded['a5']]
        self.assertEqual(decoded['a4'],[{'/I0':a[0],'/I1':a[2]}, {'/I0':a[3],'/I1':a[1]},
                                        {'/I0':a[4]}, {'/I1':a[5]}])


if __name__ == '__main__':
    unittest.main()
