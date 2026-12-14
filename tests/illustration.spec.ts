import {test,expect} from '@playwright/test'

test('orbiting preserves the orthographic scale in both model modes and after manual zoom',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 const errors:string[]=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto('/?id=motor')
 const canvas=page.locator('.stage canvas')
 const mode=page.locator('button.renderMode')
 await expect(page.locator('.markers .tag')).toHaveCount(2)
 await expect(mode).toHaveText('Illustrated')
 const scale=async()=>Number(await canvas.getAttribute('data-scale'))
 const orbit=async()=>{
  const initial=await scale()
  expect(initial).toBeGreaterThan(0)
  const snapshots=await canvas.evaluate(async el=>{
   const samples=[]
   for(const direction of ['Right','Right','Up','Right','Down','Left']){
    el.dispatchEvent(new KeyboardEvent('keydown',{key:'Arrow'+direction,bubbles:true}))
    await new Promise(resolve=>requestAnimationFrame(resolve))
    samples.push(Number(el.getAttribute('data-scale')))
   }
   return samples
  })
  for(const sample of snapshots)expect(sample).toBeCloseTo(initial,9)
 }
 await orbit()
 const initial=await scale()
 await canvas.press('+')
 await expect.poll(scale).toBeCloseTo(initial*1.2)
 await orbit()
 await mode.click()
 await expect(mode).toHaveText('Source')
 await expect.poll(async()=>Number(await canvas.getAttribute('data-zoom'))).toBe(1)
 await expect(page.locator('.markers .tag')).toHaveCount(2)
 await orbit()
 await mode.click()
 await expect.poll(scale).toBeCloseTo(initial,9)
 await page.locator('.dock button').filter({hasText:'Isolate'}).click()
 await expect(page.getByTitle('Isolate',{exact:true})).toHaveAttribute('aria-pressed','true')
 await expect.poll(scale).toBeGreaterThan(initial)
 await orbit()
 expect(errors).toEqual([])
})

test('one-finger rotation preserves the magnification chosen by pinch',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1})
 try{
  const page=await context.newPage()
  const client=await context.newCDPSession(page)
  const send=(type:'touchStart'|'touchMove'|'touchEnd',points:number[][])=>client.send('Input.dispatchTouchEvent',{
   type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
  })
  await page.goto('/?id=motor')
  await expect(page.locator('.markers .tag')).toHaveCount(2)
  const read=()=>page.locator('.stage canvas').evaluate(async el=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   return {scale:Number(el.getAttribute('data-scale')),endpoint:document.querySelector('.markers circle')?.getAttribute('cx')}
  })
  const drag=async()=>{
   const initial=await read()
   await send('touchStart',[[86,248]])
   const endpoints=new Set()
   for(const x of [133,201,280,300]){
    await send('touchMove',[[x,252+Math.round(.09*x)]])
    const sample=await read()
    expect(sample.scale).toBeCloseTo(initial.scale,9)
    endpoints.add(sample.endpoint)
   }
   await send('touchEnd',[])
   expect(endpoints.size).toBeGreaterThan(2)
   return initial.scale
  }
  const before=await drag()
  await send('touchStart',[[140,270],[240,270]])
  await send('touchMove',[[115,270],[265,270]])
  await send('touchEnd',[])
  expect(await drag()).toBeCloseTo(before*1.5,5)
 }finally{await context.close()}
})
