// Each row partitions the original MRI or Z-Anatomy parent surface. A
// Brodmann landmark is a study aid, not a second anatomical segmentation.
import {mapRegions,mapPins} from './maps.ts'
export const regionRows:Record<string,string>={
 ...mapRegions,
 frontal:'precentral sfg mfg ifg orbit rectus fpole',
 parietal:'postcentral spl smg angular precuneus',
 temporal:'stg heschl mtg itg fusiform tpole para ambiens',
 occipital:'v1 cuneus lingual loc',
 insula:'insular limen',
 limbic:'acc pcc para',
 ifg:'opercular triangular orbitalis',
 mfg:'pmfg amfg',
 ipl:'smg angular',
 thalamus:'va vl vpl vpm lgn mgn anterior md cm ld lp pulvinar lamina',
 hypothalamus:'hyanterior hychiasm hysuperior hyinferior hyposterior mammillary',
 stem:'midbrain pons medulla',pituitary:'anteriorpit posteriorpit',cochlearnuc:'vcoch dcoch',
 cerebellum:'cbant cbpost nodulus cbx dentate deepcb cbwhite',
 cbant:'cbi cbiii cbiv cbv',cbpost:'cbvi crus1 crus2 cbviib cbviiia cbviiib cbix',
 mca:'m1 lenticulo m2 m3 m4',
 m4:'mcaof mcapf mcapre mcacen mcapost mcapar mcapp mcaang mcaat mcat mcapt mcato'
}
export const regionPins:Record<string,string>={
 ...mapPins,
 m4:'mcapf mcacen mcapp mcaang mcaat mcapt',frontal:'precentral sfg mfg ifg fpole',temporal:'stg heschl mtg itg tpole',
 thalamus:'va vl vpl lgn anterior pulvinar',cerebellum:'cbant cbpost nodulus cbx',cbpost:'cbvi crus1 crus2 cbviiia cbix'
}
export const areas:Record<string,string>={
 precentral:'M1 · BA 4',sfg:'SMA · BA 6',mfg:'DLPFC · BA 9, 46',ifg:'BA 44, 45, 47',opercular:'BA 44',
 triangular:'BA 45',orbitalis:'BA 47',fpole:'BA 10',pmfg:'FEF',amfg:'DLPFC',
 postcentral:'S1 · BA 3, 1, 2',spl:'BA 5, 7',smg:'BA 40',angular:'BA 39',precuneus:'BA 7',
 stg:'BA 22',heschl:'A1 · BA 41',mtg:'BA 21',itg:'BA 20',fusiform:'BA 37',tpole:'BA 38',
 v1:'V1 · BA 17',loc:'BA 18, 19',acc:'BA 24, 32',pcc:'BA 23, 31'
}
export const aliases:Record<string,string>={
 frontal:'prefrontal motor executive cortex Lobus frontalis',precentral:'primary motor strip kora ruchowa motorischer Kortex',
 sfg:'supplementary motor area SMA premotor dorsomedial dodatkowe pole ruchowe supplementär motorisch',
 mfg:'dorsolateral prefrontal cortex BA 46 working memory kora przedczołowa präfrontal',
 ifg:'Broca speech language ośrodek Broki Broca-Areal',stg:'Wernicke language ośrodek Wernickego Wernicke-Areal',
 heschl:'primary auditory cortex kora słuchowa Hörrinde',postcentral:'S1 BA 1 BA 2 somatosensory kora czuciowa somatosensorisch',
 insular:'anterior posterior insula zakręty krótkie długie wyspy inselgyri',orbit:'orbitofrontal cortex OFC',
 loc:'V2 V3 extrastriate visual cortex BA 19',fusiform:'fusiform face area FFA',
 para:'entorhinal cortex kora śródwęchowa entorhinaler Kortex',
 deepcb:'fastigial globose emboliform interposed nucleus jądro wierzchu kulkowate czopowate nucleus fastigii globosus emboliformis',
 mca:'middle cerebral artery MCA arteria cerebri media M1 M2 M3 M4',
 willis:'circle of willis arterial circle koło willisa willis ring Willis-Kreis',
 lenticulo:'lenticulostriate lenticulo striate lateral striate perforators',
 mcacen:'central sulcus artery',mcaang:'angular branch',
 hychiasm:'SCN SON jądro nadskrzyżowaniowe jądro nadwzrokowe Nucleus suprachiasmaticus Nucleus supraopticus',
 hyanterior:'PVN pole przedwzrokowe jądro przykomorowe nucleus paraventricularis präoptisches Gebiet',
 hysuperior:'DMH jądro grzbietowo-przyśrodkowe nucleus dorsomedialis lateral hypothalamus',
 hyinferior:'ARC VMH arcuate nucleus ventromedial nucleus jądro łukowate jądro brzuszno-przyśrodkowe nucleus arcuatus nucleus ventromedialis',
 hyposterior:'TMN tuberomammillary nucleus jądro guzowo-suteczkowate nucleus tuberomammillaris',
 mammillary:'mammillary nuclei jądra suteczkowate nuclei mamillares',
 vestnuc:'medial vestibular nucleus inferior vestibular nucleus superior vestibular nucleus lateral vestibular nucleus Deiters',
 snc:'pars compacta SNpc', snr:'pars reticulata', habenula:'habenular nucleus nucleus habenulae uzdeczka epithalamus',
 'group-thal':'epithalamus subthalamus nadwzgórze niskowzgórze', 'group-basal':'basal ganglia jądra podstawy',
 'group-arteries':'blood vessels arteries vascular blood supply naczynia krwionośne tętnice Hirngefäße Blutgefäße',
 'group-veins':'blood vessels venous drainage veins sinuses żyły zatoki naczynia Venen Blutgefäße',
 'group-nuclei':'nuclei nuclea nuclei cranial nerves jądra hirnnervenkerne',
 'group-gyri':'cortex areas Brodmann gyri zakręty kora Großhirnrinde',
 'group-csf':'ventricles cerebrospinal fluid CSF płyn mózgowo rdzeniowy Liquor'
}
