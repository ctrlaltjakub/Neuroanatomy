import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('3D navigation, saved state, MRI, figures, guided pathway and languages',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url()+': '+resp.status())})
 await page.setViewportSize({width:1366,height:840})
 await page.goto('/')
 const main=page.locator('h1'),labels=page.locator('.markers .tag')
 await expect(labels).toHaveCount(6)
 await expect(main).toHaveText('Frontal lobe')
 const metrics=await page.locator('.stage canvas').evaluate(c=>[c.clientWidth,c.clientHeight])
 expect(metrics[0]).toBeGreaterThan(450)
 await page.locator('.stage canvas').click({position:{x:metrics[0]*.26,y:metrics[1]*.4}})
 await expect(main).toHaveText('Frontal lobe')
 await labels.filter({hasText:'Temporal lobe'}).click()
 await expect(main).toHaveText('Temporal lobe')
 await page.getByTitle('Save structure').click()
 await page.getByTitle('Zoom in').click()
 await page.locator('.viewSelect').click()
 await page.getByRole('button',{name:'Right lateral'}).click()
 await page.getByLabel('Language EN',{exact:true}).click()
 await page.getByRole('button',{name:'Polski'}).click()
 await expect(main).toHaveText('Płat skroniowy')
 await expect(page.locator('.viewSelect')).toContainText('Od prawej')
 await page.locator('.tabs button').last().click()
 await expect(page.locator('.intro')).toContainText('Uszkodzenie')
 await page.locator('.lang>button').click()
 await page.locator('button[lang="de"]').click()
 await expect(main).toHaveText('Schläfenlappen')
 await expect(page.locator('.intro')).toContainText('Sprachverständnis')
 await page.locator('.lang>button').click()
 await page.locator('button[lang="en"]').click()
 await page.locator('.dock>button').nth(1).click()
 await expect(labels).toHaveCount(1)
 await page.getByTitle('Reset view').click()
 await page.locator('.finder input').first().fill('hippocampus')
 await page.keyboard.press('Enter')
 await expect(main).toHaveText('Hippocampus')
 await page.locator('.tabs button').nth(1).click()
 await page.locator('.relation').filter({hasText:'Fornix'}).first().click()
 await expect(main).toHaveText('Fornix')
 await page.locator('nav button').nth(1).click()
 await expect(page.locator('.scanTitle')).toHaveText('Fornix')
 for (const plane of ['Sagittal','Axial','Coronal']){
  await page.getByRole('button',{name:plane,exact:true}).click()
  const pixels=await page.locator('.scan canvas').evaluate((c:HTMLCanvasElement)=>{
   const data=c.getContext('2d')!.getImageData(0,0,c.width,c.height).data
   return data.filter((n,i)=>i%4===0&&n>data[i+1]+10).length
  })
  expect(pixels).toBeGreaterThan(0)
 }
 await page.getByRole('button',{name:'Next slice'}).click()
 await page.locator('nav button').last().click()
 await page.locator('.galleryGrid .plate').first().click()
 await expect(page.locator('.largeFigure img')).toBeVisible()
 await page.locator('.figControls button').last().click()
 await page.keyboard.press('Escape')
 await page.locator('nav button').nth(2).click()
 await page.locator('.route').nth(1).click()
 await expect(main).toHaveText('Retina')
 await page.locator('.walkingBar button').nth(2).click()
 await expect(main).toHaveText('Optic nerve')
 await page.locator('.tools .saveLink').click()
 await page.locator('dialog .row').first().click()
 await expect(main).toHaveText('Temporal lobe')
 await page.getByTitle('Dark mode').click()
 await page.reload()
 await expect(page.locator('.app.dark')).toBeVisible()
 await expect(page.getByTitle('Remove bookmark')).toBeVisible()
 await expect(page.locator('.tag.active')).toBeVisible()
 expect(errors).toEqual([])
})

