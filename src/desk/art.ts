// Ported from Inkrail (MIT, (c) 2026 Aaryan Verma): packaging/windows/ui/desk.js
// Each function returns the inside of an <svg>; svg.ts turns it into nodes.
import { mechanisms } from "./mechanisms.ts";

function gardenArt(w: number, h: number): string {
  const parts: string[] = [];
  for (const s of [1,-1]) {
    const edge = s === 1 ? 13 : w-13;
    let stem = `M${edge} 32`;
    for (let i=1;i<=28;i++) stem += `L${edge+Math.sin(i*.8)*7} ${i*h/28}`;
    parts.push(`<path d="${stem}" stroke="#65724b" stroke-opacity=".65" stroke-width="1.1" fill="none"/>`);
    for (let i=1;i<=25;i++) {
      const y = i*(h-30)/26+13, x = edge+Math.sin(i*.8)*7;
      const length=12+i%4*2, d=i%2===0?s:-s*.55;
      parts.push(`<path d="M${x} ${y} Q${x+d*(length+7)} ${y-1} ${x+d*length} ${y-17} Q${x+d*2} ${y-19} ${x} ${y}" fill="${i%2===0?'#71824f':'#436043'}"/>`);
      if (i%6===2) {
        const cx=x+s*15;
        for(let j=0;j<5;j++) {
          const a = j*Math.PI*2/5;
          parts.push(`<ellipse cx="${cx+Math.cos(a)*4}" cy="${y+Math.sin(a)*4}" rx="3" ry="3.5" fill="${s===1?'#a99bb2':'#dfd9bd'}"/>`);
        }
        parts.push(`<circle cx="${cx}" cy="${y}" r="1.5" fill="#b8a064"/>`);
      }
    }
  }
  return parts.join('');
}

const marginMotifs: Record<string, { height: number; art: string }> = {
  artDeco: {
    height: 96,
    art: `<g stroke="#91754a" fill="none" stroke-width=".95" stroke-opacity=".76">
      <path d="M18 0V22 M18 74V96 M18 22L14 26V31L9 36V60L14 65V70L18 74L22 70V65L27 60V36L22 31V26Z"/>
      <path d="M18 36L13 48L18 60L23 48Z" stroke-width=".75"/>
      <path d="M18 45L16 48L18 51L20 48Z" fill="#91754a" stroke="none"/>
    </g>`,
  },
  celestial: {
    height: 112,
    art: `<path d="M12 18L24 36L16 54L23 67" stroke="#586879" stroke-opacity=".52" stroke-width=".75" fill="none"/>
    <g fill="#586879" fill-opacity=".8">
      <circle cx="12" cy="18" r="1.6"/><circle cx="16" cy="54" r="1.35"/><circle cx="23" cy="67" r="1.75"/>
      <circle cx="11" cy="87" r=".9"/><circle cx="24" cy="98" r=".8"/>
    </g>
    <path d="M24 31L25 35L28 36L25 37L24 41L23 37L20 36L23 35Z" fill="#91754a"/>`,
  },
};

export function marginArt(style: string, width: number, height: number): string {
  if (style === 'botanical') return gardenArt(width, height);
  let edge;
  if (style === 'ledger') {
    edge = `<g stroke="#8c514d">
      <path d="M16 0V${height}" stroke-width=".95" opacity=".64"/>
      <path d="M20 0V${height}" stroke-width=".6" opacity=".36"/>
    </g>`;
  } else if (Object.hasOwn(marginMotifs, style)) {
    const motif = marginMotifs[style], tiles: string[] = [];
    for (let y = 0; y < height; y += motif.height)
      tiles.push(`<g transform="translate(0 ${y})">${motif.art}</g>`);
    edge = tiles.join('');
  } else {
    return '';
  }
  return edge + `<g transform="translate(${width} 0) scale(-1 1)">${edge}</g>`;
}

