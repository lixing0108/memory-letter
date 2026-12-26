// Drawing units are tenths of a millimetre. Use the same layout for screen and print.
const PAGE_W=1480, PAGE_H=2100;
const THEMES=['sea','box','orange'];
const AREAS={sea:[18,29,113,98],box:[21,60,112,114],orange:[13,28,94,95],full:[15,16,118,178]};
const COLORS={sea:['#235e75','#c74c35','#81b8ba'],box:['#8c5526','#ad392c','#c89059'],orange:['#32634e','#b34316','#539065']};
const FONTS={
  script:'"Segoe Print","Bradley Hand","Kaiti SC","STKaiti","KaiTi","BiauKai",Georgia,serif',
  classic:'Georgia,"Songti SC","SimSun","Noto Serif CJK SC",serif',
  modern:'"Avenir Next","Trebuchet MS","Microsoft YaHei",sans-serif'
};
const embedded=JSON.parse(document.getElementById('artwork').textContent);
const bitmaps=new Map();
const getData=ref=>ref?.startsWith('@')?embedded[ref.slice(1)]:ref;
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'grapheme'}):null;
const clusters=s=>segmenter?Array.from(segmenter.segment(s),v=>v.segment):Array.from(s);
const rasterRe=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
function checkRef(ref) {
  if(typeof ref!=='string'||!(ref.startsWith('@')?Object.hasOwn(embedded,ref.slice(1)):rasterRe.test(ref)))throw Error('asset');
  return ref;
}
async function loadImage(ref){
  if(!ref)return null;
  if(bitmaps.has(ref))return bitmaps.get(ref);
  checkRef(ref);
  const img=new Image();
  img.src=getData(ref);
  await img.decode();
  if(!img.width||!img.height)throw Error('asset');
  bitmaps.set(ref,img);
  return img;
}
async function loadPage(page){
  for(const r of [page.paper,...page.photos,page.scan,page.cleaned,page.stamp])await loadImage(r);
}
function area(page){
  return (page.rect||AREAS[page.zone]).map(n=>n*10);
}
function fit(c,img,x,y,w,h){
  const s=Math.min(w/img.width,h/img.height),iw=img.width*s,ih=img.height*s;
  c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
}
function pageContext(target){
  const c=target.getContext('2d');
  c.setTransform(target.width/PAGE_W,0,0,target.height/PAGE_H,0,0);
  c.fillStyle='#fffbf1';c.fillRect(0,0,PAGE_W,PAGE_H);
  c.imageSmoothingQuality='high';
  return c;
}
function mount(c,img,x,y,w,h,angle,tint){
  // Fit the whole frame to preserve faces, paws and handwritten notes in the photo.
  const s=Math.min(w/img.width,h/img.height),iw=s*img.width,ih=s*img.height;
  c.save();c.translate(x,y);c.rotate(angle*Math.PI/180);
  c.shadowColor='#341e0f44';c.shadowBlur=c.canvas.width*.014;c.shadowOffsetY=c.canvas.height*.006;
  const edge=Math.min(32,w*.032);
  c.fillStyle='#fffefb';c.fillRect(-iw/2-edge,-ih/2-edge,iw+2*edge,ih+2.7*edge);
  c.shadowColor='transparent';
  c.drawImage(img,-iw/2,-ih/2,iw,ih);
  c.save();c.translate(0,-ih/2-edge);c.rotate(-.054);
  c.globalAlpha=.66;
  const len=Math.min(260,iw*.57);
  c.fillStyle=tint;c.fillRect(-len/2,-32,len,64);
  c.fillStyle='#ffffff75';
  for(let i=0;i<len-8;i+=22)c.fillRect(-len/2+i,-32,5,64);
  c.restore();c.restore();
}
function album(c,page){
  const imgs=page.photos.map(r=>bitmaps.get(r)),n=imgs.length;
  if(!n)return;
  let [x,y,w,h]=area(page);
  if(n===1){
    const im=imgs[0];
    if(!page.rect){
      [x,y,w,h]=({sea:[95,226,1290,1145],box:[94,502,1292,1300],orange:[50,150,1220,1160],full:[86,166,1308,1768]})[page.zone];
    }
    mount(c,im,x+w/2,y+h/2,w*.91,h*.92,-3,COLORS[page.theme][2]);
    return;
  }
  const cols=n>2?2:(imgs.every(im=>im.width<im.height)?2:1);
  const rows=Math.ceil(n/cols),cw=w/cols,ch=h/rows;
  imgs.forEach((im,i)=>{
    const col=(n===3&&i===2)?.5:i%cols,row=Math.floor(i/cols);
    mount(c,im,x+(col+.5)*cw,y+(row+.5)*ch,cw*.93,ch*.86,i%2?3:-3,COLORS[page.theme][2]);
  });
}
// Keep the original text. Offsets are UTF-16 string positions suitable for String.slice.
function tokens(text){
  const result=[];
  let offset=0;
  for(const ch of clusters(text)){
    const last=result[result.length-1];
    const word=/^[a-zA-Z0-9\u00c0-\u024f'’]+$/u.test(ch);
    if(word&&last?.word){last.s+=ch;}
    else result.push({s:ch,start:offset,word});
    offset+=ch.length;
  }
  return result;
}
function ranges(p){
  const found=[];
  for(const [value,color] of [[p.roses,COLORS[p.theme][1]],[p.accents,COLORS[p.theme][0]]]){
    for(const match of value.split('|').map(v=>v.trim()).filter(Boolean)){
      let offset=0,at;
      while((at=p.text.indexOf(match,offset))>=0){
        found.push({at,end:at+match.length,color});
        offset=at+match.length;
      }
    }
  }
  return p.smart?smartRanges(p.text,found):found;
}
function splitLines(c,body,width){
  const lines=[];
  let line=[],used=0,overwide=false,after=0;
  function emit(end){
    lines.push({items:line,end,blank:line.length===0,width:used});
    used=0;line=[];
  }
  function add(t){
    if(t.s==='\n'||t.s==='\r\n'||t.s==='\r'){
      after=t.start+t.s.length;
      emit(after);return;
    }
    const w=c.measureText(t.s).width;
    if(w>width&&t.word&&t.s.length>1){
      let shift=0;
      for(const s of clusters(t.s)){add({s,start:t.start+shift});shift+=s.length;}
      return;
    }
    if(w>width)overwide=true;
    if(line.length&&used+w>width){
      let tail=null;
      if(line.length>1&&(/^[，。？！;、：”’）》】！,.!?;:]/u.test(t.s)||/^[“‘（《【]$/u.test(line.at(-1).s))){
        if(line.at(-1).width+w<=width){tail=line.pop();used-=tail.width;}
      }
      emit(tail?tail.start:t.start);
      if(tail){line=[tail];used=tail.width;}
    }
    line.push({...t,width:w});used+=w;after=t.start+t.s.length;
  }
  for(const t of body)add(t);
  if(line.length)emit(after);
  return {lines,overwide};
}
function layout(c,page){
  const [x,y,w,h]=area(page),body=tokens(page.text);
  const minimum=33;
  for(let size=Math.round(page.size*10);size>=minimum;size--){
    c.font=size+'px '+FONTS[page.font];
    c.fontKerning='none';
    const {lines,overwide}=splitLines(c,body,w);
    const step=size*1.51, blank=step*.62;
    let height=0,count=0,cut=0;
    for(const l of lines){
      height+=l.blank?blank:step;
      if(height<=h+.001){count++;cut=l.end;}
    }
    const overflow=overwide||count<lines.length;
    if(!overflow||size===minimum){
      return {lines:lines.slice(0,count),cut,overflow,size,step,blank,
              x,y:y+Math.max(0,(h-height)*.38),width:w,height};
    }
  }
  throw Error('size');
}
function lettering(c,p){
  const result=layout(c,p),highlights=ranges(p);
  const {lines,x,size,step,blank}=result;
  let y=result.y;
  c.textBaseline='alphabetic';
  for(const l of lines){
    if(l.blank){y+=blank;continue;}
    let dx=x;
    for(const token of l.items){
      let pos=token.start;
      const hit=highlights.find(h=>h.at<=pos&&h.end>=pos+token.s.length);
      const partial=(!hit&&highlights.some(h=>h.at<pos+token.s.length&&h.end>pos));
      let shift=0;
      for(const s of partial?clusters(token.s):[token.s]){
        const ink=hit||highlights.find(h=>h.at<=pos&&h.end>pos);
        c.fillStyle=ink?ink.color:'#263b3c';
        c.fillText(s,dx+shift,y+size*1.1);
        shift+=c.measureText(s).width;pos+=s.length;
      }
      dx+=token.width;
    }
    y+=step;
  }
  return result;
}
// Blue-rule cleanup is opt-in. Never erase whole horizontal runs.
let inkCache=null;
function ink(page){
  const img=bitmaps.get(page.mode==='guided'&&page.cleaned?page.cleaned:page.scan);
  if(page.mode==='raw')return img;
  if(inkCache&&inkCache.img===img&&inkCache.mode===page.mode&&inkCache.strength===page.strength
    &&inkCache.marks===page.marks&&inkCache.smart===page.smart)return inkCache.out;
  const out=canvas(img.width,img.height);
  const c=out.getContext('2d',{willReadFrequently:true});
  c.fillStyle='white';c.fillRect(0,0,img.width,img.height);c.drawImage(img,0,0);
  const pixels=c.getImageData(0,0,out.width,out.height),d=pixels.data;
  const factor=page.strength/100;
  for(let k=0;k<d.length;k+=4){
    const r=d[k],g=d[k+1],b=d[k+2];
    const lift=factor*35;
    let a=clamp((255-lift-(r*.27+g*.56+b*.17))/(245-lift),0,1);
    if(page.mode==='blue'){
      const excess=Math.max(0,b-r-5,b-g-7);
      const dark=clamp((Math.max(r,g,b)-68)/112,0,1);
      a=Math.max(0,a-excess*factor*dark/65);
    }
    d[k]=26;d[k+1]=41;d[k+2]=48;d[k+3]=Math.round(255*a);
  }
  c.putImageData(pixels,0,0);
  if(page.smart&&page.marks?.length){
    // Keep the pen's original alpha. A tint never fills blank paper or adds a glyph.
    c.save();c.globalCompositeOperation='source-atop';
    for(const mark of page.marks){
      c.fillStyle=INK_COLORS[mark.kind];
      c.fillRect(out.width*mark.x,out.height*mark.y,out.width*mark.w,out.height*mark.h);
    }
    c.restore();
  }
  inkCache={img,mode:page.mode,strength:page.strength,marks:page.marks,smart:page.smart,out};
  return out;
}
function paint(target,p,which){
  const c=pageContext(target);
  if(p.paper)c.drawImage(bitmaps.get(p.paper),0,0,PAGE_W,PAGE_H);
  drawPattern(c,p,which);
  if(which==='blank')return {};
  if(which==='back'){album(c,p);return {};}
  if(p.scan){fit(c,ink(p),...area(p));return {};}
  return lettering(c,p);
}

// Pairs of A5 leaves face each other across a short-edge A4 flip. No phantom photo on odd jobs.
function imposition(n,format){
  const sets=[];
  if(format==='a4'){
    for(let i=0;i<n;i+=2){
      sets.push([[i,'front'],i+1<n?[i+1,'front']:null]);
      sets.push([i+1<n?[i+1,'back']:null,[i,'back']]);
    }
  }else{
    for(let i=0;i<n;i++){
      if(format==='blank')sets.push([[i,'blank']]);
      else sets.push([[i,'front']],[[i,'back']]);
    }
  }
  return sets;
}
function asBlob(c,kind='image/jpeg',quality=.94){
  return new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('image')),kind,quality));
}
// A compact, image-only PDF writer. Embed flattened canvases, never source bytes, filenames or transcripts.
async function makePDF(pages,format,progress=()=>{}){
  const a4=format==='a4',seq=imposition(pages.length,format),pt=x=>(x*72/25.4).toFixed(5);
  const chunks=[],xref=[0],ids=[];
  let bytes=0,objects=2;
  const enc=new TextEncoder();
  function add(obj){
    if(typeof obj==='string')obj=enc.encode(obj);
    chunks.push(obj);bytes+=obj.size??obj.byteLength;
  }
  function object(id,src,stream){
    xref[id]=bytes;
    add(id+' 0 obj\n'+src);
    if(stream){add('\nstream\n');add(stream);add('\nendstream');}
    add('\nendobj\n');
  }
  add('%PDF-1.5\n%');add(new Uint8Array([225,235,243,235,10]));
  const view=format==='blank'?'Simplex':(a4?'DuplexFlipShortEdge':'DuplexFlipLongEdge');
  object(1,'<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /Duplex /'+view+' >> >>');
  const target=canvas(1748,2480);
  for(let i=0;i<seq.length;i++){
    const commands=[],resources=[];
    for(const [side,ref] of seq[i].entries()){
      if(!ref)continue;
      const [index,face]=ref,page=pages[index];
      await loadPage(page);
      if(paint(target,page,face).overflow)throw Error('overflow#'+(index+1));
      const jpg=await asBlob(target),id=++objects;
      object(id,'<< /Type /XObject /Subtype /Image /Width '+target.width+' /Height '+target.height+
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.size+' >>',jpg);
      resources.push('/I'+side+' '+id+' 0 R');
      commands.push('q '+pt(148)+' 0 0 '+pt(210)+' '+pt(a4?(side*148.5+.25):0)+' 0 cm /I'+side+' Do Q');
    }
    if(a4){
      commands.push('q 0.58 G 0.4 w');
      for(const y of [4,202])commands.push(pt(148.5)+' '+pt(y)+' m '+pt(148.5)+' '+pt(y+4)+' l S');
      commands.push('Q');
    }
    const stream=enc.encode(commands.join('\n'));
    const cid=++objects;
    object(cid,'<< /Length '+stream.length+' >>',stream);
    const pid=++objects;
    object(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pt(a4?297:148)+' '+pt(210)+'] '+
      '/Resources << /XObject << '+resources.join(' ')+' >> >> /Contents '+cid+' 0 R >>');
    ids.push(pid+' 0 R');
    progress(i+1,seq.length);
  }
  object(2,'<< /Type /Pages /Count '+seq.length+' /Kids ['+ids.join(' ')+'] >>');
  const start=bytes;
  add('xref\n0 '+xref.length+'\n0000000000 65535 f \n');
  for(const n of xref.slice(1))add(String(n).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size '+xref.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  target.width=1;
  return new Blob(chunks,{type:'application/pdf'});
}
