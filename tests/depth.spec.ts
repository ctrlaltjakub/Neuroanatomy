import {test,expect} from '@playwright/test'

// Use the same binary format as the models, with known depths and identical
// front and back faces. Each bank entry becomes a single rendered mesh.
type Rect=[x:number,y:number,z:number,halfWidth:number,halfHeight:number]
function panels(key:number,...rects:Rect[]){
 const vertices:number[]=[], indices:number[]=[]
 for(const [x,y,z,a,b] of rects){
  const quad=[[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]]
  for(const face of [quad,[...quad].reverse()]){
   const j=vertices.length/4
   for(const [u,v] of face)vertices.push(128*u,128*v,128*z,930)
   indices.push(j,j+1,j+2,j,j+2,j+3)
  }
 }
 const buf=Buffer.alloc(12+2*(vertices.length+indices.length))
 buf.writeUInt32LE(key,0)
 buf.writeUInt32LE(vertices.length/4,4)
 buf.writeUInt32LE(indices.length/3,8)
 ;[...vertices,...indices].forEach((value,i)=>buf.writeInt16LE(value,12+2*i))
 return buf
}

test('context gains opacity only behind the focus and never covers translucent nuclei',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 const samples=(x:number):Rect[]=>[[x,7,8,1.3,1.3],[x,-7,-8,1.3,1.3]]
 // The extra partner panel crosses the center of the translucent selection.
 const pallidum=panels(25,...samples(-12),[0,0,7,5,3])
 const body=Buffer.concat([panels(514,[0,0,0,8,5]),pallidum,panels(1003,...samples(12))])
 // The illustrated pallidum has its own mesh. Give it the same test
 // locations so both models use the controlled near and far depths.
 await page.route('**/models/illustrations.gz',route=>route.fulfill({body:pallidum,contentType:'application/octet-stream'}))
 await page.route('**/models/brain.gz',route=>route.fulfill({body,contentType:'application/octet-stream'}))
 await page.goto('/?id=thalamus')
 await expect(page.locator('.markers .tag').first()).toBeVisible()
 const read=()=>page.locator('.stage canvas').evaluate(async(c:HTMLCanvasElement)=>{
  const gl=c.getContext('webgl2')!
  // Schedule a draw and sample the buffer in the same frame before presentation.
  for(const key of ['ArrowRight','ArrowLeft'])c.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
  return new Promise<number[]>(resolve=>requestAnimationFrame(()=>{
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const pixels=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   const alpha=(x:number,y:number)=>pixels[4*(w*y+x)+3]
   const peaks=[0,0,0,0]
   for(let y=0;y<h;y++)for(let x=0;x<w*.23;x++){
    const i=y>h/2?0:1 // WebGL origin is at bottom left.
    peaks[i]=Math.max(peaks[i],alpha(x,y))
    peaks[i+2]=Math.max(peaks[i+2],alpha(w-x-1,y))
   }
   resolve([...peaks,alpha(Math.floor(w/2),Math.floor(h/2))])
  }))
 })
 const verify=([nearPartner,farPartner,nearCortex,farCortex,focus]:number[])=>{
  expect(nearPartner).toBeGreaterThan(5)
  expect(nearPartner).toBeLessThan(100)
  expect(farPartner).toBeGreaterThan(145)
  expect(nearCortex).toBeLessThan(7)
  expect(farCortex).toBeGreaterThan(14)
  expect(Math.abs(focus-255*.68)).toBeLessThan(2)
 }
 verify(await read())
 await page.locator('.viewSelect').first().click()
 await page.getByRole('button',{name:'Right lateral',exact:true}).click()
 await expect(page.locator('.viewSelect').first()).toHaveText('Right lateral')
 // A 180° turn exchanges the columns and reverses the depths in each.
 const [lt,lb,rt,rb,focus]=await read()
 verify([rb,rt,lb,lt,focus])
})
