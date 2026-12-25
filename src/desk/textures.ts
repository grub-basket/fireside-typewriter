// Ported from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/desk.js
import { clamp, mix, smooth } from "./math.ts";

export type Ctx = CanvasRenderingContext2D;

const cache = new Map<string, HTMLCanvasElement>();

export function clearCanvasCache(): void {
	cache.clear();
}

export function canvas(w: number, h: number): HTMLCanvasElement {
	const el = createEl("canvas");
	el.width = w;
	el.height = h;
	return el;
}

function context(el: HTMLCanvasElement): Ctx {
	const ctx = el.getContext("2d");
	if (!ctx) throw new Error("Canvas drawing is unavailable.");
	return ctx;
}

export function mask(w: number, h: number, pixel: (x: number, y: number) => number): HTMLCanvasElement {
  const image = canvas(w, h);
  const ctx = context(image);
  const pixels = ctx.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = 255;
    pixels.data[i+3] = Math.round(pixel(x+.5, y+.5) * 255);
  }
  ctx.putImageData(pixels, 0, 0);
  return image;
}

export function cachedMask(name: string, w: number, h: number, fn: (x: number, y: number) => number): HTMLCanvasElement {
  let found = cache.get(name);
  if (!found) cache.set(name, found = mask(w, h, fn));
  return found;
}

export function coloredMask(bitmap: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const image = canvas(bitmap.width, bitmap.height), ctx = context(image);
  ctx.drawImage(bitmap, 0, 0);
  ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = color;
  ctx.fillRect(0, 0, image.width, image.height);
  return image;
}

export function drawPair(ctx: Ctx, bitmap: HTMLCanvasElement, x: number, y: number, w: number, h: number, fullWidth: number): void {
  ctx.drawImage(bitmap, x, y, w, h);
  ctx.save(); ctx.translate(fullWidth, 0); ctx.scale(-1, 1); ctx.drawImage(bitmap, x, y, w, h); ctx.restore();
}

export function setupCanvas(layer: HTMLCanvasElement, w: number, h: number): Ctx {
  // Cap just the layer's internal resolution at 2x; physical size and
  // caret coordinates never depend on scale. Keeps high-DPI memory bounded.
  const dpr = Math.min(2, layer.win.devicePixelRatio || 1);
  const width = Math.ceil(w * dpr), height = Math.ceil(h * dpr);
  if (layer.width !== width) layer.width = width;
  if (layer.height !== height) layer.height = height;
  const ctx = context(layer);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w + 1, h + 1);
  return ctx;
}

export function sample(index: number, salt: number): number {
  let n = (Math.imul(index,747796405)+Math.imul(salt,2891336453))|0;
  n = Math.imul(n^(n>>>16),2246822519);
  return ((n^(n>>>13)) & 0xffffff)/0x1000000;
}

function noise(x: number, y: number, salt: number): number {
  const col = Math.floor(x), row = Math.floor(y), key = col + row * 4099;
  const u = smooth(0, 1, x - col), v = smooth(0, 1, y - row);
  return mix(mix(sample(key,salt),sample(key+1,salt),u),mix(sample(key+4099,salt),sample(key+4100,salt),u),v);
}

function grainFlow(x: number, y: number): number {
  return (noise(x/390,y/155,11)-.5)*24 + (noise(x/150,y/65,29)-.5)*5 + (noise(x/45,y/24,47)-.5)*.8;
}

export function paintMaterial(layer: HTMLCanvasElement, w: number, h: number, material: string): void {
  const ctx = setupCanvas(layer,w,h);
  if (material==='walnut' || material==='oak') {
    const oak = material==='oak', pale = oak?'#baab8d':'#9a8670', dark = oak?'#40362a':'#1e1a16';
    for (let index=0;index<h/2.1+24;index++) {
      const y=index*2.1-24+sample(index,3)*1.25;
      ctx.beginPath(); let joined=false;
      for (let x=0;x<=w+8;x+=8) {
        const visible=noise(x/86,y/3.7,71)>.28, p=y+grainFlow(x,y);
        if (visible && joined) ctx.lineTo(x,p); else ctx.moveTo(x,p);
        joined=visible;
      }
      ctx.strokeStyle=sample(index,19)>.68?pale:dark;
      ctx.globalAlpha=.025+sample(index,43)*(oak?.085:.065);
      ctx.lineWidth=.35+sample(index,83)*.65; ctx.stroke();
    }
    ctx.strokeStyle=dark; ctx.lineCap='round';
    for(let row=-1;row<h/16+1;row++) for(let col=0;col<w/26;col++) {
      const i=col+row*4099,x=col*26+sample(i,107)*26,y=row*16+sample(i,131)*16;
      const len=1.5+sample(i,151)**3*(oak?19:11);
      ctx.globalAlpha=.025+sample(i,173)*.075; ctx.lineWidth=.4+sample(i,191)*.6;
      ctx.beginPath(); ctx.moveTo(x,y+grainFlow(x,y)); ctx.lineTo(x+len,y+grainFlow(x+len,y));ctx.stroke();
    }
  } else if (material==='felt') {
    ctx.strokeStyle='#a1b09a';ctx.globalAlpha=.065;ctx.lineWidth=.7;
    ctx.beginPath();
    for(let row=0;row<=h+12;row+=12) for(let col=0;col<=w+15;col+=15) {
      const p=(row*31+col*17)%97,x=col+Math.sin(p)*3,y=row+Math.cos(p*.7)*3;
      ctx.moveTo(x,y);ctx.lineTo(x+2.5+Math.sin(p*.4),y+Math.cos(p)*2);
    }
    ctx.stroke();
  } else if (material==='linen') {
    ctx.fillStyle='#beb69e';ctx.globalAlpha=.045;for(let x=0;x<w;x+=5) ctx.fillRect(x,0,.7,h);
    ctx.fillStyle='black';ctx.globalAlpha=.075;for(let y=0;y<h;y+=5) ctx.fillRect(0,y,w,.8);
  } else if (material==='leather') {
    const tile=leatherTile();
    const pattern=ctx.createPattern(tile,'repeat');
    if(!pattern)return;
    pattern.setTransform(new DOMMatrix().scale(.5));
    ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
  }
  ctx.globalAlpha=1;
}

