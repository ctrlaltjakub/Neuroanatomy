import {byId,parents,regionViews} from './atlas.ts'

// Complementary views, kept separate when authors use different boundaries.
// The region tree and article links contribute the reverse routes automatically.
export const alternativeMaps:Record<string,string>={
 'group-lobes':'group-fields group-brodmann group-corticalmap', 'group-gyri':'group-fields group-brodmann group-corticalmap',
 'group-limbic':'memorycircuit amygfields hipfields hcingulate','group-mnitemporal':'memorycircuit hipfields amygfields',
 'group-basal':'striatum lentiform group-subcortex','group-subcortex':'group-basal striatum group-deepmap',
 'group-white':'group-bundles group-association group-radiations','group-thal':'thalamus hypothalamus visualprojection auditoryprojection',
 'group-tracts':'corticospinal group-bundles','group-cerebellar':'cerebellum peduncles',
 'group-arteries':'willis mca group-veins','group-veins':'group-arteries',
 'group-fields':'motor sensory visual auditory language','group-brodmann':'prefrontal group-fields group-motorareas',
 frontal:'motor prefrontal speech language associationcortex',parietal:'sensory parietalassociation sensorimotor',temporal:'auditory language hipfields amygfields',occipital:'visual extrastriate visualprojection hvisual',insula:'posteriorinsula opercula s2c',limbic:'memorycircuit hcingulate hipfields amygfields',
 central:'sensorimotor motor sensory',precentral:'motor primarymotor jprimary sensorimotor',postcentral:'sensory s1c sensorimotor',paracentral:'motor sensory',
 ifg:'speech language prefrontal',mfg:'dorsolateral prefrontal',sfg:'medialmotor prefrontal',fpole:'prefrontal ba10',orbit:'prefrontal horb ba11',opercular:'speech j44',triangular:'speech j45',
 spl:'parietalassociation parsuperior aips',ipl:'parietalassociation parinferior hsmg',smg:'hsmg language parinferior',angular:'language parinferior',ips:'aips parietalassociation',
 stg:'auditory language htemporal',mtg:'htemporal language',itg:'htemporal fusiformmap',heschl:'auditory a1c auditoryprojection',fusiform:'fusiformmap extrastriate',tpole:'htemporal uncinate',para:'hpara entorhinal memorycircuit',sylvian:'opercula auditory language',
 v1:'visual jv1 visualprojection',loc:'extrastriate visual',calcarine:'visual visualprojection',cuneus:'hvisual visual',lingual:'hvisual visual',acc:'hcingulate memorycircuit',pcc:'hcingulate memorycircuit',
 motor:'sensorimotor jprimary corticospinal',primarymotor:'jprimary motor sensorimotor corticospinal',secondarymotor:'premotor medialmotor ba6j',ba6:'secondarymotor premotor medialmotor',
 ba4:'primarymotor jprimary',ba3:'s1c',ba17:'visual jv1',ba22:'language auditoryassociation',ba44:'speech language',ba45:'speech language',
 sensory:'sensorimotor parietalassociation',hmats1:'s1c sensory sensorimotor',visual:'visualprojection extrastriate hvisual',auditory:'a1c auditoryassociation auditoryprojection',a1c:'auditory auditoryprojection',speech:'language ifg',language:'speech auditory slft',
 hippocampus:'hipfields memorycircuit entorhinal',amygdala:'amygfields hata',mammillary:'memorycircuit',fornix:'memorycircuit jfornix fornixbody fornixcrus',
 thalamus:'visualprojection auditoryprojection group-deepmap',hypothalamus:'pituitary group-subcortex',caudate:'striatum dorsalstriatum',putamen:'striatum lentiform',accumbens:'striatum',gpe:'pallidum lentiform',gpi:'pallidum lentiform',
 pallidum:'pallidalsegments gpe gpi lentiform',nigra:'snc snr group-subcortex',stn:'group-basal group-thal',stem:'group-nuclei ocularkernels pontinefields medullaryfields',pons:'pontinefields ocularkernels',medulla:'medullaryfields',midbrain:'ocularkernels nigra',cerebellum:'cbnuclei peduncles group-cerebellar',deepcb:'cbnuclei',dentate:'cbnuclei',oculomotor:'ocularkernels',facial:'pontinefields',vagus:'medullaryfields',trigeminal:'pons midbrain medulla',scp:'peduncles',
 lgn:'visualprojection opticradiation visual',mgn:'auditoryprojection acousticradiation auditory',optic:'visualprojection visual',optictract:'visualprojection opticradiation',retina:'visualprojection visual',cochlea:'auditoryprojection auditory',vestibulocochlear:'auditoryprojection auditory',
 cwm:'internalcapsule corona group-association group-radiations',callosum:'jcallosum forcepsmajor forcepsminor',cst:'corticospinal internalcapsule motor',corticospinal:'internalcapsule cerebralpeduncle brainstemcst cst',crus:'cerebralpeduncle corticospinal',pyramid:'corticospinal cst',mca:'willis group-arteries',willis:'group-arteries mca'
}
export const landmarkMaps:Record<string,string>={reticular:'retspinal',broca:'speech',wernicke:'language',af:'slft',taste:'opercula',piriform:'hpara',fef:'ba8',ofc:'horb',ca1:'hipfields',ca2:'hipfields',ca3:'hipfields',cea:'amygfields'}
export function otherMaps(id:string){
 const e=byId[id]
 const related=alternativeMaps[id]?.split(' ')??[]
 const partitions=e.members?[]:e.links.map(r=>r.id).filter(k=>regionViews[k])
 return Array.from(new Set([...related,...(parents[id]??[]),...partitions])).filter(k=>k!==id&&!regionViews[id]?.members?.includes(k)).slice(0,5)
}