test('touch discovery, sheet, labels, menu, pinch, language and viewport bounds',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1})
 const page=await context.newPage()
 await page.goto('/')
 await expect(page.locator('.tag.active')).toBeVisible()
 await page.locator('.tag').filter({hasText:'Parietal'}).tap()
 await expect(page.locator('h1')).toHaveText('Parietal lobe')
 await page.locator('.grip').tap()
 await expect(page.locator('.app.sheet2')).toBeVisible()
 await page.locator('.grip').tap()
 const client=await context.newCDPSession(page)
 const send=(type:string,points:number[][])=>client.send('Input.dispatchTouchEvent',{type:type as 'touchStart',touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 await send('touchStart',[[172,220],[212,220]])
 await send('touchMove',[[152,220],[232,220]])
 await send('touchEnd',[])
 await page.getByTitle('Reset view').tap()
 await page.locator('.listMobile').tap()
 await expect(page.locator('.index')).toBeVisible()
 await page.locator('.index input').fill('vagus')
 await page.locator('.found .row').first().tap()
 await expect(page.locator('h1')).toHaveText('Vagus nerve')
 await expect(page.locator('.loading')).toHaveCount(0)
 await page.locator('.lang>button').tap()
 await page.locator('button[lang="de"]').tap()
 await page.locator('header .mobile').first().tap()
 await page.locator('.navList button').first().tap()
 for(const width of [320,360,390,430,768,1024,1280]){
  await page.setViewportSize({width,height:width<430?740:888})
  const clipped=await page.evaluate(()=>[...document.querySelectorAll('header,.dock,.tabs,.app')].filter(el=>el.clientWidth<el.scrollWidth-1).map(e=>e.className))
  expect.soft(clipped,String(width)).toEqual([])
 }
 await context.close()
})

test('accessibility of initial light and dark views',async({page})=>{
 await page.goto('/')
 await expect(page.locator('.tag.active')).toBeVisible()
 for(const mode of ['light','dark']){
  if(mode==='dark')await page.getByTitle('Dark mode').click()
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  const errors=results.violations.map(v=>[v.id,v.nodes.slice(0,5).map(n=>n.target+' '+n.failureSummary)])
  expect.soft(errors).toEqual([])
 }
})

test('fixed label layout through a full rotation, moving endpoints',async({page})=>{
 await page.setViewportSize({width:1180,height:760})
 await page.goto('/')
 await expect(page.locator('.markers .tag')).toHaveCount(6)
 const samples=await page.evaluate(async()=>{
  await document.fonts.ready
  const frames=[]
  for(let turn=0;turn<9;turn++){
   if(turn)for(let k=0;k<4;k++)document.querySelector('canvas')!.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   frames.push({labels:Array.from(document.querySelectorAll('.markers .tag'),el=>[el.textContent,(el as HTMLElement).style.left,(el as HTMLElement).style.top]),
    points:Array.from(document.querySelectorAll('.markers circle'),el=>el.getAttribute('cx'))})
  }
  return frames
 })
 expect(samples[0].labels.length).toBe(6)
 for(const frame of samples)expect(frame.labels).toEqual(samples[0].labels)
 expect(new Set(samples.map(frame=>frame.points[0])).size).toBeGreaterThan(5)
})