export function embossPath(style: string): string {
  // These same contours press the paper and catch the lamp along the lower rim.
  if (style === 'botanical') return 'M12 50a38 42 0 1 0 76 0a38 42 0 1 0-76 0Z M49 78C56 63 43 45 49 31 M51 65Q41 54 32 48 M49 57Q58 51 68 40 M48 69Q36 73 28 61Q40 59 48 69 M52 66Q62 56 70 57Q66 66 52 66 M47 51Q39 51 36 35Q45 39 47 51 M49 23Q56 22 54 29Q57 36 49 34Q41 36 44 29Q42 23 49 23 M30 42Q35 40 34 46Q34 51 30 50Q24 51 27 46Q25 42 30 42 M69 34Q75 33 73 38Q76 44 69 43Q63 44 65 39Q62 34 69 34';
  if (style === 'sunburst') {
    let rays = '';
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,r1=i%2===0?16:21,r2=i%2===0?37:31;
      rays += `M${48+Math.cos(a)*r1} ${48+Math.sin(a)*r1}L${48+Math.cos(a)*r2} ${48+Math.sin(a)*r2} `;
    }
    return 'M5 48a43 43 0 1 0 86 0a43 43 0 1 0-86 0Z M38 48a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z ' + rays;
  }
  return '';
}

