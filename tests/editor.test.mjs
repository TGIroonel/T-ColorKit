import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browserPath = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p))
let browser
before(async () => {browser = await chromium.launch({executablePath: browserPath})})
after(async () => browser?.close())

async function open(t,width = 1120) {
  const page = await browser.newPage({offline:true,hasTouch:true,viewport:{width,height:900}})
  const errors = []
  page.setDefaultTimeout(4000)
  page.on('pageerror', e => errors.push(e.message))
  t.after(async () => {await page.close();assert.deepEqual(errors,[])})
  await page.goto(new URL('../index.html',import.meta.url).href)
  const tick = () => page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const click = async selector => {await page.locator(selector).click();await tick()}
  const fill = async (selector,text) => {
    if(selector!=='#hex')await page.dblclick(`[data-for="${selector.slice(1)}"]`)
    await page.fill(selector,text);await page.press(selector,'Enter');await tick()
  }
  await tick()
  return {page,click,fill,tick}
}

test('module exports and documentation links',async()=>{
  for (const name of ['t-colorkit','t-colorkit/min']) assert.equal(typeof (await import(name)).create,'function')
  for (const doc of ['README.md','README.en.md']) {
    const markdown=await readFile(doc,'utf8')
    for (const [,file] of markdown.matchAll(/\]\((\.\/[^)]+)\)/g)) assert.ok(existsSync(file),file)
  }
})

test('standalone text preview, HEX, alpha and CMYK',async t=>{
  const {page,fill,click}=await open(t)
  assert.equal(await page.textContent('h1'),'T-ColorKit')
  assert.equal(await page.locator('script[src]').count(),0)
  await fill('#hex','#f00');await click('#mode button:last-child')
  assert.equal(await page.inputValue('#CN'),'0');assert.equal(await page.inputValue('#MN'),'100')
  await fill('#aN','50');assert.equal(await page.inputValue('#hex'),'#FF000080')
  assert.equal(await page.locator('h1').evaluate(el=>el.style.backgroundClip),'text')
  assert.match(await page.locator('h1').evaluate(el=>el.style.backgroundColor),/255, 0, 0/)
})

test('linear stop popover, radial SVG and freeform export',async t=>{
  const {page,click,fill}=await open(t)
  await click('#tabs >> text=渐变');await click('#add');await click('#rail [aria-pressed=true]')
  await page.dblclick('[data-for=aN]');await page.fill('#aN','40');await page.press('#aN','Escape')
  assert.ok(await page.isVisible('#mixer'));assert.equal(await page.inputValue('#aN'),'100')
  await fill('#hex','#00FF00');await click('#done');await fill('#pos','43')
  assert.match(await page.locator('h1').evaluate(el=>el.style.backgroundImage),/0, 255, 0\) 43%/)
  await click('#types >> text=径向');await fill('#ratio','150');await fill('#angle','30')
  assert.match(await page.locator('h1').evaluate(el=>el.style.backgroundImage),/data:image\/svg/)
  await click('#types >> text=自由');assert.equal(await page.locator('#overlay g').count(),3)
  const [png]=await Promise.all([page.waitForEvent('download'),click('#png')])
  assert.equal(png.suggestedFilename(),'T-ColorKit.png')
  const buf=await readFile(await png.path());assert.equal(buf.readUInt32BE(16),1536)
})

test('mobile layout and 216 distinct, opt-in web colors',async t=>{
  const {page,click,tick}=await open(t,360)
  await click('#tabs >> text=配色');await page.selectOption('#collection','Web 安全色');await tick()
  const colors=await page.locator('#cards button').evaluateAll(bs=>bs.map(b=>b.title))
  assert.equal(new Set(colors).size,216);assert.equal(await page.textContent('#swatch b'),'#52C5E8')
  await click('#cards [title="#00CC66"]');assert.equal(await page.textContent('#swatch b'),'#00CC66')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
})

test('Min global, isolated instances and cleanup',async t=>{
  const {page,tick}=await open(t)
  await page.addScriptTag({path:'dist/t-colorkit.min.global.js'})
  await page.evaluate(()=>{
    const host=document.createElement('div');host.id='mini';document.body.append(host)
    window.small=TColorKitMin.create(host,{color:'#abc8'})
  });await tick()
  assert.equal(await page.locator('#mini #mode,#mini #palette,#mini #free').count(),0)
  assert.equal(await page.evaluate(()=>small.getValue().hex),'#AABBCC88')
  await page.evaluate(()=>small.destroy());assert.equal(await page.locator('#mini section').count(),0)
  assert.equal(await page.inputValue('#picker #hex'),'#52C5E8')
})

