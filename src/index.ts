import { clamp, fromRGB, gradient, hex, parse, ramp, rgb, round, sample, type Color, type Stop } from './color'
import { button, drag, group, num, range, row } from './ui'
import { scrub } from './scrub'
import { extras, proHTML, proCSS } from './pro'
import css from './style.css?inline'

declare const __FULL__: boolean
export type Mode = 'solid' | 'linear' | 'radial' | 'free'
export interface GradientOptions {
  type: 'linear' | 'radial'
  stops: {color:string; pos:number}[]
  angle?:number
  ratio?:number
}
export interface Value {
  type: Mode
  css: string
  hex: string
}
export interface Options {
  color?: string
  gradient?: GradientOptions
  onChange?: (value:Value)=>void
}
export interface Editor {
  getValue(): Value
  setColor(hex:string):void
  setGradient(config:GradientOptions):void
  destroy():void
}

export function create(target: HTMLElement | string, options:Options = {}): Editor {
  const host = typeof target === 'string' ? document.querySelector(target) : target
  if (!host) throw Error('找不到挂载节点')
  const wrap = document.createElement('div')
  const root = wrap.attachShadow({mode:'open'})
  const pro = __FULL__ ? proHTML() : { header:'', body:'', free:'' }
  const presets = ['#FFFFFF','#000000','#00000000']
  root.innerHTML = `<style>${css}${__FULL__ ? proCSS : ''}</style><section>
    <header>${group('tabs',__FULL__ ? ['纯色','渐变','配色'] : ['纯色','渐变'])}${button('pick','屏幕取色','pick')}<input type="color" hidden id="native"></header>
    <div hidden id="grad">
      ${group('types',__FULL__ ? ['线性','径向','自由'] : ['线性','径向'])}
      <div id="basic">
        <div class="grid" id="preview"><div id="paint"></div></div>
        <div id="rail" class="grid" title="单击添加色标，拖动定位，Delete 删除"><div id="track"></div></div>
        <div class="bar controls"><span id="rotation">角度 ${num('angle','角度 °',360)}°</span>${__FULL__?`<span id="aspect">比例 ${num('ratio','长宽比 %',400,10)}%</span>`:''}<span>位置 ${num('pos','色标位置')}%</span></div>
        <div class="bar tools"><small id="count"></small>${__FULL__?button('flip','反向渐变','reverse')+button('add','在最大间隔添加色标','plus'):''}${button('del','删除色标','bin')}</div>
      </div>${pro.free}
    </div>
    <button hidden id="swatch" aria-haspopup="dialog" aria-expanded="false"><span class="grid"><i id="chip"></i></span><b></b><span id="caption"></span></button>
    <div id="mixer">
    <div id="title" class="bar" hidden><b></b><button id="done">完成</button></div>
    <div class="bar info"><div class="grid"><i id="sample"></i></div><input id="hex" aria-label="十六进制颜色" spellcheck="false" maxlength="9">${button('copy','复制 HEX','copy')}
    <div class="bar presets">${presets.map((p,i)=>`<button title="${['白色','黑色','透明'][i]}" class="grid" style="${i!==2?'background:'+p:''}"></button>`).join('')}</div></div>
    <div id="sv" title="饱和度 / 明度"><i></i></div>
      <div class="bar hue">${range('h','色相',360)}</div>
      ${pro.header}
      <div id="rgb">${['R','G','B'].map(k=>row(k,k,255)).join('')}</div>
       <div class="duo">${row('s','饱和度')}${row('a','透明度')}</div>
    </div>${pro.body}
    <footer><span id="status" role="status"></span><button id="copyAll">复制 CSS</button></footer>
  </section>`
  const get = (id:string) => root.getElementById(id) as HTMLInputElement
  const on = (id:string, fn:()=>void) => get(id).onclick = fn
  const displays:Record<string,(n:number)=>void>={}
  const set = (id:string, value:number) => displays[id](value)
  let timer = 0, frame = 0, disposed = false
  function notify(msg:string) {
    get('status').textContent = msg
    clearTimeout(timer); timer = window.setTimeout(()=>get('status').textContent='',1800)
  }
  async function copy(text:string) {
    try { await navigator.clipboard.writeText(text) }
    catch {
      const field = document.createElement('textarea'); field.value = text; root.append(field); field.select()
      const ok = document.execCommand('copy'); field.remove()
      if (!ok) return notify('请手动复制')
    }
    if (!disposed) notify('已复制')
  }
  function bind(id:string, fn:(n:number)=>void) {
    displays[id]=scrub(get(id),n=>{fn(n);update()})
  }
  function pair(id:string, fn:(n:number)=>void) { bind(id+'N',fn) }
  function showPair(id:string,n:number) { set(id+'N',n) }
  function select(id:string,i:number) {
    Array.from(get(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  }
  function choices(id:string, fn:(n:number)=>void) {
    Array.from(get(id).children).forEach((b,j)=>(b as HTMLElement).onclick = ()=>{fn(j);update()})
  }
  let tab = 0, kind = 0, angle = 125, ratio = 100
  const solid = parse(options.color ?? '#7256EC')
  let stops:Stop[] = [solid,parse('#F88BBA')].map((color,i)=>({color:{...color},pos:i*100}))
  let active = stops[0]
  const advanced = __FULL__ ? extras({get, on, pair, showPair, choices, select, update, edit, color, notify}) : null
  const mixer=get('mixer'), swatch=get('swatch')
  let opened:AbortController|undefined, trigger:HTMLElement
  function place() {
    const r=wrap.getBoundingClientRect(), w=mixer.offsetWidth, h=mixer.offsetHeight
    const x=r.left>w+20?r.left-w-12:r.right+w+20<innerWidth?r.right+12:r.left+(r.width-w)/2
    mixer.style.left=clamp(x,innerWidth-w-8,8)+'px'
    mixer.style.top=clamp(r.top,innerHeight-h-8,8)+'px'
  }
  function outside(e:Event) { if (!e.composedPath().includes(mixer)) close() }
  function close() {
    if(!opened) return
    opened.abort();opened=undefined
    if(mixer.contains(root.activeElement)) (root.activeElement as HTMLElement).blur()
    mixer.removeAttribute('popover');mixer.hidden=true
    swatch.setAttribute('aria-expanded','false')
  }
  function finish() { close();trigger.focus({preventScroll:true}) }
  function edit() {
    if(!tab || opened || disposed) return
    opened=new AbortController()
    const {signal}=opened
    trigger=tab===1 && kind!==2 && root.activeElement!==swatch ? get('rail').children[stops.indexOf(active)+1] as HTMLElement || swatch : swatch
    mixer.hidden=false; mixer.setAttribute('popover','manual'); mixer.showPopover?.()
    swatch.setAttribute('aria-expanded','true');place();update()
    get('done').focus({preventScroll:true})
    document.addEventListener('pointerdown',outside,{capture:true,signal})
    document.addEventListener('focusin',outside,{capture:true,signal})
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();finish()}
    },{signal})
    window.addEventListener('resize',place,{signal})
    window.addEventListener('scroll',place,{capture:true,signal})
  }
  on('swatch',edit);on('done',finish)
  function color():Color { return tab!==1 ? solid : kind===2 ? advanced!.color() : active.color }
  function change(c:Color) { Object.assign(color(),c); update() }
  function background() {return gradient(stops,angle,kind?ratio:undefined)}
  function getValue():Value {
    const value = hex(color())
    if (tab!==1) return {type:'solid',css:value,hex:value}
    if (__FULL__ && kind===2) return {type:'free',hex:value,css:advanced!.image()}
    return {type:kind?'radial':'linear',hex:value,css:background()}
  }
  function update() {
    if (!frame && !disposed) frame = requestAnimationFrame(render)
  }
  let last = ''
  function render() {
    frame = 0
    const c = color(), value = hex(c), channels = rgb(c)
    select('tabs',tab); get('grad').hidden = tab!==1
    swatch.hidden=get('title').hidden=!tab; mixer.hidden=!!tab && !opened
    if (tab) {
      const label=tab===2?'配色基色':kind===2?'锚点颜色':'色标颜色'
      get('chip').style.background=value;swatch.querySelector('b')!.textContent=value
      get('caption').textContent=label+'  ›';get('title').querySelector('b')!.textContent=label
      mixer.setAttribute('role','dialog');mixer.setAttribute('aria-label',label)
    } else {mixer.removeAttribute('role');mixer.removeAttribute('aria-label')}
    if (tab===1) {
      select('types',kind); get('basic').hidden = kind===2
      if (kind!==2) {
        get('paint').style.background = background()
        if (__FULL__) {get('aspect').hidden = !kind; set('ratio',ratio)}
        get('rotation').hidden = !!kind && ratio===100
        set('angle',angle); set('pos',active.pos)
        get('del').disabled = stops.length<=2
        get('count').textContent = `${stops.length} 个色标 · 单击色带添加`
        get('track').style.background = `linear-gradient(90deg,${ramp(stops)})`
        const rail = get('rail')
        while (rail.childElementCount>stops.length+1) rail.lastElementChild!.remove()
        stops.forEach((p,i)=>{
          const b = rail.children[i+1] as HTMLButtonElement || rail.appendChild(document.createElement('button'))
          b.style.left = p.pos+'%'; b.style.backgroundColor = hex(p.color)
          b.setAttribute('aria-pressed',String(p===active)); b.title = `色标 ${i+1} · ${p.pos}% · 单击调色`
          b.setAttribute('aria-haspopup','dialog')
          b.onkeydown = e => {
            if (e.key==='Delete' || e.key==='Backspace') { active=p; remove() }
            else if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
              active=p; position(clamp(p.pos+(e.key==='ArrowLeft'?-1:1))); update(); e.preventDefault()
            }
          }
          b.onclick = e => { if (!e.detail) {active=p;edit()} }
        })
      }
    }
    get('sample').style.background = value
    if (root.activeElement!==get('hex')) get('hex').value = value
    get('sv').style.backgroundColor = `hsl(${c.h} 100% 50%)`
    const dot = get('sv').firstElementChild as HTMLElement
    dot.style.left = c.s+'%'; dot.style.top = 100-c.v+'%'; dot.style.background = value.slice(0,7)
    get('h').value=String(round(c.h))
    channels.forEach((n,i)=>showPair('RGB'[i],n))
    showPair('s',c.s);showPair('a',c.a*100)
    advanced?.render(tab,kind)
    if (options.onChange) {
      const v = getValue(), key = v.hex+v.css
      if (last!==key) { last=key; options.onChange(v) }
    }
  }
  function position(n:number) { active.pos=n; stops.sort((x,y)=>x.pos-y.pos) }
  function add(n:number) {
    active={pos:n,color:sample(stops,n)}; stops.push(active); position(n); update()
  }
  function remove() {
    if (stops.length<=2) return
    const i=stops.indexOf(active); stops.splice(i,1); active=stops[Math.max(0,i-1)]; update()
  }
  let handle=false
  drag(get('rail'),(x,_y,start,e)=>{
    if (start) {
      const i = Array.from(get('rail').children).indexOf(e.target as Element)-1
      handle=i>=0
      if (i<0) return add(round(x))
      active=stops[i]
    } else position(round(x))
    update()
  },()=>{if(handle) edit()})
  if (__FULL__) on('add',()=>{
    const points=[0,...stops.map(p=>p.pos),100]
    let gap=-1, mid=50
    points.slice(1).forEach((n,i)=>{ if (n-points[i]>gap) { gap=n-points[i]; mid=(points[i]+n)/2 } })
    add(round(mid))
  })
  on('del',remove)
  if (__FULL__) on('flip',()=>{ stops.reverse().forEach(p=>p.pos=100-p.pos); update() })
  bind('pos',position); bind('angle',n=>angle=n); if (__FULL__) bind('ratio',n=>ratio=n)
  choices('tabs',n=>{close();tab=n}); choices('types',n=>{close();kind=n})
  drag(get('sv'),(x,y)=>{color().s=x; color().v=100-y;update()})
  get('h').oninput=()=>{color().h=+get('h').value;update()}
  pair('s',n=>color().s=n); pair('a',n=>color().a=n/100)
  ;['R','G','B'].forEach((k,i)=>pair(k,n=>{
    const c=color(), v=rgb(c); v[i]=n; Object.assign(c,fromRGB(v[0],v[1],v[2],c.a,c.h))
  }))
  root.querySelectorAll<HTMLButtonElement>('.presets button').forEach((b,i)=>b.onclick=()=>change(parse(presets[i])))
  const field=get('hex')
  field.onfocus=()=>field.select()
  field.onkeydown=e=>{ if(e.key==='Enter') field.blur(); if(e.key==='Escape') {field.value=hex(color());field.blur()} }
  field.onchange=()=>{
    try { change(parse(field.value)) } catch { notify('请输入 3、4、6 或 8 位 HEX') }
    field.value=hex(color())
  }
  on('copy',()=>copy(hex(color()))); on('copyAll',()=>copy(getValue().css))
  const native=get('native')
  function pick(text:string) { const c=parse(text); c.a=color().a; change(c) }
  native.oninput=()=>pick(native.value)
  on('pick',async()=>{
    const Eye = (window as Window & {EyeDropper?: new()=>{open():Promise<{sRGBHex:string}>}}).EyeDropper
    if (!Eye) { native.value=hex(color()).slice(0,7);native.click();return }
    try { const result=await new Eye().open(); if(!disposed) pick(result.sRGBHex) }
    catch(e) { if ((e as Error).name!=='AbortError') native.click() }
  })
  function setGradient(config:GradientOptions) {
    const {type,angle:a=125,ratio:r=100}=config
    if (!['linear','radial'].includes(type)||!Number.isFinite(a)||!Number.isFinite(r)||config.stops.length<2) throw Error('渐变参数无效')
    const next=config.stops.map(p=>{
      if (!Number.isFinite(p.pos)) throw Error('色标位置无效')
      return {pos:clamp(round(p.pos)),color:parse(p.color)}
    }).sort((l,r)=>l.pos-r.pos)
    close();stops=next
    angle=clamp(round(a),360);ratio=__FULL__?clamp(round(r),400,10):100;active=stops[0];tab=1;kind=+(type==='radial');update()
  }
  if (options.gradient) setGradient(options.gradient)
  host.appendChild(wrap); update()
  return {getValue,setGradient,setColor(text:string){const next=parse(text);close();Object.assign(solid,next);tab=0;update()},
    destroy(){ disposed=true;close();cancelAnimationFrame(frame);clearTimeout(timer);wrap.remove() }}
}
