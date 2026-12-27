import { clamp, round } from './color'

// ScrubInput: focus a non-editable spinbutton until a double click or double tap.
export function scrub(input: HTMLInputElement, apply: (n:number)=>void) {
  const zone=input.parentElement!, face=input.previousElementSibling as HTMLElement
  const low=+input.min, high=+input.max
  let id=-1, x=0, raw=0, before=0, moved=false, tap=0
  const limit=(n:number)=>clamp(n,high,low)
  function show(value:number) {
    if(!input.hidden) return
    const text=String(round(value))
    if(face.textContent===text) return
    input.value=face.textContent=text
    face.setAttribute('aria-valuenow',text)
    zone.style.setProperty('--pct',100*(+text-low)/(high-low)+'%')
  }
  function change(n:number) {
    const next=round(limit(n))
    if(next===+input.value) return
    show(next);apply(next)
  }
  function edit() {
    if(!input.hidden) return
    before=+input.value
    face.hidden=true;input.hidden=false
    input.focus({preventScroll:true});input.select()
  }
  function end(cancel=false) {
    if(input.hidden) return
    const value=input.valueAsNumber
    input.hidden=true;face.hidden=false;input.value=String(before)
    if(!cancel && Number.isFinite(value)) change(value)
  }
  function release(cancel=false) {
    if(id<0) return
    const pointer=id;id=-1
    if(zone.hasPointerCapture(pointer))zone.releasePointerCapture(pointer)
    if(cancel)change(before)
  }
  zone.title='左右拖动 · 双击输入 · Shift 加速 · Alt 微调'
  zone.onpointerdown=e=>{
    if(!input.hidden || e.button || id!==-1) return
    e.preventDefault();face.focus({preventScroll:true})
    id=e.pointerId;before=raw=+input.value;x=e.clientX;moved=false
    zone.setPointerCapture(id)
  }
  zone.onpointermove=e=>{
    if(id!==e.pointerId) return
    const dx=e.clientX-x
    if(!moved && Math.abs(dx)<2) return
    moved=true;x=e.clientX
    raw=limit(raw+dx*(e.shiftKey ? 10 : e.altKey ? .1 : 1));change(raw)
  }
  zone.onpointerup=e=>{
    if(id!==e.pointerId) return
    release()
    if(e.pointerType==='touch'&&!moved) {
      if(tap && e.timeStamp-tap<400){tap=0;edit()}
      else tap=e.timeStamp
    } else tap=0
  }
  zone.onpointercancel=e=>{if(id===e.pointerId)release(true)}
  zone.onlostpointercapture=e=>{if(id===e.pointerId)release()}
  zone.ondblclick=()=>{if(!moved)edit()}
  face.onblur=()=>release()
  input.onblur=()=>end()
  input.onkeydown=e=>{
    if(e.key==='Enter'||e.key==='Escape'){
      e.preventDefault();e.stopPropagation();end(e.key==='Escape');face.focus({preventScroll:true})
    }
  }
  face.onkeydown=e=>{
    const key=e.key
    if(key==='Escape' && id!==-1){e.stopPropagation();release(true);return}
    if((e.ctrlKey||e.metaKey)&&key.toLowerCase()==='a'){e.preventDefault();return}
    if(key==='Home'||key==='End'||key.startsWith('Arrow')) {
      e.preventDefault()
      const sign=key==='ArrowRight'||key==='ArrowUp'?1:-1
      change(key==='Home'?low:key==='End'?high:+input.value+sign*(e.shiftKey?10:1))
    }
  }
  zone.onwheel=e=>{
    if(!face.matches(':focus')||!e.deltaY) return
    e.preventDefault();change(+input.value-Math.sign(e.deltaY)*(e.shiftKey?10:1))
  }
  return show
}
