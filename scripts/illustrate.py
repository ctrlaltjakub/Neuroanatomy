"""Loft original study models from manually specified control sections.
The public atlas meshes serve as a guide to location, scale and laterality.
The unmodified reference banks remain selectable in Source mode.
"""
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial import cKDTree
from brain import OUT,pack,trimesh,gzip,struct

def sources():
    for bank in ['brain','maps','subcortex']:
        b=gzip.decompress((OUT/(bank+'.gz')).read_bytes())
        at=0
        while at<len(b):
            key,n,t=struct.unpack_from('<III',b,at)
            pts=np.frombuffer(b,'<i2',n*4,at+12).reshape(n,4)[:,:3].astype(float)/128
            yield key,pts
            at+=12+8*n+6*t
reference=dict(sources())
parts=[]
# Each section gives posterior position, height and lateral offset of its
# centre, two radii and lateral tilt of the superior pole. In millimetres.
# Index the sections by hand to control the turn at the head and tail.
def loft(keys,style,rings):
    rings=np.array(rings,dtype=float)
    u=np.arange(len(rings))
    nu,nv=7*(len(u)-1),40
    t=np.linspace(0,len(u)-1,nu+1)[:,None]
    angle=2*np.pi*np.arange(nv)/nv
    P,S,L,H,W,B=CubicSpline(u,rings,axis=0)(t).transpose(2,0,1)
    P=PchipInterpolator(u,rings[:,0])(t)
    a=np.sin(angle)
    b=np.cos(angle)
    q=t/(len(u)-1)
    fall=np.sin(np.pi*q)
    tone=0.
    # Shape the lobulated head and dentate margin of the hippocampus.
    # Digital impressions taper into two longitudinal rolls along the body.
    if style in ['hip','ca']:
        head=np.exp(-((q-.19)/.17)**2)
        clefts=sum(np.exp(-((b-f-.24*q)/.095)**2) for f in [-.53,-.075,.38])
        line=np.exp(-((a-.34+.09*np.sin(8*q))/.15)**2)*np.maximum(0,-b)
        dent=clefts*head*np.maximum(a,0)
        S=S+H*(.07*head-.31*dent+.125*b*np.sin(6*q))
        L=L+W*(.18*line-.08*a*a)
        H=H*(1-.09*line)
        tone=.2*dent+.21*line
    elif style=='dentate':
        tooth=(.5+.5*np.cos(q*29*np.pi))**2*fall*np.maximum(0,-b)
        W=W*(1-.10*tooth)
        tone=.16*tooth
    elif style=='subiculum':
        S=S+H*(.3*b*b-.13)
        H=H*(.90-.23*b)
    elif style=='caudate':
        # The medial face of the head bulges into the lateral ventricle.
        W=W*(1-.12*a+.09*a*a)
        S=S+H*(.10*b-.08*b*b)
        L=L+W*.15*a*a
    elif style=='putamen':
        # Convex outer wall, flatter inner wall facing the external pallidum.
        W=W*(1+.19*b-.14*a)
        S=S+H*(.16*b-.12*a*b*b)
        L=L+W*.12*a*a
    elif style=='pallidum':
        W=W*(.91+.26*a)
        S=S+H*(.14*b-.20*(1-b*b))
        L=L-W*.16*a*a
    elif style=='amygdala':
        H=H*(.95+.19*b-.12*b*b)
        S=S+H*(.15*b-.17*b*b)
        W=W*(1+.09*a)
    elif style=='capsule':
        # Follow the bend of the genu in the axial plane, with a fan above
        # and a compact lower stem. Fine fluting is illustrative.
        P=P+H*(q-.65)*a*.31
        groove=(.5+.5*np.cos(23*np.pi*q+.35*a))**4*fall*b*b
        W=W*(1-.06*groove)
        L=L+W*.34*a*a
        tone=.114*groove
    xyz=np.stack(np.broadcast_arrays(P,S+H*a,L+W*b+B*a),axis=2)
    ao=np.broadcast_to(.975-tone,(nu+1,nv)).copy()
    # Weld the poles to make a closed two-manifold.
    ids=np.arange((nu-1)*nv).reshape(nu-1,nv)+1
    ids=np.vstack([np.zeros(nv,'i'),ids,np.full(nv,ids.max()+1,'i')])
    vertices=np.vstack([xyz[0,0],xyz[1:-1].reshape(-1,3),xyz[-1,0]])
    occlusion=np.r_[.97,ao[1:-1].ravel(),.97]
    x,y=ids[:-1],ids[1:]
    z,w=np.roll(x,-1,1),np.roll(y,-1,1)
    faces=np.vstack([np.stack([x,y,w],axis=-1)[:-1].reshape(-1,3),np.stack([x,w,z],axis=-1)[1:].reshape(-1,3)])
    # At the two poles only one of the quad's triangles is non-degenerate.
    for key in keys:
        src=reference[key]
        side=np.sign(src[:,2].mean())
        v=vertices*[1,1,side]
        # Fit each side to the limits of the corresponding reference region.
        v=(v-v.min(0))/np.ptp(v,axis=0)*np.ptp(src,axis=0)+src.min(0)
        # Adjust the guide centreline, never individual vertices. This
        # preserves drawn contours while respecting hemispheric asymmetry.
        span=np.ptp(src[:,0])
        for pos in np.linspace(src[:,0].min(),src[:,0].max(),9):
            def center(cloud):
                w=np.exp(-((cloud[:,0]-pos)/(.115*span))**2)
                return np.average(cloud[:,1:],weights=w,axis=0)
            delta=np.clip(center(src)-center(v),-3.5,3.5)
            v[:,1:]+=(.54*np.exp(-((v[:,0]-pos)/(.095*span))**2))[:,None]*delta
        f=faces.copy()
        mesh=trimesh.Trimesh(v,f,process=False)
        if mesh.volume<0:f=f[:,::-1]
        assert mesh.is_watertight and mesh.is_winding_consistent and mesh.euler_number==2
        dist,_=cKDTree(src).query(v)
        print(style,key,'surface offsets (median, p95)',np.percentile(dist,[50,95]).round(1))
        parts.append((key,v,f,occlusion))

