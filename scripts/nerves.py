"""Repack selected Z-Anatomy FBX meshes separately under CC BY-SA 4.0."""
from brain import pack, OUT, np, trimesh
from pathlib import Path
import csv
result=[]
for fn,selection,base in [('NervousSystem100',[*range(3,10),*range(17,310),*range(310,632),673,675,676,685,695,696,701,710],10000),('CardioVascular41',[5,6,87,88,111,112,*range(116,140),149,*range(150,158),*range(159,178),340,341,342,352,*range(353,371),386,387,398,399,400,554,567,*range(614,632),634,635,636,638],20000)]:
 for row in csv.reader(open(fn+'.tsv'),delimiter='\t'):
    i=int(row[0])
    if i not in selection or int(row[3])<=12: continue
    xyz=np.fromfile(fn+'.fbx.meshes/'+str(i)+'.bin',dtype='<f4').reshape(-1,3)
    v=(xyz[:,[2,1,0]]-[0,155,0])*[-1.5,1.5,1.5]
    assert np.abs(v).max()<256
    m=trimesh.Trimesh(v,np.arange(len(v)).reshape(-1,3),process=True)
    if len(m.faces)>400:
        m=m.simplify_quadric_decimation(percent=.66 if len(m.faces)>4500 else .44)
    if m.volume<0:m.invert()
    result.append((i+base,m.vertices,m.faces,np.ones(len(m.vertices))*.93))
pack(result,'systems.gz')
print('systems',len(result),sum(len(p[2]) for p in result))
