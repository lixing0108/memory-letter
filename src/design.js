// Decorative layers use page units. A sparse field and soft edge fade keep ink legible.
const PATTERNS=['auto','sea','box','orange','post','dots','rules','grid','off','custom'];
const INK_COLORS={pet:'#c0467c',love:'#ca332e',moment:'#136e70',date:'#80562d'};
const DRAWINGS={
  boat:['M-18 6 L18 6 L11 14 Q-2 16 -11 14 Z','M0 5 L0 -17 M-3 -14 Q-14 -6 -14 2 L-3 2 Z M3 -12 L13 2 L3 2 Z','M-20 19 q4 -3 9 0t9 0t9 0t10 0'],
  waves:['M-19 -4 q4 -6 10 0t10 0t10 0t9 0','M-16 4 q4 -5 9 0t10 0t10 0'],
  gull:['M-18 3 Q-10 -8 0 3 Q6 -8 17 -4 Q7 -2 1 7 Z'],
  shell:['M-2 14 L-16 1 Q-20 -9 -11 -8 Q-8 -17 -2 -12 Q6 -18 10 -10 Q19 -11 17 -2 Q24 2 5 14Z','M-10 -6 L-2 10 M-3 -10 L0 11 M5 -11 L3 11 M12 -6 L5 10'],
  paw:['M-13 7 Q-9 0 -5 -2 Q0 -7 5 -3 Q14 3 13 10 Q12 16 6 14 Q0 11 -6 14 Q-15 17 -13 7Z','M-14 -7 a3.3 5 -28 1 0 .1 0 M-6 -15 a3.2 5 -14 1 0 .1 0 M4 -16 a3.4 5 10 1 0 .1 0 M13 -10 a3 5 27 1 0 .1 0'],
  fish:['M-12 0 Q0 -16 14 0 Q1 15 -12 0 L-19 7 L-18 -8Z','M6 -5 Q2 -1 6 5 M9 -1 L9 0'],
  yarn:['M-14 -1 A13 13 0 1 0 12 -1 A13 13 0 1 0 -14 -1','M-9 -10 Q3 -2 4 11 M-5 -13 Q6 -6 9 7 M-13 1 Q-9 -2 -5 -3 M-10 7 L-1 2 M11 3 Q20 2 17 10 T22 14'],
  orange:['M-15 0 C-12 -10 -8 -9 0 -8 C10 -11 16 -6 15 4 C14 19 -18 20 -15 0Z','M-1 -6 Q0 -12 -6 -17 M-2 -11 Q3 -20 13 -16 Q8 -7 -2 -11 M-9 3 l1 2 M-5 8 l2 1 M5 9 l1 -1'],
  half:['M-17 -5 L17 -5 Q13 15 0 13 Q-14 13 -17 -5Z','M-13 -3 Q0 22 13 -3 M0 -5 L-9 5 M0 -5 L0 10 M0 -5 L8 5'],
  sprig:['M-10 16 Q2 5 6 -15 M-6 10 Q-17 4 -11 -7 Q-1 1 -6 10 M-2 5 Q10 -5 16 2 Q12 10 -2 5 M4 -6 Q-3 -16 8 -20 Q17 -11 4 -6'],
  star:['M0 -12 Q1 -2 10 0 Q2 1 0 12 Q-1 2 -10 0 Q-2 -1 0 -12Z'],
  flower:['M0 -4 C-14 -20 14 -20 2 -4 C17 -17 21 6 5 1 C19 11 -1 22 1 5 C-9 23 -22 3 -5 2 C-20 7 -17 -15 0 -4Z','M-2 0 a2 2 0 1 0 .1 0'],
  letter:['M-18 -10 h36 v23 h-36Z','M-17 -9 L0 4 L17 -9 M-17 12 L-5 0 M17 12 L5 0'],
  heart:['M0 12 C-29 -7 -8 -19 0 -7 C12 -21 24 -5 0 12Z']
};
const SHAPES={sea:['boat','gull','waves','shell'],box:['paw','fish','yarn','paw'],orange:['orange','half','sprig','flower'],post:['heart','letter','star','heart']};
const motifPaths={};
function motif(c,name,x,y,k,rotation,color){
  const paths=motifPaths[name]??=DRAWINGS[name].map(s=>new Path2D(s));
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(k,k);
  c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2.1;
  c.lineJoin='round';c.lineCap='round';
  for(const path of paths){
    c.stroke(path);
    if(['heart','paw','orange','gull','flower','star'].includes(name)){
      c.save();c.globalAlpha*=.38;c.fill(path);c.restore();
    }
  }
  c.restore();
}
function drawPattern(c,p,face){
  const key=p.pattern==='auto'?p.theme:p.pattern;
  if(key==='off'||!p.opacity||!key)return;
  const [ax,ay,aw,ah]=area(p),x=Math.max(35,ax-94),y=Math.max(40,ay-54);
  const w=Math.min(PAGE_W-x-35,aw+188),h=Math.min(PAGE_H-y-40,ah+108);
  const scale=100/p.density,tone=COLORS[p.theme][0],intensity=p.opacity/100;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  c.globalAlpha=intensity*(face==='back'?.60:1);
  if(key==='rules'||key==='grid'||key==='dots'){
    if(face==='back'){c.restore();return;}
    const step=(key==='rules'?85:56)*scale;
    c.strokeStyle=tone;c.fillStyle=tone;c.lineWidth=1.5;
    c.beginPath();
    if(key==='grid'){
      for(let px=ax;px<=ax+aw+1;px+=step){c.moveTo(px,ay);c.lineTo(px,ay+ah);}
    }
    for(let py=ay+(key==='rules'?step:0);py<=ay+ah;py+=step){
      if(key!=='dots'){c.moveTo(ax,py);c.lineTo(ax+aw,py);}
      else for(let px=ax;px<=ax+aw;px+=step){c.moveTo(px+2.4,py);c.arc(px,py,2.4,0,2*Math.PI);}
    }
    if(key==='dots')c.fill();else c.stroke();
    c.restore();return;
  }
  const colors={sea:['#14678c','#427b9e','#1c6b95','#a7654a'],box:['#864731','#a3422f','#3b5968','#a9563a'],
    orange:['#d4640e','#b76412','#376a44','#9c6918'],post:['#ac2d4a','#a43853','#a97726','#b14c55']}[key];
  const stamp=key==='custom'?bitmaps.get(p.stamp):null;
  let seed=117+Math.floor(ax*17+ay*31+aw*3+ah)*(face==='back'?7:1)+(p.variant||0)*473;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let j=0,py=y+54;py<y+h-20;j++,py+=146*scale){
    for(let i=0,px=x+52+((j%2)*81)*scale;px<x+w-22;i++,px+=177*scale){
      const a=px+(rnd()-.5)*35,b=py+(rnd()-.5)*36;
      const n=(i+j*2+Math.floor(rnd()*2))%4;
      const edge=a<ax+42||a>ax+aw-42||b<ay||b>ay+ah-36;
      c.save();c.globalAlpha*=edge?1.14:.64;
      if(stamp){
        // White on a scanned doodle blends into the paper. Keep the source untouched.
        const size=(54+rnd()*12)*Math.min(1.22,Math.sqrt(scale));
        c.translate(a,b);c.rotate((rnd()-.5)*.48);
        c.globalCompositeOperation='multiply';
        fit(c,stamp,-size/2,-size/2,size,size);
      }else if(SHAPES[key]){
        motif(c,SHAPES[key][n],a,b,(.93+rnd()*.39)*Math.min(1.16,Math.sqrt(scale)),(rnd()-.5)*.72,colors[n]);
        if(rnd()>.27)motif(c,'star',a+44,b-29,.46,0,colors[(n+1)%4]);
      }
      c.restore();
    }
  }
  c.restore();
}
// A conservative local vocabulary. Do not assume a negative or reported line is a declaration.
const MEANING=[
  ['love',/我爱你们|我(?:真的|一直|好|最|很|特别|永远|也|还是|越来越)?(?:喜欢你|爱你|想你)|我好喜欢你|(?<![不没])爱你呀|(?<![不没])喜欢你呀|\bI (?:really |still |will always )?(?:love|miss|adore) you\b/giu],
  ['pet',/(?:[A-Za-z]{1,8})?宝宝|宝贝儿?|亲爱的|小公主|小朋友|小可爱|小笨蛋|乖乖|亲亲|老婆|老公|外婆|奶奶|爷爷|姥姥|妈妈|爸爸|\b(?:sweetheart|darling|honey|grandma|grandpa|dearest|dear)\b/giu],
  ['moment',/生日快乐|纪念日快乐|新年快乐|谢谢你(?:们)?|很高兴遇见你|遇见你|在一起的第[零一二三四五六七八九十百千万两\d]+天|一直在你身边|我会一直陪着你|第一次见面|好想你|欢迎回家|回家的路|晚安|\b(?:happy (?:birthday|anniversary)|thank you|welcome home|our first|always with you)\b/giu],
  ['date',/(?:[12]\d{3}\s*年\s*)?(?:1[0-2]|0?[1-9])\s*月\s*(?:3[01]|[12]\d|0?[1-9])\s*[日号]|(?:19|20)\d\d[-/.](?:1[0-2]|0?[1-9])[-/.](?:3[01]|[12]\d|0?[1-9])\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:3[01]|[12]\d|0?[1-9])(?:st|nd|rd|th)?(?:,\s*(?:19|20)\d\d)?\b/giu]
];
function smartRanges(text,manual=[]){
  const found=manual.slice();
  for(const [kind,re] of MEANING){
    for(const m of text.matchAll(re)){
      const at=m.index,end=at+m[0].length;
      if(kind==='love'&&/(?:不再|不是|不曾|从没|并非|她说)$/.test(text.slice(Math.max(0,at-3),at)))continue;
      if(!found.some(r=>r.at<end&&r.end>at))found.push({kind,at,end,color:INK_COLORS[kind]});
    }
  }
  return found;
}

