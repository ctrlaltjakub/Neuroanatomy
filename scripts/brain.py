"""Generate indexed, ambient-occluded surfaces and co-registered MR slices.
Run with cwd containing the SPL source checkout as 'atlas'. See README.
"""
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
import trimesh, gzip, struct, json, glob
OUT=Path(__file__).resolve().parents[1]/'public/models'
SRC=Path('atlas/slicer')
def read(path):
    raw=(SRC/'volumes'/path).read_bytes().split(b'\n\n',1)[1]
    return np.frombuffer(gzip.decompress(raw),'<i2').reshape((256,256,256))
def pack(parts,filename):
    data=bytearray()
    for i,verts,faces,ao in parts:
        assert len(verts)<65536
        data+=struct.pack('<III',i,len(verts),len(faces))
        data+=np.column_stack([np.rint(verts*128),ao*1000]).astype('<i2').tobytes()
        data+=faces.astype('<u2').tobytes()
    (OUT/filename).write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
def generate():
    data=read('labels/hncma-atlas.nrrd')
    atlas=np.where((data>1)&(data<4000),data,0).copy()
    tissue=atlas!=0
    # Mask all extracranial features and normalize the intensity window.
    mr=read('imaging/A1_grayT1-1mm_resample.nrrd')
    print('MRI range',np.percentile(mr[tissue],[1,25,75,99.9]),flush=True)
    mr=np.where(ndi.binary_dilation(ndi.binary_fill_holes(tissue),iterations=2),mr,0)
    mr=np.clip(225*mr.astype(float)/np.percentile(mr[tissue],99),0,255).astype('u1')
    box=np.s_[54:202,42:232,37:237]
    (OUT/'slices.gz').write_bytes(gzip.compress(mr[box].tobytes()+atlas[box].astype('<u2').tobytes(),mtime=0))
    keypoints={}
    isouter=lambda i:1000<=i<=2035 or 300<=i<=367 or i in [35,40,61]
    outer=np.logical_or.reduce([(atlas>=1000)&(atlas<=2035),(atlas>=300)&(atlas<=367),np.isin(atlas,[35,40,61,2,41,7,46])])
    blurs=[ndi.gaussian_filter(outer.astype('f'),sigma=s) for s in (2,5,12)]
    bounds=ndi.find_objects(atlas)
    parts=[]
    for i in np.unique(atlas)[1:]:
        sl=tuple(slice(k.start-3,k.stop+3) for k in bounds[i-1])
        offset=np.array([k.start for k in sl])
        mask=atlas[sl]==i
        solid=mask.sum()>1300
        # Smooth small voxel steps without erasing fine nuclei.
        volume=ndi.gaussian_filter(mask.astype('f'),.64 if solid else .39)
        verts,faces,_,_=marching_cubes(volume,level=.46,allow_degenerate=False,gradient_direction='ascent')
        mesh=trimesh.Trimesh(verts+offset,faces,process=False)
        if mesh.volume<0: mesh.invert()
        mesh=trimesh.smoothing.filter_taubin(mesh,lamb=.61,nu=.51,iterations=14 if solid else 5)
        reduction=.69 if solid else .29
        if i in (2,41,7,46):reduction=.85
        mesh=mesh.simplify_quadric_decimation(percent=reduction)
        mesh.remove_unreferenced_vertices()
        before=mesh.vertices.copy()
        if mesh.volume<0: mesh.invert()
        mesh=trimesh.smoothing.filter_taubin(mesh,lamb=.59,nu=.49,iterations=6 if solid else 2)
        delta=np.linalg.norm(mesh.vertices-before,axis=1)
        mesh.vertices[delta>1.8]=before[delta>1.8]
        valid=(mesh.edges_unique_length<8.5)[mesh.edges_unique_inverse].reshape(-1,3).all(axis=1)
        mesh.update_faces(valid)
        mesh.remove_unreferenced_vertices()
        v=np.asarray(mesh.vertices)
        n=mesh.vertex_normals
        ao=np.full(len(v),.95)
        if isouter(i):
            occ=sum(ndi.map_coordinates(b,(v+n*h).T,order=1)*w for b,h,w in zip(blurs,[2,4,8],[.44,.36,.2]))
            ao=np.clip(1.13-1.08*occ,.21,1)
        # MRI voxel axes L, I, P -> viewer P, S, L (right handed).
        coords=(v[:,[2,1,0]]-[136,136,128])*[1,-1,1]
        parts.append((i,coords,mesh.faces,ao))
        vox=np.argwhere(mask)
        keypoints[int(i)]=(vox[np.argmin(np.sum((vox-vox.mean(0))**2,axis=1))]+offset).tolist()
    import vtk
    from vtk.util.numpy_support import vtk_to_numpy
    for i in range(5001,5023):
        reader=vtk.vtkPolyDataReader()
        reader.SetFileName(glob.glob(str(SRC/'models'/f'Model_{i}*.vtk'))[0])
        reader.Update()
        poly=reader.GetOutput()
        v=vtk_to_numpy(poly.GetPoints().GetData())
        f=vtk_to_numpy(poly.GetPolys().GetData()).reshape(-1,4)[:,1:]
        coords=v[:,[1,2,0]]*[-1,1,-1]+[-8,8,0]
        parts.append((i,coords,f,np.ones(len(v))))
    pack(parts,'brain.gz')
    (OUT.parent.parent/'src/landmarks.json').write_text(json.dumps(keypoints,separators=(',',':')))
    print('surfaces',len(parts),'triangles',sum(len(p[2]) for p in parts))
if __name__=='__main__':generate()
