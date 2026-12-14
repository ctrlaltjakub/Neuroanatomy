"""Estimate a template coordinate for each vertex of the original SPL cortex.
See README for data sources. Only study overlays use this transform.
"""
import os
os.environ['ITK_GLOBAL_DEFAULT_NUMBER_OF_THREADS']='3'
from brain import read,OUT,ndi,np,struct,gzip,Path
import ants
import nibabel as nib
from urllib.request import urlopen
from hashlib import sha256
template='tpl-MNI152NLin6Asym_res-01_desc-brain_T1w.nii.gz'
if not Path(template).exists():
    Path(template).write_bytes(urlopen('https://templateflow.s3.amazonaws.com/tpl-MNI152NLin6Asym/'+template).read())
assert sha256(Path(template).read_bytes()).hexdigest()=='72f8edc99d7e696da7717db20b73897d8da5909d7f30b1c9a7e2a79e9f64ff2f'
ref=nib.load(template)
assert np.allclose(ref.affine,[[1,0,0,-91],[0,1,0,-126],[0,0,1,-72],[0,0,0,1]])
# Put both images in left/anterior/superior order. Use equivalent voxel
# origins for ITK; registration estimates the translation as well as rotation.
mni=ref.get_fdata(dtype='f')[::-1,:,:].copy()
assert np.allclose(nib.load('HMAT.nii').affine,[[-1,0,0,90],[0,1,0,-126],[0,0,1,-72],[0,0,0,1]])
label=read('labels/hncma-atlas.nrrd')
mr=read('imaging/A1_grayT1-1mm_resample.nrrd')
mask=ndi.binary_fill_holes((label>1)&(label<4000))
masked=np.where(ndi.binary_dilation(mask,iterations=1),np.clip(mr,0,680),0)
native=masked[46:210,46:230,20:244].transpose(0,2,1)[:,::-1,::-1].astype('f')
fixed=ants.from_numpy(native)
moving=ants.from_numpy(mni)
def reduce(img):
    return ants.resample_image(img,(1.6,1.6,1.6),False,0)
print('Registering',native.shape,mni.shape,flush=True)
reg=ants.registration(reduce(fixed),reduce(moving),type_of_transform='SyN',
    reg_iterations=(65,45,22,6),aff_iterations=(1900,1000,550,100),
    random_seed=4281,outprefix='spl-mni-',verbose=False)
def warp(img):
    return ants.apply_transforms(fixed,moving=img,transformlist=reg['fwdtransforms']).numpy()
ref_in_native=warp(moving)
a=native>60
b=ref_in_native>0.08*mni.max()
print('Brain mask Dice',2*(a&b).sum()/(a.sum()+b.sum()),flush=True)
assert 2*(a&b).sum()/(a.sum()+b.sum())>.90
# Sample a coordinate volume instead of relying on transform inversion order.
brain=gzip.decompress((OUT/'brain.gz').read_bytes())
start=0
keys={}
while start<len(brain):
    key,n,t=struct.unpack_from('<III',brain,start)
    if 1000<=key<3000:
        xyz=np.frombuffer(brain,'<i2',n*4,start+12).reshape(n,4)[:,:3].astype('f')/128
        keys[key]=xyz[:,[2,0,1]]*[1,-1,1]+[82,107,93]
    start+=12+8*n+6*t
out={k:np.empty_like(v,'f') for k,v in keys.items()}
for i in range(3):
    vol=warp(ants.from_numpy(np.broadcast_to(np.arange(mni.shape[i],dtype='f').reshape([mni.shape[i] if j==i else 1 for j in range(3)]),mni.shape).copy()))
    for k,points in keys.items():
        out[k][:,i]=ndi.map_coordinates(vol,points.T,order=1)
for k,v in out.items():
    print(k,v.shape[0],np.round(v.mean(0),1),np.round(v.min(0)),np.round(v.max(0)))
    assert np.all(v.min(0)>0) and (v[:,0].mean()>90)==(k<2000)
np.savez_compressed('cortical-coordinates.npz',**{str(k):a for k,a in out.items()})
