import { fromRGB, hex, parse, rgb, type Color } from './color'
import { button, group, row } from './ui'
import { free } from './free'
import proCSS from './pro.css?inline'
export {proCSS}

const schemes: Record<string,number[]> = {
  '互补色':[0,180], '类似色':[0,-30,30], '三角配色':[0,120,240],
  '分割互补':[0,150,210], '矩形配色':[0,60,180,240], '正方形':[0,90,180,270]
}
const web = 'Web 安全色'
const palettes:Record<string,string> = {
  '马卡龙':'FFADBF FAD0C4 FFE0A8 FFF2B7 D3F0BD AEEBDF B3E1F8 C2C9FF D9BFFF EABEE4 F8D6F1 FBF1E8',
  '莫兰迪':'9D7774 C99991 D6B8AA DCCDBA BAB199 969E89 879D99 97AAB0 727D8F A39AA9 B8A4AE E9E2D9',
  '中国传统色':'C04851 EE3F4D FF8936 F9A633 F8DF72 789262 48C0A3 2E8B89 1772B4 425066 815C94 161823',
  '互联网':'1677FF 07C160 FF5000 FB7299 FF2442 FE2C55 12B7F5 FFCC00 7C3AED 06B6D4 111827 64748B',
  '自然大地':'3E4A34 6E7A4E A4AC86 C2B280 E6D5B8 C49767 AD6E48 A44A3F 754C39 54413B 918878 EDE0D4',
  '中性灰':'FAFAFA F5F5F5 E5E5E5 D4D4D4 A3A3A3 868686 737373 525252 404040 262626 171717 0A0A0A',
  [web]:''
}
const chinese = '玉红 朱红 橘黄 金黄 茉莉黄 竹青 青碧 海青 群青 黛蓝 桔梗紫 漆黑'.split(' ')
const selectBox=(id:string,items:Record<string,unknown>)=>`<select id="${id}" aria-label="${id==='scheme'?'配色规则':'色系'}">${Object.keys(items).map(k=>`<option>${k}</option>`).join('')}</select>`
export function proHTML() {
  return {
    header:`${group('mode',['RGB','CMYK'])}<div id="cmyk" hidden>${[...'CMYK'].map(k=>row(k,k+' %')).join('')}</div>`,
    free:`<div id="free" hidden><div class="grid canvas"><canvas id="surface" width="384" height="192"></canvas><svg id="overlay" viewBox="0 0 384 192"></svg></div><div class="bar tools">${button('point','添加点','point')}${button('line','绘制线','line')}<small id="hint"></small><button id="png" title="导出 1536 × 768 PNG">PNG</button>${button('erase','删除所选点或线','bin')}</div></div>`,
    body:`<div id="palette" hidden><div class="bar heading">配色规则${selectBox('scheme',schemes)}</div><div id="matches"></div><div class="bar heading">预设色卡${selectBox('collection',palettes)}</div><div id="cards"></div><p>单击设为当前色 · 右键复制色值</p></div>`
  }
}

export function toCMYK([r,g,b]:number[]) {
  const v=Math.max(r,g,b)
  return [r,g,b].map(x=>v?100*(1-x/v):0).concat(100*(1-v/255))
}
export function fromCMYK([c,m,y,k]:number[],a=1,h=0) {
  const [r,g,b]=[c,m,y].map(n=>255*(1-n/100)*(1-k/100))
  return fromRGB(r,g,b,a,h)
}
type ProTools = {
  get:(id:string)=>HTMLInputElement
  on:(id:string,fn:()=>void)=>void
  pair:(id:string,fn:(n:number)=>void)=>void
  showPair:(id:string,n:number)=>void
  choices:(id:string,fn:(i:number)=>void)=>void
  select:(id:string,i:number)=>void
  update:()=>void
  edit:()=>void
  color:()=>Color
  notify:(s:string)=>void
}
export function extras({get,on,pair,showPair,choices,select,update,edit,color,notify}:ProTools) {
  let mode=0, tool=0, ink:number[]=[], last='', collection='', prev:Color|undefined
  let art:ReturnType<typeof free>|undefined
  const mesh=()=>art??=free(get('surface') as unknown as HTMLCanvasElement,get('overlay') as unknown as SVGElement,update,edit)
  choices('mode',n=>mode=n)
  const inks=[...'CMYK']
  inks.forEach((k,i)=>pair(k,n=>{
    ink[i]=n
    const c=color();Object.assign(c,fromCMYK(ink,c.a,c.h));last=hex(c).slice(0,7)
  }))
  ;['point','line'].forEach((k,i)=>on(k,()=>{tool=i;mesh().setTool(i);update()}))
  on('erase',()=>mesh().remove())
  on('png',()=>mesh().download())
  get('scheme').onchange=update;get('collection').onchange=update
  function tiles(id:string,colors:string[],names?:string[]) {
    const node=get(id)
    node.replaceChildren(...colors.map((text,i)=>{
      const b=document.createElement('button');b.title=(names?names[i]+' ':'')+text
      b.setAttribute('aria-label',b.title); b.style.background=text
      b.onclick=()=>{Object.assign(color(),parse(text));update()}
      b.oncontextmenu=async e=>{
        e.preventDefault()
        try{await navigator.clipboard.writeText(text);notify('已复制 '+text)}catch{notify(text)}
      }
      return b
    }))
  }
  function render(tab:number,kind:number) {
    const c=color(), raw=hex(c).slice(0,7)
    if (tab===2) {
      tiles('matches',schemes[get('scheme').value].map(d=>hex({...c,h:(c.h+d+360)%360})))
      // Build the 6³ RGB combinations only on demand; keep the grid while editing.
      if(collection!==get('collection').value){
        collection=get('collection').value
        const safe=collection===web
        get('cards').classList.toggle('web',safe)
        tiles('cards',safe ? Array.from({length:216},(_,i)=>
          hex(fromRGB(Math.floor(i/36)*51,Math.floor(i/6)%6*51,i%6*51)))
          : palettes[collection].split(' ').map(x=>'#'+x),collection==='中国传统色'?chinese:undefined)
      }
    }
    get('palette').hidden=tab!==2
    get('free').hidden=kind!==2
    if (tab===1 && kind===2) {
      mesh().render();get('erase').disabled=mesh().count()<=1
      get('point').setAttribute('aria-pressed',String(!tool));get('line').setAttribute('aria-pressed',String(!!tool))
      get('hint').textContent=tool?'拖动绘线 · 拖圆点移动':'单击加点 · 拖圆点移动'
    }
    select('mode',mode);get('cmyk').hidden=!mode;get('rgb').hidden=!!mode
    if (prev!==c||raw!==last){ink=toCMYK(rgb(c));last=raw;prev=c}
    if(mode) inks.forEach((k,i)=>showPair(k,ink[i]))
  }
  return {render,color:()=>mesh().color(),image:()=>mesh().image()}
}
