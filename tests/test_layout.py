"""Local browser proofing of handwriting, typography and decorative layers."""
import base64
import json
import io
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'skills' / 'memory-letter' / 'scripts'))
sys.path.insert(0, str(ROOT / 'tools'))
import letter
import build

try:
    from playwright.sync_api import sync_playwright, expect
    from pypdf import PdfReader
    from PIL import Image
except ImportError:
    sync_playwright = None


@unittest.skipUnless(sync_playwright, 'Install dev-requirements.txt for browser checks')
class Layout(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.driver = sync_playwright().start()
        cls.browser = letter.browser_for(cls.driver)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.driver.stop()

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)
        self.web = self.browser.new_page(offline=True, accept_downloads=True, reduced_motion='reduce',
                                         locale='zh-CN', viewport={'width': 1280, 'height': 950})
        self.addCleanup(self.web.close)
        self.requests, self.errors = [], []
        self.web.on('request', lambda r: self.requests.append(r.url))
        self.web.on('pageerror', lambda e: self.errors.append(str(e)))
        self.open(letter.STUDIO)

    def tearDown(self):
        self.assertFalse([url for url in self.requests if url.startswith(('http:', 'https:'))])
        self.assertEqual(self.errors, [])

    def open(self, path):
        self.web.goto(path.as_uri())
        self.web.wait_for_selector('body[data-ready=yes]')

    def proof(self):
        self.web.wait_for_selector('#flowDialog[data-result]', timeout=90000)
        self.assertEqual(self.web.get_attribute('#flowDialog', 'data-result'), 'ready',
                         self.web.inner_text('#flowStatus'))

    def test_pattern_layers_and_undo(self):
        p = self.web
        p.click('#begin')
        p.click('#new')
        p.click('#patternPanel summary')
        p.select_option('#pattern', 'post')
        p.click('#patAll')
        self.assertEqual(p.evaluate('pages.map(p=>p.pattern)'), ['post', 'post'])
        self.assertNotEqual(*p.evaluate('pages.map(p=>p.variant)'))
        p.click('#undo')
        self.assertEqual(p.evaluate('pages.map(p=>p.pattern)'), ['auto', 'post'])
        distinct = p.evaluate("""()=>{
          const cv=canvas(370,525),sheet={...current(),text:'',paper:null,zone:'full'};
          const images=PATTERNS.filter(v=>v!=='custom').map(pattern=>{paint(cv,{...sheet,pattern},'blank');return cv.toDataURL()});
          const none=images.at(-1),chosen={...sheet,pattern:'post'};
          paint(cv,{...chosen,opacity:0},'blank');
          const clean=cv.toDataURL()===none;
          paint(cv,chosen,'front');const front=cv.toDataURL();
          paint(cv,chosen,'blank');const same=front===cv.toDataURL();
          paint(cv,chosen,'back');const back=cv.toDataURL();
          return [new Set(images).size,clean,same,front!==back,back!==none];
        }""")
        self.assertEqual(distinct,[8, True, True, True, True])

    def test_personal_motif_and_removal(self):
        p=self.web
        p.click('#begin')
        p.click('#new')
        p.click('#patternPanel summary')
        png=p.evaluate("""()=>{
          const c=canvas(64,64),ctx=c.getContext('2d');
          ctx.fillStyle='#991122';ctx.fillRect(0,0,50,45);return c.toDataURL().split(',')[1]
        }""")
        before=p.evaluate("el('front').toDataURL()")
        p.set_input_files('#stampFile', {'name':'symbol.png','mimeType':'image/png',
                                         'buffer':base64.b64decode(png)})
        expect(p.locator('#pattern')).to_have_value('custom')
        self.assertNotEqual(before,p.evaluate("el('front').toDataURL()"))
        p.click('#patAll')
        self.assertTrue(p.evaluate("pages.every(p=>p.pattern==='custom'&&p.stamp)"))
        p.click('#forgetStamp')
        self.assertTrue(p.evaluate("current().pattern==='auto'&&!current().stamp"))
        p.click('#undo')
        self.assertEqual(p.input_value('#pattern'),'custom')
        self.assertTrue(p.evaluate('validateProject(draft()).length===2'))

    def test_auto_text_exact_words_and_attached_photos(self):
        p = self.web
        p.evaluate("""()=>{
          isExample=false;pages=THEMES.map(t=>({...defaults(t),photos:['@'+t+'-photo']}));refresh()
        }""")
        text='亲爱的阿禾，\n\n第一次见面，谢谢你按住帽子。6月18日，我喜欢你。\nI love you. 🌊👩‍🚀\n\n'*14
        p.fill('#message',text)
        p.click('#autoLayout')
        self.proof()
        self.assertEqual(p.input_value('#follow'),'planned')
        self.assertTrue(p.evaluate('flowSession.results.length>3'))
        p.click('#dstNext')
        self.assertEqual(p.locator('#srcWords mark').text_content(),p.evaluate('flowSession.results[1].text'))
        p.click('#applyFlow')
        self.assertEqual(p.evaluate("pages.map(p=>p.text).join('')"),text)
        self.assertEqual(p.evaluate('pages.slice(0,3).map(p=>p.photos[0])'),
                         ['@sea-photo','@box-photo','@orange-photo'])
        self.assertTrue(p.evaluate('pages.slice(3).every(p=>!p.photos.length)'))
        self.assertTrue(p.evaluate("""pages.every(p=>!layout(el('front').getContext('2d'),p).overflow
            && !p.text.endsWith('👩') && !p.text.endsWith('👩‍'))"""))
        self.assertEqual(set(p.evaluate('pages.flatMap(p=>ranges(p).map(r=>r.kind))')),
                         {'pet','love','date','moment'})
        self.assertEqual(p.evaluate("ranges({...current(),text:'我爱你',accents:'我爱你'})[0].color"),
                         p.evaluate('COLORS[current().theme][0]'))
        p.click('#undo')
        self.assertEqual(p.input_value('#message'),text)
        self.assertEqual(p.evaluate('pages.length'),3)

    def test_safe_space_and_uncertain_fallback(self):
        result=self.web.evaluate("""async()=>{
          const cv=whiteCanvas(740,1050),c=cv.getContext('2d');
          c.fillStyle='#1d433f';c.fillRect(440,0,300,1050);c.fillRect(0,730,740,320);
          const p={...defaults(),paper:cv.toDataURL(),autoFlow:true,text:'Birthday wishes. '.repeat(45)};
          await loadPage(p);
          const r=detectArea(p).rect,job=expandPlans([p]);
          c.fillRect(0,0,740,1050);p.paper=cv.toDataURL();await loadPage(p);
          const blocked=detectArea(p);
          p.rect=[12,15,70,94];const specified=expandPlans([p]);
          return [r[0]+r[2]<=88,r[1]+r[3]<=146,job.length>1,
            job.map(s=>s.text).join('')===p.text,blocked===null,specified[0].rect];
        }""")
        self.assertEqual(result,[True,True,True,True,True,[12,15,70,94]])

    def test_keep_salutation_with_its_original_sheet(self):
        result=self.web.evaluate("""()=>{
          const e=Array.from({length:28},(_,i)=>({height:i<14?.056:.083,gap:.009,source:i<14?0:1}));
          const job=paginateInk(e,i=>defaults(i?'box':'sea'),2);
          const long=paginateInk(e,i=>defaults(i?'box':'sea'),3);
          const one=e.map(r=>({...r,height:.0532,gap:.004}));
          const auto=paginateInk(one,()=>defaults('sea'),0);
          return [job.map(g=>g.map(r=>r.source).join('')),long.length,
                  long.flat().every((row,i)=>row===e[i]),auto[0].length];
        }""")
        self.assertEqual(result,[['0'*14, '1'*14],3,True,14])

    def test_guides_tangents_and_crossings(self):
        results=self.web.evaluate("""()=>{
          const out=[];
          for(const color of ['#90bdf0','#bed5eb','#444444','#87868a']){
            const a=whiteCanvas(1120,920),c=a.getContext('2d');
            c.fillStyle=color;
            for(let y=110;y<920;y+=100)c.fillRect(30,y,1060,5);
            c.fillStyle='#191c26';
            c.fillRect(120,310,235,5);c.fillRect(209,289,5,50);c.fillRect(481,258,7,7);
            c.fillRect(409,384,7,51);c.fillRect(532,407,79,6);
            const pack=analyzeSheet(a),clean=pack.cleaned.getContext('2d');
            const points=[[62,311],[151,311],[210,311],[483,260],[412,412],[552,411]];
            out.push([pack.guides.stable,points.map(([x,y])=>clean.getImageData(x,y,1,1).data[0])]);
          }
          return out;
        }""")
        for stable, samples in results:
            self.assertTrue(stable)
            self.assertGreater(samples[0],235)
            self.assertTrue(all(v<45 for v in samples[1:]))


    def test_offline_model_and_manual_tint_reset(self):
        p=self.web
        # Use Latin type so this test can also run without OS CJK fonts.
        p.click('#locale')
        p.click('#trialScan')
        self.proof()
        self.assertEqual(p.evaluate('flowSession.numRows'),14)
        self.assertEqual(p.evaluate('flowSession.groups.flat().length'),14)
        self.assertTrue(p.evaluate('!!recEngine && !flowSession.ocrError'))
        self.assertTrue(p.evaluate('flowSession.results.some(p=>p.marks.length)'))
        self.assertEqual(p.evaluate('pages.length'),1)
        p.fill('#targetSheets','2')
        p.press('#targetSheets','Tab')
        self.proof()
        p.click('#applyFlow')
        self.assertEqual(p.evaluate('pages.length'),2)
        self.assertTrue(p.evaluate('pages.every(p=>p.scan&&p.cleaned&&!p.text)'))
        self.assertFalse(p.evaluate("JSON.stringify(draft()).includes('tram ticket')"))
        p.click('#hand summary')
        p.click('#compare')
        p.select_option('#brush','moment')
        before=p.evaluate('current().marks.length')
        box=p.locator('#cleaned').bounding_box()
        x,y=box['x']+8,box['y']+7
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x+30,y+17)
        p.mouse.up()
        self.assertEqual(p.evaluate('current().marks.length'),before+1)
        p.click('#resetMarks')
        self.assertEqual(p.evaluate('current().marks.length'),before)
        p.click('#close')
        with p.expect_download() as event:
            p.click('#save')
        saved=self.out/'ink.local.json'
        event.value.save_as(saved)
        p.reload()
        p.wait_for_selector('body[data-ready=yes]')
        p.set_input_files('#read',saved)
        expect(p.locator('#count')).to_contain_text('02')
        self.assertEqual(p.evaluate('current().marks.length'),before)
        self.assertTrue(p.evaluate("current().mode==='guided'&&!!current().cleaned"))

    def test_pdf_import_lite_and_safeguards(self):
        p=self.web
        p.click('#locale')
        raw=base64.b64decode(p.evaluate('practiceScan().toDataURL().split(",")[1]'))
        page=Image.open(io.BytesIO(raw)).convert('RGB')
        pdf=self.out/'fixture.pdf'
        page.save(pdf,'PDF',resolution=200,quality=97,save_all=True,append_images=[page])
        lite=self.out/'lite.html'
        lite.write_bytes(build.build(light=True))
        self.open(lite)
        self.assertFalse(p.evaluate('hasRecognizer'))
        p.click('#begin')
        p.fill('#message','Keep this opening intact.')
        p.set_input_files('#batch',pdf)
        self.proof()
        self.assertEqual(p.evaluate('flowSession.packs.length'),2)
        self.assertEqual(p.evaluate('flowSession.numRows'),28)
        self.assertFalse(p.evaluate('!!recEngine'))
        p.fill('#targetSheets','100')
        p.press('#targetSheets','Tab')
        expect(p.locator('#flowDialog')).to_have_attribute('data-result','error')
        self.assertTrue(p.is_disabled('#applyFlow'))
        p.select_option('#strategy','whole')
        self.proof()
        self.assertEqual(p.evaluate('flowSession.results.length'),2)
        p.click('#applyFlow')
        self.assertEqual(p.evaluate('pages[0].text'),'Keep this opening intact.')
        self.assertEqual(p.evaluate('pages.length'),3)
        self.assertTrue(p.evaluate('pages.slice(1).every(p=>!p.photos.length)'))
        p.click('#undo')
        self.assertEqual(p.input_value('#message'),'Keep this opening intact.')
        p.set_input_files('#batch',{'name':'unreadable.pdf','mimeType':'application/pdf','buffer':b'not a pdf'})
        expect(p.locator('#flowDialog')).to_have_attribute('data-result','error')
        p.click('#cancelFlow')
        self.assertEqual(p.input_value('#message'),'Keep this opening intact.')

    def test_sparse_notes_and_busy_paper(self):
        p=self.web
        out=p.evaluate("""()=>{
          const cv=whiteCanvas(960,750),ctx=cv.getContext('2d');
          ctx.fillStyle='#222';ctx.fillRect(700,600,95,45);
          const pack=analyzeSheet(cv);
          const entry=sourceRows([pack],'auto')[0];
          return [pack.rows.length,entry.whole,entry.width,entry.top,entry.bottom];
        }""")
        self.assertEqual(out,[1,True,960,0,750])
        p.click('#begin')
        p.fill('#message','Thank you')
        p.evaluate("""async()=>{
          const cv=whiteCanvas(300,450),c=cv.getContext('2d');
          c.fillStyle='#103340';c.fillRect(0,0,300,450);current().paper=cv.toDataURL();await loadPage(current());
        }""")
        p.click('#autoLayout')
        expect(p.locator('#flowDialog')).to_have_attribute('data-result','error')
        p.uncheck('#autoZone')
        self.proof()
        p.click('#cancelFlow')
        self.assertEqual(p.input_value('#message'),'Thank you')

    def test_discard_proof_and_mobile_width(self):
        p=self.web
        for size in (320,390,820):
            p.set_viewport_size({'width':size,'height':785})
            for _ in range(2):
                p.click('#locale')
                p.click('#autoLayout')
                self.proof()
                self.assertTrue(p.evaluate('el("flowDialog").scrollWidth<=el("flowDialog").clientWidth+1'))
                p.press('#cancelFlow','Escape')
                self.assertTrue(p.evaluate('!dirty&&isExample&&flowSession===null'))
                self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth'))


if __name__ == '__main__':
    unittest.main()
