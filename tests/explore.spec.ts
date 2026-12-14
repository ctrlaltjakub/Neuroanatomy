import {test,expect} from '@playwright/test'

test('motor cortex search opens the hierarchy, including individual medial and lateral fields',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/')
 await page.locator('.listMobile').click()
 const search=page.locator('.finder input')
 for(const term of ['motorcortex','motorkortex','motor cortex','kora ruchowa','Motorischer Kortex']){
  await search.fill(term)
  await expect(page.locator('#match-0')).toContainText('Motor cortex')
 }
 await search.press('Enter')
 await expect(page.locator('h1')).toHaveText('Motor cortex')
 await expect(page.locator('.markers .tag')).toHaveCount(2)
 await page.locator('.mapKey button').filter({hasText:'Secondary motor'}).click()
 await expect(page.locator('.mapKey button')).toHaveCount(4)
 await expect(page.locator('.markers .tag')).toHaveCount(4)
 await page.locator('.mapKey button').filter({hasText:'Supplementary motor area'}).first().click()
 await expect(page.locator('h1')).toHaveText('Supplementary motor area')
 await expect(page.locator('.tag.active')).toHaveText('Supplementary motor area')
 await page.locator('.tabs [data-panel=clinical]').click()
 await expect(page.locator('.intro')).toContainText('SMA syndrome')
})

test('tiny structures zoom freely beyond the previous floor by keyboard, wheel and fit',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/?id=vpl')
 await expect(page.locator('.tag.active')).toBeVisible()
 const canvas=page.locator('.stage canvas')
 const zoom=async()=>Number(await canvas.getAttribute('data-zoom'))
 await canvas.focus()
 await page.keyboard.press('0')
 await expect.poll(zoom).toBeLessThan(.45)
 await canvas.evaluate(el=>{
  for(let i=0;i<20;i++)el.dispatchEvent(new KeyboardEvent('keydown',{key:'-',bubbles:true}))
 })
 await expect.poll(zoom).toBeLessThan(.013)
 const first=await zoom()
 await canvas.dispatchEvent('wheel',{deltaY:1450})
 await expect.poll(zoom).toBeLessThan(first*.15)
 await page.getByTitle('Reset view').click()
 await expect.poll(zoom).toBe(1)
 await page.getByTitle('Layers',{exact:true}).click()
 await page.getByRole('button',{name:'Fit visible'}).click()
 await expect.poll(zoom).toBeLessThan(.45)
})

test('functional families, clinical queries and right hemisphere deep links',async({page})=>{
 await page.setViewportSize({width:1170,height:794})
 await page.goto('/?id=temporal')
 await page.locator('.relatedViews button').filter({hasText:'Auditory cortex'}).click()
 await expect(page.locator('.mapKey button')).toHaveCount(3)
 await expect(page.locator('.markers .tag')).toHaveCount(3)
 const input=page.locator('.finder input')
 for(const [term,title] of [['Sensory cortex','Somatosensory cortex'],['kora wzrokowa','Visual cortex'],['Brodmann 44','BA 44'],['capsula interna','Internal capsule'],['pamięć','Hippocampal memory pathways'],['right Sehrinde','Visual cortex']]){
  await input.fill(term)
  await expect(page.locator('#match-0')).toContainText(title)
 }
 await input.press('Enter')
 await expect(page.locator('h1')).toHaveText('Visual cortex')
 await expect(page.locator('.viewSelect').first()).toContainText('Right lateral')
 await expect(page.locator('.mapKey button')).toHaveCount(5)
 await expect(page).toHaveURL(/id=visual&side=Right/)
 await page.locator('.mapKey button').filter({hasText:'V2'}).click()
 await expect(page.locator('.tag.active')).toHaveText('V2')
 await expect(page).toHaveURL(/id=jv2&side=Right/)
 await input.fill('motor cortex damage')
 await input.press('Enter')
 await expect(page.locator('.intro')).toContainText('weakness')
 await expect(page).toHaveURL(/id=motor&view=clinical$/)
 await input.fill('thalamus connections')
 await input.press('Enter')
 await expect(page.locator('[data-panel="links"]')).toHaveAttribute('aria-pressed','true')
 await expect(page.locator('h1')).toHaveText('Thalamus')
})

test('medial pallidum, accumbens and sensory relays open with visible landmarks on a small screen',async({page})=>{
 await page.setViewportSize({width:360,height:780})
 await page.goto('/?id=striatum')
 for(const [name,count] of [['Striatum',2],['Lentiform nucleus',2],['Visual system',3],['Auditory system',3]] as const){
  if(name!=='Striatum'){
   await page.locator('.listMobile').click()
   await page.locator('.index input').fill(name)
   await page.locator('.index input').press('Enter')
  }
  await expect(page.locator('.mapKey button')).toHaveCount(count)
  await expect(page.locator('.markers .tag')).toHaveCount(count)
  await expect(page.locator('.markers path:not([stroke-dasharray])')).toHaveCount(count)
 }
})

test('grouped nuclei and direct, indirect and hyperdirect motor loops',async({page})=>{
 await page.setViewportSize({width:360,height:780})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/?id=cbnuclei')
 const search=async(term:string)=>{
  await page.locator('.listMobile').click()
  await page.locator('.index input').fill(term)
  await page.locator('.index input').press('Enter')
 }
 await expect(page.locator('.mapKey button')).toHaveCount(2)
 await expect(page.locator('.tag').filter({hasText:'Dentate nucleus'})).toBeVisible()
 await search('pons nuclei')
 await expect(page.locator('.mapKey button')).toHaveCount(4)
 await expect(page.locator('.tag').filter({hasText:'Facial motor nucleus'})).toBeVisible()
 for(const path of ['direct','indirect','hyperdirect']){
  await search(path+' pathway')
  await expect(page.locator('.walkingBar')).toContainText(path[0].toUpperCase()+path.slice(1)+' basal ganglia pathway')
  await page.locator('.walkingBar button').nth(2).click()
  await expect(page.locator('h1')).toHaveText(path==='hyperdirect'?'Subthalamic nucleus':'Putamen')
  await expect(page.locator('.tag.active')).toHaveCount(1)
 }
 await search('CNS')
 await expect(page.locator('.walkingBar')).toContainText('Central nervous system')
 await page.locator('.walkingBar button').nth(2).click()
 await expect(page.locator('h1')).toHaveText('Diencephalon')
 expect(errors).toEqual([])
})
