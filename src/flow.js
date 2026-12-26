// Geometry first. Source pixels, guides and recognition confidence are independent signals.
function medianOf(list){
  const a=list.slice().sort((x,y)=>x-y);
  return a.length?a[Math.floor(a.length/2)]:0;
}
function runs(signal,threshold,maxGap=0){
  const result=[];
  for(let j=0;j<signal.length;j++){
    if(signal[j]<threshold)continue;
    const last=result.at(-1);
    if(last&&j-last.end<=maxGap)last.end=j+1;
    else result.push({start:j,end:j+1});
  }
  return result.map(a=>({...a,mid:Math.round((a.start+a.end-1)/2)}));
}
function findGuides(totals,W,H){
  const broad=runs(totals,W*.47,1).filter(v=>v.end-v.start<Math.max(H*.012,6));
  const segments=[];
  for(const g of broad){
    const last=segments.at(-1);
    if(last&&g.mid-last.mid<=Math.max(5,H*.008)){
      last.bottom=g.end;last.double=true;
    }else segments.push({...g,bottom:g.end,double:false});
  }
  const gaps=segments.slice(1).map((v,i)=>v.mid-segments[i].mid);
  const base=medianOf(gaps);
  const stable=segments.length>=5&&base>H*.009&&gaps.filter(g=>Math.abs(g-base)<base*.23).length>=gaps.length*.63;
  const a=segments[0],b=segments.at(-1);
  const normal=medianOf(segments.slice(1,-1).map(t=>t.bottom-t.start));
  const boundary=g=>g.double||g.bottom-g.start>=Math.max(2*normal,.085*base);
  const framed=!!(stable&&boundary(a)&&boundary(b)&&a.mid<H*.30&&b.mid>H*.70);
  return {broad,segments,stable,base,framed};
}
// Locate each printed rule in small moving windows. Subtract only the local
// rule profile. Protect crossovers, the base of a pen stroke and dark overprinting.
function attenuate(inkness,pixels,W,H,guide){
  const step=Math.max(9,Math.round(W/108));
  const radius=Math.max(3,Math.round(W*.0028));
  const first=Math.max(0,guide.start-radius),last=Math.min(H,guide.end+radius);
  const depth=last-first,N=Math.ceil(W/step);
  const bins=new Int32Array(32),ref=new Float32Array((N+1)*depth);
  const chroma=new Float32Array((N+1)*depth);
  for(let block=0;block<=N;block++){
    const left=Math.max(0,block*step-step),right=Math.min(W,block*step+step+1);
    for(let y=first;y<last;y++){
      bins.fill(0);let blue=0;
      for(let x=left;x<right;x++){
        const k=y*W+x;
        bins[inkness[k]>>3]++;
        blue+=Math.max(0,pixels[4*k+2]-pixels[4*k]);
      }
      let need=(right-left)*.33,b=0;
      while(b<31&&(need-=bins[b])>0)b++;
      const slot=block*depth+y-first;
      ref[slot]=b*8+4;
      chroma[slot]=blue/Math.max(1,right-left);
    }
  }
  // The local reference can itself be pen ink for the whole length of a
  // horizontal stroke. Estimate the rule's color and darkness across the sheet.
  const peaks=[],blues=[];
  for(let block=0;block<=N;block++){
    const col=block*depth;
    let peak=0;
    for(let j=1;j<depth;j++)if(ref[col+j]>ref[col+peak])peak=j;
    if(ref[col+peak]>28){
      peaks.push(ref[col+peak]);blues.push(chroma[col+peak]);
    }
  }
  const rule=medianOf(peaks),ruleBlue=medianOf(blues);
  const maxHalf=Math.max(2,Math.ceil((guide.end-guide.start)*.88));
  for(let x=0;x<W;x++){
    const block=Math.floor(x/step),frac=x/step-block;
    const slot=block*depth;
    let level=0,peak=guide.mid;
    const baseAt=y=>ref[slot+y-first]*(1-frac)+ref[slot+depth+y-first]*frac;
    for(let y=first;y<last;y++){
      const v=baseAt(y);
      if(v>level){level=v;peak=y;}
    }
    if(level<24)continue;
    let lo=peak,hi=peak;
    while(lo>first&&peak-lo<=maxHalf&&baseAt(lo-1)>Math.max(18,level*.14))lo--;
    while(hi<last-1&&hi-peak<=maxHalf&&baseAt(hi+1)>Math.max(18,level*.14))hi++;
    const near=(y,dir)=>{
      let score=0;
      for(let dy=1;dy<=3;dy++){
        const a=y+dy*dir;
        if(a<0||a>=H)continue;
        for(let dx=-1;dx<=1;dx++){
          if(x+dx<0||x+dx>=W)continue;
          score=Math.max(score,inkness[a*W+x+dx]*(dx===0?1:.86));
        }
      }
      return score;
    };
    const above=near(lo,-1),below=near(hi,1);
    const bridge=Math.min(above,below);
    for(let y=lo;y<=hi;y++){
      const k=y*W+x,base=baseAt(y),old=inkness[k],slot0=slot+y-first;
      const blue=chroma[slot0]*(1-frac)+chroma[slot0+depth]*frac;
      const own=Math.max(0,pixels[4*k+2]-pixels[4*k]);
      const baselineColor=rule<215?Math.max(blue,ruleBlue):blue;
      const neutral=baselineColor>14&&own<baselineColor*.46&&old>142;
      const darker=rule>=28&&rule<224&&old>rule+Math.max(26,(245-rule)*.29);
      const extra=clamp((old-base-20)*255/Math.max(54,238-base),0,255);
      const touch=(above>160&&y===lo)||(below>160&&y===hi);
      const keep=Math.max(extra,darker?old:0,neutral?old*.95:0,bridge>110?bridge*.95:0,touch?old*.83:0);
      inkness[k]=Math.min(old,keep);
    }
  }
}
function analyzeSheet(cv,options={}){
  const {width:W,height:H}=cv;
  const pix=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H);
  const d=pix.data,N=W*H,inkness=new Uint8ClampedArray(N);
  const totals=new Float32Array(H),border=Math.floor(W*.012);
  for(let y=0;y<H;y++){
    let n=0;
    for(let x=0;x<W;x++){
      const k=y*W+x,j=k*4;
      const lum=.26*d[j]+.61*d[j+1]+.13*d[j+2];
      inkness[k]=clamp((244-lum)*1.12,0,255)*d[j+3]/255;
      if((lum<203||lum<224&&d[j+2]-d[j]>21)&&x>border&&x<W-border&&d[j+3]>120)n++;
    }
    totals[y]=n;
  }
  const guides=findGuides(totals,W,H);
  if(options.fade!==false&&guides.stable){
    for(const guide of guides.broad)attenuate(inkness,d,W,H,guide);
  }
  const trimmed=guides.framed&&options.trim!==false;
  const autoTop=trimmed?guides.segments[0].bottom:0;
  const autoEnd=trimmed?guides.segments.at(-1).start:H;
  const upper=clamp(options.top==null?autoTop:Math.round(options.top*H),0,H-1);
  const lower=clamp(options.bottom==null?autoEnd:Math.round((1-options.bottom)*H),upper+1,H);
  let profile=new Float32Array(H);
  for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
      const k=y*W+x,j=k*4,a=inkness[k];
      if(y>=upper&&y<lower&&x>=border&&x<W-border&&a>119)profile[y]++;
      const color=255-clamp((a-11)*1.085,0,255);
      d[j]=d[j+1]=d[j+2]=color;d[j+3]=255;
    }
  }
  const cleaned=canvas(W,H);
  cleaned.getContext('2d',{willReadFrequently:true}).putImageData(pix,0,0);
  const threshold=Math.max(2,W*.0028);
  let boxes=[];
  if(guides.stable){
    const span=Math.max(1,Math.round(guides.base*.072)),limits=[upper];
    for(const g of guides.segments){
      if(g.mid<=upper+span||g.mid>=lower-span)continue;
      let cut=g.mid,best=Infinity;
      for(let y=Math.max(upper+1,g.mid-span);y<Math.min(lower,g.mid+span+2);y++){
        const cost=(profile[y-1]||0)+(profile[y]||0)+(profile[y+1]||0)*.45+
           Math.abs(y-(g.mid+span*.45))*.004*W;
        if(cost<best){best=cost;cut=y;}
      }
      if(cut>limits.at(-1))limits.push(cut);
    }
    limits.push(lower);
    boxes=limits.slice(1).map((end,i)=>({start:limits[i],end}));
  }else{
    const segments=runs(profile,threshold,Math.max(2,Math.round(W*.002)));
    const baseline=medianOf(segments.map(b=>b.end-b.start).filter(v=>v>W*.006));
    const merged=runs(profile,threshold,Math.max(2,Math.floor(Math.min(W*.009,baseline*.29))));
    boxes=merged.map((g,i)=>({
      start:i?Math.floor((merged[i-1].end+g.start)/2):upper,
      end:merged[i+1]?Math.floor((g.end+merged[i+1].start)/2):lower
    }));
  }
  const rows=[];
  for(const {start,end} of boxes){
    const active=[];
    for(let y=start;y<end;y++)if(profile[y]>=threshold)active.push(y);
    if(!active.length)continue;
    const sy=active[0],ey=active.at(-1)+1;
    if(guides.stable&&end-start>guides.base*.62){
      // A few specks at the two guide edges are common on otherwise empty rules.
      const inset=Math.round(guides.base*.16);
      const interior=active.some(y=>y>=start+inset&&y<end-inset);
      const residue=active.reduce((n,y)=>n+profile[y],0);
      if(!interior&&residue<guides.base*3.5&&(active.length<Math.max(6,guides.base*.22)
        ||(sy<start+inset&&ey>end-inset)))continue;
    }
    let count=0,l=W,r=0;
    const xs=new Int32Array(W);
    for(let y=sy;y<ey;y++){
      for(let x=border;x<W-border;x++){
        if(inkness[y*W+x]>116){count++;xs[x]++;}
      }
    }
    if(count<Math.max(4,W*.009)||ey-sy<2)continue;
    const minCount=Math.max(1,Math.floor((ey-sy)*.017));
    for(let x=0;x<W;x++)if(xs[x]>=minCount){l=Math.min(l,x);r=Math.max(r,x+1);}
    if(r<=l)continue;
    const guard=Math.max(4,Math.round(W*.004));
    const a=Math.max(start,sy-guard),b=Math.min(end,ey+guard);
    const left=Math.max(0,l-guard),right=Math.min(W,r+guard);
    rows.push({box:[left,a,right-left,b-a],start,end,count,inkTop:sy,inkBot:ey});
  }
  // Detached marks close to a substantial line travel with that line.
  const norm=medianOf(rows.map(r=>r.box[3]));
  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i];
    if(row.box[3]>norm*.41||rows.length<2)continue;
    const prev=rows[i-1],next=rows[i+1];
    const d1=prev?row.inkTop-prev.inkBot:Infinity,d2=next?next.inkTop-row.inkBot:Infinity;
    if(Math.min(d1,d2)>norm*.53)continue;
    const a=d1<d2?prev:next;
    const left=Math.min(a.box[0],row.box[0]),right=Math.max(a.box[0]+a.box[2],row.box[0]+row.box[2]);
    const top=Math.min(a.box[1],row.box[1]),bot=Math.max(a.box[1]+a.box[3],row.box[1]+row.box[3]);
    a.box=[left,top,right-left,bot-top];a.inkTop=Math.min(a.inkTop,row.inkTop);
    a.inkBot=Math.max(a.inkBot,row.inkBot);a.count+=row.count;
    rows.splice(i,1);
  }
  const medianH=medianOf(rows.map(row=>row.box[3]));
  const unusual=medianH>W*.18||rows.some(row=>row.box[3]>medianH*2.35);
  return {source:cv,cleaned,rows,guides,upper,lower,trimmed,unusual};
}