test('localized group search, whole diencephalon, translucent nuclei, focus and context controls',async({page})=>{
 await page.setViewportSize({width:1366,height:840})
 await page.goto('/')
 const search=page.locator('.index input'),header=page.locator('h1')
 for(const term of ['Zwischenhirn','Międzymózgowie','diencephalon']){
  await search.fill(term)
  await expect(page.locator('.groupRow').first()).toContainText('Diencephalon')
 }
 await search.press('Enter')
 await expect(header).toHaveText('Diencephalon')
 expect(await page.locator('.memberList button').count()).toBeGreaterThan(18)
 await expect(page.locator('.markers .tag').filter({hasText:/^Thalamus$/})).toBeVisible()
 await page.locator('.memberList button').first().click()
 await expect(header).toHaveText('Thalamus')
 await expect(page.locator('.nucleusSwitch')).toHaveAttribute('aria-pressed','true')
 await expect(page.locator('.tag').filter({hasText:'Pulvinar'})).toBeVisible()
 await page.locator('.nucleusSwitch').click()
 await expect(page.locator('.tag.active')).toHaveText('Thalamus')
 await page.locator('.dock>button').nth(2).click()
 await page.locator('.contextRange input').fill('0.5')
 await page.keyboard.press('Escape')
 await page.locator('.tabs [data-panel=regions]').click()
 await expect(page.locator('button.region')).toHaveCount(13)
 await page.locator('button.region').filter({hasText:'Ventral posterolateral'}).click()
 await expect(page.locator('.tag.active')).toContainText('Ventral posterolateral')
 await expect(page.locator('.tag').filter({hasText:'Postcentral'})).toBeVisible()
 await page.locator('.crumb > button').click()
 await expect(header).toHaveText('Thalamus')
 await expect(page.locator('button.region')).toHaveCount(13)
})

test('lobe subdivisions and functions, vessel branches and CIT168 selection',async({page})=>{
 await page.setViewportSize({width:1350,height:828})
 await page.goto('/')
 const errors:string[]=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.locator('button.explore').click()
 await expect(page.locator('button.region')).toHaveCount(7)
 await expect(page.locator('button.region').first()).toContainText('BA 4')
 await expect(page.locator('.tag').filter({hasText:'Precentral'})).toBeVisible()
 await page.locator('button.region').filter({hasText:'Inferior frontal'}).click()
 await page.locator('button.explore').click()
 await expect(page.locator('button.region')).toHaveCount(3)
 await page.locator('button.region').filter({hasText:'BA 44'}).click()
 await expect(page.locator('h1')).toHaveText('Pars opercularis')
 const search=page.locator('.index input')
 await search.fill('blood vessels')
 await expect(page.locator('.groupRow')).toHaveCount(2)
 await page.locator('.groupRow').first().click()
 await expect(page.locator('h1')).toHaveText('Cerebral arteries')
 await expect(page.locator('.tag').filter({hasText:'Middle cerebral artery'})).toBeVisible()
 await page.locator('.memberList button').filter({hasText:/^Middle cerebral artery$/}).click()
 await page.locator('.explore').click()
 await expect(page.locator('button.region')).toHaveCount(5)
 await page.locator('button.region').filter({hasText:'Lateral lenticulostriate'}).click()
 await expect(page.locator('.tag.active')).toContainText('Lateral lenticulostriate')
 await page.locator('.openGroup').filter({hasText:'Subcortical nuclei'}).click()
 await expect(page.locator('.memberList button')).toHaveCount(16)
 await page.locator('.memberList button').filter({hasText:'Habenular'}).click()
 await expect(page.locator('.tag.active')).toHaveText('Habenular nuclei')
 expect(errors).toEqual([])
})

test('selected arterial surfaces stay saturated on a light mobile canvas',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/?id=willis')
 await expect(page.locator('.tag.active')).toHaveText('Circle of Willis')
 const image=await page.locator('.stage canvas').screenshot()
 const selectedPixels=await page.evaluate(async data=>{
  const blob=await (await fetch('data:image/png;base64,'+data)).blob()
  const bitmap=await createImageBitmap(blob)
  const c=document.createElement('canvas')
  c.width=bitmap.width;c.height=bitmap.height
  const g=c.getContext('2d')!
  g.drawImage(bitmap,0,0)
  const pixels=g.getImageData(c.width*.25,c.height*.28,c.width*.5,c.height*.44).data
  let count=0
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]>150&&pixels[i]>pixels[i+1]+55&&pixels[i]>pixels[i+2]+55)count++
  return count
 },image.toString('base64'))
 expect(selectedPixels).toBeGreaterThan(300)
})