for (const edition of ['Full','Min']) test(`${edition}: built-in ScrubInput, drag, double-click, blur, cancel and keys`,async t=>{
  const {page,tick,fill}=await open(t)
  if(edition==='Min'){
    await page.addScriptTag({path:'dist/t-colorkit.min.global.js'})
    await page.evaluate(()=>{
      const host=document.querySelector('#picker');host.replaceChildren()
      TColorKitMin.create(host,{color:'#7052E8'})
    });await tick()
  } else await fill('#hex','#7052E8')
  const face=page.locator('[data-for=RN]'),field=page.locator('#RN')
  assert.equal(await page.locator('input[type=range]').count(),1)
  const drag=async (dx,key)=>{
    const {x,y}=await face.boundingBox()
    if(key)await page.keyboard.down(key)
    await page.mouse.move(x+5,y+10);await page.mouse.down();await page.mouse.move(x+5+dx,y+10,{steps:4});await page.mouse.up()
    if(key)await page.keyboard.up(key)
    await tick()
  }
  await face.click();await face.press('Control+a');assert.ok(await field.isHidden())
  assert.ok(await face.evaluate(el=>getComputedStyle(el).userSelect==='none' && getComputedStyle(el).caretColor==='rgba(0, 0, 0, 0)' && !getSelection().toString()))
  await drag(12);assert.equal(await face.textContent(),'124')
  await drag(5,'Shift');assert.equal(await face.textContent(),'174')
  await drag(-20,'Alt');assert.equal(await face.textContent(),'172')
  await face.dblclick();await page.keyboard.type('85');await page.keyboard.press('Enter');await tick()
  assert.equal(await page.inputValue('#hex'),'#5552E8');assert.ok(await field.isHidden())
  await face.dblclick();await field.fill('20');await field.press('Escape');assert.equal(await face.textContent(),'85')
  await face.dblclick();await field.fill('999');await page.click('h1');await tick();assert.equal(await face.textContent(),'255')
  await face.press('ArrowDown');await tick();assert.equal(await face.textContent(),'254')
  await face.hover();await page.mouse.wheel(0,100);await page.waitForFunction(()=>document.querySelector('#picker>div').shadowRoot.querySelector('#RN').value==='253')
  await face.press('Home');assert.equal(await face.textContent(),'0');await face.press('End');assert.equal(await face.textContent(),'255')
  await face.tap();assert.ok(await field.isHidden());await face.tap();await field.fill('35');await field.press('Enter');await tick()
  assert.equal(await face.textContent(),'35')
})

test('switch demo language without resetting edits, menus or freeform anchors',async t=>{
  const {page,tick,click,fill}=await open(t,360)
  const en='#language [lang=en]',zh='#language [lang=zh-CN]'
  const background=()=>page.locator('h1').evaluate(el=>el.style.background)
  const english=async()=>{
    const leftovers=await page.locator('#picker>div').evaluate(host=>{
      const nodes=[...host.shadowRoot.querySelectorAll('section *')]
      return nodes.flatMap(n=>[n.textContent,n.title,n.getAttribute('aria-label')]).filter(s=>s&&/[\u4e00-\u9fff]/.test(s))
    })
    assert.deepEqual(leftovers,[])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await fill('#hex','#2589AA');await click(en);await english()
  assert.equal(await page.inputValue('#hex'),'#2589AA')
  assert.equal(await page.getAttribute('html','lang'),'en')
  await click('#tabs >> text=Gradient');await click('#add');await fill('#pos','37');await english()
  const gradient=await background();await click(zh)
  assert.equal(await background(),gradient);assert.equal(await page.textContent('#count'),'3 个色标 · 单击色带添加')
  await click(en);await click('#rail [aria-pressed=true]');await english();await click('#done')
  await click('#types >> text=Freeform');await click('#surface');await click('#done')
  const free=await background();await click(zh);await click(en);await english()
  assert.equal(await background(),free);assert.equal(await page.locator('#overlay g').count(),4)
  await click('#tabs >> text=Palette');await page.selectOption('#scheme',{label:'Triadic'})
  await page.selectOption('#collection',{label:'Traditional Chinese'});await tick();await english()
  await click('#cards button:first-child');await click(zh)
  assert.equal(await page.inputValue('#collection'),'中国传统色');assert.equal(await page.textContent('#swatch b'),'#C04851')
  await click(en);await page.selectOption('#collection',{label:'Web-safe colors'});await tick()
  assert.equal(await page.locator('#cards button').count(),216);await english()
  await page.reload();await tick();assert.equal(await page.textContent('#tabs button:first-child'),'Solid')
  await click(zh);assert.equal(await page.textContent('#tabs button:first-child'),'纯色')
})