// Locate color boundaries in the whitespace between two CTC anchors. Matching
// is read-only. Never put a guessed letter into the user's handwriting.
function tintSpans(pack,row,reading){
  const {items}=reading;
  if(!items.length)return [];
  const spans=smartRanges(reading.text);
  if(!spans.length)return [];
  const [x,y,w,h]=row.box;
  const pix=pack.cleaned.getContext('2d',{willReadFrequently:true}).getImageData(x,y,w,h).data;
  const mass=new Float32Array(w);
  for(let i=0;i<w*h;i++)mass[i%w]+=clamp((190-pix[i*4])/170,0,1);
  let pos=0;
  const chars=items.map(it=>{
    const start=pos;pos+=it.s.length;
    return {...it,start,end:pos};
  });
  const typical=medianOf(chars.slice(1).map((it,i)=>it.mid-chars[i].mid).filter(d=>d>.001))||.15;
  function gap(k){
    if(k<=0)return 0;
    if(k>=chars.length)return w;
    const a=chars[k-1].mid*w,b=chars[k].mid*w;
    const mean=(a+b)*.5;
    const width=Math.min((b-a)*.34,typical*w*.40);
    let best=Infinity,at=Math.round(mean);
    for(let j=Math.max(0,Math.ceil(mean-width));j<Math.min(w,mean+width);j++){
      const score=mass[j]+.5*((mass[j-1]||0)+(mass[j+1]||0))+Math.abs(j-mean)*.044;
      if(score<best){best=score;at=j;}
    }
    return at;
  }
  const hits=[];
  for(const m of spans){
    const i=chars.findIndex(c=>c.start===m.at),j=chars.findIndex(c=>c.end===m.end);
    if(i<0||j<i)continue;
    const points=chars.slice(i,j+1).filter(c=>c.s.trim());
    if(!points.length)continue;
    if(points.some(c=>c.score<.64)||points.reduce((s,c)=>s+c.score,0)/points.length<.83)continue;
    const left=x+gap(i),right=x+gap(j+1);
    if(right>left)hits.push({kind:m.kind,left,right});
  }
  return hits;
}
function whiteCanvas(w,h){
  const cv=canvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);
  return cv;
}
function scaledCanvas(image,limit){
  const ratio=Math.min(1,limit/Math.max(image.width,image.height));
  const cv=whiteCanvas(image.width*ratio,image.height*ratio);
  const c=cv.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingQuality='high';c.drawImage(image,0,0,cv.width,cv.height);
  return cv;
}
async function *readScans(files){
  for(const file of files){
    if(file instanceof HTMLImageElement||file instanceof HTMLCanvasElement){yield scaledCanvas(file,2860);continue;}
    if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
      const doc=await openPDF(file);
      try{for(let j=1;j<=doc.numPages;j++)yield await renderPage(doc,j);}
      finally{await doc.destroy();}
    }else{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('asset');
      const url=URL.createObjectURL(file);
      try{
        const img=new Image();img.src=url;await img.decode();
        yield scaledCanvas(img,2860);
      }finally{URL.revokeObjectURL(url);}
    }
  }
}
function sourceFrame(pack){
  const w=pack.source.width;
  if(!pack.rows.length)return [0,w];
  const a=Math.min(...pack.rows.map(r=>r.box[0]));
  const b=Math.max(...pack.rows.map(r=>r.box[0]+r.box[2]));
  const pad=Math.round(w*.006);
  if(b-a<w*.43)return [0,w];
  return [Math.max(0,a-pad),Math.min(w,b+pad)];
}
function sourceRows(packs,method){
  const entries=[];
  for(let i=0;i<packs.length;i++){
    const p=packs[i],rows=p.rows;
    const keep=!rows.length||method==='whole'||(method==='auto'&&(p.unusual||rows.length<=2));
    const [left,right]=sourceFrame(p),width=right-left;
    if(keep){
      // Complex artwork / sparse notes remain one unit. With auto-trim off
      // even the marginal notes survive. Preserve the entire image width.
      entries.push({source:i,top:p.upper,bottom:p.lower,left:0,width:p.source.width,
        height:(p.lower-p.upper)/p.source.width,whole:true,rows,gap:0});
      continue;
    }
    const typical=medianOf(rows.map(row=>row.box[3]));
    for(let j=0;j<rows.length;j++){
      const row=rows[j],prev=rows[j-1],top=row.box[1],bottom=top+row.box[3];
      const gap=prev?Math.max(0,top-prev.box[1]-prev.box[3]):0;
      const extra=gap>typical*.65?.34:0;
      entries.push({source:i,top,bottom,left,width,height:(bottom-top)/width,whole:false,
        rows:[row],gap:(typical*(.17+extra))/width});
    }
  }
  return entries;
}
function ratioOf(p){
  const [,,w,h]=area(p);return h/w;
}
// Pack normalized row heights. The unforced case maximizes legibility. An exact
// target divides the available area proportionally while keeping original order.
function paginateInk(entries,template,target=0){
  if(!entries.length)throw Error('noRows');
  if(target&&(!Number.isInteger(target)||target<1||target>entries.length||target>200))throw Error('badTarget');
  // When the requested count already matches the originals, respect each
  // source page. A short greeting must not drift to the previous photo.
  const original=[];
  for(const r of entries){
    if(!original.length||original.at(-1)[0].source!==r.source)original.push([]);
    original.at(-1).push(r);
  }
  if(target===original.length)return original;
  // For other counts favor a nearby source break over taking a new greeting
  // or detaching a signature from the rest of the letter.
  function nearby(start,end,limit,capacity){
    if(end-start<5||end>=entries.length)return end;
    const options=[0,-1,1,-2,2].map(d=>end+d);
    for(const k of options){
      if(k<=start||k>limit||k>=entries.length||entries[k-1].source===entries[k].source)continue;
      const block=entries.slice(start,k);
      if(block.some(r=>r.whole))continue;
      const height=block.reduce((sum,r,i)=>sum+r.height+(i?r.gap:0),0);
      if(height>=capacity*.74&&height<=capacity*1.12)return k;
    }
    return end;
  }
  const groups=[];
  const take=(start,end)=>groups.push(entries.slice(start,end));
  let start=0;
  if(target){
    if(entries.some(e=>e.whole)&&target!==entries.length)throw Error('wholeTarget');
    const proportions=Array.from({length:target},(_,i)=>ratioOf(template(i)));
    let space=proportions.reduce((a,b)=>a+b,0);
    let cost=entries.reduce((a,b)=>a+b.height+b.gap,0);
    for(let j=0;j<target;j++){
      const maxEnd=entries.length-(target-j-1),budget=cost*proportions[j]/space;
      let total=0,k=start;
      while(k<maxEnd){
        const h=entries[k].height+entries[k].gap;
        if(j!==target-1&&k>start&&Math.abs(total-budget)<=Math.abs(total+h-budget))break;
        total+=h;k++;
      }
      if(j!==target-1){
        k=nearby(start,k,maxEnd,budget);
        total=entries.slice(start,k).reduce((sum,r)=>sum+r.height+r.gap,0);
      }
      take(start,k);start=k;cost-=total;space-=proportions[j];
    }
  }else{
    while(start<entries.length){
      let end=start+1,total=entries[start].height;
      const budget=ratioOf(template(groups.length));
      while(end<entries.length&&!entries[start].whole&&!entries[end].whole){
        const next=entries[end],height=total+next.gap+next.height;
        if(height>budget*1.025)break;
        end++;total=height;
      }
      if(end<entries.length&&!entries[end].whole&&end-start>4){
        // Do not strand the last one or two lines, especially a sign-off.
        const rem=entries.length-end;
        if(rem<=2)end-=Math.max(1,Math.floor((end-start-rem)/2));
        else if(entries[end-1].gap>entries[end-1].height*.34)end--;
      }
      end=nearby(start,end,entries.length,budget);
      take(start,end);start=end;
    }
  }
  if(groups.flat().length!==entries.length||groups.some(g=>!g.length))throw Error('mismatch');
  return groups;
}
function materializeInk(group,packs,template,smart,fade){
  const units=group.reduce((n,r,i)=>n+r.height+(i?r.gap:0),0);
  const width=Math.min(1748,Math.max(1,Math.floor(3050/units)),Math.max(...group.map(r=>r.width)));
  const h=Math.max(1,Math.round(units*width));
  if(h>8192||width<32)throw Error('badTarget');
  const raw=whiteCanvas(width,h),guided=whiteCanvas(width,h);
  const marks=[];
  let pos=0;
  for(const [i,r] of group.entries()){
    const pack=packs[r.source];
    if(i)pos+=r.gap*width;
    const start=Math.round(pos);pos+=r.height*width;
    const dh=Math.max(1,Math.round(pos)-start);
    for(const [cv,img] of [[raw,pack.source],[guided,pack.cleaned]]){
      const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';
      c.drawImage(img,r.left,r.top,r.width,r.bottom-r.top,0,start,width,dh);
    }
    for(const row of r.rows){
      for(const m of row.hits||[]){
        const x=clamp((m.left-r.left)/r.width,0,1),right=clamp((m.right-r.left)/r.width,0,1);
        const top=clamp((start+(row.box[1]-r.top)/(r.bottom-r.top)*dh)/h,0,1);
        const bottom=clamp((start+(row.box[1]+row.box[3]-r.top)/(r.bottom-r.top)*dh)/h,0,1);
        if(right>x&&bottom>top)marks.push({x,y:top,w:right-x,h:bottom-top,kind:m.kind});
      }
    }
  }
  const scan=raw.toDataURL('image/png');
  const autoClean=fade&&group.some(r=>packs[r.source].guides.stable);
  const cleaned=autoClean?guided.toDataURL('image/png'):null;
  raw.width=guided.width=1;
  const mode=autoClean?'guided':group.some(r=>r.whole)&&!smart?'raw':'multiply';
  return {...template,scan,cleaned,mode,smart,marks,text:'',autoFlow:false};
}
function expandPlans(input){
  return input.flatMap(p=>{
    if(!p.autoFlow)return [p];
    const rect=p.rect?{rect:p.rect}:detectArea(p);
    if(!rect)throw Error('areaFail');
    return arrangeText({...p,...rect});
  });
}
