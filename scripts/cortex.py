"""Generate study overlays on the actual indexed vertices of the SPL gyri.
Run after maps.py and register-cortex.py with the same source volumes.
"""
from brain import OUT,np,ndi,gzip,struct
from scipy import sparse,spatial
from scipy.interpolate import PchipInterpolator
import xml.etree.ElementTree as ET
import nibabel as nib
import json

coords=dict(np.load('cortical-coordinates.npz'))
brain=gzip.decompress((OUT/'brain.gz').read_bytes())
sides=json.loads((OUT.parent.parent/'src/mapSides.json').read_text())
surf={}
at=0
while at<len(brain):
    k,n,t=struct.unpack_from('<III',brain,at)
    if 1000<=k<3000:
        assert len(coords[str(k)])==n
        tri=np.frombuffer(brain,'<u2',t*3,at+12+n*8).reshape(t,3).astype('i')
        a,b,c=tri.T
        i,j=np.r_[a,b,c],np.r_[b,c,a]
        mat=sparse.csr_matrix((np.ones(len(i),'f'),(i,j)),shape=(n,n))
        mat=mat+mat.T
        surf[k]=(coords[str(k)],mat,1/np.maximum(mat.sum(axis=1).A.ravel(),1))
    at+=12+n*8+6*t
# Only use cortical regions. Constrain specific projections at sulci where
# group templates can otherwise cross onto the wrong bank in a single subject.
front=[3,12,14,18,19,20,24,27,28,32,17]
parietal=[8,17,22,25,29,31]
temporal=[1,6,7,9,15,16,30,33,34]
occipital=[5,11,13,21]
motor={1:[24,17],2:[22,17],3:[17,28,24],4:[28],5:[24,3,28,27],6:[24,3,18,27]}
julich={}
for a,b,rois in [(1,6,[8,29,31]),(13,16,[18,20,24,3,27]),(27,40,[8,31,29]),(41,46,[30,34]),(47,50,[17,24]),(51,58,[17,22]),(59,66,[22,31,0]),(67,80,[29,25,17]),(81,84,occipital),(85,88,occipital+[7]),(89,90,[8,9,11,15]),(91,92,[3,17,18,24,27,28]),(116,121,[0,35])]:
    for k in range(a,b+1):julich[k]=rois
