import { hex, parse, rgb, round, type Color } from './color'
import { drag } from './ui'

type Point = [number,number]
type Anchor = { path:Point[]; color:Color; weights?:Float32Array }
const W = 384, H = 192
const distance = ([x,y]:Point,[u,v]:Point) => Math.hypot(x-u,y-v)

// Compute only the changed anchor's falloff. Distances are measured to each
// segment, not sampled vertices, so slow and fast strokes have the same weight.
function field(path: Point[], scale=1) {
  const width=W*scale, height=H*scale
  const out = new Float32Array(width*height).fill(Infinity)
  for (let i=0;i<Math.max(1,path.length-1);i++) {
    const [u,v] = path[i], [x,y] = path[i+1] ?? path[i]
    const dx=x-u, dy=y-v, length=dx*dx+dy*dy || 1
    for (let j=0,k=0;j<height;j++) {
      const b = j/scale-v
      for (let col=0;col<width;col++,k++) {
        const a=col/scale-u, t=Math.min(1,Math.max(0,(a*dx+b*dy)/length))
        const d=(a-dx*t)**2+(b-dy*t)**2
        if (d<out[k]) out[k]=d
      }
    }
  }
  for(let i=0;i<out.length;i++) out[i]=1/(out[i]+1)
  return out
}

function mix(anchors:Anchor[],img:ImageData,scale=1) {
  const layers=anchors.map(a=>({w:scale===1 ? (a.weights??=field(a.path)) : field(a.path,scale), c:rgb(a.color), a:a.color.a}))
  const data=img.data
  for(let k=0,j=0;j<data.length;k++) {
    let r=0,g=0,b=0,alpha=0,total=0
    for(const l of layers){
      const w=l.w[k], f=w*l.a
      total+=w; alpha+=f; r+=l.c[0]*f; g+=l.c[1]*f; b+=l.c[2]*f
    }
    const divisor=alpha || 1
    data[j++]=r/divisor; data[j++]=g/divisor; data[j++]=b/divisor; data[j++]=255*alpha/total
  }
}

export function free(canvas:HTMLCanvasElement, overlay:SVGElement, update:()=>void, edit:()=>void) {
  const ctx=canvas.getContext('2d')!, img=ctx.createImageData(W,H)
  const anchors:Anchor[]=[{path:[[66,50]],color:parse('#6345F7')},{path:[[300,60]],color:parse('#FF8CB7')},{path:[[184,168]],color:parse('#56E6DD')}]
  let current=anchors[0], tool=0, drawing=false, dirty=true, url='', key=''
  let startPoint:Point, original:Point[]
  function paint() {
    const next=anchors.map(a=>hex(a.color)).join('')
    if (dirty || next!==key) {
      mix(anchors,img)
      ctx.putImageData(img,0,0); key=next;dirty=false;url=''
    }
  }
  function render() {
    paint()
    overlay.innerHTML=anchors.map(a=>{
      const [x,y]=a.path[0], d=a.path.join(' '), edge=a===current?'#232139':'#ffffff90'
      return `<g fill="none" stroke="${edge}" stroke-width="3"><polyline points="${d}"/><polyline stroke="white" stroke-width="1.5" points="${d}"/><circle cx="${x}" cy="${y}" r="9"/><circle cx="${x}" cy="${y}" r="7" stroke="white" fill="${hex(a.color)}"/></g>`
    }).join('')
  }
  drag(canvas,(x,y,start)=>{
    const p:Point=[round(x*W/100),round(y*H/100)]
    if(start){
      const hit=anchors.find(a=>distance(p,a.path[0])<14)
      drawing=!hit && !!tool
      if(hit) current=hit
      else {
        current={path:[p],color:{...current.color}};anchors.push(current);dirty=true
      }
      startPoint=p;original=current.path
    } else {
      const path=current.path
      if(drawing){
        if(distance(p,path[path.length-1])<6 || path.length>=128) return
        const a=path[path.length-2], b=path[path.length-1]
        if(a && Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))<distance(a,p)) path.pop()
        path.push(p)
      } else {
        const dx=p[0]-startPoint[0], dy=p[1]-startPoint[1]
        if(original.some(([u,v])=>u+dx<0||u+dx>W||v+dy<0||v+dy>H)) return
        current.path=original.map(([u,v])=>[u+dx,v+dy])
      }
      current.weights=undefined;dirty=true
    }
    update()
  },edit)
  return {
    render, color:()=>current.color, count:()=>anchors.length, setTool:(n:number)=>tool=n,
    download(){
      const output=document.createElement('canvas')
      output.width=W*4;output.height=H*4
      const target=output.getContext('2d')!, pixels=target.createImageData(output.width,output.height)
      mix(anchors,pixels,4); target.putImageData(pixels,0,0)
      output.toBlob(blob=>{
        if(!blob) return
        const link=document.createElement('a'), href=URL.createObjectURL(blob)
        link.download='T-ColorKit.png';link.href=href;link.click()
        setTimeout(()=>URL.revokeObjectURL(href),10000)
      })
    },
    image(){paint();url ||=canvas.toDataURL();return `url("${url}") 0 0/100% 100% no-repeat`},
    remove(){ if(anchors.length>1){anchors.splice(anchors.indexOf(current),1);current=anchors[0];dirty=true;update()} }
  }
}