function leatherTile(): HTMLCanvasElement {
  const cached=cache.get('leather');
  if(cached)return cached;
  const side=512, heights=new Float32Array(side*side), fields=new Map<string,Float32Array>();
  const lattice=(period: number,salt: number)=>{
    const key=period+':'+salt;
    let values=fields.get(key);
    if(!values){
      const cells=values=new Float32Array(period*period);
      for(let y=0;y<period;y++)for(let x=0;x<period;x++)cells[y*period+x]=sample(x+y*4099,salt);
      fields.set(key,cells);
    }
    const wrap=period-1, grid=values;
    return (x: number,y: number)=>grid[(y&wrap)*period+(x&wrap)];
  };
  const field=(period: number,salt: number)=>{
    const random=lattice(period,salt);
    return (x: number,y: number)=>{
      const col=Math.floor(x),row=Math.floor(y),u=smooth(0,1,x-col),v=smooth(0,1,y-row);
      return mix(mix(random(col,row),random(col+1,row),u),mix(random(col,row+1),random(col+1,row+1),u),v);
    };
  };
  const valley=(period: number,salt: number)=>{
    const jitterX=lattice(period,salt),jitterY=lattice(period,salt+37);
    return (x: number,y: number)=>{
      const col=Math.floor(x),row=Math.floor(y);let first=Infinity,second=Infinity;
      for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++){
        const dx=i+.04+jitterX(i,j)*.92-x,dy=j+.04+jitterY(i,j)*.92-y,d=dx*dx+dy*dy;
        if(d<first){second=first;first=d;}else if(d<second)second=d;
      }
      return Math.sqrt(second)-Math.sqrt(first);
    };
  };
  const warpX=field(16,13),warpXF=field(32,23),warpY=field(16,41),warpYF=field(32,53);
  const fine=valley(64,71),folds=valley(16,113),pores=field(256,149),cloud=field(8,181);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const wx=(warpX(x/32,y/32)-.5)*10+(warpXF(x/16,y/16)-.5)*2.5;
    const wy=(warpY(x/32,y/32)-.5)*10+(warpYF(x/16,y/16)-.5)*2.5;
    const pebble=(1-Math.exp(-fine((x+wx)/8,(y+wy)/8)*3.4))*.66;
    const fold=Math.exp(-folds((x+wy*2)/32,(y+wx*2)/32)*24)*.09;
    heights[y*side+x]=pebble-fold+pores(x/2,y/2)*.028;
  }
  const get=(x: number,y: number)=>heights[(y&(side-1))*side+(x&(side-1))];
  const image=canvas(side,side),ctx=context(image),pixels=ctx.createImageData(side,side);
  for(let y=0,i=0;y<side;y++)for(let x=0;x<side;x++,i+=4){
    const nx=(get(x-1,y)-get(x+1,y))*1.5,ny=(get(x,y-1)-get(x,y+1))*1.5;
    const slope=(nx*-.56+ny*-.73+.39)/Math.sqrt(1+nx*nx+ny*ny)-.39;
    const shade=clamp(.505+slope*.57+Math.min(0,get(x,y)-.19)*.21+(cloud(x/64,y/64)-.5)*.025,.25,.76);
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.round(shade*255);pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);cache.set('leather',image);return image;
}

export function textureTile(kind: "laid" | "cotton"): HTMLCanvasElement {
  const cached = cache.get(kind);
  if (cached) return cached;
  const size=256, image=canvas(size*2,size*2),ctx=context(image);
  ctx.scale(2,2);ctx.lineCap='round';
  if (kind==='laid') {
    for(let row=0;row<80;row++) {
      const y=row*3.2+1;
      ctx.beginPath();ctx.moveTo(0,y);
      for(let i=1;i<=32;i++)ctx.lineTo(i*8,y+Math.sin(i*Math.PI/8)*.17);
      ctx.strokeStyle=`rgba(102,89,61,${row%5===0?.18:.11})`;ctx.lineWidth=.42;ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.19)';ctx.fillRect(0,y+.6,size,.35);
    }
    ctx.fillStyle='rgba(122,110,77,.06)';
    for(let col=0;col<8;col++)ctx.fillRect(col*32+9,0,.55,size);
  }
  for(let i=0;i<(kind==='laid'?180:510);i++) {
    const x=sample(i,17)*size,y=sample(i,83)*size,r=sample(i,149);
    const alpha=kind==='laid'?.10:.12+r*.25, radius=.17+r*.35;
    ctx.fillStyle=`rgba(94,79,51,${alpha})`;
    ctx.beginPath();ctx.ellipse(x,y,radius,radius*.65,0,0,Math.PI*2);ctx.fill();
    if(i%4===0){
      const len=1.8+sample(i,257)*4.5,a=sample(i,311)*Math.PI;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+len*.25,y-len*.20,x+Math.cos(a)*len,y+Math.sin(a)*len);
      ctx.strokeStyle=`rgba(115,102,69,${alpha*.55})`;ctx.lineWidth=.27;ctx.stroke();
    }
  }
  cache.set(kind,image);return image;
}
