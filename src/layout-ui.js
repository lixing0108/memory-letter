// Bilingual choices for the automatic layout proof. No document data is translated.
const choiceText={
  trialScan:['Try a sample','试排示例稿'],trialNote:['Practice scan made with type. No real handwriting.','这是用字体模拟的练习稿，不含真实手写信。'],
  autoLayout:['Auto layout','智能排版'],scanMany:['Import scans / PDF','导入扫描件 / PDF'],undo:['Undo','撤销'],
  patCustom:['My motif','我的图案'],addStamp:['Use a personal motif','导入自己的小图案'],forgetStamp:['Remove motif','移除图案'],
  stampHint:['A small doodle on white or transparent paper works best. JPEG, PNG or WebP.','推荐白底或透明底的小涂鸦，可用 JPG、PNG 或 WebP。'],
  smart:['Color key phrases','重点标色'],pet:['Names','称呼'],love:['Love','心意'],moment:['Moments','回忆'],date:['Dates','日期'],
  patHead:['Paper patterns','信纸纹底'],pattern:['Design','纹样'],patAuto:['Match the paper','跟随插画'],
  patSea:['Sailboats & shells','帆船与贝壳'],patBox:['Paws & yarn','猫爪与毛线'],patOrange:['Oranges & leaves','橘子与叶子'],
  patPost:['Love notes','信封与爱心'],patDots:['Dots','点阵'],patRules:['Ruled','横线'],patGrid:['Grid','方格'],patOff:['None','无纹底'],
  tint:['Opacity','浓度'],density:['Density','疏密'],shuffle:['Vary pattern','换个排列'],patAll:['Apply to all sheets','应用到全部信纸'],
  findZone:['Find clear space','自动寻找插画留白'],areaOK:['Writing area detected. Check the preview.','已找到书写留白，请看预览。'],
  areaFail:['No clear area found. Choose an area manually, or change the paper.','没找到足够的留白。请手动指定文字区域，或更换底图。'],
  guided:['Follow printed rules','按横线位置淡化'],cancel:['Cancel','取消'],follow:['Paper','续页'],same:['Keep this design','沿用当前信纸'],
  cycle:['Rotate 3 designs','轮换三种插画'],planned:['Use prepared sheets','按已有空页排入'],
  strategy:['Handwriting','笔迹'],byInk:['Decide per scan','逐页判断'],byRow:['Reflow by line','逐行重排'],bySheet:['Keep page intact','保留整页'],
  sheets:['Target sheets','目标张数'],fade:['Fade regular rules','淡化等距横线'],crop:['Inside double rules','裁去双线外的页眉页脚'],
  proposal:['A5 proof','A5 预览'],applyFlow:['Use layout','采用排版'],srcWords:['Source text','输入原文'],srcImage:['Source & rows','原稿与分行'],
  empty:['Write or import a letter first.','先输入文字或导入手写稿。'],noRows:['No readable pages. Check the scan.','没有可读页面，请检查扫描件。'],
  badTarget:['Choose a whole number of sheets within the line count. Avoid squeezing many lines together.','目标张数需是正整数，不能超过识别行数。请避免把过多行挤在同一张。'],
  wholeTarget:['Intact pages stay on separate sheets. Clear the target or choose line mode.','保留整页时每页单独一张。请清空目标张数，或选择逐行重排。'],
  narrow:['Too little room. Choose a larger writing area.','当前书写区域太小，请换更大的留白。'],
  mismatch:['Layout check failed. The draft is intact.','排版校验未通过，原草稿已保留。'],
  scanFail:['Could not read the scan. Try a clear, unlocked PDF or a PNG / JPEG.','读取失败，请使用清晰、无密码的扫描 PDF 或 PNG、JPG 图片。'],
  runtime:['This browser lacks local decompression. Try a recent desktop browser.','浏览器缺少本地解压能力，请用新版桌面浏览器打开。'],
  noEngine:['In Lite, use manual ink color in Inspect.','轻量版可在「对照原稿和处理结果」里手动给笔迹上色。'],
  noOcr:['Local recognition unavailable. Lines still work. Add color in Inspect.','本机识别模型未运行，分行可用，可在对照页手动补色。'],
  undoAsk:['Restore the draft before layout or pattern changes? Later edits will also be undone.','恢复上次排版或批量调整纹底前的草稿吗？之后的编辑也会撤销。'],
  brush:['Ink tool','标色工具'],inspect:['Inspect only','只查看'],eraser:['Remove a mark','移除标记'],resetMarks:['Reset this session','还原本次标色'],
  brushHelp:['Choose a color and drag on the result. Tap a mark with Remove to clear it. Original color bypasses tints.','先选颜色，在处理结果上拖框。选择「移除标记」后点按或框选。原图原色模式会隐藏所有标色。'],
  keepFirst:['Back photos stay with their sheets. New backs start empty.','原照片留在对应的背面，新增信纸的背面留空。'],
  insertNote:['Insert after the current sheet. Its original content stays.','将插入当前页之后，保留本页已有内容。'],
  smallInk:['Some lines may print small. Allow more sheets and check a test print.','部分笔迹印出来可能偏小，建议增加张数并先试印。'],
  checkInk:['Check line crossings, signatures and colors. Switch to intact pages for drawings.','请核对压线笔画、落款和标色。遇到图画可选「保留整页」。'],
  work:['Reading locally…','正在本机读取…'],processing:['Finding key phrases','本地识别重点词'],arranging:['Composing','正在排版']
};
let undoState=null,flowSession=null;
const zhUI=()=>lang==='zh';
const tick=()=>new Promise(ok=>setTimeout(ok,0));
function saveStep(){
  undoState={pages:pages.map(p=>({...p,photos:p.photos.slice(),marks:p.marks.slice()})),
    index,turned,dirty,isExample,sampleIndex,changed:false};
}
function finishStep(){
  dirty=true;isExample=false;refresh();discardUnused();
}
function reverseStep(){
  if(!undoState||(undoState.changed&&!confirm(t('undoAsk'))))return;
  ({pages,index,turned,dirty,isExample,sampleIndex}=undoState);undoState=null;
  refresh();discardUnused();
}
function labelPattern(key){
  return t('pat'+key[0].toUpperCase()+key.slice(1));
}
function motifButtons(){
  const panel=el('motifs');
  for(const key of ['sea','box','orange','post','dots','rules','grid']){
    const b=document.createElement('button'),cv=canvas(96,72);
    b.type='button';b.dataset.key=key;b.append(cv);panel.append(b);
    const c=cv.getContext('2d');c.strokeStyle='#57827e';c.fillStyle='#57827e';c.lineWidth=2;
    if(SHAPES[key]){
      motif(c,SHAPES[key][0],45,35,1.53,-.13,{sea:'#36799e',orange:'#b56324',box:'#955338',post:'#c14967'}[key]);
      motif(c,'star',76,16,.56,.19,'#ab7b34');
    }else{
      for(let y=15;y<=57;y+=14){
        if(key==='dots'){
          for(let x=13;x<=84;x+=14){c.beginPath();c.arc(x,y,2.3,0,2*Math.PI);c.fill();}
        }else{c.beginPath();c.moveTo(13,y);c.lineTo(83,y);c.stroke();}
      }
      if(key==='grid')for(let x=13;x<=84;x+=14){
        c.beginPath();c.moveTo(x,15);c.lineTo(x,57);c.stroke();
      }
    }
    b.onclick=()=>{el('pattern').value=key;el('pattern').dispatchEvent(new Event('input'));};
  }
}
function showChoices(p){
  const key=p.pattern==='auto'?p.theme:p.pattern;
  el('guided').hidden=el('guided').disabled=!p.cleaned;
  el('undo').hidden=!undoState;el('trialScan').hidden=!!undoState;el('smart').checked=p.smart;
  el('patLabel').textContent=labelPattern(key);
  el('opVal').textContent=p.opacity+'%';el('denVal').textContent=p.density+'%';
  for(const k of ['opacity','density'])el(k).disabled=key==='off';
  el('stampOption').disabled=el('stampOption').hidden=!p.stamp;
  el('stampImg').hidden=el('forgetStamp').hidden=!p.stamp;
  if(p.stamp)el('stampImg').src=getData(p.stamp);else el('stampImg').removeAttribute('src');
  el('shuffle').disabled=!SHAPES[key]&&key!=='custom';el('patAll').disabled=pages.length<2;
  el('swatches').replaceChildren();
  const counts=inkLabels(p);
  for(const [kind,count] of Object.entries(counts)){
    const s=document.createElement('span');
    s.textContent=t(kind)+(count?' '+count:'');s.style.color=INK_COLORS[kind];
    el('swatches').append(s);
  }
  el('swatches').hidden=!p.smart;
  if(p.scan){
    message.placeholder=zhUI()?'已保留手写笔迹，可在下方对照原稿、框选补色。':'Handwriting in use. Inspect the ink to add or remove color.';
  }else message.placeholder=zhUI()?'写在这里，长信可用「智能排版」自动拆页。':'Write here, then try Auto layout for a long letter.';
  for(const b of el('motifs').children){
    b.title=labelPattern(b.dataset.key);b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',String(key===b.dataset.key));
  }
}
function bindPaper(){
  motifButtons();
  el('addStamp').onclick=()=>{el('stampFile').value='';el('stampFile').click();};
  el('stampFile').onchange=async()=>{
    const file=el('stampFile').files[0];
    if(!file||busy)return;
    lock(true);
    try{
      const stamp=await inputImage(file,'stamp');
      saveStep();Object.assign(current(),{stamp,pattern:'custom'});turned=false;finishStep();
    }catch{toast(t('asset'));}finally{lock(false);}
  };
  el('forgetStamp').onclick=()=>{
    saveStep();const p=current();p.stamp=null;
    if(p.pattern==='custom')p.pattern='auto';
    finishStep();
  };
  el('patAll').onclick=()=>{
    saveStep();
    const {pattern,opacity,density,variant,stamp}=current();
    pages.forEach((p,i)=>Object.assign(p,{pattern,opacity,density,stamp:pattern==='custom'?stamp:p.stamp,variant:(variant+i-index+1000000)%1000000}));
    finishStep();
  };
  el('shuffle').onclick=()=>{
    const p=current();p.variant=(p.variant+1)%1000000;edited();render();
  };
  el('smart').onchange=()=>{current().smart=el('smart').checked;edited();face(false);render();};
  el('fitZone').onclick=()=>{
    const zone=detectArea(current());
    if(!zone){toast(t('areaFail'));return;}
    saveStep();Object.assign(current(),zone);turned=false;finishStep();toast(t('areaOK'));
  };
  el('undo').onclick=reverseStep;
  el('notices').onclick=async()=>{
    try{download(new Blob([await unpack('notices')],{type:'text/plain'}),'THIRD-PARTY.txt');}
    catch{toast(t('runtime'));}
  };
  if(!hasRecognizer)el('notices').textContent='Lite · PDF.js · Licenses';
}
// Drag over the cleaned proof to correct or supplement a guessed tint.
let brushStart=null,brushOriginal=null;
function brushPaint(end=null){
  const p=current(),cv=el('cleaned'),im=ink(p);
  if(cv.width!==im.width||cv.height!==im.height){cv.width=im.width;cv.height=im.height;}
  const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
  c.drawImage(im,0,0);
  if(end&&brushStart){
    const {x,y}=brushStart;
    c.lineWidth=Math.max(1,cv.width/490);c.strokeStyle=INK_COLORS[el('brush').value]||'#185555';
    c.strokeRect(x*cv.width,y*cv.height,(end.x-x)*cv.width,(end.y-y)*cv.height);
  }
}
function openBrush(){
  const p=current();brushOriginal={marks:p.marks,smart:p.smart,mode:p.mode};
  el('original').src=getData(p.scan);el('brush').value='';
  el('cleaned').classList.remove('draw');brushPaint();el('compareview').showModal();
}
function bindBrush(){
  const cv=el('cleaned'),brush=el('brush');
  function point(ev){
    const box=cv.getBoundingClientRect();
    return {x:clamp((ev.clientX-box.left)/box.width,0,1),y:clamp((ev.clientY-box.top)/box.height,0,1)};
  }
  const applied=()=>{edited();brushPaint();turned=false;refresh();};
  brush.onchange=()=>cv.classList.toggle('draw',!!brush.value);
  cv.onpointerdown=ev=>{
    if(!brush.value||ev.button!==0)return;
    brushStart=point(ev);cv.setPointerCapture(ev.pointerId);
  };
  cv.onpointermove=ev=>{if(brushStart)brushPaint(point(ev));};
  cv.onpointercancel=()=>{brushStart=null;brushPaint();};
  cv.onpointerup=ev=>{
    if(!brushStart)return;
    const a=point(ev),b=brushStart;brushStart=null;
    const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);
    const p=current(),kind=brush.value;
    if(kind==='erase'){
      p.marks=p.marks.filter(m=>!(m.x<=x+w&&m.x+m.w>=x&&m.y<=y+h&&m.y+m.h>=y));
    }else if(kind&&w>.001&&h>.001){
      p.marks=[...p.marks,{kind,x,y,w,h}];p.smart=true;
      if(p.mode==='raw')p.mode=p.cleaned?'guided':'multiply';
    }else{brushPaint();return;}
    applied();
  };
  el('resetMarks').onclick=()=>{if(brushOriginal){Object.assign(current(),brushOriginal);applied();}};
  el('compareview').onclose=()=>{
    brushStart=brushOriginal=null;cv.width=cv.height=1;el('original').removeAttribute('src');
  };
}