loft([17,53],'hip',[
 (-16,-17,18,0,0,0),(-15,-16.7,19,3.8,6,-1),(-12,-15.4,21,6.6,10.6,-2.8),
 (-8,-13.7,22.4,7.3,11.4,-2),(-2,-13,23.5,6.3,9,-.6),(5,-12,24,4.6,8,.7),
 (13,-9.6,21.8,3.9,8.2,.2),(19,-6.2,18.3,4.2,8.4,-1.7),(24,-4.1,15.2,3.7,6.8,-3),
 (28,-3.6,13,2.1,4,-1.4),(29,-4.2,11,0,0,0)])
loft([44009,44019],'hip',[
 (4,-23,18,0,0,0),(7,-23.5,20,5,8,-3),(10,-22,21.6,6.8,10.7,-3.8),
 (14,-20,22.9,7.6,11.3,-2),(20,-17,25.8,7.1,9.8,.1),(25,-14,27.7,5.6,8.4,.3),
 (31,-9.6,26,5.2,9,-2.5),(35,-6.2,24,5.4,9,-4),(39,-1.5,20.5,6.3,10,-4),
 (42,1.8,17,3.1,5.5,-2.5),(43,3,15,0,0,0)])
loft([18,54,44010,44020],'amygdala',[
 (-21,-14,22,0,0,0),(-20,-14,21,4.6,6,-1),(-18,-13.4,21.2,7.8,9.5,-1),
 (-15,-11.8,21.6,8.8,10.1,-.8),(-12,-9,21.8,6.9,9.4,-.8),(-9,-7,22,4,6.6,1),(-6,-6.8,22,0,0,0)])
loft([11,50],'caudate',[
 (-44,16,16,0,0,0),(-42,16,15,6.7,3.9,.6),(-37,16.3,14,9.6,5.5,1.8),
 (-29,17.1,12,11.3,6.6,3),(-21,17.6,10.7,12.4,5.7,4.3),(-16,19,11,11,4.8,3.8),
 (-11,22.5,11.9,7.5,4,3.1),(-4,25.2,13.3,4.9,3.1,1.2),(3,23.9,14.4,4.6,2.9,.9),
 (11,20.4,15.5,4.5,2.6,.8),(17,14.8,16.5,3.7,1.7,.3),(19,12,17,0,0,0)])
loft([44005,44016],'caudate',[
 (-25,5,14,0,0,0),(-23,4,14,6,3.6,.7),(-19,3,13,10,5.9,2.3),(-14,6,12,12,6.7,3.4),
 (-8,9,11.5,13,5.6,4.1),(-2,14,12,10,4,3.6),(5,19.5,13.5,6,3,2.6),(11,22,15,4,2.5,1.4),
 (17,23,16.5,2.5,1.7,.6),(22,21,17.2,0,0,0)])
loft([44006,44017,30002,30003],'putamen',[
 (-20,-3,19,0,0,0),(-18,-3,19.3,6,3.7,1),(-14,-2,20.3,9.4,5.5,2.6),(-9,-1,21.4,11.9,7.3,3.6),
 (-4,.7,22.6,12.7,7.8,2.2),(2,2.3,25.8,11.7,6.4,.1),(7,2.7,27.5,11.6,5.4,-2),
 (12,1.2,28,12.7,4.5,-1.4),(17,1.4,29.3,9.8,3.6,-1.7),(21,1,29,6,2.2,-.4),(23,1,28,0,0,0)])
