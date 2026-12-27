export type Color = { h: number; s: number; v: number; a: number }
export type Stop = { color: Color; pos: number }
export const clamp = (n: number, max = 100, min = 0) => Math.max(min, Math.min(max, n))
export const round = Math.round

// HSVA keeps hue editable even when the chosen color is black or neutral.
export function fromRGB(r: number, g: number, b: number, a = 1, hue = 0): Color {
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b)
  const t = v === r ? (g-b) : v === g ? (b-r) : (r-g)
  const offset = v === r ? 0 : v === g ? 2 : 4
  return { h: d ? (360 + 60 * (offset + t/d)) % 360 : hue, s: v ? 100*d/v : 0, v: 100*v/255, a }
}

export function rgb({h,s,v}: Color) {
  return [5,3,1].map(n => {
    const k = (n+h/60)%6
    return round(255*v/100*(1-s/100*clamp(Math.min(k,4-k),1)))
  })
}

export function parse(text: string) {
  let x = text.trim().replace(/^#/,'')
  if (!/^(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(x)) throw Error('HEX 格式无效')
  if (x.length <= 4) x = x.replace(/./g, '$&$&')
  const [r,g,b,a=255] = x.match(/../g)!.map(p => parseInt(p,16))
  return fromRGB(r,g,b,a/255)
}

export function hex(c: Color) {
  const channels = rgb(c), a = round(c.a*255)
  if (a < 255) channels.push(a)
  return '#' + channels.map(n => n.toString(16).padStart(2,'0')).join('').toUpperCase()
}

export function sample(stops: Stop[], pos: number) {
  const i = stops.findIndex(s => s.pos > pos)
  if (i < 1) return {...stops[i === 0 ? 0 : stops.length-1].color}
  const l = stops[i-1], r = stops[i], t = (pos-l.pos)/(r.pos-l.pos)
  const a = (1-t)*l.color.a, b = t*r.color.a, right = rgb(r.color)
  const [R,G,B] = rgb(l.color).map((v,j) => (a*v+b*right[j])/(a+b || 1))
  return fromRGB(R,G,B,a+b)
}

export const ramp = (stops: Stop[]) => stops.map(p => `${hex(p.color)} ${p.pos}%`).join(',')
declare const __FULL__: boolean
export function gradient(stops: Stop[], angle: number, ratio?: number) {
  if (!ratio) return `linear-gradient(${angle}deg,${ramp(stops)})`
  if (!__FULL__ || ratio === 100) return `radial-gradient(ellipse 50% 50%,${ramp(stops)})`
  // A CSS radial gradient cannot rotate its ellipse. Use a scalable SVG instead.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" preserveAspectRatio="none"><radialGradient id="r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="50" gradientTransform="rotate(${angle}) scale(${ratio/100} 1)">${stops.map(({color,pos})=>`<stop offset="${pos}%" stop-color="${hex(color).slice(0,7)}" stop-opacity="${color.a}"/>`).join('')}</radialGradient><rect x="-50" y="-50" width="100" height="100" fill="url(#r)"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0/100% 100% no-repeat`
}
