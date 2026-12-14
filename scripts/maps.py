"""Reconstruct selected MNI label maps, keeping the component atlases separate.
The inputs and derivation are described in public/models/MAPS.txt.
"""
from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import xml.etree.ElementTree as ET
import nibabel as nib
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from brain import OUT,pack,trimesh

base = 'https://neurovault.org/media/images/'
sources = {
    'new-1390.nii.gz':('263/Juelich-maxprob-thr25-1mm.nii.gz','4a63db73ac68637aa792e9e5d72bb7c37bc68ba65c9710253fa5a31c6da8483b'),
    'new-1401.nii.gz':('264/JHU-ICBM-labels-1mm.nii.gz','3c2bc4a2aab93d388afc8387a2c0af9c20c92beefb6f28030fb4e8c1ffa8989d'),
    'new-1403.nii.gz':('264/JHU-ICBM-tracts-maxprob-thr25-1mm.nii.gz','d2a147a3c709f842b634c280c78c666830df91f330b48c8e75677e3fd7e5b8d5'),
    'new-1557.nii.gz':('291/Talairach-labels-1mm_2.nii.gz','2b779327e60b9336cf0ee9e24ee9285c645583e0a2c447dd5b8fe3e930fc6eef'),
    'new-1557.xml':('291/Talairach-labels-1mm.xml','6f3396f65d177a2b06664b9813f7f903f9e123a9f3f2cc7bf09c6303402a491e'),
    'new-1705.nii.gz':('262/HarvardOxford-cort-maxprob-thr25-1mm.nii.gz','109ab2c5b4958185ee061f75aa38c9afc37de273e0b2e02288f4ab12693b60d8'),
    'new-1700.nii.gz':('262/HarvardOxford-sub-maxprob-thr25-1mm.nii.gz','b5b26dfbe147976021639d2f52d7e0c79a1fe6c46e840c8005251ec7f09fe149'),
    'HMAT.nii':('https://raw.githubusercontent.com/LRNLabUF/HMAT/929e2da601b1476a4b192c7e5b6a472d87a10f3a/HMAT.nii','8d55e71926cf30b13356c068d4578f417615c1e40d29fbde41f2d604f6e5bdf6')
}
for file,(url,digest) in sources.items():
    path=Path(file)
    if not path.exists():
        path.write_bytes(urlopen(url if url.startswith('https') else base+url).read())
    assert sha256(path.read_bytes()).hexdigest()==digest,file

parts=[]
sides={}
def emit(d,affine,start,include=None):
    for i,box in enumerate(ndi.find_objects(d),1):
        if box is None or include and i not in include: continue
        key=i+start
        mask=np.pad(d[box]==i,2)
        blur=1.28 if start==46000 else .46 if start==45000 else .63
        volume=ndi.gaussian_filter(mask.astype('f'),blur)
        verts,faces,_,_=marching_cubes(volume,level=.49 if start==46000 else .40,gradient_direction='ascent',allow_degenerate=False)
        xyz=nib.affines.apply_affine(affine,verts+np.array([b.start-2 for b in box]))
        world=xyz[:,[1,2,0]]*[-1,1,-1]
        m=trimesh.Trimesh(world,faces,process=False)
        if m.volume<0:m.invert()
        m=trimesh.smoothing.filter_taubin(m,lamb=.52,nu=.48,iterations=14 if start==46000 else 6)
        factor=.80 if start==43000 else .67 if len(faces)>5000 else .44
        m=m.simplify_quadric_decimation(percent=factor)
        m.remove_unreferenced_vertices()
        assert len(m.faces)>0 and np.abs(m.vertices).max()<256
        if m.volume<0:m.invert()
        side='Both'
        if start==43000 or start==45000:side='Left' if i%2==0 else 'Right'
        elif start==44000 and i!=8:side='Left' if i<=11 else 'Right'
        elif start==46000:side='Left' if i%2==0 else 'Right'
        elif start==40000 and i not in [95,100,105]:
            side='Left' if (i%2==1)==(i<=92 or 96<=i<=99 or 106<=i<=115) else 'Right'
            # Validate the asymmetric label order after the last cortical pair.
            if i>=93: side='Left' if xyz[:,0].mean()<0 else 'Right'
        elif start==41000 and i>6:side='Left' if i%2==0 else 'Right'
        elif start==42000 and i not in [9,10]:side='Left' if i%2 else 'Right'
        if side!='Both':assert (xyz[:,0].mean()<0)==(side=='Left'),(key,side,xyz.mean(axis=0))
        sides[key]=side
        parts.append((key,m.vertices,m.faces,np.full(len(m.vertices),.93)))
        print(key,side,len(m.faces),np.round(xyz.mean(axis=0),1),flush=True)

for file,start in [('HMAT.nii',46000),('new-1390.nii.gz',40000),('new-1401.nii.gz',41000),('new-1403.nii.gz',42000),('new-1705.nii.gz',43000),('new-1700.nii.gz',44000),('new-1557.nii.gz',45000)]:
    nii=nib.load(file)
    assert np.allclose(nii.affine,[[-1,0,0,90],[0,1,0,-126],[0,0,1,-72],[0,0,0,1]])
    d=np.asarray(nii.dataobj,dtype=np.int16)
    if start==43000:
        # Harvard-Oxford uses a bilateral label value. Split at the midline.
        d=np.where(d>0,d*2-(np.arange(d.shape[0])[:,None,None]<=90),0)
    if start==45000:
        # The NeuroVault XML uses zero-based label indices. Anatomical terms
        # can repeat in multiple gyri. Merge by area number and hemisphere.
        lookup=np.zeros(d.max()+1,dtype=np.int16)
        for label in ET.parse('new-1557.xml').iter('label'):
            text=label.text.strip()
            if '.Brodmann area ' in text:
                lookup[int(label.get('index'))+1]=2*int(text.split()[-1])-int(text.startswith('Right'))
        d=lookup[d]
    emit(d,nii.affine,start,{4,5,6,7,8,9,10,11,15,16,17,18,19,20,21} if start==44000 else None)
pack(parts,'maps.gz')
(OUT.parent.parent/'src/mapSides.json').write_text(json.dumps(sides,indent=1)+'\n')
print(len(parts),'meshes')