test('mobile landmark search, regional warning and shared link localization',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:360,height:780},deviceScaleFactor:1})
 const page=await context.newPage()
 await page.goto('/')
 await page.locator('.listMobile').tap()
 await page.locator('.index input').fill('Miejsce sinawe')
 await page.locator('.partRow').first().tap()
 await expect(page.locator('h1')).toHaveText('Pons')
 await expect(page.locator('.partCard')).toContainText('Locus coeruleus')
 await expect(page.locator('.partCard')).toContainText('no separate 3D boundary')
 await expect(page.locator('.tag.active')).toHaveText('Pons')
 await page.locator('.lang>button').tap()
 await page.locator('button[lang="de"]').tap()
 await expect(page).toHaveURL(/id=pons&part=lc&lang=de/)
 await page.reload()
 await expect(page.locator('.partCard')).toContainText('Noradrenerger Kern')
 await page.locator('.listMobile').tap()
 await page.locator('.index input').fill('Broca')
 await page.locator('.partRow').first().tap()
 await expect(page.locator('.partCard')).toContainText('Broca-Areal')
 await page.locator('.tabs [data-panel=regions]').tap()
 await expect(page.locator('button.region')).toHaveCount(3)
 await expect(page).toHaveURL(/id=ifg&lang=de&view=regions/)
 await expect(page.locator('.tag').filter({hasText:'Pars triangularis'})).toBeVisible()
 await context.close()
})

test('small paired structures fit both profile and anterior views on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/?id=hychiasm')
 await expect(page.locator('.tag.active')).toHaveText('Anteroinferior hypothalamus')
 const coverage=async()=>{
  const screenshot=await page.locator('.stage canvas').screenshot()
  return page.evaluate(async data=>{
   const png=await (await fetch('data:image/png;base64,'+data)).blob()
   const bitmap=await createImageBitmap(png)
   const canvas=document.createElement('canvas')
   canvas.width=bitmap.width;canvas.height=bitmap.height
   const c=canvas.getContext('2d')!
   c.drawImage(bitmap,0,0)
   const {data:rgba,width}=c.getImageData(0,canvas.height*.3,canvas.width,canvas.height*.4)
   const counts=[0,0,0]
   for(let i=0;i<rgba.length;i+=4){
    if(rgba[i]<150||rgba[i]<rgba[i+1]+45||rgba[i]<rgba[i+2]+45)continue
    const x=(i/4%width)/width
    counts[x<.39?0:x>.61?2:1]++
   }
   return counts
  },screenshot.toString('base64'))
 }
 expect((await coverage())[1]).toBeGreaterThan(1400)
 await page.locator('.viewSelect').first().click()
 await page.getByRole('button',{name:'Anterior',exact:true}).click()
 await expect(page.locator('.viewSelect').first()).toHaveText('Anterior')
 const [left,,right]=await coverage()
 expect(left).toBeGreaterThan(180)
 expect(right).toBeGreaterThan(180)
})

test('relationship descriptions stay directional across languages, endpoints and whole groups',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 const openLinks=()=>page.locator('.tabs [data-panel=links]').click()
 const switchLanguage=async(lang:string)=>{
  await page.locator('.lang>button').click()
  await page.locator('button[lang="'+lang+'"]').click()
 }
 const text=page.locator('.relation p').filter({hasText:/VPL .*somato/i})
 const pl='VPL przekazuje czucie z tułowia i kończyn do kory somatosensorycznej.'
 const de='Der VPL leitet sensible Signale aus Rumpf und Gliedmaßen zum somatosensorischen Kortex.'
 await page.goto('/?id=vpl&lang=pl')
 await openLinks()
 await expect(text).toHaveText(pl)
 await switchLanguage('de')
 await expect(text).toHaveText(de)
 await page.locator('.textLink').click()
 await expect(text).toContainText('VPL relays body sensation')
 await page.locator('.textLink').click()
 await expect(text).toHaveText(de)
 await text.click()
 await expect(page.locator('h1')).toHaveText('Gyrus postcentralis')
 await openLinks()
 await expect(text).toHaveText(de)
 await page.goto('/?id=group-thal&lang=pl')
 await openLinks()
 await expect(page.locator('.relation p').filter({hasText:pl})).toHaveCount(1)
})
