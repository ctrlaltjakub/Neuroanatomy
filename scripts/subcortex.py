"""Generate 0.5 isosurfaces from NeuroVault collection 3145, MNI152 1 mm.
Unzip the sixteen numbered CIT168 volumes into citmaps/ before running.
"""
import numpy as np
import nibabel as nib
from skimage.measure import marching_cubes
from brain import pack
from pathlib import Path

parts=[]
for i in range(1,17):
    nii=nib.load(next(Path('citmaps').glob(f'*(volume {i}).nii.gz')))
    prob=nii.get_fdata(dtype=np.float32)
    assert np.isfinite(prob).all() and prob.max()>.5
    # Positive x in MNI is anatomical right. The viewer faces the subject
    # from the left with posterior to screen right and superior up.
    for side in range(2):
        data=prob.copy()
        x=nib.affines.apply_affine(nii.affine,np.indices((prob.shape[0],1,1))[0].reshape(-1,1)*[1,0,0])[:,0]
        if side: data[x<=0]=0
        else: data[x>0]=0
        if data.max()<=.5:continue
        pos=np.argwhere(data>.5)
        lo=pos.min(0)-2
        crop=tuple(slice(a,b+3) for a,b in zip(lo,pos.max(0)))
        v,f,_,_=marching_cubes(data[crop],level=.5,gradient_direction='ascent')
        xyz=nib.affines.apply_affine(nii.affine,v+lo)
        world=xyz[:,[1,2,0]]*[-1,1,-1]
        print(i,side,len(f),np.round(world.mean(0),1),flush=True)
        parts.append((30000+2*i+side,world,f,np.full(len(v),.94)))
assert len(parts)==32
pack(parts,'subcortex.gz')
