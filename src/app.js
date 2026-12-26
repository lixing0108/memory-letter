const el=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const configured=JSON.parse(el('project').textContent);
let lang=query.get('lang')||configured?.lang||(navigator.language.startsWith('zh')?'zh':'en');
lang=lang==='zh'?'zh':'en';
const lexicon={
  ...choiceText,
  promptHead:['Make paper from your own photo','用自己的照片定制信纸'],
  promptLink:['Get an art prompt for this layout','按本页留白生成绘图提示词'],
  promptIntro:['This prompt matches your writing area. It contains no letter text or photo. Only share a photo you are happy to give to an image tool.','提示词已按本页写字的位置预留空间，不含信件正文和照片。请自行决定是否把照片提供给绘图工具。'],
  promptHelp:['Paste this into an image tool alongside your chosen photo. Save the result as a JPG or PNG, then choose Change paper here and inspect the fit.','将提示词和选好的照片交给绘图工具。保存生成的 JPG 或 PNG，回来点「更换正面插画」，再检查文字有无被遮挡。'],
  medium:['Art style','画风'],water:['Watercolor','水彩和彩铅'],gouache:['Picture book','绘本水粉'],vintage:['Ink and wash','复古钢笔淡彩'],
  copy:['Copy prompt','复制提示词'],copied:['Copied','已复制'],manual:['Select and copy','请手动复制选区'],
  example:['Try a story or start your own.','点选故事，或用这张纸写自己的信。'],changing:['Switch paper. Your words stay.','换一张纸，保留你的文字和照片。'],
  write:['Write mine','开始写信'],showdemo:['See examples','重看示例'],backused:['A demo photo is still on this back.','背面仍是示例图，可更换照片。'],
  open:['Open','打开'],save:['Save draft','存草稿'],small:['The letter desk','写一封信'],title1:['A letter on the front.','正面是信，'],title2:['That day on the back.','翻过来是那天。'],
  message:['Your letter','写给对方的话'],split:['Split','拆页'],new:['＋ Page','＋ 新页'],remove:['Remove','删页'],
  photo:['Replace photo','更换背面照片'],art:['Change paper','更换正面插画'],settings:['Paper, type & highlights','纸张、字体和重点标色'],
  ink:['Type style','字体'],script:['Personal','手写风格'],classic:['Serif','衬线体'],modern:['Sans serif','无衬线体'],scale:['Max. type size','最大字号'],
  accent:['Accent words','主题色词组'],spot:['Warm words','暖色词组'],layout:['Writing area','文字区域'],
  sea:['Above the train','海边 · 中上'],box:['Below the cat','纸箱 · 中下'],orange:['Beside the branch','橘树 · 左侧'],full:['Full sheet','整页留白'],
  plain:['Use plain paper','改用素纸'],unphoto:['Clear back photos','清除背面照片'],
  hand:['Handwriting & ink corrections','手写稿与笔迹校对'],scanhelp:['A cropped scan replaces the typed text on this front. Import a bright JPG, PNG or WebP. Check thin strokes before printing.','本页正面改用手写图片，原文字会保存在草稿中。导入已裁好的明亮 JPG、PNG 或 WebP，打印前请检查细笔画。'],
  scan:['Choose scan','导入手写图片'],unscan:['Use typed text','切回文字'],mode:['Scan mode','笔迹处理'],multiply:['Dark pen','深色笔迹'],blue:['Fade blue rules','淡化蓝线'],raw:['Original color','原图原色'],strength:['Paper removal','去底强度'],
  compare:['Inspect original & result','对照原稿和处理结果'],proof:['Ink check','笔迹检查'],close:['Close','关闭'],before:['Original','原稿'],after:['On paper','提取后'],proofnote:['Check dots and horizontal strokes. If a stroke fades, reduce removal or use original color. Blue ink can fade in blue-rule mode.','请重点看点画和压在横线上的笔画。发现缺笔时降低强度或选择原图原色。淡化蓝线也可能淡化蓝色笔迹。'],
  a5:['A5 · front & back','A5 正反面'],a4:['A4 · two per sheet','A4 双面拼版'],blank:['A5 · blank fronts','A5 空白信纸'],png:['PNG · visible side','PNG 当前一面'],
  export:['Download','下载'],privacy:['Works offline. No uploads or autosave. Save a draft before leaving. The three examples use fictional AI imagery.','在浏览器本地处理，不上传、不自动保存。离开前请存草稿。三组示例图片均由 AI 虚构。'],
  a5hint:['Print at 100% on A5, portrait. Flip on the long edge.','A5 纵向，实际大小 100%，双面长边翻转。'],
  a4hint:['A4 landscape, 100%. Flip on the short edge and cut down the middle. A spare half stays blank.','A4 横向，实际大小 100%，双面短边翻转，沿中线裁开。单数张保留半张空白。'],
  blankhint:['One illustrated front per A5 sheet. Print single-sided.','每张 A5 保留一幅插画，单面打印后亲手书写。'],
  pnghint:['One visible side at 1748 × 2480 pixels.','当前显示的一面，1748 × 2480 像素。'],
  turn:['Flip to photo','翻到背面'],turnback:['Read the letter','翻回正面'],flip:['Turn this sheet over','翻转这张信纸'],
  overflow:['Text overflows. Try Auto layout or split before export.','这页装不下全文，请先用「智能排版」或手动拆页。'],askRemove:['Remove this sheet?','确定删除这一张信纸吗？'],askOpen:['Replace this draft? Save it first to keep changes.','打开后会替换当前草稿。若需保留修改，请先保存。'],
  draft:['This private JSON includes your text and photos. Keep it local.','草稿 JSON 含文字和照片，请保存在私人目录。'],asset:['Use a valid JPEG, PNG or WebP. Up to four back photos.','请使用 JPG、PNG 或 WebP，背面最多四张。'],
  invalid:['Cannot open this file. Please check its format.','无法打开文件，请检查格式。'],error:['Export failed. Check image sizes and browser support.','导出失败，请检查图片大小和浏览器支持。'],
  splithelp:['Place the cursor between two sentences first.','请先把光标放在两句话之间。'],splitdone:['Text moved to the next sheet. Add its photo.','已拆到下一页。请为新页选择照片。'],
  sample:['Start a new draft with this example? Save the current one to keep your work.','要切换成另一封示例信吗？如需保留当前编辑，请先存草稿。'],
  fresh:['Use this paper','使用这张信纸'],notice:['Unsaved work','有未保存的编辑'],prev:['Previous sheet','上一张'],next:['Next sheet','下一张'],paperchange:['You can adjust the writing area in Paper & type.','可在纸张设置里调整文字区域。'],
  handon:['Showing handwriting','正在使用手写稿'],pdfwarn:['Print one sheet to test your printer.','请先试印一张核对翻面方向。'],
  photoempty:['Add back photo','添加背面照片'],custom:['Custom area','自定区域']
};
const t=k=>lexicon[k][lang==='zh'?1:0];
const EXAMPLES=[
 {key:'sea',name:['The last tram','海边电车'],
  zh:['亲爱的阿禾，\n\n有件事，一直没告诉你。\n那天我看见电车来了。\n\n可你伸手替我按住帽子的那一刻，\n我忽然很想错过这一班。\n\n还好，你也没动。\n\n小满  ·  六月','阿禾|六月','还好，你也没动。'],
  en:['Dear June,\n\nA little confession.\nI saw the tram coming.\n\nThen you reached over to hold\nmy hat against the wind, and I\nwanted to miss it.\n\nI’m glad you stayed still, too.\n\nYours, May','June|May','I’m glad you stayed still, too.']},
 {key:'box',name:['Moving day','搬家那天'],
  zh:['豆包，\n\n搬家第一天，屋里没有床，\n没有桌子，连灯泡都只装了一颗。\n\n我下楼买了袋盐。\n回来一开门，你从纸箱里探出头，\n很小声地喵了一下。\n\n哦，原来我已经有家了。','豆包|喵','原来我已经有家了。'],
  en:['Dear Bean,\n\nOur first night here. No bed, no table,\njust one working light bulb.\n\nI went out for salt. When I came back,\nyou poked your head out of a box\nand gave me the smallest meow.\n\nOh. I was home.','Bean|meow','I was home.']},
 {key:'orange',name:['One more orange','外婆的橘子'],
  zh:['外婆，\n\n小时候，你给我剥橘子，\n连白丝都挑得干干净净。\n\n今天我也剥了一个，\n轻轻放进你手里。\n\n这回，轮到你说了。\n“我又不是小孩子了。”','外婆|橘子','我又不是小孩子了。'],
  en:['Grandma,\n\nYou used to pick every thread\nof pith off my oranges.\n\nToday I peeled one and put it\nin the palm of your hand.\n\nThis time you got to say it.\n“I’m not a little kid, you know.”','Grandma','I’m not a little kid, you know.']}
];
function defaults(theme='sea'){
  return {theme,zone:theme,paper:'@'+theme+'-paper',photos:[],text:'',font:'script',size:5.65,
    accents:'',roses:'',scan:null,mode:'multiply',strength:50,rect:null,cleaned:null,marks:[],
    stamp:null,pattern:'auto',opacity:14,density:100,variant:0,smart:true,autoFlow:false};
}
function example(i,language=lang){
  const item=EXAMPLES[i],[text,accents,roses]=item[language];
  return {...defaults(item.key),text,accents,roses,photos:['@'+item.key+'-photo'],size:language==='en'?5.6:5.8};
}
function validatePage(v){
  if(!v||typeof v!=='object'||Array.isArray(v)||!THEMES.includes(v.theme||'sea'))throw Error('invalid');
  const p=defaults(v.theme||'sea');
  for(const key of Object.keys(v)){
    if(!Object.hasOwn(p,key))throw Error('invalid');
    p[key]=v[key];
  }
  if(!Object.hasOwn(AREAS,p.zone)||!Object.hasOwn(FONTS,p.font)||!['raw','multiply','blue','guided'].includes(p.mode)
    ||![p.size,p.strength].every(Number.isFinite)||p.size<3.3||p.size>8.3||p.strength<0||p.strength>100
    ||![p.text,p.accents,p.roses].every(s=>typeof s==='string')||!Array.isArray(p.photos)||p.photos.length>4)throw Error('invalid');
  if(!PATTERNS.includes(p.pattern)||(p.pattern==='custom'&&!p.stamp)||typeof p.smart!=='boolean'||typeof p.autoFlow!=='boolean'
    ||![p.density,p.opacity,p.variant].every(Number.isFinite)||p.density<60||p.density>150||p.opacity<0||p.opacity>35
    ||!Number.isInteger(p.variant)||p.variant<0||p.variant>=1000000||!Array.isArray(p.marks)
    ||(!p.scan&&(p.cleaned||p.marks.length))||(p.mode==='guided'&&!p.cleaned)
    ||(p.autoFlow&&(!p.text.trim()||p.scan)))throw Error('invalid');
  for(const m of p.marks){
    if(!m||!Object.hasOwn(INK_COLORS,m.kind)||![m.x,m.y,m.w,m.h].every(Number.isFinite)||
       m.x<0||m.y<0||m.w<=0||m.h<=0||m.x+m.w>1.000001||m.y+m.h>1.000001)throw Error('invalid');
  }
  if(p.rect!==null){
    if(!Array.isArray(p.rect)||p.rect.length!==4||!p.rect.every(Number.isFinite))throw Error('invalid');
    const [x,y,w,h]=p.rect;
    if(x<0||y<0||w<12||h<12||x+w>148||y+h>210)throw Error('invalid');
  }
  for(const ref of [p.paper,p.scan,p.cleaned,p.stamp])if(ref!==null)checkRef(ref);
  p.photos.forEach(checkRef);
  return p;
}
function validateProject(obj){
  if(obj?.version!==1||!Array.isArray(obj.pages)||!obj.pages.length)throw Error('invalid');
  return obj.pages.map((v,i)=>{const p=validatePage(v);if(v.variant==null)p.variant=i%1000000;return p;});
}
let pages=configured?validateProject(configured):[example(0)],index=0,turned=false;
let dirty=false,isExample=!configured,sampleIndex=0,busy=false,toastTimer;
const current=()=>pages[index];
const keyList=['font','size','accents','roses','zone','mode','strength','pattern','opacity','density'];
const message=el('message');
function toast(msg){
  el('toast').textContent=msg;el('toast').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').hidden=true,4250);
}
function warn(err){
  const [code,at]=(err?.message||'').split('#');
  toast((at?'#'+at+'  ':'')+t(['overflow','asset','invalid'].includes(code)?code:'error'));
}
function note(){
  el('printnote').textContent=t(el('format').value+'hint');
}
function face(back){
  turned=back;
  el('flip').setAttribute('aria-pressed',String(back));
  el('turnText').textContent=t(back?'turnback':'turn');
}
function render(){
  const p=current(),result=paint(el('front'),p,'front');
  paint(el('back'),p,'back');
  el('warning').textContent=result.overflow?t('overflow'):'';
  el('explain').textContent=t(isExample?'example':p.photos.some(r=>r.startsWith('@'))?'backused':'changing');
  el('begin').textContent=t(isExample?'write':'showdemo');
  el('count').textContent=String(index+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');
  el('prev').disabled=index===0;el('next').disabled=index+1===pages.length;
  el('remove').disabled=pages.length<2;el('split').disabled=!!p.scan||!p.text;
  for(const k of ['unscan','mode','compare'])el(k).disabled=!p.scan;
  el('strength').disabled=!p.scan||p.mode==='raw';
  showChoices(p);
  el('unphoto').disabled=!p.photos.length;
  el('photo').querySelector('[data-k]').textContent=t(p.photos.length?'photo':'photoempty')+(p.photos.length>1?' ×'+p.photos.length:'');
  el('editbar').querySelector('label').textContent=t(p.scan?'handon':'message');
  document.querySelectorAll('#samples button').forEach((btn,i)=>btn.setAttribute('aria-current',String(!p.rect&&p.paper==='@'+THEMES[i]+'-paper')));
  return result;
}
function refresh(){
  const p=current();
  message.value=p.text;message.disabled=!!p.scan;
  el('zone').querySelector('[value="custom"]')?.remove();
  if(p.rect)el('zone').add(new Option(t('custom'),'custom'));
  for(const k of keyList)el(k).value=k==='zone'&&p.rect?'custom':p[k];
  for(const [id,ref] of [['photoPreview',p.photos[0]],['artPreview',p.paper]]){
    el(id).hidden=!ref;
    if(ref)el(id).src=getData(ref);else el(id).removeAttribute('src');
  }
  render();face(turned);
}
function localize(){
  document.documentElement.lang=lang;
  for(const node of document.querySelectorAll('[data-k]'))node.textContent=t(node.dataset.k);
  el('locale').textContent=lang==='zh'?'EN':'中文';
  for(const k of ['flip','prev','next'])el(k).setAttribute('aria-label',t(k));
  el('samples').replaceChildren();
  EXAMPLES.forEach(({key,name},i)=>{
    const b=document.createElement('button'),img=new Image();
    img.alt='';img.src=embedded[key+'-photo'];
    b.append(img,name[lang==='zh'?1:0]);b.onclick=()=>selectSample(i);el('samples').append(b);
  });
  note();
}
function edited(){dirty=true;isExample=false;if(undoState)undoState.changed=true;}
function discardUnused(){
  const active=[...pages,...(undoState?.pages||[]),...(flowSession?.results||[])];
  const refs=new Set(active.flatMap(p=>[p.paper,p.scan,p.cleaned,p.stamp,...p.photos]));
  for(const r of bitmaps.keys())if(!r.startsWith('@')&&!refs.has(r))bitmaps.delete(r);
  if(inkCache&&![...bitmaps.values()].includes(inkCache.img))inkCache=null;
}
function selectSample(i){
  if(isExample){
    sampleIndex=i;pages=[example(i)];index=0;
  }else{
    const theme=THEMES[i];
    Object.assign(current(),{theme,paper:'@'+theme+'-paper',zone:theme,rect:null});
    edited();
  }
  turned=false;refresh();discardUnused();
}
function splitSheet(){
  const p=current(),result=render();
  const pos=result.overflow?result.cut:message.selectionStart;
  if(pos<=0||pos>=p.text.length){
    message.focus();toast(t('splithelp'));return;
  }
  let cut=0;
  for(const part of clusters(p.text)){
    if(cut+part.length>pos)break;
    cut+=part.length;
  }
  if(!cut){toast(t('splithelp'));return;}
  const next={...continued(p,1,false),text:p.text.slice(cut)};
  p.text=p.text.slice(0,cut);pages.splice(++index,0,next);
  edited();turned=false;refresh();toast(t('splitdone'));
}
function download(blob,name){
  const a=document.createElement('a'),url=URL.createObjectURL(blob);
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function draft(){return {version:1,lang,pages};}
function saveDraft(){
  download(new Blob([JSON.stringify(draft())],{type:'application/json'}),'letter.local.json');
  dirty=false;toast(t('draft'));
}
async function openDraft(file){
  if(!file||dirty&&!confirm(t('askOpen')))return;
  try{
    const pack=JSON.parse(await file.text()),next=validateProject(pack);
    for(const p of next)await loadPage(p);
    pages=expandPlans(next);index=0;isExample=false;dirty=false;turned=false;undoState=null;
    if(['en','zh'].includes(pack.lang))lang=pack.lang;
    localize();refresh();
  }catch{toast(t('invalid'));}finally{discardUnused();}
}
// Re-encode uploads locally so the draft does not embed a camera's original EXIF.
async function inputImage(file,kind){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('asset');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;await img.decode();
    const cap=kind==='scan'?3300:kind==='stamp'?480:2600,scale=Math.min(1,cap/Math.max(img.width,img.height));
    const c=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
    const ctx=c.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
    const data=(kind==='scan'||kind==='stamp')?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.95);
    await loadImage(data);return data;
  }finally{URL.revokeObjectURL(url);}
}
function lock(val){
  busy=val;
  document.querySelector('main').inert=val;
  document.querySelector('header').inert=val;
}
async function images(files,kind){
  if(!files.length||busy)return;
  if(files.length>4||kind!=='photo'&&files.length>1){toast(t('asset'));return;}
  lock(true);
  try{
    const refs=[];
    for(const f of files)refs.push(await inputImage(f,kind));
    if(kind==='photo')current().photos=refs;
    else if(kind==='art'){
      current().paper=refs[0];current().rect=null;
      const detected=detectArea(current());
      if(detected)Object.assign(current(),detected);
      toast(t(detected?'areaOK':'areaFail'));
    }else Object.assign(current(),{scan:refs[0],mode:'multiply',cleaned:null,marks:[]});
    edited();turned=kind==='photo';refresh();
  }catch{toast(t('asset'));}finally{discardUnused();lock(false);}
}
async function exportFile(){
  if(busy)return;
  lock(true);
  try{
    const format=el('format').value;
    if(format==='png'){
      const cv=canvas(1748,2480);
      if(paint(cv,current(),turned?'back':'front').overflow)throw Error('overflow');
      download(await asBlob(cv,'image/png'),'memory-'+(index+1)+(turned?'-back':'-front')+'.png');
    }else{
      const pdf=await makePDF(pages,format,(i,n)=>el('exportLabel').textContent=i+' / '+n);
      download(pdf,'memory-'+format+'.pdf');toast(t('pdfwarn'));
    }
  }catch(err){warn(err);}finally{lock(false);el('exportLabel').textContent=t('export');}
}
function artPrompt(){
  // Only geometry and style leave this function. No letter contents, names or image bytes.
  const [x,y,w,h]=area(current()), zone=current().rect?'custom':current().zone;
  const x0=Math.floor(100*x/PAGE_W),x1=Math.ceil(100*(x+w)/PAGE_W);
  const y0=Math.floor(100*y/PAGE_H),y1=Math.ceil(100*(y+h)/PAGE_H);
  const style=Number(el('paintStyle').value);
  const zh=lang==='zh';
  const medium=(zh?
    ['透明水彩、细腻的彩铅线条和明快的光线','可爱有趣的绘本水粉、圆润造型和干刷肌理','复古钢笔淡彩、植物细节与温暖的旧纸色']:
    ['luminous watercolor and fine colored pencil','playful picture-book gouache with dry-brush texture','vintage ink and wash with botanical details and warm paper'])[style];
  const scene=zh?
    {sea:'把主要动作铺成底部连续的横景，顶部少许环境色。',box:'让主要形象从顶部探入画面，在下缘用一件小物回应。',orange:'让场景从右边缘延伸到底部，形成不对称的 L 形构图。',full:'只在纸张的窄边缘保留微小的手绘线索。',custom:'让插画沿书写区域的外缘生长。'}:
    {sea:'Set the main action in a continuous panorama along the bottom, with a hint of sky at the top.',box:'Let the subject peek in from the top, with a related object at the foot.',orange:'Wrap the scene along the right edge and bottom in an asymmetric L shape.',full:'Keep tiny drawn details in the narrow margins only.',custom:'Arrange the illustration outside the writing rectangle.'};
  if(zh)return '请根据我提供的参考照片画一张 A5 竖版信纸，宽高比 148:210。保留照片中人物、动物、物件的可辨识特征，以及我想记住的那个动作。画风用'+medium+'。'+scene[zone]+
    '以纸张左上角为起点，横向 '+x0+'% 到 '+x1+'%、纵向 '+y0+'% 到 '+y1+'% 围成的矩形必须是干净的浅色纸面，留给之后写信。不要让人物、枝叶或重色进入这个区域。构图连贯，不要在四角堆贴纸。直接输出铺满画面的平面原画，不要桌面、样机、文字、横线、数字、签名或水印。';
  return 'Design flat, edge-to-edge portrait A5 stationery in 148:210 proportions using the photo I provide. Preserve recognizable features, objects and the gesture that matters. Use '+medium+'. '+scene[zone]+
    ' Measuring from the upper left, keep the entire rectangle from '+x0+'% to '+x1+'% across and '+y0+'% to '+y1+'% down clear, pale paper for the letter. Keep all subjects and strong colors outside that area. Use a continuous composition. No corner stickers, desk, mockup, words, rules, numbers, signature or watermark.';
}
function showPrompt(){
  el('promptText').value=artPrompt();
  el('copyPrompt').textContent=t('copy');
}
async function copyPrompt(){
  const field=el('promptText');
  field.focus();field.select();field.setSelectionRange(0,field.value.length);
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
    else if(!document.execCommand('copy'))throw Error('manual');
    el('copyPrompt').textContent=t('copied');
  }catch{el('copyPrompt').textContent=t('manual');}
}
function initEvents(){
  el('promptLink').onclick=()=>{
    el('paintStyle').value=String(THEMES.indexOf(current().theme));
    showPrompt();el('promptDialog').showModal();
  };
  el('hidePrompt').onclick=()=>el('promptDialog').close();
  el('paintStyle').onchange=showPrompt;
  el('copyPrompt').onclick=copyPrompt;
  el('flip').onclick=el('turn').onclick=()=>face(!turned);
  el('begin').onclick=()=>{
    if(isExample){
      undoState=null;pages=[defaults(current().theme)];isExample=false;dirty=false;index=0;turned=false;refresh();message.focus();
    }else if(!dirty||confirm(t('sample'))){
      undoState=null;isExample=true;dirty=false;selectSample(sampleIndex);
    }
  };
  el('locale').onclick=()=>{
    lang=lang==='en'?'zh':'en';
    if(isExample)pages=[example(sampleIndex)];
    localize();refresh();
  };
  el('prev').onclick=()=>{if(index>0){index--;refresh();}};
  el('next').onclick=()=>{if(index<pages.length-1){index++;refresh();}};
  el('new').onclick=()=>{
    const p={...continued(current(),1,false),text:'',scan:null,marks:[],mode:'multiply',cleaned:null};
    pages.splice(++index,0,p);edited();turned=false;refresh();message.focus();
  };
  el('remove').onclick=()=>{
    if(pages.length>1&&confirm(t('askRemove'))){
      pages.splice(index,1);index=Math.min(index,pages.length-1);
      edited();refresh();discardUnused();
    }
  };
  el('split').onclick=splitSheet;
  message.oninput=()=>{current().text=message.value;edited();face(false);render();};
  for(const k of keyList)el(k).oninput=()=>{
    if(k==='zone'&&el(k).value==='custom')return;
    current()[k]=['size','strength','opacity','density'].includes(k)?+el(k).value:el(k).value;
    if(k==='zone'){current().rect=null;el('zone').querySelector('[value="custom"]')?.remove();}
    edited();face(false);render();
  };
  el('plain').onclick=()=>{Object.assign(current(),{paper:null,zone:'full',rect:null});edited();turned=false;refresh();discardUnused();};
  el('unphoto').onclick=()=>{current().photos=[];edited();turned=true;refresh();discardUnused();};
  el('unscan').onclick=()=>{Object.assign(current(),{scan:null,cleaned:null,marks:[],mode:'multiply'});edited();turned=false;refresh();discardUnused();};
  el('compare').onclick=openBrush;
  el('close').onclick=()=>el('compareview').close();
  el('save').onclick=saveDraft;
  el('open').onclick=()=>{el('read').value='';el('read').click();};
  el('read').onchange=()=>openDraft(el('read').files[0]);
  for(const k of ['photo','art','scan'])el(k).onclick=()=>{
    const pick=el('pick');pick.value='';pick.multiple=k==='photo';
    pick.onchange=()=>images([...pick.files],k);pick.click();
  };
  el('format').onchange=note;
  el('export').onclick=exportFile;
  window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
}
async function start(){
  lock(true);localize();
  // When there is no embedded project, the demo photos are explicitly fictional.
  for(const id of Object.keys(embedded))await loadImage('@'+id);
  for(const p of pages)await loadPage(p);
  pages=expandPlans(pages);
  initEvents();bindLayout();refresh();lock(false);
  document.body.dataset.ready='yes';
  if(!configured&&query.get('demo')==='scan')el('trialScan').click();
  if(!configured&&query.get('demo')==='patterns'){
    el('patternPanel').open=true;
    el('patternPanel').scrollIntoView({block:'nearest'});
  }
}
start().catch(err=>{warn(err);document.body.dataset.ready='error';});
