import * as T from 'three'
import {acceleratedRaycast,computeBoundsTree} from 'three-mesh-bvh'
import {binary,byId,meshEntry,surface,type Entry} from './atlas'
import {unpack} from './geometry'

export const views:Record<string,[number,number]>={
 'Left lateral':[0,.095],'Right lateral':[Math.PI,.095],'Anterior':[-Math.PI/2,0],'Posterior':[Math.PI/2,0],
 'Superior':[0,Math.PI/2],'Inferior':[0,-Math.PI/2]
}
export type Options={item:Entry;isolate:boolean;layer:string;half:string;labels:boolean;dark:boolean}
export type Point={id:string;x:number;y:number;endX:number;endY:number}
export type Frame={points:Point[];axes:{x:number;y:number;z:number;label:string}[];view:string;zoom:number}
const v=(...args:number[])=>new T.Vector3(...args)
const landmarkChange=(e:Entry)=>e.group==='sulci'||e.group==='gyri'||e.group==='cerebellar'||e.group==='stem'
const layerOf=(e:Entry)=>{
 if(e.ids[0]>=20000)return e.group==='veins'?'veins':'arterial'
 if(e.ids[0]>=10000)return e.group
 if(e.group==='lobes' && !['insula','limbic'].includes(e.id)|| ['gyri','sulci','stem','cerebellar'].includes(e.group))return 'surface'
 if(e.group==='csf')return 'csf'
 return 'deep'
}
const banks:Record<string,Promise<Map<number,T.BufferGeometry>>>={}
function loadBank(name:string){
 return banks[name]??=(async()=>{
  const geometry=new Map<number,T.BufferGeometry>()
  for(const {key,p,ao,indices} of unpack(await binary(name))){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(p,3))
   g.setAttribute('ao',new T.BufferAttribute(ao,1))
   g.setIndex(new T.BufferAttribute(indices,1))
   g.computeVertexNormals()
   g.computeBoundingBox()
   computeBoundsTree.call(g)
   geometry.set(key,g)
  }
  return geometry
 })().catch(e=>{delete banks[name];throw e})
}
function material(){
 return new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color()},aoPower:{value:1},alpha:{value:1},highlight:{value:0},crease:{value:0}},
  vertexShader:`
   attribute float ao;
   varying float shade;
   varying vec3 norm, pos;
   void main(){
    norm=normalMatrix*normal;
    shade=ao;
    pos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float shade;
   varying vec3 norm, pos;
   uniform vec3 tint;
   uniform float alpha,aoPower,highlight,crease;
   float random(vec3 p){
    p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
   }
   void main(){
    vec3 n=normalize(norm);
    if(!gl_FrontFacing)n=-n;
    vec3 l=normalize(vec3(-.44,.78,.70));
    float diff=clamp(dot(n,l)*.62+.42,0.,1.);
    float rim=pow(1.-abs(n.z),2.3);
    float spec=pow(max(0.,dot(n,normalize(vec3(-.38,.55,1.)))),15.);
    float a=mix(1.,shade,aoPower);
    vec3 rgb=tint*(.68+diff*.39)+vec3(.11,.105,.10)*spec+.12*rim+vec3(.01,.02,.04)*(1.-diff);
    rgb=mix(rgb, rgb*vec3(.53,.43,.45), (1.-a)*1.62);
    float wrinkle=sin(pos.y*5.1+sin(pos.x*.29)*1.8+sin(pos.z*.33)*2.+pos.x*1.1);
    rgb+=crease*wrinkle*.025+.026*(random(floor(pos*9.))-.5);
    rgb+=highlight*vec3(.06,.055,.04);
    gl_FragColor=vec4(rgb,alpha);
   }`,
  side:T.DoubleSide
 })
}
const defaultOpt:Options={item:byId.frontal,layer:'auto',half:'Both',isolate:false,labels:true,dark:false}
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const side=(key:number,g:T.BufferGeometry)=>{
 if(key>=1000&&key<3000)return key<2000?'Left':'Right'
 const {min,max}=g.boundingBox!
 return min.z>=-0.03?'Left':max.z<=.03?'Right':'Both'
}
const solids=['frontal','parietal','temporal','occipital','cerebellum','stem']
const accents=['#d391dc','#79bef0','#f6af75','#64cbc0','#f0cd71','#da8490','#b79ad9']
export class Viewer{
 canvas:HTMLCanvasElement
 renderer:T.WebGLRenderer
 scene=new T.Scene()
 camera=new T.OrthographicCamera(-1,1,1,-1,.1,2200)
 meshes=new Map<number,Mesh>()
 pickable:Mesh[]=[]
 ray=new T.Raycaster()
 options=defaultOpt
 az=0
 el=.095
 zoom=1
 center=v(0,4,0)
 pan=v()
 width=0
 height=0
 scale=1
 span=210
 size=v()
 observer:ResizeObserver
 handle=0
 token=0
 layer='surface'
 hover=''
 pointers=new Map<number,{x:number,y:number}>()
 start={x:0,y:0,moved:false}
 onPick:(key:string)=>void
 onFrame:(frame:Frame)=>void
 onState:(state:string)=>void
 constructor(canvas:HTMLCanvasElement,onPick:(key:string)=>void,onFrame:(frame:Frame)=>void,onState:(state:string)=>void){
  this.ray.firstHitOnly=true;this.canvas=canvas;this.onPick=onPick;this.onFrame=onFrame;this.onState=onState
  this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  this.observer=new ResizeObserver(()=>this.resize())
  this.observer.observe(canvas)
  canvas.addEventListener('pointerdown',this.down)
  canvas.addEventListener('pointermove',this.move)
  canvas.addEventListener('pointerup',this.up)
  canvas.addEventListener('pointercancel',this.cancel)
  canvas.addEventListener('pointerleave',this.leave)
  canvas.addEventListener('wheel',this.wheel,{passive:false})
  canvas.addEventListener('contextmenu',this.block)
  canvas.addEventListener('webglcontextrestored',this.schedule)
  this.resize()
 }
 dispose(){
  this.token++
  this.observer.disconnect()
  cancelAnimationFrame(this.handle)
  const c=this.canvas
  c.removeEventListener('pointerdown',this.down);c.removeEventListener('pointermove',this.move);c.removeEventListener('pointerup',this.up)
  c.removeEventListener('pointercancel',this.cancel);c.removeEventListener('pointerleave',this.leave);c.removeEventListener('wheel',this.wheel)
  c.removeEventListener('contextmenu',this.block)
  c.removeEventListener('webglcontextrestored',this.schedule)
  for(const m of this.meshes.values())m.material.dispose()
  this.renderer.dispose()
 }
 resize(){
  const {clientWidth:w,clientHeight:h}=this.canvas
  if(!w||!h)return
  this.width=w;this.height=h
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2,2200/Math.max(w,h)))
  this.renderer.setSize(w,h,false)
  this.schedule()
 }
 async set(options:Options){
  const token=++this.token
  const {item,isolate,half,layer,dark}=options
  const next=layer==='auto'?layerOf(item):layer
  const bank=item.ids[0]>=10000&&layer==='auto'?'systems':'brain'
  const prev=this.options
  const refit=isolate!==prev.isolate||prev.layer!==layer||this.layer!==next||prev.item!==item&& (isolate||next!=='surface'||landmarkChange(item))
  this.options=options
  this.layer=next
  try{
   if(!this.meshes.has(item.ids[0])&&layer==='auto')this.onState('loading')
   const geos=await loadBank(bank)
   if(this.token!==token)return
   this.pickable=[]
   const fit=new T.Box3()
   const selected=new T.Box3()
   const mainSurface=next==='surface'
   const landmark=item.group==='sulci'
   for(const m of this.meshes.values())m.visible=false
   for(const [key,g] of geos){
    const sel=item.ids.includes(key),s=surface.get(key)
    const region=meshEntry.get(key)
    const outer=!!s
    const gray=outer&&s.id==='cwm'
    const lateral=side(key,g)
    if(half!=='Both'&&lateral!=='Both'&&lateral!==half)continue
    let visible=false,ghost=false
    const match=!!region&&layerOf(region)===next
    if(isolate)visible=sel
    else if(bank==='brain'){
     if(mainSurface){
      visible=outer||sel||key===3004||key===96
      const medial=['calcarine','cingulatesulcus','posulcus','cuneus','lingual','v1','precuneus','paracentral','vermis','dentate','deepcb','cbwhite','nodulus','superiorcol','inferiorcol','red','midbrain'].includes(item.id)
      if(layer==='auto'&&medial&&!sel&&half==='Both'&&(key>=1000&&key<=2035||[2,41,3004,96].includes(key))){ghost=true;visible=key<2000&&key!==41}
      if(layer==='auto'&&medial&&!sel&&[35,40,61].includes(key))ghost=true
      if(layer==='auto'&&medial&&!sel&&s?.id==='cerebellum')ghost=true
      if(layer==='auto'&&item.id==='heschl'&&!sel&&s?.id!=='temporal')ghost=true
      if(layer==='auto'&&item.group==='sulci'&&!sel&&key>=5001)visible=false
     }
     else {
      visible=sel||match&&!gray&&key!==2&&key!==41
      if(next==='deep'&&layer==='auto'&&item.id==='cwm')visible=sel
      if(next==='deep'&&region?.id==='para'&&!sel)visible=false
      if(outer&&!visible&&!gray){ghost=true;visible=true}
      if(next==='deep'&&[35,61,40,66,71,79,84].includes(key)){visible=true;ghost=false}
      if(next==='deep'&&!sel&&visible&&layer==='auto'){
       if(region?.group!==item.group||['basal','white','thal'].includes(item.group))ghost=true
       if(['acc','pcc','para','ambiens','insula','limbic','callosum','cwm'].includes(region?.id??'')&&!outer)visible=false
      }
      if(next==='csf'&&!sel&&!outer&&layer==='auto')ghost=true
     }
    }else{
     visible=sel||match
     if(!sel&&match&&['nuclei','cn','pns','tracts','cord'].includes(next))ghost=true
     if(next==='csf')visible=sel
     if([10264,10279,10288,10233,10295,10296].includes(key)){
      visible=['cn','nuclei','arterial','veins','cerebellar','senses','csf'].includes(next);ghost=next!=='cn'
     }
     if(['cord','tracts'].includes(next)&&key===10321&&!sel)ghost=true
     if(next==='cord'&&!sel&&[10341,10346,10348].includes(key))ghost=true
    }
    if(!visible)continue
    let mesh=this.meshes.get(key)
    if(!mesh){
     mesh=new T.Mesh(g,material())
     mesh.raycast=acceleratedRaycast;this.scene.add(mesh);this.meshes.set(key,mesh)
    }
    mesh.visible=true
    let target=mainSurface?s??region:region??s
    if(sel)target=item
    if(gray&&!sel&&mainSurface)target=byId.cwm
    const mat=mesh.material,u=mat.uniforms
    const isDetail=mainSurface&&(item.group==='gyri'||landmark||item.group==='stem'&&item.id!=='stem'||item.group==='cerebellar'&&item.id!=='cerebellum')
    const color=sel&&isDetail||sel&&!mainSurface?'#f47761':mainSurface?target?.color??'#e2cec2':(match&&region?accents[region.name.length%accents.length]:'#ccd2cf')
    const tint=new T.Color(color).convertLinearToSRGB()
    if(isDetail&&!sel)tint.lerp(new T.Color(.89,.87,.82),.6)
    if(!mainSurface&&next==='arterial'&&!sel)tint.setRGB(.86,.61,.59)
    if(!mainSurface&&next==='veins'&&!sel)tint.setRGB(.48,.71,.88)
    if(ghost)tint.setRGB(.56,.68,.73)
    u.tint.value.copy(tint);u.alpha.value=ghost?(bank==='systems'&&match?.28:dark?.045:.036):1;u.highlight.value=0
    u.aoPower.value=ghost?.4:isolate?.56:1
    u.crease.value=key>=300&&key<369?1:0
    mat.transparent=ghost;mat.depthWrite=!ghost;mat.side=ghost?T.FrontSide:T.DoubleSide
    mat.depthTest=!(sel&&landmark)
    mesh.renderOrder=sel&&landmark?10:ghost?2:0
    mesh.userData={key,target:target?.id??'',sel,ghost}
    if(ghost&&!outer&&region&&match)fit.union(g.boundingBox!)
    if(!ghost){
     fit.union(g.boundingBox!)
     if(target)this.pickable.push(mesh)
     if(sel)selected.union(g.boundingBox!)
    }
   }
   if(refit){
    const focus=!isolate&&!selected.isEmpty()&&(bank==='systems'&&next!=='arterial'&&next!=='veins'||next==='deep'||next==='csf')
    const box=focus?selected:fit
    if(!box.isEmpty()){
     box.getCenter(this.center)
     box.getSize(this.size)
     this.span=Math.max(focus&&bank==='brain'?68:1,Math.max(this.size.x,this.size.z,this.size.y)*(focus?1.48:1.13))
     if(focus&&bank==='brain')this.span=Math.min(175,this.span+22)
    }
    this.zoom=1;this.pan.set(0,0,0)
    if(mainSurface&&!isolate){this.center.set(0,4,0);this.span=210}
    if(prev.item!==item||prev.layer!==layer){
     if(bank==='systems')this.setView(next==='arterial'?'Inferior':'Anterior')
     else if(['fusiform','rectus','orbit','collateral','lingual','itg'].includes(item.id))this.setView('Inferior')
     else this.setView(half==='Right'?'Right lateral':'Left lateral')
    }
   }
   this.draw()
   this.onState('ready')
  }catch(error){console.error(error);if(this.token===token)this.onState('error')}
 }
 setView=(view:string)=>{
  ;[this.az,this.el]=views[view];this.pan.set(0,0,0);this.schedule()
 }
 reset=()=>{this.zoom=1;this.setView(this.options.half==='Right'?'Right lateral':'Left lateral')}
 scaleBy=(amount:number)=>{this.zoom=T.MathUtils.clamp(this.zoom*amount,.45,35);this.schedule()}
 schedule=()=>{if(!this.handle)this.handle=requestAnimationFrame(()=>{this.handle=0;this.draw()})}
 draw(){
  const {width:w,height:h,camera:cam,options:o}=this
  if(w<1||h<1)return
  const exterior=this.layer==='surface'&&!o.isolate
  const tight=h<500
  const lift=tight?4:h>680?21:10
  this.scale=(exterior?Math.min(w/(w<480?213:221),h/(tight?234:246)):Math.min(w,h*(tight?.78:.8))/this.span)*this.zoom
  cam.left=-w/(2*this.scale);cam.right=-cam.left;cam.top=h/(2*this.scale);cam.bottom=-cam.top
  const dir=v(Math.sin(this.az)*Math.cos(this.el),Math.sin(this.el),Math.cos(this.az)*Math.cos(this.el))
  const right=v(Math.cos(this.az),0,-Math.sin(this.az)),up=v().crossVectors(dir,right)
  if(this.options.item.ids[0]<10000&&Math.abs(dir.z)>.1){const angle=-.164*dir.z;right.applyAxisAngle(dir,angle);up.applyAxisAngle(dir,angle)}
  const center=this.center.clone().addScaledVector(right,this.pan.x).addScaledVector(up,this.pan.y+-lift/this.scale)
  cam.up.copy(up);cam.position.copy(center).addScaledVector(dir,900);cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.renderer.render(this.scene,cam)
  const axes=[['P','A'],['S','I'],['L','R']].map(([a,b],i)=>{
    const d=dir.getComponent(i),sign=d<-.01?-1:1
    return {x:right.getComponent(i)*sign,y:-up.getComponent(i)*sign,z:d*sign,label:sign>0?a:b}
  })
  let view='Free view'
  for(const [name,[a,e]] of Object.entries(views))if(Math.abs(Math.cos(a-this.az)-1)<.0001&&Math.abs(this.el-e)<.01)view=name
  const points:Point[]=[]
  if(o.labels&&this.pickable.length){
   const keys=exterior?[...solids]:[o.item.id]
   if(exterior&&!keys.includes(o.item.id))keys.unshift(o.item.id)
   const byTarget=new Map<string,Mesh[]>()
   for(const m of this.pickable){
    const k=m.userData.target
    if(!keys.includes(k))continue
    if(!byTarget.has(k))byTarget.set(k,[])
    byTarget.get(k)!.push(m)
   }
   const unit=180*this.scale
   const ideal:Record<string,[number,number]>={frontal:[-.31,-.23],parietal:[.17,-.28],temporal:[-.123,.07],occipital:[.428,.045],stem:[.062,.295],cerebellum:[.29,.232]}
   const profile=Math.abs(dir.z)>.84
   const occupied:{x:number;y:number;length:number}[]=[]
   const margin=tight?61:84
   for(const id of keys){
    const meshes=byTarget.get(id)
    if(!meshes)continue
    const dim=new T.Box3()
    for(const m of meshes)dim.union(m.geometry.boundingBox!)
    const goal=dim.getCenter(v()).project(cam)
    let x=w*(goal.x+1)/2,y=h*(1-goal.y)/2
    if(exterior&&ideal[id]&&profile&&this.zoom<1.6){
     x=w/2+ideal[id][0]*unit*Math.sign(dir.z)
     y=h/2-lift+ideal[id][1]*unit
    }
    let dest:undefined|{x:number;y:number}
    const priority=!exterior||!solids.includes(id)
    for(let trial=0;trial<20;trial++){
     const angle=trial*2.4,r=Math.sqrt(trial)*unit*.034
     const u=x+r*Math.cos(angle),b=y+r*Math.sin(angle)
     if(u<6||b<8||u>w-6||b>h-8)continue
     this.ray.setFromCamera({x:2*u/w-1,y:1-2*b/h} as T.Vector2,cam)
     const hit=this.ray.intersectObjects(priority?meshes:this.pickable,false)[0]
     if(hit?.object.userData.target===id){dest={x:u,y:b};break}
    }
    if(!dest&&priority){
     let best=Infinity
     const vertex=v()
     for(const m of meshes){
      const p=m.geometry.getAttribute('position')
      for(let j=0;j<p.count;j+=Math.max(1,Math.floor(p.count/2000))){
       vertex.fromBufferAttribute(p,j).project(cam)
       const px=(vertex.x+1)*w/2,py=(1-vertex.y)*h/2
       if(px<4||px>w-4||py<8||py>h-8)continue
       const score=(px-x)**2+(py-y)**2
       if(score<best){best=score;dest={x:px,y:py}}
      }
     }
    }
    if(!dest)continue
    x=dest.x;y=dest.y
    let rx=x-w/2,ry=y-h/2
    if(exterior&&profile&&ideal[id]){
     const anchor:Record<string,[number,number]>={frontal:[-.33,-.46],parietal:[.24,-.46],temporal:[-.37,.32],occipital:[.48,-.265],stem:[-.155,.414],cerebellum:[.38,.405]}
     rx=anchor[id][0]*unit*Math.sign(dir.z);ry=anchor[id][1]*unit
    }else{
     const d=Math.hypot(rx,ry)||1
     if(d<unit*.12){ry=-h*.30;rx=(rx<0?-1:1)*w*.15}
     else{rx+=80*rx/d;ry+=92*ry/d}
    }
    const length=Math.min(w*.38,byId[id].name.length*(tight?5.5:6.5)+(tight?24:33))
    const endX=T.MathUtils.clamp(w/2+rx,length/2+12,w-length/2-12)
    let endY=T.MathUtils.clamp(h/2+ry-lift,tight?66:margin,h-(tight?76:h>680?140:100))
    for(let j=0;j<4;j++){
     if(!occupied.some(o=>Math.abs(endY-o.y)<38&&Math.abs(endX-o.x)<(length+o.length)/2+12))break
     endY+=ry<0?39:-39
    }
    if(Math.hypot(endX-x,endY-y)<32||endY>h-margin+5||endY<margin-5)continue
    occupied.push({x:endX,y:endY,length});points.push({id,x,y,endX,endY})
   }
  }
  this.onFrame({points,axes,view,zoom:this.zoom})
 }
 hit(e:PointerEvent){
  const r=this.canvas.getBoundingClientRect()
  this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera)
  return this.ray.intersectObjects(this.pickable,false)[0]?.object.userData.target??''
 }
 highlight=(id:string)=>{
  if(id===this.hover)return
  this.hover=id
  this.canvas.style.cursor=id?'pointer':'grab'
  for(const m of this.pickable)m.material.uniforms.highlight.value=+(m.userData.target===id)
  this.schedule()
 }
 block=(e:Event)=>e.preventDefault()
 wheel=(e:WheelEvent)=>{e.preventDefault();this.scaleBy(Math.exp(-e.deltaY*.0016))}
 down=(e:PointerEvent)=>{
  this.canvas.setPointerCapture(e.pointerId)
  this.start={x:e.clientX,y:e.clientY,moved:this.pointers.size>0}
  this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  this.highlight('');this.canvas.style.cursor='grabbing'
 }
 leave=()=>this.highlight('')
 cancel=(e:PointerEvent)=>{this.pointers.delete(e.pointerId);this.start.moved=true}
 up=(e:PointerEvent)=>{
  if(this.pointers.has(e.pointerId)&&!this.start.moved){
   const id=this.hit(e)
   if(id)this.onPick(id)
  }
  this.pointers.delete(e.pointerId);this.canvas.style.cursor='grab'
 }
 rotate=(dx:number,dy:number)=>{
  this.az-=dx;this.el=T.MathUtils.clamp(this.el+dy,-Math.PI/2,Math.PI/2);this.schedule()
 }
 move=(e:PointerEvent)=>{
  const p=this.pointers.get(e.pointerId)
  if(!p){
   if(e.pointerType==='mouse'&&e.buttons===0)this.highlight(this.hit(e))
   return
  }
  if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>4)this.start.moved=true
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(this.pointers.size===2){
   const q=[...this.pointers.values()].find(i=>i!==p)!
   const l=Math.hypot(q.x-p.x,q.y-p.y)
   if(l>2)this.scaleBy(Math.hypot(q.x-e.clientX,q.y-e.clientY)/l)
   this.pan.x-=dx/this.scale/2;this.pan.y+=dy/this.scale/2
  }else if(e.buttons===2||e.shiftKey){this.pan.x-=dx/this.scale;this.pan.y+=dy/this.scale;this.schedule()}
  else if(this.start.moved)this.rotate(dx*.008,dy*.008)
  p.x=e.clientX;p.y=e.clientY
 }
}
