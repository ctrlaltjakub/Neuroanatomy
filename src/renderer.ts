import * as T from 'three'
import {acceleratedRaycast,computeBoundsTree} from 'three-mesh-bvh'
import {contextFor,contextTint,localIds,focusColor,siblings} from './context'
import {citKeys,regionViews,binary,byId,meshEntry,surface,membersByMesh,memberColor,type Entry} from './atlas'
import mapSides from './mapSides.json' with {type:'json'}
import {corticalFamily,paintedCortex} from './cortex.ts'
import {occlusion,refine} from './sculpt.ts'
import {unpack} from './geometry'

export const views:Record<string,[number,number]>={
 'Left lateral':[0,.095],'Right lateral':[Math.PI,.095],'Anterior':[-Math.PI/2,0],'Posterior':[Math.PI/2,0],
 'Superior':[0,Math.PI/2],'Inferior':[0,-Math.PI/2]
}
// Opening azimuth and elevation, chosen by comparing projected area of each
// subdivision. In profile the accumbens and medial pallidum can be hidden.
const openingAngles:Record<string,[number,number]>={
 'regions-motor':[-.18,.81],'regions-secondarymotor':[-.18,.81],'regions-sensorimotor':[.85,-.39],
 'regions-premotor':[.58,.12],'regions-jprimary':[1.18,-.39],'regions-sensory':[1.18,-.39],
 'regions-s1c':[1.18,-.39],'regions-s2c':[0,1.18],'regions-a1c':[-.39,.79],'regions-parinferior':[-.39,-.39],
 'regions-parietalassociation':[0,-1.45],'regions-hipfields':[-1.53,.39],'regions-amygfields':[-1.18,.79],
 'regions-auditory':[-1.18,.79],'regions-auditoryassociation':[1.18,-.79],'regions-hvisual':[-1.53,0],
 'regions-visualprojection':[0,-1.18],'regions-auditoryprojection':[1.53,-.39],'regions-memorycircuit':[-.79,0],
 'regions-internalcapsule':[0,-.39],'regions-peduncles':[1.18,.79],'regions-language':[-.39,.39],
 'regions-striatum':[0,-.79],'regions-dorsalstriatum':[0,.39],'regions-lentiform':[.39,-.39],
 'group-deepmap':[-.39,-.79],'group-radiations':[0,-.79],
 'group-motorareas':[.39,-1.18],'group-association':[-.39,.79],'group-bundles':[.39,-.79],'group-mnitemporal':[.79,0],
}
// Starting poses chosen for visible coloured area on the cortical cutaways.
const illustrated:Record<string,[number,number]>={
 'regions-motor':[0.24,0.245],'regions-secondarymotor':[-0.28,0.97],'regions-medialmotor':[-0.5,-0.96],'regions-jprimary':[1.5,0],
 'regions-sensory':[-.12,.15],'regions-s1c':[1,-0.48],'regions-s2c':[0,0.48],'regions-visual':[0.63,-0.44],
 'regions-a1c':[0,0.48],'regions-aips':[-0.5,0],'regions-parinferior':[0,0.48],'regions-parsuperior':[1,0.96],
 'regions-posteriorinsula':[0.5,0],'regions-auditory':[0,0.51],'regions-opercula':[-0.5,1.44],'regions-fusiformmap':[0,-1.44],
 'regions-hcingulate':[-0.5,-0.96],'regions-hvisual':[1.5,0],'regions-hpara':[0,0.96],'regions-sensorimotor':[0.5,0],
 'regions-extrastriate':[0.5,-0.48],'regions-auditoryassociation':[0,0.48],'regions-dorsolateral':[0,0.48],'regions-prefrontal':[-0.5,-0.48],
 'regions-parietalassociation':[0,0.96],'group-motorareas':[0,0.96],'group-fields':[1,0.48],'group-brodmann':[0,-0.48],
 'group-corticalmap':[0,-0.48],'primarymotor':[0.18,0.15],'pmd':[-0.5,0.96],'smaproper':[.1,1.3],
 'presma':[0,1.44],'ba4a':[0.5,0.96],'ba4p':[0.5,-0.48],'ba6j':[0.5,0.96],
 'ba2j':[0.5,-0.48],'ba3a':[-1,0.48],'ba3b':[-1.5,0.48],'op1':[-0.5,-1.44],
 'op2':[0,0.48],'op3':[0,0.48],'jv1':[1.5,-0.48],'jv2':[1.5,0],
 'jv3':[0,-0.48],'jv4':[-0.5,-0.96],'jv5':[0.5,0],'te10':[-0.5,0.96],
 'j44':[0.5,0],'hip1':[0,0],'hip3':[0.5,-0.48],'pfcm':[0.5,-0.48],
 'pga':[0,0],'f5ci':[0,-0.48],'f5l':[-1,0.96],'f5m':[-0.5,0.96],
 'f7a':[0.5,0.48],'f7m':[1.5,-0.48],'f7pc':[0.5,0],'f7p':[1.5,0.48],
 'ba3':[-0.5,0.48],'ba4':[1.5,0],'ba5':[0,0.48],'ba6':[-0.5,1.44],
 'ba7':[1,0.48],'ba8':[-0.5,0.96],'ba9':[0,0.48],'ba10':[-1,0],
 'ba11':[-0.5,-0.96],'ba13':[0,0.48],'ba17':[1,-0.48],'ba18':[1.5,0],
 'ba19':[0.5,0],'ba20':[0,-0.48],'ba22':[0,0.48],'ba23':[0,-0.48],
 'ba24':[0.5,-0.48],'ba25':[0.5,-0.96],'ba28':[0,1.44],'ba29':[-1,0],
 'ba30':[-1,0.48],'ba31':[-0.5,0],'ba33':[0,-1.44],'ba34':[0.5,0.48],
 'ba35':[0,0.96],'ba36':[0.5,-1.44],'ba38':[-0.5,-0.48],'ba41':[0,0.48],
 'ba43':[0,0],'hpf':[-1,0],'hinsula':[0,0.48],'hsfg':[1,0.96],
 'hita':[0,0],'hitp':[0,-0.48],'hspl':[0.5,0.48],'hsmp':[0.5,0],
 'hangular':[0.5,0],'hloct':[1,0.48],'hlocb':[0,0],'hfrontal':[0,-1.44],
 'hsm':[0,-0.96],'hsub':[1.5,0.96],'hacc':[0.5,-0.96],'hpcc':[-1,-0.96],
 'hprec':[-1,0.48],'hcun':[0,-0.96],'horb':[-0.5,-0.96],'hparaa':[0.5,0.96],
 'hparap':[-0.5,0.96],'hling':[-1,-0.96],'fusa':[0.5,0],'fusp':[0,-1.44],
 'fust':[-0.5,-0.96],'fusocc':[-0.5,-0.96],'centralop':[-0.5,1.44],'parop':[0.5,0.48],
 'polare':[0,0.48],'planum':[-0.5,0.96],'hpoc':[1,0],'regions-language':[0.1,0.1],
 'regions-speech':[0,0.13],
}
export type Options={raw?:boolean;opacity?:number;nuclei?:boolean;detail?:boolean;item:Entry;isolate:boolean;layer:string;half:string;labels:boolean;dark:boolean}
type Leader={x:number;y:number;hidden:boolean;opacity:number}
export type Point={visibility:number;color?:string;id:string;leaders:Leader[];endX:number;endY:number}
export type Frame={points:Point[];axes:{x:number;y:number;z:number;label:string}[];view:string;zoom:number}
const v=(...args:number[])=>new T.Vector3(...args)
const landmarkChange=(e:Entry)=>e.group==='sulci'||e.group==='gyri'||e.group==='cerebellar'||e.group==='stem'
const layerOf=(e:Entry)=>{
 if(e.group==='cerebellar'&&e.id!=='cerebellum'&&e.ids[0]<10000)return 'deep'
 if(['superiorcol','inferiorcol','cuneus','v1','precuneus','paracentral','lingual','heschl','insular','limen','red','dentate','deepcb','cbwhite'].includes(e.id))return 'deep'
 if(e.ids[0]>=40000)return 'maps'
 if(e.ids[0]>=30000)return 'subcortex'
 if(e.ids[0]>=20000)return e.group==='veins'?'veins':'arterial'
 if(e.ids[0]>=10000)return e.group
 if(e.group==='lobes' && !['insula','limbic'].includes(e.id)|| ['gyri','sulci','stem','cerebellar'].includes(e.group))return 'surface'
 if(e.group==='csf')return 'csf'
 return 'deep'
}
const banks:Record<string,Promise<Map<number,T.BufferGeometry>>>={}
let art:Promise<Map<number,ReturnType<typeof unpack>[number]>>|undefined
function illustrations(){
 return art??=binary('illustrations').then(buf=>new Map(unpack(buf).map(m=>[m.key,m]))).catch(err=>{art=undefined;throw err})
}
function loadBank(name:string,raw=false){
 const id=raw?name+'-source':name
 return banks[id]??=(async()=>{
  const geometry=new Map<number,T.BufferGeometry>()
  const [buf,relief,drawings]=await Promise.all([binary(name),occlusion(name).catch(()=>undefined),
   !raw&&name!=='systems'?illustrations().catch(()=>undefined):undefined])
  for(const base of unpack(buf)){
   const drawing=drawings?.get(base.key)
   const {key,p,ao,indices}=drawing??base
   if(!raw&&!drawing)refine(key,p,indices)
   const occ=drawing?undefined:relief?.get(key)
   if(occ?.length===ao.length)for(let i=0;i<ao.length;i++)ao[i]=Math.max(.15,Math.min(1,ao[i]+.055)*(1-.68*occ[i]/255))
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(p,3))
   g.setAttribute('ao',new T.BufferAttribute(ao,1))
   g.setAttribute('border',new T.BufferAttribute(new Float32Array(ao.length).fill(1),1))
   g.setIndex(new T.BufferAttribute(indices,1))
   g.computeVertexNormals()
   g.computeBoundingBox()
   computeBoundsTree.call(g)
   geometry.set(key,g)
  }
  return geometry
 })().catch(e=>{delete banks[id];throw e})
}
function material(rearPlane:T.Vector4){
 return new T.ShaderMaterial({
  uniforms:{section:{value:0},cutMin:{value:v()},cutMax:{value:v()},gloss:{value:0},rearPlane:{value:rearPlane},rearAlpha:{value:0},tint:{value:new T.Color()},aoPower:{value:1},alpha:{value:1},highlight:{value:0},crease:{value:0}},
  vertexShader:`
   attribute float ao,border;
   varying float shade,edge;
   varying vec3 norm, pos;
   void main(){
    norm=normalMatrix*normal;
    shade=ao;edge=border;
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float shade,edge;
   varying vec3 norm, pos;
   uniform vec3 tint,cutMin,cutMax;
   uniform float section;
   uniform vec4 rearPlane;
   uniform float rearAlpha;
   uniform float alpha,aoPower,highlight,crease,gloss;
   float random(vec3 p){
    p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
   }
   void main(){
    // A rounded cut around the coloured piece, in anatomical coordinates.
    // The clipping surface never intersects the active field.
    float cut=length(max(max(cutMin-pos,pos-cutMax),vec3(0.)));
    if(section>0. && cut>section)discard;
    vec3 n=normalize(norm);
    if(!gl_FrontFacing)n=-n;
    vec3 l=normalize(vec3(-.49,.73,.68));
    float diff=clamp(dot(n,l)*.63+.43,0.,1.);
    float bounce=max(0.,dot(n,normalize(vec3(.68,-.25,.67))));
    float edgeLight=pow(max(0.,dot(n,normalize(vec3(.56,.64,-.15)))),3.);
    float rim=pow(1.-abs(n.z),2.3);
    float spec=pow(max(0.,dot(n,normalize(vec3(-.38,.55,1.)))),mix(14.,42.,gloss));
    float a=mix(1.,shade,aoPower);
    vec3 shadow=tint*vec3(.56,.48,.51)+vec3(.027,.035,.051);
    vec3 lit=tint*vec3(1.05,1.026,1.)+vec3(.035,.032,.029);
    vec3 rgb=mix(shadow,lit,diff)+vec3(.048,.06,.073)*bounce;
    rgb+=vec3(.11,.105,.093)*(spec*(.96+gloss)+edgeLight*1.25);
    rgb*=mix(vec3(.33,.23,.26),vec3(1.),a);
    rgb+=rim*(vec3(.035,.025,.02)-.14*rgb);
    float wrinkle=sin(pos.y*5.1+sin(pos.x*.29)*1.8+sin(pos.z*.33)*2.+pos.x*1.1);
    rgb+=crease*wrinkle*.037+.014*(random(floor(pos*9.))-.5);
    float outline=1.-smoothstep(0.,min(.95,max(.001,fwidth(edge)*1.75)),edge);
    rgb=mix(rgb,vec3(1.,.945,.84)*(.45+.55*a),.77*outline);
    if(section>0.){
     if(!gl_FrontFacing)rgb=vec3(.94,.813,.683)*(.83+.17*diff);
     float band=smoothstep(section-1.25,section-.25,cut);
     rgb=mix(rgb,vec3(.71,.535,.385)*(.79+.23*a),.63*band);
    }
    rgb+=highlight*vec3(.06,.055,.04);
    // Only the portion farther than the focus can gain opacity. A mesh
    // spanning both sides is evaluated at the fragment, not at its centroid.
    float behind=smoothstep(0.,1.,dot(rearPlane,vec4(pos,1.)));
    gl_FragColor=vec4(rgb,mix(alpha,max(alpha,rearAlpha),behind));
   }`,
  side:T.DoubleSide
 })
}
const defaultOpt:Options={item:byId.frontal,layer:'auto',half:'Both',isolate:false,labels:true,dark:false}
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>
const side=(key:number,g:T.BufferGeometry)=>{
 if(key>=40000)return (mapSides as Record<number,string>)[key]??'Both'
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
 partners:Mesh[]=[]
 partnerIds:string[]=[]
 secondary:Mesh[]=[]
 // All materials share the same camera-relative depth ramp.
 rearPlane=new T.Vector4(0,0,0,0)
 focusCenter=v()
 focusRadius=0
 pairFit=false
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
  this.renderer=new T.WebGLRenderer({canvas,alpha:true,stencil:true,antialias:true,powerPreference:'low-power'})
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
  const group=!!item.members&&layer==='auto'
  const memberMap=group?membersByMesh(item):null
  const activeIds=options.detail&&item.extra?item.extra:item.ids
  const next=group?'group':layer==='auto'?layerOf(item):layer
  const family=layer==='auto'&&!options.raw?corticalFamily(activeIds):0
  const bank=family?'cortex':layer!=='auto'?'brain':activeIds[0]>=40000?'maps':activeIds[0]>=30000?'subcortex':activeIds[0]>=10000?'systems':'brain'
  const prev=this.options
  const refit=prev.raw!==options.raw||prev.half!==half||prev.detail!==options.detail||isolate!==prev.isolate||prev.layer!==layer||this.layer!==next||prev.item!==item&& (isolate||next!=='surface'||landmarkChange(item))
  this.options=options
  this.layer=next
  try{
   if(!this.meshes.has(activeIds[0])&&layer==='auto')this.onState('loading')
   const geos=family?await paintedCortex(await loadBank('brain'),family):await loadBank(bank,options.raw)
   const backing=new Set<number>()
   const pieces={Left:new T.Box3(),Right:new T.Box3()}
   if(family&&!isolate)for(const id of activeIds){
    const field=geos.get(id)!
    const hemi=side(id,field)==='Left'?'Left':'Right'
    pieces[hemi].union(field.boundingBox!)
    for(const k of field.userData.parents)backing.add(k)
   }
   if(this.token!==token)return
   this.pickable=[];this.partners=[];this.secondary=[];this.hover=''
   const context=!family&&layer==='auto'&&!isolate&&!group&&next!=='surface'&&((options.opacity??1)>0)
   const internal=item.id==='thalamus'&&layer==='auto'&&options.nuclei!==false
   const nuclei=internal?membersByMesh(regionViews.thalamus):null
   const otherNuclei=siblings(item.id)&&context?membersByMesh(regionViews.thalamus):null
   this.partnerIds=context?contextFor(item):[]
   const related=new Map<number,Entry>()
   for(const id of this.partnerIds.slice().reverse())for(const k of localIds(item,id))related.set(k,byId[id])
   const fit=new T.Box3()
   const selected=new T.Box3()
   const mainSurface=next==='surface'
   const landmark=item.group==='sulci'
   for(const m of this.meshes.values())m.visible=false
   for(const [key,g] of geos){
    const sel=activeIds.includes(key),s=surface.get(key)
    const region=bank==='subcortex'?byId[citKeys[Math.floor((key-30002)/2)]]:meshEntry.get(key)
    const outer=!!s
    const gray=outer&&s.id==='cwm'
    const lateral=side(key,g)
    if(half!=='Both'&&lateral!=='Both'&&lateral!==half)continue
    let visible=false,ghost=false
    const match=!!region&&layerOf(region)===next
    if(group){
     visible=sel
     if(!sel&&!isolate){
      if(bank==='brain'&&s&&s.id!=='cwm'&&!['lobes','gyri','sulci'].includes(item.group)){visible=true;ghost=true}
      if(bank==='systems'&&[10264,10279,10288,10233,10295,10296].includes(key)&&!['pns','tracts','cord','meninges'].includes(item.group)){visible=true;ghost=true}
     }
    }
    else if(isolate)visible=sel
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
    const nearby=!sel&&related.get(key)
    if(context&&!sel){
     const vessels=['arterial','veins'].includes(next)
     const systemOutline=(vessels||['nuclei','cn','senses','meninges','sulci','white','limbic'].includes(next))&&
      (key>=10233&&[10233,10264,10279,10288,10295,10296].includes(key)||(vessels||next==='sulci')&&key>=10024&&key<=10170)
     const inBrain=s&&s.id!=='cwm'&&!gray||[35,40,61].includes(key)
     const sameLayer=bank!=='brain'?bank==='subcortex'||match:next==='csf'&&match
     visible=!!nearby||(bank==='brain'?!!inBrain||sameLayer:!!systemOutline||sameLayer)
     if(['cord','tracts'].includes(next)&&key===10321)visible=true
     ghost=true
    }
    if(bank==='maps'&&!sel){
     // The Harvard-Oxford outline provides orientation in the 1 mm MNI
     // frame. Keep independent parcellations out of one another's selection.
     const outline=key>43000&&key<43100||key===44008
     visible=!isolate&&(!!nearby||outline)
     ghost=true
    }
    const support=backing.has(key)
    if(family){visible=sel||support;ghost=false}
    if(!visible)continue
    let mesh=this.meshes.get(key)
    if(!mesh){
     mesh=new T.Mesh(g,material(this.rearPlane))
     mesh.raycast=acceleratedRaycast;this.scene.add(mesh);this.meshes.set(key,mesh)
    }
    mesh.geometry=g
    mesh.visible=true
    let target=mainSurface?s??region:region??s
    if(sel)target=group?memberMap!.get(key):item
    if(nuclei&&sel)target=nuclei.get(key)
    const adjacent=!!otherNuclei&&nearby&&nearby.id==='thalamus'&&otherNuclei.get(key)
    if(nearby)target=adjacent||nearby
    if(gray&&!sel&&mainSurface)target=byId.cwm
    const mat=mesh.material,u=mat.uniforms
    const isDetail=mainSurface&&(item.group==='gyri'||landmark||item.group==='stem'&&item.id!=='stem'||item.group==='cerebellar'&&item.id!=='cerebellum')
    const color=(adjacent||nuclei&&sel)&&target?memberColor(regionViews.thalamus,target.id):nearby?contextTint(nearby.id,this.partnerIds):group&&sel&&target?memberColor(item,target.id):sel&&isDetail||sel&&!mainSurface?'#f47761':mainSurface?target?.color??'#e2cec2':(match&&region?accents[region.name.length%accents.length]:'#ccd2cf')
    const tint=new T.Color(color).convertLinearToSRGB()
    if(isDetail&&!sel)tint.lerp(new T.Color(.89,.87,.82),.6)
    if(!mainSurface&&next==='arterial'&&!sel&&!nearby&&match)tint.setRGB(.86,.61,.59)
    if(!mainSurface&&next==='veins'&&!sel&&!nearby&&match)tint.setRGB(.48,.71,.88)
    if(ghost&&!nearby&&!(context&&match&&['arterial','veins'].includes(next)))tint.setRGB(.53,.65,.71)
    u.section.value=0
    if(support){
     const piece=pieces[key<2000?'Left':'Right']
     const pad=T.MathUtils.clamp(piece.getSize(v()).length()*.15,4,13)
     u.cutMin.value.copy(piece.min);u.cutMax.value.copy(piece.max)
     u.section.value=pad
     tint.setRGB(.935,.845,.76)
    }
    const internalAlpha=internal&&sel
    const relative=!!nearby||ghost&&context&&match&&bank==='systems'&&['arterial','veins'].includes(next)
    const backgroundAlpha=bank==='brain'||bank==='maps'?.009:match?.072:.022
    // Cortical context is composed of many folds, with potentially several
    // layers per ray. Thin branches and individual nuclei need stronger color.
    const corticalPartner=!!nearby&&(key>=1000&&key<=2035||bank==='maps')
    const rearOpacity=adjacent ? .48
      : nearby ? (corticalPartner ? .38 : .73)
      : relative ? .57
      : bank==='maps' ? .078
      : bank==='brain' ? .105
      : match ? .36 : .155
    u.rearAlpha.value=ghost?Math.min(.94,rearOpacity*(options.opacity??1)):0
    u.tint.value.copy(tint);u.alpha.value=internalAlpha?.68:ghost?backgroundAlpha*(dark?1.38:1)*(options.opacity??1):1;u.highlight.value=0
    if(support)u.alpha.value=Math.min(1,options.opacity??1)
    u.aoPower.value=ghost?.4:family?.86:isolate?.78:1
    u.gloss.value=key>=20000&&key<30000?1:key>=10000&&key<20000?.55:.15
    u.crease.value=key>=300&&key<369?1:0
    // The stencil is cleared for each frame. Selected triangles mark exactly
    // the pixels to protect, even if a related structure is closer to the eye.
    const fadeSupport=support&&u.alpha.value<1
    mat.transparent=ghost||internalAlpha||fadeSupport;mat.depthWrite=!mat.transparent
    mat.side=mat.transparent?T.FrontSide:T.DoubleSide
    mat.stencilWrite=true;mat.stencilRef=ghost||fadeSupport?0:1
    mat.stencilFunc=ghost||fadeSupport?T.EqualStencilFunc:T.AlwaysStencilFunc
    mat.stencilZPass=ghost||fadeSupport?T.KeepStencilOp:T.ReplaceStencilOp
    mat.depthTest=!(sel&&landmark&&!group)
    // Paint the exact surface, with a small depth bias to eliminate fighting
    // between a coloured field and its neutral backing gyrus.
    mat.polygonOffset=support;mat.polygonOffsetFactor=2;mat.polygonOffsetUnits=9
    mesh.renderOrder=ghost?relative?3:2:family&&sel?1:0
    mesh.userData={key,target:target?.id??'',sel,ghost,adjacent:!!adjacent}
    if(relative){
     this.secondary.push(mesh)
     if(nearby)this.partners.push(mesh)
    }
    if(!group&&!context&&ghost&&!outer&&region&&match)fit.union(g.boundingBox!)
    if(!ghost&&!support){
     fit.union(g.boundingBox!)
     if(target)this.pickable.push(mesh)
     if(sel)selected.union(g.boundingBox!)
    }
   }
   selected.getCenter(this.focusCenter)
   this.focusRadius=selected.getSize(v()).length()*.37
   if(refit){
    const focus=!group&&!isolate&&!selected.isEmpty()&&(bank!=='brain'||next==='deep'||next==='csf')
    const box=focus?selected:fit
    if(!box.isEmpty()){
     box.getCenter(this.center)
     box.getSize(this.size)
     const {x,y,z}=this.size
     const longest=Math.max(x,y,z),local=Math.max(x,y)
     this.pairFit=focus&&half==='Both'&&z>local*2.35
     this.span=Math.max(.6,longest*(focus?1.52:1.13))
     if(focus&&bank==='brain')this.span=T.MathUtils.clamp(this.span+Math.min(19,longest*.48),15,203)
     if(context&&item.id==='willis')this.span*=.74
     if(context&&bank==='subcortex')this.span=Math.max(16,this.span+8)
     if(family||group&&bank==='maps'&&half==='Both'&&z>local*1.35)this.pairFit=true
     if(this.pairFit){
      // Fit once using the actual vertices. The farthest vertex from the
      // orbit centre bounds every rotation without changing magnification.
      let radius2=0
      const p=v()
      for(const m of this.pickable){
       const points=m.geometry.getAttribute('position')
       for(let i=0;i<points.count;i++){
        p.fromBufferAttribute(points,i)
        radius2=Math.max(radius2,p.distanceToSquared(this.center))
       }
      }
      const diameter=2*Math.sqrt(radius2)
      const pad=family&&!isolate?Math.min(21,Math.max(8,local*.4)):0
      this.span=Math.max(12,diameter*(family?1.09:group?1.02:1.16)+pad)
     }
    }
    this.zoom=1;this.pan.set(0,0,0)
    if(group&&!family)this.span*=1.22
    if(bank==='maps'&&!group)this.span=Math.max(15,this.span+5)
    if(mainSurface&&!isolate){this.center.set(0,4,0);this.span=210}
    if(prev.raw!==options.raw||prev.item!==item||prev.layer!==layer||prev.detail!==options.detail||prev.half!==half){
     if(half!=='Both')this.setView(half+' lateral')
     else if(family||openingAngles[item.id]&&layer==='auto')this.openingView()
     else if(this.pairFit)this.setView('Left lateral')
     else if(bank==='systems')this.setView(next==='arterial'||activeIds[0]>=20000&&activeIds[0]<20600&&item.group!=='veins'?'Inferior':item.group==='veins'||item.group==='meninges'?'Left lateral':'Anterior')
     else if(['fusiform','rectus','orbit','collateral','lingual','itg'].includes(item.id))this.setView('Inferior')
     else this.setView('Left lateral')
    }
   }
   if(refit||prev.item!==item||prev.nuclei!==options.nuclei||!this.pins.length)this.rebuildPins()
   this.draw()
   this.onState('ready')
  }catch(error){console.error(error);if(this.token===token)this.onState('error')}
 }
 viewSide=1
 setView=(view:string)=>{
  this.viewSide=view==='Right lateral'?-1:1
  ;[this.az,this.el]=views[view];this.pan.set(0,0,0);this.schedule()
 }
 openingView(){
  const {item,half}=this.options
  const cortical=this.options.layer==='auto'&&!this.options.raw&&corticalFamily(item.ids)
  const initial=cortical?illustrated[item.id]??[0,.095]:openingAngles[item.id]
  if(half==='Both'&&initial){
   this.viewSide=1
   ;[this.az,this.el]=initial
   this.pan.set(0,0,0)
   this.schedule()
  }else this.setView(half==='Right'?'Right lateral':'Left lateral')
 }
 reset=()=>{this.zoom=1;this.openingView()}
 scaleBy=(amount:number)=>{
  // No anatomical minimum. Guard only against singular projection matrices
  // (notably when both touch points coincide during a pinch).
  if(!Number.isFinite(amount)||amount<=0)return
  this.zoom=T.MathUtils.clamp(this.zoom*amount,1e-9,35)
  this.schedule()
 }
 fitContext=()=>{
  const all=new T.Box3()
  for(const m of this.meshes.values())if(m.visible){
   const {section,cutMin,cutMax}=m.material.uniforms
   const box=m.geometry.boundingBox!.clone()
   if(section.value>0)box.intersect(new T.Box3().set(cutMin.value,cutMax.value).expandByScalar(section.value))
   all.union(box)
  }
  if(all.isEmpty())return
  const projected=all.clone().applyMatrix4(this.camera.matrixWorldInverse)
  const span=projected.getSize(v()),delta=all.getCenter(v()).sub(this.center)
  this.pan.x=delta.dot(v().setFromMatrixColumn(this.camera.matrixWorld,0))
  this.pan.y=delta.dot(v().setFromMatrixColumn(this.camera.matrixWorld,1))
  const fit=Math.min(this.width*.85/Math.max(.001,span.x),this.height*.69/Math.max(.001,span.y))
  this.scaleBy(fit/this.scale)
 }
 schedule=()=>{if(!this.handle)this.handle=requestAnimationFrame(()=>{this.handle=0;this.draw()})}
 draw(){
  const {width:w,height:h,camera:cam,options:o}=this
  if(w<1||h<1)return
  const exterior=this.layer==='surface'&&!o.isolate
  const tight=h<500
  const lift=tight?4:h>680?21:10
  const dir=v(Math.sin(this.az)*Math.cos(this.el),Math.sin(this.el),Math.cos(this.az)*Math.cos(this.el))
  const right=v(Math.cos(this.az),0,-Math.sin(this.az)),up=v().crossVectors(dir,right)
  if(this.options.item.ids[0]<10000){const angle=-.164*dir.z;right.applyAxisAngle(dir,angle);up.applyAxisAngle(dir,angle)}
  // Projection depends only on model fit, viewport and explicit zoom.
  const span=this.span
  this.scale=(exterior?Math.min(w/(w<480?213:221),h/(tight?234:246)):Math.min(w,h*(tight?.78:.8))/span)*this.zoom
  cam.left=-w/(2*this.scale);cam.right=-cam.left;cam.top=h/(2*this.scale);cam.bottom=-cam.top
  if(this.canvas.dataset)this.canvas.dataset.scale=String(w/(cam.right-cam.left))
  const center=this.center.clone().addScaledVector(right,this.pan.x).addScaledVector(up,this.pan.y-lift/this.scale)
  cam.up.copy(up);cam.position.copy(center).addScaledVector(dir,900);cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  // dir points from the model to the eye. The positive half-space is
  // therefore the far side of the selection. Pan and zoom do not move it.
  if(this.focusRadius>0){
   const ramp=Math.max(.015,this.focusRadius*.48)
   this.rearPlane.set(-dir.x,-dir.y,-dir.z,dir.dot(this.focusCenter)).multiplyScalar(1/ramp)
  }else this.rearPlane.set(0,0,0,0)
  // Fade a related object progressively as its center passes in front
  // of the focus. The per-fragment stencil handles fine edges and holes.
  for(const m of this.secondary){
   const delta=m.geometry.boundingBox!.getCenter(v()).sub(this.focusCenter)
   const depth=delta.dot(dir)
   const projected=delta.addScaledVector(dir,-depth).length()
   const radius=Math.max(.01,this.focusRadius)
   const overlap=(1-T.MathUtils.smoothstep(projected/radius,.22,1.48))*T.MathUtils.smoothstep(depth/radius,-.7,.45)
   const a=m.userData.adjacent?.15:this.partners.includes(m)?(m.userData.key>=1000&&m.userData.key<=2035?.135:.33):.2
   m.material.uniforms.alpha.value=(o.opacity??1)*a*(1-.76*overlap)
  }
  this.renderer.render(this.scene,cam)
  const axes=[['P','A'],['S','I'],['L','R']].map(([a,b],i)=>{
    const d=dir.getComponent(i),sign=d<-.01?-1:1
    return {x:right.getComponent(i)*sign,y:-up.getComponent(i)*sign,z:d*sign,label:sign>0?a:b}
  })
  let view='Free view'
  for(const [name,[a,e]] of Object.entries(views))if(Math.abs(Math.cos(a-this.az)-1)<.0001&&Math.abs(this.el-e)<.01)view=name
  const points=o.labels?this.projectPins(dir,exterior,lift):[]
  this.onFrame({points,axes,view,zoom:this.zoom})
 }
 // A pin belongs to one fixed location in object space. Its text slot is
 // chosen once per configuration, independent of drag, zoom and render timing.
 pins:{id:string,anchor:T.Vector3,partner?:T.Vector3,slot:[number,number]}[]=[]
 rebuildPins(){
  this.pins=[]
  const {item,half,isolate,layer,detail}=this.options
  const group=item.members&&layer==='auto'
  const outside=this.layer==='surface'&&!isolate&&!group
  const byTarget=new Map<string,Mesh[]>()
  for(const m of [...this.pickable,...this.partners]){
   const key=m.userData.target
   if(!byTarget.has(key))byTarget.set(key,[])
   byTarget.get(key)!.push(m)
  }
  const nucleusView=item.id==='thalamus'&&layer==='auto'&&this.options.nuclei!==false
  let keys=group?(detail?[...byTarget.keys()]:item.pins!):outside?solids.slice():[item.id]
  if(!group&&layer==='auto'&&!outside){
   const context=this.partnerIds.filter(id=>byTarget.has(id)&&!['thalamus','midbrain'].includes(id))
   keys=nucleusView?['va','pulvinar','vpl',...context.slice(0,2)]:[item.id,...context.slice(0,3)]
  }
  if(layer!=='auto'&&layer!=='surface')keys=layer==='csf'?['lateral','third','fourth','aqueduct']:['callosum','thalamus','putamen','hippocampus']
  if(outside&&!keys.includes(item.id)&&layer==='auto')keys=[item.id,...keys.filter(k=>k!==surface.get(item.ids[0])?.id)]
  keys=keys.filter(k=>byTarget.has(k)).slice(0,6)
  const exposed:Record<string,[number,number]>={
    frontal:[-.31,-.23],parietal:[.17,-.28],temporal:[-.123,.07],
    occipital:[.428,.045],stem:[.066,.294],cerebellum:[.29,.232]
  }
  const slots:Record<string,[number,number]>={
    frontal:[-.33,-.46],parietal:[.24,-.46],temporal:[-.37,.32],occipital:[.48,-.265],
    stem:[-.155,.414],cerebellum:[.38,.405]
  }
  const mirror=half==='Right'?-1:1
  const fixedSlot=(id:string):[number,number]=>{
    const [x,y]=slots[id]??slots[surface.get(item.ids[0])?.id??'']??[0,-.46]
    return [x*mirror,y]
  }
  const used=new Set<string>()
  for(const id of keys){
   const meshes=byTarget.get(id)!
   const bounds=new T.Box3()
   for(const mesh of meshes)bounds.union(mesh.geometry.boundingBox!)
   const middle=bounds.getCenter(v())
   // Use a point on the actual mesh, even for thin, disjoint nerve branches.
   const representative=()=>{
    let best=Infinity
    const candidate=v(),result=v()
    // On a large partner, prefer a point near the selected object in the
    // opening projection. Store that vertex for the rest of the interaction.
    const context=meshes[0].userData.ghost
    const normal=v(Math.sin(this.az)*Math.cos(this.el),Math.sin(this.el),Math.cos(this.az)*Math.cos(this.el))
    const offset=middle.clone().sub(this.focusCenter)
    const target=offset.addScaledVector(normal,-normal.dot(offset)).clampLength(0,this.span*.29).add(this.focusCenter)
    const delta=v()
    for(const mesh of meshes){
     const positions=mesh.geometry.getAttribute('position')
     for(let j=0;j<positions.count;j++){
      candidate.fromBufferAttribute(positions,j)
      let score=middle.distanceToSquared(candidate)
      if(context){
       delta.copy(candidate).sub(target)
       const depth=delta.dot(normal)
       score=delta.addScaledVector(normal,-depth).lengthSq()+.005*score
      }
      if(score<best){best=score;result.copy(candidate)}
     }
    }
    return result
   }
   const lateralAnchor=(sign:number)=>{
    const [x,y]=exposed[id]
    const normal=v(0,Math.sin(.095),sign*Math.cos(.095))
    const across=v(sign,0,0).applyAxisAngle(normal,-sign*.164)
    const upwards=v().crossVectors(normal,across)
    const origin=v(0,4,0).addScaledVector(across,x*180*sign).addScaledVector(upwards,-y*180).addScaledVector(normal,300)
    const ray=new T.Raycaster(origin,normal.negate())
    ray.firstHitOnly=true
    const hit=ray.intersectObjects(meshes,false)[0]
    return hit?hit.point:undefined
   }
   const cortical=(outside||group&&item.group==='lobes')&&exposed[id]
   // Choose the closest visible sample to the projected center in the
   // starting view, once. This keeps small parts on their own colored patch.
   const exposedSample=()=>{
    if(!group&&!nucleusView&&!outside&&meshes.some(m=>m.userData.ghost))return undefined
    const normal=v(Math.sin(this.az)*Math.cos(this.el),Math.sin(this.el),Math.cos(this.az)*Math.cos(this.el))
    const across=v(Math.cos(this.az),0,-Math.sin(this.az))
    const upwards=v().crossVectors(normal,across)
    const extent=bounds.getSize(v())
    const width=extent.dot(across.clone().set(Math.abs(across.x),Math.abs(across.y),Math.abs(across.z)))
    const height=extent.dot(v(Math.abs(upwards.x),Math.abs(upwards.y),Math.abs(upwards.z)))
    const ray=new T.Raycaster()
    ray.firstHitOnly=true
    for(let i=0;i<80;i++){
     const a=i*2.39996323,r=Math.sqrt(i/80)*.56
     const pos=middle.clone().addScaledVector(normal,500).addScaledVector(across,width*r*Math.cos(a)).addScaledVector(upwards,height*r*Math.sin(a))
     ray.set(pos,normal.clone().negate())
     const first=ray.intersectObjects(this.pickable,false)[0]
     if(first?.object.userData.target===id)return first.point
    }
   }
   const anchor=(cortical?lateralAnchor(mirror):exposedSample())??representative()
   const partner=cortical&&half==='Both'?lateralAnchor(-1):undefined
   let slot:[number,number]=outside?fixedSlot(id):[0,-.42]
   if(outside&&used.has(slot.join()))slot=[0,-.35]
   used.add(slot.join())
   this.pins.push({id,anchor,partner,slot})
  }
  if(outside||!this.pins.length)return
  // The positions of the labels are stable even while a pointer crosses
  // a hemisphere boundary. Only the ends of the leader lines move.
  const table:Record<number,[number,number][]>={
   1:[[-.18,-.43]],2:[[-.29,-.42],[.29,.42]],
   3:[[-.29,-.42],[.30,-.42],[0,.42]],
   4:[[-.30,-.42],[.30,-.42],[.30,.42],[-.30,.42]],
   5:[[-.30,-.42],[.30,-.42],[.45,.02],[.23,.42],[-.30,.42]],
   6:[[-.30,-.42],[.30,-.42],[.45,.02],[.30,.42],[-.30,.42],[-.45,.02]]
  }
  const options=table[this.pins.length]
  const right=v(Math.cos(this.az),0,-Math.sin(this.az))
  const up=v(-Math.sin(this.az)*Math.sin(this.el),Math.cos(this.el),-Math.cos(this.az)*Math.sin(this.el))
  const cost=this.pins.map(({anchor})=>{
    const q=anchor.clone().sub(this.center)
    return options.map(([x,y])=>Math.hypot(q.dot(right)/this.span-x,q.dot(up)/this.span+y))
  })
  let best=Infinity,solution:number[]=[]
  function assign(order:number[],sum:number){
   if(sum>=best)return
   if(order.length===options.length){best=sum;solution=order;return}
   for(let j=0;j<options.length;j++)if(!order.includes(j))assign([...order,j],sum+cost[order.length][j])
  }
  assign([],0)
  this.pins.forEach((pin,i)=>pin.slot=options[solution[i]])
 }
 projectPins(dir:T.Vector3,exterior:boolean,lift:number):Point[]{
  const {width:w,height:h,camera:cam,options:o}=this
  const narrow=h<500
  const top=narrow?(exterior?76:82):86
  const bottom=h-(narrow?(exterior?84:94):h>680?140:100)
  const unit=exterior?180*this.scale/this.zoom:Math.min(w,h*.91)
  const mirror=this.viewSide
  return this.pins.map(({id,anchor,partner,slot})=>{
    // Fade between two fixed surface anchors. A single interpolated 3D
    // point could land in empty space or in a neighboring lobe.
    const blend=partner?T.MathUtils.smoothstep(-dir.z,-.26,.26):0
    const leaders:Leader[]=[]
    const project=(point:T.Vector3,opacity:number)=>{
     if(opacity<=.001)return
     const q=point.clone().project(cam)
     const x=(q.x+1)*w/2,y=(1-q.y)*h/2
     const ray=new T.Raycaster()
     ray.firstHitOnly=true
     ray.setFromCamera(new T.Vector2(q.x,q.y),cam)
     const first=ray.intersectObjects(this.pickable,false)[0]
     const hidden=!!first&&first.object.userData.target!==id
     leaders.push({x,y,hidden,opacity})
    }
    project(anchor,1-blend)
    if(partner)project(partner,blend)
    const length=Math.min(w*.38,byId[id].name.length*(narrow?5.8:6.7)+(narrow?29:38))
    const gap=Math.min(w*.204,Math.max(length/2+14,Math.min(w*.196,100)))
    const endX=T.MathUtils.clamp(w/2+slot[0]*unit*(exterior&&o.half==='Both'?mirror:1),gap,w-gap)
    let endY=T.MathUtils.clamp(h/2+slot[1]*unit-lift,top,Math.max(top,bottom))
    if(exterior&&w<520&&narrow){
     // Reserve separate rows for the two lateral labels, including translations.
     if(slot[1]===.32)endY=Math.min(endY,bottom-49)
     if(slot[1]===-.265)endY=Math.max(endY,top+49)
    }
    const nucleus=o.item.id==='thalamus'&&siblings(id)
    const color=nucleus?memberColor(regionViews.thalamus,id):this.partnerIds.includes(id)?contextTint(id,this.partnerIds):o.item.id===id&&!exterior?focusColor:undefined
    let visibility=1
    if(this.partnerIds.includes(id)){
     const {x,y}=leaders[0]
     const edge=Math.min(x,y,w-x,h-y)
     visibility=T.MathUtils.smoothstep(edge,-10,28)
    }
    return {id,leaders,endX,endY,color,visibility}
  })
 }
 hit(e:PointerEvent){
  const r=this.canvas.getBoundingClientRect()
  this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera)
  return (this.ray.intersectObjects(this.pickable,false)[0]??this.ray.intersectObjects(this.partners,false)[0])?.object.userData.target??''
 }
 highlight=(id:string)=>{
  if(id===this.hover)return
  this.hover=id
  this.canvas.style.cursor=id?'pointer':'grab'
  for(const m of [...this.pickable,...this.partners])m.material.uniforms.highlight.value=+(m.userData.target===id)
  this.schedule()
 }
 block=(e:Event)=>e.preventDefault()
 wheel=(e:WheelEvent)=>{e.preventDefault();this.scaleBy(Math.exp(-e.deltaY*(e.deltaMode===1?.036:e.deltaMode===2?.5:.0016)))}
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
   const distance=Math.hypot(q.x-e.clientX,q.y-e.clientY)
   if(l>8&&distance>8)this.scaleBy(distance/l)
   this.pan.x-=dx/this.scale/2;this.pan.y+=dy/this.scale/2
  }else if(e.buttons===2||e.shiftKey){this.pan.x-=dx/this.scale;this.pan.y+=dy/this.scale;this.schedule()}
  else if(this.start.moved)this.rotate(dx*.008,dy*.008)
  p.x=e.clientX;p.y=e.clientY
 }
}