// A proposal is private and disposable until Apply. Other sheets keep their photos.
function pending(s){return flowSession===s&&el('flowDialog').open;}
function reportStep(label,done,total){
  el('flowStatus').textContent=label+(total?'  '+done+' / '+total:'');
  const bar=el('flowProgress');bar.hidden=false;
  if(!total)bar.removeAttribute('value');else bar.value=done/total;
}
function optionsFor(s){
  const insert=s.upload&&!isExample&&(!!current().scan||!!current().text.trim());
  const start=index+(insert?1:0);
  const follow=el('follow').value,smart=el('colorFlow').checked;
  const planned=follow==='planned';
  const base={...current(),smart,autoFlow:false};
  if(insert||s.upload&&isExample&&!s.trial){
    base.photos=[];base.accents='';base.roses='';
  }
  if(s.hand){base.scan=base.cleaned=null;base.marks=[];base.text='';base.mode='multiply';}
  if(el('autoZone').checked){
    const bounds=detectArea(base);
    if(!bounds)throw Error('areaFail');
    Object.assign(base,bounds);
  }
  const available=planned?s.planCount:insert?0:1;
  function template(i){
    if(planned&&i<available&&(i||insert)){
      const source=pages[start+i];
      return {...source,smart,photos:source.photos.slice(),autoFlow:false};
    }
    return continued(base,i,follow==='rotate');
  }
  const target=el('targetSheets').value===''?0:el('targetSheets').valueAsNumber;
  if(s.hand&&el('targetSheets').value!==''&&(!Number.isInteger(target)||target<1||target>200))throw Error('badTarget');
  return {template,insert,start,available,smart,base,target,planned,method:el('strategy').value,fade:el('lighten').checked};
}
async function inspectSources(s,o){
  const trim=el('crop').checked;
  if(!s.packs.length){
    for await(const img of readScans(s.files)){
      if(!pending(s))return;
      reportStep(t('work')+' '+(s.packs.length+1));await tick();
      const pack=analyzeSheet(img,{trim});
      s.packs.push(pack);
    }
    s.loaded=true;
  }else if(s.trim!==trim){
    for(const [i,pack] of s.packs.entries()){
      if(!pending(s))return;
      s.packs[i]=analyzeSheet(pack.source,{trim});await tick();
    }
  }
  if(!s.loaded)throw Error('scanFail');
  s.trim=trim;
  const entries=sourceRows(s.packs,o.method);
  s.groups=paginateInk(entries,o.template,o.target);
  const rows=s.packs.flatMap(pack=>pack.rows),count=rows.length;
  s.numRows=count;
  s.ocrError=false;
  if(hasRecognizer&&o.smart&&rows.some(r=>!r.hits)){
    try{
      reportStep(t('processing'),0,count);await tick();
      const engine=await recognizer();let done=0;
      for(const pack of s.packs){
        for(const r of pack.rows){
          if(!pending(s))return;
          done++;
          if(r.hits)continue;
          if(r.box[3]>r.box[2]*1.3||r.box[2]/r.box[3]>60){r.hits=[];continue;}
          reportStep(t('processing'),done,count);await tick();
          const read=await readStrip(engine,pack.cleaned,r.box);
          r.hits=tintSpans(pack,r,read);
        }
      }
    }catch{s.ocrError=true;}
  }
}
async function propose(s){
  if(!pending(s)||s.working)return;
  s.working=true;delete el('flowDialog').dataset.result;el('flowOptions').inert=true;el('flowGrid').hidden=true;
  el('flowNote').textContent=el('flowCaution').textContent='';
  el('applyFlow').disabled=true;s.results=[];discardUnused();
  s.src=s.dst=0;
  reportStep(t('work'));await tick();
  try{
    if(!pending(s))return;
    const o=s.options=optionsFor(s);
    let status='',cautions=s.trial?[t('trialNote')]:[];
    if(s.hand){
      await inspectSources(s,o);
      if(!pending(s))return;
      let tiny=false;
      for(const [j,group] of s.groups.entries()){
        if(!pending(s))return;
        reportStep(t('arranging'),j+1,s.groups.length);await tick();
        if(!pending(s))return;
        const p=materializeInk(group,s.packs,o.template(j),o.smart,o.fade);
        const weight=group.reduce((sum,r,i)=>sum+r.height+(i?r.gap:0),0);
        if(weight>ratioOf(p)*1.21)tiny=true;
        s.results.push(p);
      }
      const whole=s.groups.filter(g=>g[0].whole).length;
      const count=s.results.reduce((n,p)=>n+(o.smart?p.marks.length:0),0);
      const cropped=s.packs.filter(pack=>pack.trimmed).length;
      status=zhUI()?s.packs.length+' 页原稿 · 检出 '+s.numRows+' 行 → '+s.groups.length+' 张信纸':
        s.packs.length+(s.packs.length===1?' scan':' scans')+' · '+s.numRows+' detected lines → '+s.groups.length+(s.groups.length===1?' sheet':' sheets');
      if(whole)status+=zhUI()?' · '+whole+' 页保留整页':' · '+whole+' intact';
      if(cropped)status+=zhUI()?' · '+cropped+' 页已裁页眉页脚':' · '+cropped+' trimmed';
      if(o.smart&&hasRecognizer)status+=zhUI()?' · 标色 '+count+' 处':' · '+count+' tints';
      if(tiny)cautions.push(t('smallInk'));
      if(!hasRecognizer)cautions.push(t('noEngine'));
      if(s.ocrError)cautions.push(t('noOcr'));
      cautions.push(t('checkInk'));
    }else{
      s.results=arrangeText(o.base,false,o.template);
      const n=clusters(o.base.text).length,m=s.results.length;
      status=zhUI()?n+' 个字符 → '+m+' 张信纸 · 已逐字核对，原文一致':
        n+' characters → '+m+(m===1?' sheet':' sheets')+' · Original text verified';
    }
    for(const p of s.results){
      if(!pending(s))return;
      validatePage(p);await loadPage(p);
    }
    if(!pending(s))return;
    if(!s.results.length)throw Error('noRows');
    s.replace=Math.min(o.available,s.results.length);
    if(o.planned)status+=zhUI()?' · 采用 '+s.replace+' 张已有信纸':' · '+s.replace+' existing sheets used';
    el('flowStatus').textContent=status;
    el('flowNote').textContent=t(o.insert?'insertNote':'keepFirst');
    el('flowCaution').textContent=cautions.join(' ');
    el('flowGrid').hidden=false;
    paintProposal(s);el('applyFlow').disabled=false;
  }catch(err){
    if(!pending(s))return;
    s.results=[];
    const key=Object.hasOwn(choiceText,err.message)?err.message:s.hand?'scanFail':'mismatch';
    el('flowStatus').textContent=t(key);
  }finally{
    if(pending(s)){
      s.working=false;el('flowOptions').inert=false;el('flowProgress').hidden=true;
      el('flowDialog').dataset.result=el('applyFlow').disabled?'error':'ready';
    }else discardUnused();
  }
}