// Score the largest clear rectangle in a custom picture. A dark or very busy image
// triggers review. Never replace a user-specified rectangle without asking.
function detectArea(p){
  if(!p.paper)return {zone:'full',rect:null};
  if(p.paper.startsWith('@'))return {zone:p.paper.split('-')[0].slice(1),rect:null};
  const W=74,H=105,sample=canvas(W*4,H*4),c=sample.getContext('2d',{willReadFrequently:true});
  c.fillStyle='#fffdf4';c.fillRect(0,0,W*4,H*4);
  c.drawImage(bitmaps.get(p.paper),0,0,W*4,H*4);
  const data=c.getImageData(0,0,W*4,H*4).data,light=[];
  for(let i=0;i<data.length;i+=4)light.push(.27*data[i]+.63*data[i+1]+.1*data[i+2]);
  const sorted=light.slice().sort((a,b)=>a-b),white=sorted[Math.floor(sorted.length*.85)];
  const grid=new Uint8Array(W*H),height=new Int32Array(W);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    let lo=255,hi=0,sum=0,sat=0;
    for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){
      const pos=(j*4+sy)*W*4+i*4+sx,v=light[pos];
      lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;
      sat+=Math.max(data[4*pos],data[4*pos+1],data[4*pos+2])-Math.min(data[4*pos],data[4*pos+1],data[4*pos+2]);
    }
    grid[j*W+i]=sum/16>=Math.max(175,white-37)&&hi-lo<38&&lo>155&&sat/16<79?1:0;
  }
  let best=0,rect=null;
  for(let j=3;j<H-3;j++){
    const stack=[];
    for(let i=3;i<=W-3;i++){
      const h=height[i]=(i===W-3||!grid[j*W+i])?0:height[i]+1;
      let start=i;
      while(stack.length&&stack.at(-1).h>h){
        const v=stack.pop(),w=i-v.start;
        start=v.start;
        if(w<22||v.h<18)continue;
        const ratio=w/v.h,score=w*v.h*(ratio<.53?.7:ratio>1.9?.78:1);
        if(score>best){best=score;rect=[v.start*2+5,(j-v.h+1)*2+5,w*2-10,v.h*2-10];}
      }
      if(!stack.length||stack.at(-1).h<h)stack.push({start,h});
    }
  }
  if(!rect||rect[2]*rect[3]<3800)return null;
  return {zone:'full',rect};
}
function inkLabels(p){
  const counts={pet:0,love:0,moment:0,date:0};
  if(!p.smart)return counts;
  for(const m of p.scan?(p.marks||[]):smartRanges(p.text)){
    if(Object.hasOwn(counts,m.kind))counts[m.kind]++;
  }
  return counts;
}
function fitTextBlock(c,p,body,size){
  const [, ,w,h]=area(p);
  c.font=Math.round(size*10)+'px '+FONTS[p.font];
  c.fontKerning='none';
  const {lines,overwide}=splitLines(c,tokens(body),w);
  let used=0,end=0,cuts=[];
  if(overwide)throw Error('narrow');
  for(const line of lines){
    used+=Math.round(size*10)*1.51*(line.blank?.62:1);
    if(used>h+.001)break;
    end=line.end;cuts.push({end,used});
  }
  if(!end)throw Error('narrow');
  if(end===body.length)return end;
  // Give paragraph and sentence endings priority over arbitrary visual lines.
  const floor=cuts.find(s=>s.used>=used*.68)?.end||end;
  const zone=body.slice(Math.max(0,floor-1),end);
  let cut=end;
  for(const re of [/\n[ \t]*\n+/g,/\n/g,/[。！？!?](?:[”’」』】])?|[.](?=\s)/g,/[,，；;、]\s*/g]){
    const hit=[...zone.matchAll(re)].at(-1);
    if(hit){cut=floor-1+hit.index+hit[0].length;break;}
  }
  const highlights=ranges({...p,text:body.slice(0,end+Math.max(60,p.accents.length,p.roses.length))});
  const crossed=highlights.find(m=>m.at<cut&&m.end>cut);
  if(crossed&&crossed.at>=floor)cut=crossed.at;
  if(cut===end&&/[a-z]/i.test(body[end-1]||'')&&/[a-z]/i.test(body[end]||'')){
    const ws=body.slice(floor,end).lastIndexOf(' ');
    if(ws>=0)cut=floor+ws+1;
  }
  // Keep greetings and short introductions with at least one following line.
  const head=body.slice(0,cut);
  const salutation=head.match(/(?:^|\n)([^\r\n]{1,16}[，,:：][ \t]*\r?\n(?:[ \t]*\r?\n)*)$/u);
  if(salutation&&cut>salutation[1].length&&cut-salutation[1].length>=end*.46)cut-=salutation[1].length;
  const tail=body.slice(cut);
  if(tail.trim().length>0&&tail.trim().length<10&&cuts.length>=3){
    const penult=cuts.at(-2).end;
    if(penult<cut)cut=penult;
  }
  // Never split a grapheme or a CRLF even when a manual accent ends inside one.
  if(cut<end){
    const prefix=body.slice(0,Math.min(body.length,end+32));
    let boundary=0;
    for(const s of clusters(prefix)){
      if(boundary+s.length>cut)break;
      boundary+=s.length;
    }
    if(boundary)cut=boundary;
  }
  return cut;
}
function arrangeText(page,cycle=false,prepared=null){
  const ctx=canvas(2,2).getContext('2d');
  const p={...page,scan:null,marks:[],cleaned:null,autoFlow:false},text=p.text;
  if(!text.trim())throw Error('empty');
  let offset=0;const out=[];
  while(offset<text.length){
    const sheet=prepared?prepared(out.length):continued(p,out.length,cycle);
    // Bound the segmentation work even for a complete book pasted into one textarea.
    const body=text.slice(offset,offset+6144),size=sheet.size;
    let cut=fitTextBlock(ctx,sheet,body,size);
    if(cut<body.length){
      // A slightly smaller single sheet is easier to read than a second sheet of two words.
      const minor=fitTextBlock(ctx,sheet,body,Math.max(3.3,Math.round(size*9)/10));
      if(minor===body.length)cut=minor;
    }
    if(cut<1)throw Error('narrow');
    const part={...sheet,text:body.slice(0,cut),autoFlow:false,marks:[],cleaned:null,scan:null};
    if(layout(ctx,part).overflow)throw Error('narrow');
    out.push(part);offset+=cut;
  }
  if(out.map(p=>p.text).join('')!==text)throw Error('mismatch');
  return out;
}
function continued(p,i,cycle){
  const copy={...p,photos:i?[]:p.photos.slice(),variant:((p.variant||0)+i)%1000000};
  if(cycle&&i){
    const theme=THEMES[(THEMES.indexOf(p.theme)+i)%THEMES.length];
    Object.assign(copy,{theme,zone:theme,rect:null,paper:'@'+theme+'-paper'});
  }
  return copy;
}