export function embossArt(style: string): string {
  const path = embossPath(style);
  if (!path) return '';
  return [
    ['translate(-.7 -.9)','#4b4434','.9','1.9'],
    ['translate(.72 1)','#fffced','.95','1.2'],
    ['','#645a44','.38','1.1']
  ].map(([tr,stroke,opacity,width]) => `<path d="${path}" transform="${tr}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
}

export function deskAccentArt(kind: string): string {
  if(kind==='paperclip'){
    const wire='M8 18V-27C8-38 -8-38 -8-27V30C-8 46 16 46 16 30V-28C16-50 -16-50 -16-28V20';
    return `<g fill="none" stroke-linecap="round"><path d="${wire}" stroke="#48473e" stroke-width="2.6"/><path d="${wire}" stroke="#a49e8d" stroke-width="1.65"/><path d="${wire}" transform="translate(-.35 -.35)" stroke="#ded8c7" stroke-opacity=".5" stroke-width=".45"/></g>`;
  }
  if(kind==='envelope')return '<rect x="-47" y="-33" width="94" height="66" rx=".8" fill="#9a927f"/><path d="M-47 33L-4-1Q0-4 4-1L47 33Z" fill="#aaa18d" stroke="#8d8573" stroke-width=".55"/><path d="M-47-33L-5 6Q0 10 5 6L47-33Z" fill="#b5ad99" stroke="#928a77" stroke-width=".65"/><path d="M-46.5 32V-32.5H46.5" fill="none" stroke="#d7cfb8" stroke-opacity=".22" stroke-width=".45"/>';
  if(kind!=='sprig')return '';
  const leaves=[[4,-67,-12,-91,7],[0,-51,27,-76,11],[-1,-32,-29,-56,12],[1,-14,31,-37,10],[5,5,-27,-13,13],[8,27,34,2,12],[6,47,-24,31,11],[2,63,25,47,8]];
  return '<path d="M-12 84C20 26 -14 -23 8 -83" fill="none" stroke="#787764" stroke-width="1.2" stroke-linecap="round"/>'+leaves.map(([x,y,tx,ty,w],i)=>{
    const mx=(x+tx)/2,my=(y+ty)/2,d=tx<x?-1:1;
    const leaf=`M${x} ${y}C${mx+d*w} ${y+2} ${tx+d*3} ${ty+9} ${tx} ${ty}C${mx-d*w*.5} ${ty-5} ${x-d*3} ${y-8} ${x} ${y}`;
    return `<path d="${leaf}" fill="${i%3===0?'#81806a':'#697461'}"/><path d="M${x} ${y}Q${mx+d*2} ${my+2} ${tx} ${ty}" fill="none" stroke="#b4ad8c" stroke-opacity=".27" stroke-width=".45"/>`;
  }).join('');
}

/** Three candles of different heights on a brass tray, in the same 160 by 270 box as a lamp.
 * @param id unique to this drawing: a gradient shared by name is lost when the tab it is in gets hidden */
export function candleArt(id: string): string {
  const candle=(x: number,top: number,r: number,foot: number)=>{
    const lip=r*.27;
    return `<path d="M${x-r} ${top}V${foot}A${r} ${lip} 0 0 0 ${x+r} ${foot}V${top}Z" fill="url(#${id}-wax)"/>
      <path d="M${x-r} ${top}V${top+70}H${x+r}V${top}Z" fill="url(#${id}-wax-lit)"/>
      <path d="M${x+r*.35} ${top+lip*.5}q1.2 14 .4 22q2.6 5 5 0q-1-10 .6-23Z" fill="#fff3d6" opacity=".62"/>
      <ellipse cx="${x}" cy="${top}" rx="${r}" ry="${lip}" fill="#f3dfb4"/>
      <ellipse cx="${x}" cy="${top+.4}" rx="${r*.7}" ry="${lip*.62}" fill="#ffd98b"/>
      <path d="M${x} ${top}q.9-4-.3-8" fill="none" stroke="#33271d" stroke-width="1.7" stroke-linecap="round"/>
      <g class="fst-flame"><path d="M${x} ${top-37}C${x+3} ${top-26} ${x+7.5} ${top-19} ${x+6} ${top-10}C${x+4.6} ${top-3.4} ${x-4.6} ${top-3.4} ${x-6} ${top-10}C${x-7.5} ${top-19} ${x-2.6} ${top-26} ${x} ${top-37}Z" fill="url(#${id}-flame)"/>
      <path d="M${x} ${top-24}C${x+4} ${top-15} ${x+3.6} ${top-6} ${x} ${top-6}C${x-3.6} ${top-6} ${x-4} ${top-15} ${x} ${top-24}Z" fill="#fffbe6" opacity=".85"/></g>`;
  };
  return `<defs>
    <linearGradient id="${id}-wax"><stop stop-color="#8f7b5c"/><stop offset=".28" stop-color="#e3d2ab"/><stop offset=".62" stop-color="#d2bd92"/><stop offset="1" stop-color="#75614a"/></linearGradient>
    <linearGradient id="${id}-wax-lit" x2="0" y2="1"><stop stop-color="#ffc56b" stop-opacity=".72"/><stop offset="1" stop-color="#ffb65a" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}-flame" x2="0" y2="1"><stop stop-color="#ff9a2e" stop-opacity=".55"/><stop offset=".45" stop-color="#ffc453"/><stop offset=".84" stop-color="#ffeaa6"/><stop offset="1" stop-color="#7f8fc0" stop-opacity=".65"/></linearGradient>
    <linearGradient id="${id}-tray"><stop stop-color="#4d3a20"/><stop offset=".3" stop-color="#c3a266"/><stop offset=".55" stop-color="#8d6f3f"/><stop offset="1" stop-color="#3a2b18"/></linearGradient>
    <radialGradient id="${id}-tray-shade"><stop stop-opacity=".62"/><stop offset=".6" stop-opacity=".42"/><stop offset="1" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="80" cy="240" rx="78" ry="19" fill="url(#${id}-tray-shade)"/>
  <path d="M16 226A64 15 0 0 0 144 226V230A64 15 0 0 1 16 230Z" fill="url(#${id}-tray)"/>
  <ellipse cx="80" cy="226" rx="64" ry="15" fill="url(#${id}-tray)"/>
  <ellipse cx="80" cy="226.6" rx="57" ry="12" fill="#5d4626"/>
  <ellipse cx="82" cy="227" rx="46" ry="8" fill="#2c1f11" opacity=".5"/>
  ${candle(82,84,14,222)}${candle(50,134,15,227)}${candle(111,160,14.5,229)}`;
}

export function capsuleArt(style: string, trim: string, lit: boolean): string {
  if (style === 'classic') return '';
  const textures: Record<string,string>={brushedSteel:'brushed',champagne:'brushed',walnut:'wood',porcelain:'ceramic',
    midnight:'matte',roseQuartz:'mineral',seaGlass:'frosted',lavender:'enamel',racingGreen:'enamel',
    copper:'hammered',wildflower:'ceramic'};
  const radius=mechanisms[style].radius;
  const out: string[]=[];
  const path=(d: string,fill='none',stroke='none',width=1,opacity=1)=>out.push(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const box=(x: number,y: number,w: number,h: number,r: number,fill: string,stroke='none',width=1,opacity=1)=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`);
  const dot=(x: number,y: number,r: number,fill: string,opacity=1)=>out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`);
  const oval=(x: number,y: number,rx: number,ry: number,fill: string,opacity=1)=>out.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`);
  const diamond=(x: number,y: number,w: number,h: number,fill=trim,stroke='none')=>path(`M${x} ${y-h/2}L${x+w/2} ${y} ${x} ${y+h/2} ${x-w/2} ${y}Z`,fill,stroke,.7);
  const text=(value: string,x: number,y: number,fill: string,size: number,spacing: number)=>out.push(`<text x="${x}" y="${y}" fill="${fill}" text-anchor="middle" font-family="Courier New, monospace" font-size="${size}" letter-spacing="${spacing}">${value}</text>`);
  const ribs=(x: number)=>{for(let i=0;i<3;i++){box(x+i*2.8,14,.8,18,.4,trim,'none',1,.5);box(x+i*2.8+1,14,.65,18,.4,'white','none',1,.45);}};
  const screw=(x: number,color: string)=>{dot(x,23,2.25,color);path(`M${x-1.35} 23.63l2.7 -1.26`,'none','#3a3028',.6,.6);};
  const texture=textures[style];
  if(texture==='brushed'){
    for(let i=0;i<30;i++)path(`M0 ${i*46/30+.3}H110`,'none',i%3===0?'white':'black',.35,i%3===0?.16:.07);
  }else if(texture==='wood'){
    for(let i=0;i<13;i++){
      let d='';
      for(let x=0;x<=32;x++)d+=`${x===0?'M':'L'}${x*110/32} ${i*46/12+Math.sin(x*.22+i*.72)*1.8}`;
      path(d,'none',i%3===0?'white':'black',i%2===0?.55:.3,i%3===0?.10:.23);
    }
  }else if(texture==='ceramic'||texture==='matte'||texture==='frosted'){
    const frosted=texture==='frosted';
    for(let i=0;i<(frosted?150:95);i++){
      const x=frosted?(i*37+11)%113/113*110:(i*47+13)%109/109*110;
      const y=frosted?(i*19+5)%47/47*46:(i*23+7)%43/43*46;
      dot(x,y,frosted?(i%4===0?.6:.25):.35,texture==='ceramic'?'black':'white',frosted?.14:texture==='ceramic'?.075:.045);
    }
  }else if(texture==='mineral'){
    for(let i=0;i<7;i++){const x=i*23-18;path(`M${x} -3C${x+32} 13.8 ${x+4} 31.28 ${x+37} 49`,'none','white',i%2===0?1.4:.7,i%2===0?.25:.12);}
  }else if(texture==='hammered'){
    for(let i=0;i<54;i++){
      const x=(i*31+7)%107,y=(i*17+3)%43,r=1.2+i%3*.3;
      oval(x,y,r,r*.65,'black',.055);out.push(`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.65}" fill="none" stroke="white" stroke-width=".4" opacity=".13"/>`);
    }
  }else if(texture==='enamel'){
    path('M6 0H30L65 46H48Z','white','none',1,.10);
  }
  box(.5,.5,109,45,radius,'none',style==='porcelain'?'#524938':'#241e19',.8,style==='porcelain'?.18:.45);
  box(1.15,1.15,107.7,43.7,Math.max(2,radius-1),'none','white',.6,.18);
  if(style==='brushedSteel'){
    ribs(9);ribs(94);box(40,18,30,10,5,'#4a5550','#c4cbc4',.6);dot(48,23,1.5,lit?'#c8d5a2':'#91a681');box(55.5,22.6,9,.8,.4,'#bfc7be');
  }else if(style==='champagne'){
    box(4,4,102,38,12,'none',trim,.6,.45);
    for(const x of [15,78])for(let i=0;i<3;i++)box(x,18+i*3.7,17,.7,0,trim,'none',1,.65);
    box(42.5,16,25,14,3,'#4c5145','#f8e9c5',.7);diamond(55,23,6,7,'none','#eddcad');
  }else if(style==='walnut'){
    box(33,14,44,18,3,trim,'#372818',.6);text('FIRESIDE',55,25,'#59462b',5,.9);screw(11,trim);screw(99,trim);
  }else if(style==='porcelain'){
    box(39.5,19.5,31,11,5.5,trim,'#66755f',.6);dot(49,25,1.5,'#ecebdd');box(54.5,24.65,9,.7,.35,'#e5e3d0');box(27,8,56,2,1,'white','none',1,.45);
  }else if(style==='midnight'){
    box(4,4,102,38,5,'none',trim,.55,.4);box(26.5,32.7,57,.6,0,trim,'none',1,.8);dot(49.5,21,1.5,trim);text('FT',58,23,trim,6,1.7);
  }else if(style==='roseQuartz'){
    box(4,4,102,38,19,'none',trim,.6,.38);box(40,15.5,30,15,7.5,'#f6e8db',trim,.65,.92);
    diamond(55,23,5,7);dot(47,23,1,trim,.65);dot(63,23,1,trim,.65);path('M17 13L53 9','none','white',1.5,.65);
  }else if(style==='seaGlass'){
    box(4,4,102,38,19,'none',trim,1,.48);box(6,6,98,34,17,'none','#2f655e',.55,.30);
    path('M42.5 22C51 17 59 27 67.5 22 M42.5 26.4C51 21.4 59 31.4 67.5 26.4','none','#f0f7e9',.9,.90);
    oval(31,11,18,2,'white',.27);
  }else if(style==='lavender'){
    for(const x of [14,76])for(let i=0;i<3;i++)box(x+(i===1?0:2.5),19+i*3.3,i===1?20:15,.8,.4,trim,'none',1,.65);
    box(40.5,17,29,12,6,'#655476',trim,.7,.9);dot(49,23,1,trim,.7);diamond(55,23,4,5);dot(61,23,1,trim,.7);
    box(32,8.25,46,1.5,.75,'white','none',1,.60);
  }else if(style==='racingGreen'){
    box(17,1,5,44,0,'#eae3c9');box(25,1,2,44,0,'#eae3c9','none',1,.85);
    box(49,15,28,16,5,'#142f23',trim,.85);text('FT',63,25.5,'#ebe3c6',7,1.2);ribs(94);
  }else if(style==='copper'){
    box(3.5,3.5,103,39,9,'none',trim,1.1,.78);box(36,14.5,38,17,4,'#36534b','#edc39b',.7);
    text('FIRESIDE',55,25,'#f1ceac',4.8,.5);screw(11,'#ddb088');screw(99,'#ddb088');
  }else if(style==='wildflower'){
    const bloom: [number,number,number,string][]=[[14,16,3,'#b97670'],[27,32,2.6,'#bc9752'],[36,12,2.7,'#8d7b9d'],
      [76,30,3,'#b97670'],[87,12,2.6,'#bc9752'],[98,26,2.6,'#8d7b9d']];
    for(const [x,y,r,color] of bloom){
      path(`M${x-3} ${Math.min(42,y+12)}Q${x+3} ${y+6} ${x} ${y}`,'none','#607856',.6,.85);
      oval(x-2.5,y+6,2.5,1,'#798a5e');
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(x+Math.cos(a)*r,y+Math.sin(a)*r,1.7,2,color);}
      dot(x,y,1,'#eee1ae');
    }
    box(42.5,17,25,12,6,'#536b50','#f7edcd',.7,.9);diamond(55,23,4,5,'#e7d8a9');
    box(3.5,3.5,103,39,19.5,'none','#8d976c',.6,.38);
  }
  box(42,.25,26,4,2,'black','none',1,.5);
  return out.join('');
}
