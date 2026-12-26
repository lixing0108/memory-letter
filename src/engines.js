// The archive carries modules and weights as inert gzip data. No CDN or remote fallback.
const hasRecognizer=!!document.getElementById('local-rec-v5.onnx');
const engineURL=new Map();
let pdfModule=null,recEngine=null;
async function unpack(id){
  const node=document.getElementById('local-'+id);
  if(!node||typeof DecompressionStream!=='function')throw Error('runtime');
  const binary=atob(node.textContent.trim()),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function moduleURL(id){
  if(!engineURL.has(id)){
    const data=await unpack(id);
    engineURL.set(id,URL.createObjectURL(new Blob([data],{type:'text/javascript'})));
  }
  return engineURL.get(id);
}
async function openPDF(file){
  if(!pdfModule){
    pdfModule=await import(await moduleURL('pdfjs.mjs'));
    pdfModule.GlobalWorkerOptions.workerSrc=await moduleURL('pdfjs-worker.mjs');
  }
  const task=pdfModule.getDocument({data:new Uint8Array(await file.arrayBuffer()),
    isEvalSupported:false,useWasm:false,useSystemFonts:true,disableFontFace:true,
    useWorkerFetch:false,isOffscreenCanvasSupported:false,enableXfa:false,
    isImageDecoderSupported:false,disableRange:true,disableStream:true,disableAutoFetch:true,
    stopAtErrors:true});
  return task.promise;
}
async function renderPage(doc,num,maxDimension=2540){
  const pg=await doc.getPage(num);
  try{
    const base=pg.getViewport({scale:1});
    const scale=Math.min(4.2,maxDimension/Math.max(base.width,base.height));
    const vp=pg.getViewport({scale});
    const cv=canvas(Math.ceil(vp.width),Math.ceil(vp.height));
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    await pg.render({canvasContext:ctx,viewport:vp,background:'white',annotationMode:0}).promise;
    return cv;
  }finally{pg.cleanup();}
}
// Read the ONNX ModelProto metadata_props table, skipping graph tensors.
function characters(data){
  let pos=0;
  const decode=new TextDecoder();
  function integer(){
    let n=0,mul=1;
    while(pos<data.length){
      const b=data[pos++];n+=(b&127)*mul;
      if(!(b&128))return n;
      mul*=128;
    }
    throw Error('model');
  }
  function string(){
    const len=integer(),a=pos;pos+=len;
    return decode.decode(data.subarray(a,pos));
  }
  while(pos<data.length){
    const tag=integer(),type=tag&7;
    if(type===0){integer();continue;}
    if(type===1){pos+=8;continue;}
    if(type===5){pos+=4;continue;}
    if(type!==2)throw Error('model');
    const len=integer(),end=pos+len;
    if((tag>>3)===14 && integer()===10 && string()==='character' && integer()===18){
      return ['',...string().split('\n'),' '];
    }
    pos=end;
  }
  throw Error('model');
}
async function recognizer(){
  if(recEngine)return recEngine;
  const ort=await import(await moduleURL('ort-browser.mjs'));
  const loader=await moduleURL('ort-loader.mjs');
  // A blob URL has no parent for relative URLs. Give the loader its documented
  // locateFile hook. The wasmBinary below is the sole binary source.
  const wrapper='import run from '+JSON.stringify(loader)+';export default opt=>run({...opt,locateFile:name=>name});';
  ort.env.wasm.wasmPaths={mjs:URL.createObjectURL(new Blob([wrapper],{type:'text/javascript'}))};
  ort.env.wasm.wasmBinary=await unpack('ort-simd.wasm');
  ort.env.wasm.numThreads=1;
  ort.env.wasm.proxy=false;
  ort.env.logLevel='error';
  const model=await unpack('rec-v5.onnx'),chars=characters(model);
  const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  return recEngine={session,chars,ort};
}
// CTC timesteps provide approximate anchors. Only confident, contiguous matches are colored.
async function readStrip(engine,image,box){
  const {session,chars,ort}=engine;
  const [x,y,w,h]=box;
  const content=clamp(Math.round(46*w/h),8,1920);
  const pad=6,W=Math.ceil(Math.max(64,content+pad*2)/16)*16,H=48;
  const thumb=canvas(W,H),c=thumb.getContext('2d',{willReadFrequently:true});
  c.fillStyle='#fff';c.fillRect(0,0,W,H);
  c.imageSmoothingQuality='high';c.drawImage(image,x,y,w,h,pad,1,content,46);
  const d=c.getImageData(0,0,W,H).data,n=W*H,values=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    values[i]=d[4*i+2]/127.5-1;values[n+i]=d[4*i+1]/127.5-1;values[n*2+i]=d[4*i]/127.5-1;
  }
  const input=new ort.Tensor('float32',values,[1,3,H,W]);
  let result;
  try{
    result=(await session.run({[session.inputNames[0]]:input}))[session.outputNames[0]];
    const [_,steps,classes]=result.dims,items=[];
    if(classes!==chars.length && classes!==chars.length-1)throw Error('dictionary');
    const preds=result.data;
    let prev=0;
    for(let i=0;i<steps;i++){
      let index=0,score=-Infinity;
      for(let k=0;k<classes;k++){
        const value=preds[i*classes+k];
        if(value>score){index=k;score=value;}
      }
      if(index&&index!==prev&&chars[index]){
        items.push({s:chars[index],score,step:i,last:i});
      }else if(index&&index===prev){
        const item=items.at(-1);if(item){item.last=i;item.score=Math.max(item.score,score);}
      }
      prev=index;
    }
    for(const item of items){
      item.mid=clamp((W*(item.step+item.last+1)/(2*steps)-pad)/content,0,1);
    }
    const text=items.map(g=>g.s).join('');
    const confidence=items.reduce((sum,g)=>sum+g.score,0)/Math.max(1,items.length);
    return {text,items,confidence};
  }finally{input.dispose();result?.dispose();}
}