loft([12,51],'putamen',[
 (-38,9,21,0,0,0),(-37,9,21,5,2.8,.4),(-33,8,21.4,9,5.4,1),
 (-26,8.6,22.4,11.2,6.3,1.5),(-19,9.5,24.1,11.4,6.1,-1.1),(-14,10.2,25.1,11.1,5.8,-2.8),
 (-9,7.1,25.5,13.1,5,-2.4),(-3,6,26,11,4,-1.9),(4,5,26.5,7.5,2.9,-1.6),(8,3.5,26,3.7,1.7,-.7),(9,2,26,0,0,0)])
loft([13,52,30010,30011],'pallidum',[
 (-26,6,14,0,0,0),(-23,6.5,15,4,2.7,.5),(-18,6.5,18.6,6.7,3.9,-.5),
 (-12,5.8,21,7.2,3.7,-1.1),(-6,4.6,22,7,3.4,-2.1),(-1,3.8,23,5.5,2.7,-1.9),(4,3,24,0,0,0)])
loft([25,83,30012,30013],'pallidum',[
 (-24,5,11,0,0,0),(-21,5.1,13,4.6,3.1,.7),(-17,5.4,14,5.6,4,.9),(-11,4,17,5.8,3.5,0),
 (-6,2,19.5,4.6,2.9,-1.1),(-2,1.7,21.5,3.6,2.4,-1.5),(1,2,23,0,0,0)])
loft([44007,44018],'pallidum',[
 (-7,-2,14,0,0,0),(-4,-1,15,6,4,.5),(1,-.5,17.3,7.4,6,1),(6,-.6,19.2,7.8,6.6,.9),
 (10,-.3,21,7,5,.2),(16,-.6,24,4.7,3.5,-.4),(19,-1,25,0,0,0)])
loft([44011,44021,30006,30007],'amygdala',[
 (-20,-5,13,0,0,0),(-18,-5,11.5,3.7,3.4,-1.3),(-14,-6.3,10.5,4.4,4.3,-1.8),(-10,-7.7,9,5,4.5,-1.7),
 (-7,-8,8.9,5.2,3.8,-1.7),(-4,-8.5,8,0,0,0)])
loft([40017,40018],'ca',[
 (6,-20,22,0,0,0),(8,-20,24,7,9,-2),(14,-18.5,26.5,10,11.3,-1.7),(19,-18,28.5,8,9,-1.1),
 (23,-16.6,32,7.3,6.6,-.6),(30,-12.1,32,6.9,6.3,1),(34,-5.7,28,9.3,8.9,-4),(39,-.6,23,10,10,-6),
 (43,2,18.3,5.4,6.2,-4),(45,3.8,16,0,0,0)])
loft([40021,40022],'dentate',[
 (18,-16,27,0,0,0),(21,-15,27,3,2.4,.4),(24,-13,28,3.2,2.6,.1),(28,-10.8,26.5,4,3.4,-1.5),
 (32,-5.2,25,5,4,-3.6),(35,-1.8,22.3,6,5,-4),(38,1.1,19.5,4.6,4.3,-4),(41,2,17,0,0,0)])
loft([40025,40026],'subiculum',[
 (7,-26,21,0,0,0),(11,-25.5,24,5.3,6,-5),(16,-25,26,5.7,6,-5.7),(21,-21,23.2,7.3,8,-2.8),
 (25,-17,21,7.7,7,.6),(30,-13,19,9,7,.9),(35,-8,17,9,7.6,-1.3),(39,-4.7,15,7,7,-2.1),(43,-3.4,14,0,0,0)])
loft([41017,41018],'capsule',[
 (-23,8,22,0,0,0),(-22,8,22,5,1.5,.9),(-18,6.8,20.1,10.3,3.5,2.3),(-13,6.6,18.7,11.4,4.6,4.2),
 (-7,6.6,16.9,11.8,5,4.8),(-1,7.1,15.1,11,4.6,4.8),(3,12,17.4,6,3.5,4.1),(7,17,20,0,0,0)])
loft([41019,41020],'capsule',[
 (0,5,14,0,0,0),(2,5.5,14.4,8.8,4,3.6),(6,7,16.7,11.7,5.3,5.6),(11,7,19.3,11.7,6.6,4.6),
 (16,6.9,21.5,11.4,6,.9),(22,7,24,11.3,4.7,.1),(25,10,25,7.5,3.1,.4),(27,14,25.5,0,0,0)])
loft([41021,41022],'capsule',[
 (17,2,27,0,0,0),(20,2.5,29.3,6.2,4.3,-1),(25,6.4,30.7,9.8,6.6,-4.6),(30,7.7,32,11,6.1,-5.5),
 (35,7.5,33.6,10.8,5.6,-5.8),(38,7.4,35,7.2,4.3,-3.8),(39,7,35,0,0,0)])
pack(parts,'illustrations.gz')
