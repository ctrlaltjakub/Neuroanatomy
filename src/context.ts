import {byId,citIds,parents,regionViews,type Entry} from './atlas.ts'

// Selected circuit partners and spatial landmarks. This is deliberately not
// a tract reconstruction. Never bring meshes from another coordinate system
// into the current view.
const related:Record<string,string>={
 jv1:'opticradiation jv2 jlgn',jv2:'jv1 jv3 jv4 jv5',jlgn:'opticradiation jv1',jmgn:'acousticradiation a1c',jfornix:'hipfields jmamm',jmamm:'jfornix hipfields',
 hcaud:'hput haccumbens hthal',hput:'pallidum hcaud haccumbens',haccumbens:'hcaud hput pallidum',pallidum:'hput hthal hcaud',hhip:'hamyg hthal',hamyg:'hhip haccumbens',hthal:'hstem pallidum hcaud',
 corticospinal:'atr slf',uncinate:'ifof ilf',slf:'slft corticospinal',slft:'slf ilf',
 plic:'alic rlic cerebralpeduncle',rlic:'plic ptr',cerebralpeduncle:'plic brainstemcst',brainstemcst:'cerebralpeduncle ml',fornixbody:'fornixcrus ccbody',
 entorhinal:'hipfields amygfields',dg:'cornu subiculum entorhinal',cornu:'dg subiculum entorhinal',subiculum:'cornu entorhinal jfornix',hata:'amygfields hipfields',
 motor:'hmats1',primarymotor:'pmd pmv smaproper hmats1',secondarymotor:'primarymotor hmats1',pmd:'primarymotor pmv presma',pmv:'primarymotor pmd smaproper',smaproper:'presma primarymotor pmd',presma:'smaproper pmd',premotor:'primarymotor smaproper presma',medialmotor:'primarymotor pmd pmv',hmats1:'primarymotor pmd',
 hyanterior:'hypothalamus stalk third',hychiasm:'chiasm hypothalamus posteriorpit',hyinferior:'hypothalamus stalk',hysuperior:'hypothalamus third',hyposterior:'mammillary hypothalamus',
 septal:'fornix hippocampus callosum',stria:'amygdala caudate hypothalamus',striamed:'thalamus habenula septal',postcomm:'midbrain thalamus',sylvian:'mca stg ifg',
 willis:'mca basilar',mca:'ica aca pca',m1:'lenticulo m2 ica',m2:'m1 m3',m3:'m2 m4',m4:'m3 m2',lenticulo:'m1 m2',aca:'acom ica mca',
 basilar:'vertebral pca sca',pca:'basilar pcom sca',ophthalmic:'ica',ica:'cca aca mca pcom',cavernous:'ica abducens sov',
 thalamus:'gpi putamen precentral postcentral mtt',vpl:'postcentral thalamus',vpm:'postcentral insula thalamus',lgn:'optictract v1 thalamus',
 mgn:'inferiorcol heschl thalamus',anterior:'mtt mammillary acc thalamus',md:'mfg amygdala thalamus',
 va:'gpi precentral thalamus',vl:'dentate gpi precentral thalamus',pulvinar:'spl loc thalamus',lp:'spl thalamus',ld:'pcc thalamus',
 cm:'putamen thalamus',lamina:'cm thalamus',hypothalamus:'stalk pituitary thalamus chiasm',pineal:'third superiorcol thalamus',
 pituitary:'stalk chiasm hypothalamus',anteriorpit:'posteriorpit stalk chiasm',posteriorpit:'anteriorpit stalk chiasm',
 stalk:'hypothalamus pituitary chiasm',hippocampus:'fornix amygdala para',amygdala:'hippocampus hypothalamus tpole',
 mammillary:'fornix mtt anterior',mtt:'anterior mammillary thalamus',fornix:'hippocampus mammillary callosum',
 callosum:'lateral fornix acc',chiasm:'optic optictract pituitary',optictract:'chiasm lgn superiorcol',optic:'chiasm optictract',
 caudate:'gpi putamen nigra lateral',putamen:'gpe gpi nigra precentral',stn:'gpi gpe nigra thalamus',nigra:'putamen caudate stn red',
 gpi:'putamen stn va vl',gpe:'putamen stn gpi',accumbens:'caudate putamen amygdala',claustrum:'putamen insula',
 insular:'limen stg ifg',limen:'insular stg orbitalis',insula:'stg ifg putamen',para:'hippocampus fusiform',ambiens:'para amygdala',
 dentate:'vl red cbwhite',red:'nigra dentate midbrain',deepcb:'dentate cbwhite',cbwhite:'dentate deepcb',
 lateral:'third callosum caudate',third:'lateral thalamus aqueduct hypothalamus',fourth:'aqueduct pons medulla',
 aqueduct:'third fourth midbrain',septum:'lateral fornix callosum',plexus:'lateral third',
 cbant:'cbpost cbwhite',cbpost:'cbant dentate cbwhite',cbx:'nodulus cbpost',nodulus:'cbx vermis',vermis:'cbwhite dentate',
 snc:'putamen caudate snr stn',snr:'stn snc red',vta:'accumbens habenula pbp',pbp:'vta red snc',habenula:'vta hypothalamus',vpall:'accumbens gpe',exa:'hypothalamus accumbens',hornfront:'ventralroot hornback cst',hornback:'dorsalroot hornfront spinothalamic',
}
const contextPalette=['#4589c8','#369e89','#b07cce','#c9973b','#bc7796']
export const focusColor='#f47761'
export const siblings=(id:string)=>regionViews.thalamus.members!.includes(id)
// Alternate landmarks from the same Z-Anatomy coordinate frame.
const systemLandmarks:Record<string,number[]>={
 hippocampus:[131,134],amygdala:[171,173],caudate:[17,18],callosum:[96],fornix:[90,91],
 thalamus:[183,196],hypothalamus:[198],habenula:[193],lateral:[97,178],third:[179],
 midbrain:[264,279],pons:[295,296],medulla:[233,288],red:[265,267],fourth:[293],
 stg:[115,121],ifg:[47,51,59,64,65,76],optic:[389,415],chiasm:[189,191],optictract:[180,190]
}
export function localIds(item:Entry,id:string){
 const key=item.ids[0],partner=byId[id]
 if(!partner)return []
 if(key>=40000)return Math.floor(partner.ids[0]/1000)===Math.floor(key/1000)?partner.ids:[]
 if(key>=30000)return citIds(id)
 if(key>=10000)return partner.ids[0]>=10000&&partner.ids[0]<30000?partner.ids:(systemLandmarks[id]??[]).map(k=>10000+k)
 return partner.ids[0]<10000?partner.ids:[]
}
export function contextFor(item:Entry){
 const companionIds=parents[item.id]?.flatMap(p=>regionViews[p].members!)??[]
 const ids=related[item.id]?.split(' ')??[...item.links.map(l=>l.id),...(item.ids[0]>=40000?companionIds:[])]
 return ids.filter(id=>id!==item.id&&localIds(item,id).some(k=>!item.ids.includes(k)))
  .filter((id,i,all)=>all.indexOf(id)===i).slice(0,5)
}
export function contextTint(id:string,keys:string[]){
 return contextPalette[keys.indexOf(id)]??'#91a5b1'
}
