"""Bake local hemisphere visibility. The four source banks are read-only."""
from pathlib import Path
import numpy as np
from scipy import sparse
import gzip,struct
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
root=Path(__file__).resolve().parents[1]/'public/models'

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)

def visibility(points,tri):
    a,b,c=tri.T
    normal=unit(np.cross(points[b]-points[a],points[c]-points[a]))
    n=np.zeros_like(points)
    for ids in tri.T:
        np.add.at(n,ids,normal)
    n=unit(n)
    # A local orthonormal frame for cosine-weighted rays.
    tangent=unit(np.cross(n,np.where((abs(n[:,1])<.9)[:,None],np.array([0,1,0]),[1,0,0])))
    bitangent=np.cross(n,tangent)
    scene=rtcore_scene.EmbreeScene()
    obj=TriangleMesh(scene,np.ascontiguousarray(points,'f'),np.ascontiguousarray(tri,'i'))
    samples=64
    r=np.sqrt((np.arange(samples)+.5)/samples)
    phi=np.arange(samples)*2.39996323
    dx,dy,dz=np.asarray([r*np.cos(phi),r*np.sin(phi),np.sqrt(1-r*r)],dtype='f')
    limit=np.clip(np.linalg.norm(np.ptp(points,axis=0))*.28,1.,19.)
    occ=np.zeros(len(points),'f')
    for s in range(0,len(points),4096):
        sl=slice(s,s+4096)
        o=np.repeat(points[sl]+n[sl]*.025,samples,axis=0)
        d=n[sl,None,:]*dz[:,None]+tangent[sl,None,:]*dx[:,None]+bitangent[sl,None,:]*dy[:,None]
        length=scene.run(o,d.astype('f').reshape(-1,3),query='DISTANCE')
        occ[sl]=np.exp(-np.minimum(length,100)/limit).reshape(-1,samples).mean(axis=1)
    # Denoise by averaging within the connected surface, never across a sulcus.
    i,j=np.r_[a,b,c],np.r_[b,c,a]
    mat=sparse.csr_matrix((np.ones(len(i),'f'),(i,j)),shape=(len(n),len(n)))
    mat+=mat.T
    weight=np.maximum(mat.sum(axis=1).A.ravel(),1)
    for _ in range(2):
        occ=.58*occ+.42*mat.dot(occ)/weight
    return np.clip(np.round(255*occ),0,255).astype('u1')

for name in ['subcortex','brain','maps','systems']:
    data=gzip.decompress((root/(name+'.gz')).read_bytes())
    at=0
    out=bytearray()
    count=0
    while at<len(data):
        key,n,t=struct.unpack_from('<III',data,at)
        p=np.frombuffer(data,'<i2',n*4,at+12).reshape(n,4)[:,:3].astype('f')/128
        tri=np.frombuffer(data,'<u2',t*3,at+12+n*8).reshape(t,3).astype('i')
        occ=visibility(p,tri)
        out+=struct.pack('<II',key,n)+occ.tobytes()
        at+=12+n*8+t*6
        count+=1
        if count%100==0:print(name,count,flush=True)
    (root/(name+'-relief.gz')).write_bytes(gzip.compress(out,compresslevel=9,mtime=0))
    print(name,len(out),flush=True)