function navLabel(key,n,len){
  el(key+'Prev').disabled=n<=0;el(key+'Next').disabled=n+1>=len;
  el(key+'Pos').textContent=(n+1)+' / '+len;
}
function paintSource(s){
  const out=el('srcView'),words=el('srcWords');
  el('srcTitle').textContent=t(s.hand?'srcImage':'srcWords');
  out.hidden=!s.hand;words.hidden=s.hand;
  el('srcPos').parentNode.hidden=!s.hand;
  if(!s.hand){
    const a=s.results.slice(0,s.dst).reduce((n,x)=>n+x.text.length,0);
    const b=a+s.results[s.dst].text.length;
    const text=s.options.base.text,marker=document.createElement('mark');
    marker.textContent=text.slice(a,b);words.replaceChildren(text.slice(0,a),marker,text.slice(b));
    words.scrollTop=marker.offsetTop-24;return;
  }
  const pack=s.packs[s.src],img=pack.source;
  const scale=1080/Math.max(img.width,img.height);
  out.width=img.width*scale;out.height=img.height*scale;
  const c=out.getContext('2d');c.scale(scale,scale);c.drawImage(img,0,0);
  const active=new Set(s.groups[s.dst].filter(r=>r.source===s.src).flatMap(r=>r.rows));
  if(pack.trimmed){
    c.fillStyle='rgba(121,64,28,.19)';
    c.fillRect(0,0,img.width,pack.upper);c.fillRect(0,pack.lower,img.width,img.height-pack.lower);
  }
  for(const r of pack.rows){
    const [x,y,w,h]=r.box,inUse=active.has(r);
    c.lineWidth=1.7/scale;c.strokeStyle=inUse?'#167c75':'#7b9d9588';
    if(inUse){c.fillStyle='#4094881a';c.fillRect(x,y,w,h);}
    c.strokeRect(x,y,w,h);
  }
  navLabel('src',s.src,s.packs.length);
}
function paintProposal(s){
  if(s.hand)s.src=s.groups[s.dst][0].source;
  paint(el('dstView'),s.results[s.dst],'front');
  navLabel('dst',s.dst,s.results.length);paintSource(s);
}
function closeFlow(){
  if(el('flowDialog').open)el('flowDialog').close();
  flowSession=null;
  el('srcView').width=1;el('srcWords').replaceChildren();
  el('dstView').getContext('2d').clearRect(0,0,888,1260);
  el('batch').value='';discardUnused();
}
function launchFlow(files=null,trial=false,settings={}){
  if(flowSession||busy)return;
  const p=current(),hand=!!(files||p.scan);
  if(!hand&&!p.text.trim()){message.focus();toast(t('empty'));return;}
  const insert=files&&!isExample&&(p.scan||p.text.trim());
  let planCount=insert?0:1;
  for(let j=index+1;j<pages.length&&!pages[j].scan&&!pages[j].text.trim();j++)planCount++;
  const s=flowSession={files:files||(hand?[bitmaps.get(p.scan)]:[]),upload:!!files,
    hand,trial,planCount,results:[],packs:[],working:false};
  el('planned').disabled=el('planned').hidden=planCount<=(insert?0:1);
  el('follow').value=el('planned').disabled?'same':'planned';
  el('colorFlow').disabled=hand&&!hasRecognizer;
  el('colorFlow').checked=p.smart&&!settings.noOCR&&!el('colorFlow').disabled;
  el('autoZone').checked=!p.rect;
  el('strategy').value=settings.method||'auto';el('targetSheets').value=settings.target||'';
  el('targetSheets').disabled=settings.method==='whole';
  el('targetSheets').placeholder=zhUI()?'自动':'Auto';
  el('lighten').checked=settings.fade!==false;el('crop').checked=settings.trim!==false;
  for(const node of document.querySelectorAll('.scanOnly'))node.hidden=!hand;
  for(const dir of ['src','dst']){
    el(dir+'Prev').setAttribute('aria-label',t('prev'));el(dir+'Next').setAttribute('aria-label',t('next'));
  }
  el('flowDialog').showModal();el('flowDialog').scrollTop=0;propose(s);
}
function bindLayout(){
  bindPaper();bindBrush();
  el('autoLayout').onclick=()=>launchFlow();
  el('trialScan').onclick=()=>launchFlow([practiceScan()],true);
  el('scanMany').onclick=()=>{el('batch').value='';el('batch').click();};
  el('batch').onchange=()=>{if(el('batch').files.length)launchFlow([...el('batch').files]);};
  el('flowOptions').onchange=()=>{
    el('targetSheets').disabled=el('strategy').value==='whole';
    if(el('targetSheets').disabled)el('targetSheets').value='';
    if(flowSession)propose(flowSession);
  };
  el('cancelFlow').onclick=closeFlow;
  el('flowDialog').oncancel=e=>{e.preventDefault();closeFlow();};
  el('applyFlow').onclick=()=>{
    const s=flowSession;
    if(!s||s.working||!s.results.length)return;
    saveStep();
    index=s.options.start;
    pages.splice(index,s.replace,...s.results);
    turned=false;closeFlow();finishStep();
  };
  for(const [sel,step] of [['Prev',-1],['Next',1]]){
    el('src'+sel).onclick=()=>{
      const s=flowSession;
      if(!s?.working&&s?.hand){s.src=clamp(s.src+step,0,s.packs.length-1);paintSource(s);}
    };
    el('dst'+sel).onclick=()=>{
      const s=flowSession;
      if(s&&!s.working&&s.results.length){s.dst=clamp(s.dst+step,0,s.results.length-1);paintProposal(s);}
    };
  }
}