# An atlas drawing of Broca's region should follow the inferior frontal
# landmarks even if the group template crosses the precentral sulcus.
for k in (13,14):julich[k]=[18]
for k in (15,16):julich[k]=[18,20]
brod={27:[10,16],33:[2,26],1:[22,17],2:[22,17],3:[22,17],4:[24,17],5:parietal,6:[24,17,28,3,18],7:parietal,8:front,9:front,10:front,11:front,13:[0,35],17:occipital,18:occipital,19:occipital+[7,8],41:[30,34],42:[30,34,31],44:[18],45:[20,18]}
ho={44:[30,34],2:[0,35],3:[28],5:[18,20,27],6:[18,24],7:[24,17],17:[22,17],24:occipital,26:[28,17],45:[30,34],46:[30,34],47:occipital,48:occipital}
out=bytearray()
for fn,bank,sigma,minimum,rounds in [
    ('HMAT.nii',46000,3.8,.044,8),
    ('new-1390.nii.gz',40000,2.4,.044,5),
    ('new-1705.nii.gz',43000,2.1,.048,5),
    ('new-1557.nii.gz',45000,1.7,.035,5)
]:
    vol=nib.load(fn)
    assert np.allclose(vol.affine,[[-1,0,0,90],[0,1,0,-126],[0,0,1,-72],[0,0,0,1]])
    raw=np.asarray(vol.dataobj,dtype=np.int16)
    if bank==45000:
        lut=np.zeros(raw.max()+1,'i')
        for lab in ET.parse('new-1557.xml').iter('label'):
            name=lab.text.strip()
            if '.Brodmann area ' in name:
                lut[int(lab.get('index'))+1]=2*int(name.split()[-1])-int(name.startswith('Right'))
        raw=lut[raw]
    labels=[int(v) for v in np.unique(raw)[1:] if bank!=40000 or int(v) in julich]
    # Score each label using the local density of its original template voxels.
    # This leaves unmeasured regions uncolored. No extrapolation across lobes.
    scores={g:{} for g in surf}
    boxes=ndi.find_objects(raw)
    for k in labels:
        box=boxes[k-1]
        crop=tuple(slice(max(0,b.start-int(4*sigma)),b.stop+int(4*sigma)) for b in box)
        start=np.array([b.start for b in crop])
        end=np.array([b.stop for b in crop])
        # Use a finer kernel for the very small granular insular labels.
        width=1.35 if bank==40000 and k>=116 else sigma
        prob=ndi.gaussian_filter(np.asarray(raw[crop]==k,dtype='f'),sigma=width)
        rois={46000:motor.get((k+1)//2),40000:julich.get(k),45000:brod.get((k+1)//2),43000:ho.get(k)}[bank]
        for g,(points,_,_) in surf.items():
            idx=2*k-int(g>=2000) if bank==43000 else k
            if (sides[str(bank+idx)]=='Left')!=(g<2000):continue
            if rois is not None and g%1000 not in rois:continue
            if np.any(points.max(0)<start) or np.any(points.min(0)>end):continue
            value=ndi.map_coordinates(prob,(points-start).T,order=1)
            if np.max(value)<minimum:continue
            scores[g][idx]=value
    if bank==45000 or bank==40000:
        # Account for the loss of peak signal of narrow fields on smoothing.
        for idx in set(i for fields in scores.values() for i in fields):
            peak=max(fields[idx].max() for fields in scores.values() if idx in fields)
            for fields in scores.values():
                if idx in fields:fields[idx]/=max(.12,peak)**.82
    counts={}
    for g,(points,adj,scale) in surf.items():
        if not scores[g]:continue
        indexes=np.array([0,*scores[g]],'u1')
        V=np.column_stack([np.full(len(points),minimum,'f'),*scores[g].values()])
        for _ in range(rounds):
            V=.36*V+.64*scale[:,None]*adj.dot(V)
        label=indexes[V.argmax(1)]
        if bank==46000 and g%1000==24:
            # Hand-drawn guide on the precentral gyrus in MNI coordinates.
            # Trace the posterior lip from the operculum to the paracentral
            # lobule. The lateral landmark bends at the hand knob. PMd/PMv
            # retain the template split on the anterior side of the guide.
            left=g<2000
            x,y,z=(points-[90,126,72]).T
            x=abs(x)
            border=PchipInterpolator(
                [0,8,18,26,34,41,48,54,60,67,72,78],
                [4,2,1,1,-1,-5,-6,-10,-11,-16,-19,-22] if left
                else [6,4,3,2,1,-2,-4,-8,-10,-15,-19,-20])
            line=border(z.clip(0,78))-.16*np.maximum(0,54-x-0.42*np.maximum(0,z-40))
            field=1+int(left)
            label[(y<=line)&(z>2)&(x>10)]=field
            label[(y>line+3)&(label==field)]=np.where(z[(y>line+3)&(label==field)]>=40,9,11)+int(left)
        if bank in [40000,45000]:
            # On the isthmus and the cingulate, a small field can be
            # completely eclipsed by a larger neighbour during smoothing.
            # Anchor these narrow ribbons to their nearest source voxels.
            for code,gyri in ([(53,[10,16]),(54,[10,16]),(65,[2]),(66,[2])] if bank==45000 else [(118,[0]),(119,[0])]):
                if g%1000 not in gyri or (sides[str(bank+code)]=='Left')!=(g<2000):continue
                dist,_=spatial.cKDTree(np.argwhere(raw==code)).query(points)
                label[dist<=2.1]=code
        # Smooth tiny disconnected islands along the same connected gyrus.
        for value in np.unique(label):
            take=np.flatnonzero(label==value)
            ncc,cc=sparse.csgraph.connected_components(adj[take][:,take])
            if ncc<=1:continue
            sizes=np.bincount(cc)
            islands=take[(sizes[cc]<min(32,max(9,sizes.max()*.043)))&(sizes[cc]<sizes.max())]
            if len(islands):
                if value==0:
                    label[islands]=indexes[1:][V[islands,1:].argmax(1)]
                else:label[islands]=0
        # Smooth indicator functions *on the surface*. The margin determines
        # the subtriangle boundary, not the certainty of an anatomical label.
        indexes=np.unique(np.r_[indexes,label])
        W=(label[:,None]==indexes[None,:]).astype('f')
        for _ in range(3):W=.3*W+.7*scale[:,None]*adj.dot(W)
        mapped=indexes[W.argmax(1)]
        if not np.any(mapped):continue
        top=np.partition(W,-2,axis=1)[:,-2:]
        margin=np.clip(np.round((top[:,1]-top[:,0])*254),10,254).astype('u1')
        out+=struct.pack('<III',bank,g,len(mapped))+np.stack([mapped,margin],axis=1).tobytes()
        for v in set(mapped)-{0}:counts.setdefault(int(v),{})[g]=int((mapped==v).sum())
    for k in sorted(counts):print(bank+k,sum(counts[k].values()),counts[k])
    expected=sorted([int(k)-bank for k in sides if bank<int(k)<bank+1000 and (bank!=40000 or int(k)-bank in julich)])
    print('MISSING',bank,sorted(set(expected)-counts.keys()),flush=True)
    assert set(expected)==counts.keys()
(OUT/'cortex.gz').write_bytes(gzip.compress(out,compresslevel=9,mtime=0))
