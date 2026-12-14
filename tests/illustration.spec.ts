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
