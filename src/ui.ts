declare const __FULL__:boolean
const icons = {
  pick:'M14 6l3-3a2.8 2.8 0 0 1 4 4l-3 3m-6-6 8 8M14 6 4 16l-1 5 5-1 10-10',
  copy:'M9 9h11v12H9zM15 6V3H4v12h2',
  bin:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  ...(__FULL__ ? {
    reverse:'M3 8h17l-4-4m5 12H4l4 4',
    point:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M11 12h2',
    line:'M3 17h4v4H3zM17 3h4v4h-4zM7 17 17 7',
    plus:'M5 12h14M12 5v14'
  } : {})
}
export function button(id: string, title: string, icon: keyof typeof icons) {
  return `<button id="${id}" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[icon]}"/></svg></button>`
}
export const num = (id: string, title: string, max=100, min=0) => `<span class="readout" data-for="${id}" role="spinbutton" tabindex="0" aria-label="${title}" aria-valuemin="${min}" aria-valuemax="${max}"></span><input hidden type="number" inputmode="numeric" id="${id}" aria-label="${title}" min="${min}" max="${max}">`
export const range = (id: string, title: string, max=100) => `<input type="range" id="${id}" aria-label="${title}" max="${max}">`
export const row = (key:string, label:string, max=100) => `<div class="scrub" id="${key}">${label}${num(key+'N',label,max)}${max===100?'%':''}</div>`
export const group = (id:string, items:string[]) => `<div class="group" id="${id}">${items.map(i=>`<button>${i}</button>`).join('')}</div>`

// Capture keeps dragging active even outside a small handle or a touch screen target.
export function drag(el: HTMLElement, move: (x:number,y:number,start:boolean,e:PointerEvent)=>void, tap?:()=>void) {
  let id = -1, box: DOMRect, down:PointerEvent, moved=false
  const track = (e: PointerEvent, start=false) => {
    if (id !== e.pointerId) return
    if (tap && !start && !moved) {
      if (Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<4) return
      moved=true
    }
    const f = (n:number) => Math.max(0,Math.min(100,n*100))
    move(f((e.clientX-box.left)/box.width), f((e.clientY-box.top)/box.height), start, e)
  }
  el.onpointerdown = e => {
    if (e.button || id !== -1) return
    box = el.getBoundingClientRect(); id = e.pointerId; down=e; moved=false
    el.setPointerCapture(id); track(e,true)
  }
  el.onpointermove = e => track(e)
  el.onpointerup = e => { if(id===e.pointerId && !moved) tap?.() }
  el.onlostpointercapture = e => { if (id === e.pointerId) id = -1 }
}