// Fictional printed lines on ruled paper, to exercise exactly the local scan pipeline.
function practiceScan(){
  const cv=whiteCanvas(1460,1850),c=cv.getContext('2d',{willReadFrequently:true});
  const extras={
    box:zhUI()?[
      '亲爱的豆包，','那天我们搬进了新家。','我拎着一袋盐爬上六楼，','才发现忘了买锅。','推开门，屋子里静悄悄的。','纸箱里忽然竖起一对耳朵。','我喊了一声，你探出半个脑袋。',
      '我蹲下来，什么也没说。','你就把爪子搭在了我的手上。','谢谢你先到这里等我。','原来有你在的地方，就是家。','晚安，小室友。','阿乔','9月7日'
    ]:[
      'Dear Bean,','The night we moved in,','I carried salt up six flights of stairs.','Then I remembered we had no pan.','When I opened the door,','two ears popped up in a cardboard box.',
      'I called your name.','You rested a paw on my hand.','Thank you for getting here first.','The flat still had no furniture.','It already felt like home.',
      'Good night, little roommate.','Jo','September 7'
    ],
    orange:zhUI()?[
      '外婆，','今天的橘子很甜。','你坐在厨房门口晒太阳。','我挑了一个最大的，','一点一点地剥掉外皮。','你看我慢吞吞的样子，',
      '笑着说，白丝吃了也没事。','我知道的。','我只想学小时候的你，','把最好的一瓣留给我。','谢谢你把我养大。','这回，换我剥给你吃。','小禾','11月8日'
    ]:[
      'Grandma,','The oranges are sweet this year.','You sat in the kitchen doorway,','warming your hands in the sun.','I chose the largest one to peel.','You laughed at how slowly I worked.',
      'A little pith is fine, you said.','I know.','I only wanted to do what you did.','You saved the best slice for me.','Thank you for all those years.',
      'This one is yours.','June','November 8'
    ]
  };
  const story=extras[current().theme]||(zhUI()?[
    '亲爱的阿禾，',
    '今天整理书桌，翻出了一张旧车票。',
    '车票的背面，画着一只歪歪扭扭的小船。',
    '我记得那天，我们在海边等电车。',
    '每来一阵风，你就伸手按住我的帽子。',
    '第一次，我说谢谢你。',
    '第二次，我故意站得离你近了一点。',
    '后来电车从我们面前开过去。',
    '你没急着追，反而指着海上的白帆说，',
    '你看，那只船也不着急。',
    '我喜欢你。',
    '那天没说完的话，终于写在这里了。',
    '小满',
    '6月18日'
  ]:[
    'Dear June,',
    'I found an old tram ticket today.',
    'You drew a little sailboat on the back.',
    'We were down by the sea that day.',
    'The wind kept lifting my hat.',
    'You caught it the first time.',
    'The next time I stood a little closer.',
    'We both saw the tram go by.',
    'You pointed at a white sail and said,',
    '“That boat is in no hurry either.”',
    'I love you.',
    'That is what I meant to say that day.',
    'Yours, May',
    'June 18'
  ]);
  c.fillStyle='#90afcb';
  for(let i=0;i<=story.length;i++)c.fillRect(76,150+i*110,1308,4);
  c.fillRect(76,139,1308,5);c.fillRect(76,1701,1308,5);
  c.fillStyle='#212e3d';c.textBaseline='alphabetic';
  for(const [i,line] of story.entries()){
    c.font=(zhUI()?67:58)+'px '+FONTS.script;
    const x=i>=story.length-2?1290-c.measureText(line).width:i===0?102:151;
    const y=150+(i+1)*110-7;
    c.save();c.translate(x,y);c.rotate((i%3-1)*.0018);c.fillText(line,0,0,1180);c.restore();
  }
  return cv;
}
