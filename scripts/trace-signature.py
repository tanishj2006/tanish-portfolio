#!/usr/bin/env python3
"""Trace assets/me/signature.png into centre-line strokes -> sig.json (+ previews).
Run from the repo root. Needs: pip install opencv-python scikit-image pillow numpy.
Then regenerate src/lib/signature.ts from sig.json (viewBox, paths, lengths)."""
import numpy as np, cv2, json
from PIL import Image, ImageDraw
from skimage.morphology import skeletonize
a=np.array(Image.open('assets/me/signature.png').convert('RGBA')).astype(np.float32)
al=a[...,3]; r,g,b=a[...,0],a[...,1],a[...,2]
inkv=np.clip((b-r-10)/40,0,1)*np.clip(al/255,0,1)
S=4
big=cv2.resize(inkv,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
big=cv2.GaussianBlur(big,(5,5),0)
m=(big>0.45).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
# remove tiny specks
n,lab,st,_=cv2.connectedComponentsWithStats(m,8)
for i in range(1,n):
    if st[i,cv2.CC_STAT_AREA]<150: m[lab==i]=0
dist=cv2.distanceTransform(m,cv2.DIST_L2,5)
sk=skeletonize(m>0).astype(np.uint8)
ys,xs=np.where(sk)
width=float(np.median(dist[ys,xs])*2/S); print('stroke width px(orig)',width)
H,W=sk.shape
nb=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
pts=set(zip(ys.tolist(),xs.tolist()))
def neigh(p):
    y,x=p; return [(y+dy,x+dx) for dy,dx in nb if (y+dy,x+dx) in pts]
deg={p:len(neigh(p)) for p in pts}
used_edges=set()
def ekey(p,q): return (p,q) if p<q else (q,p)
paths=[]
def walk(start):
    path=[start]; cur=start; prevdir=None
    while True:
        cands=[q for q in neigh(cur) if ekey(cur,q) not in used_edges]
        if not cands: break
        if prevdir is not None:
            cands.sort(key=lambda q: -((q[0]-cur[0])*prevdir[0]+(q[1]-cur[1])*prevdir[1]))
        q=cands[0]; used_edges.add(ekey(cur,q))
        # also mark edges cur->other diagonal shortcuts to avoid tiny loops
        prevdir=(q[0]-cur[0],q[1]-cur[1]); path.append(q); cur=q
    return path
endpoints=sorted([p for p in pts if deg[p]==1], key=lambda p:p[1])
for e in endpoints:
    if any(ekey(e,q) not in used_edges for q in neigh(e)):
        p=walk(e)
        if len(p)>8: paths.append(p)
# leftover edges (loops)
rest=sorted(pts,key=lambda p:p[1])
for s0 in rest:
    if any(ekey(s0,q) not in used_edges for q in neigh(s0)):
        p=walk(s0)
        if len(p)>12: paths.append(p)
print('paths',len(paths),[len(p) for p in paths])
def rdp(pts,eps):
    if len(pts)<3: return pts
    a=np.array(pts[0],float); b=np.array(pts[-1],float); ab=b-a; L=np.hypot(*ab) or 1
    d=[abs(ab[0]*(p[1]-a[1])-ab[1]*(p[0]-a[0]))/L for p in pts[1:-1]]
    i=int(np.argmax(d))+1
    if d[i-1]>eps: return rdp(pts[:i+1],eps)[:-1]+rdp(pts[i:],eps)
    return [pts[0],pts[-1]]
out=[]
for p in paths:
    xy=[(x/S,y/S) for y,x in p]
    # smooth
    arr=np.array(xy); k=5
    if len(arr)>k*2:
        sm=np.copy(arr)
        for i in range(len(arr)):
            lo,hi=max(0,i-k),min(len(arr),i+k+1); sm[i]=arr[lo:hi].mean(0)
        sm[0]=arr[0]; sm[-1]=arr[-1]; arr=sm
    simp=rdp([tuple(v) for v in arr.tolist()],0.6)
    out.append(simp)
# catmull-rom -> bezier
def cr(pts):
    if len(pts)<3: return f"M{pts[0][0]:.1f} {pts[0][1]:.1f}L{pts[-1][0]:.1f} {pts[-1][1]:.1f}"
    d=f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    P=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(P)-2):
        p0,p1,p2,p3=map(np.array,(P[i-1],P[i],P[i+1],P[i+2]))
        c1=p1+(p2-p0)/6; c2=p2-(p3-p1)/6
        d+=f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d
# order strokes by min x of start
out.sort(key=lambda s: min(s[0][0],s[-1][0]))
# make each stroke run left->right-ish (pen direction): start at leftmost end
out=[s if s[0][0]<=s[-1][0] else s[::-1] for s in out]
ds=[cr(s) for s in out]
lens=[float(sum(np.hypot(*np.diff(np.array(s),axis=0).T))) for s in out]
allp=np.vstack([np.array(s) for s in out]); x0,y0=allp.min(0)-6; x1,y1=allp.max(0)+6
json.dump({"viewBox":[round(x0,1),round(y0,1),round(x1-x0,1),round(y1-y0,1)],"width":round(width,2),"paths":ds,"lengths":[round(l,1) for l in lens]},open('sig.json','w'))
print('viewBox',x0,y0,x1-x0,y1-y0,'lens',[round(l) for l in lens])
# preview
SC=3; img=Image.new('RGB',(int((x1-x0)*SC),int((y1-y0)*SC)),(11,10,15)); d=ImageDraw.Draw(img)
cols=[(255,181,71),(255,107,74),(120,200,255),(180,255,120),(255,120,220),(200,200,200)]
for i,s in enumerate(out):
    d.line([((x-x0)*SC,(y-y0)*SC) for x,y in s],fill=cols[i%6],width=int(width*SC))
img.save('sig_preview.png')

# ---- chain fragments into longer pen strokes ----
segs=[s for s,l in zip(out,lens) if l>=8]
def d2(p,q): return (p[0]-q[0])**2+(p[1]-q[1])**2
chains=[]
pool=[list(s) for s in segs]
pool.sort(key=lambda s:min(s[0][0],s[-1][0]))
while pool:
    cur=pool.pop(0)
    grown=True
    while grown:
        grown=False
        best=None
        for i,s in enumerate(pool):
            for rev in (False,True):
                t=s[::-1] if rev else s
                dd=d2(cur[-1],t[0])
                if dd<=36 and (best is None or dd<best[0]): best=(dd,i,t)
        if best:
            cur=cur+best[2][1:]; pool.pop(best[1]); grown=True
    chains.append(cur)
chains.sort(key=lambda s:min(p[0] for p in s))
ds=[cr(s) for s in chains]
lens=[float(sum(np.hypot(*np.diff(np.array(s),axis=0).T))) for s in chains]
print('chains',len(chains),[round(l) for l in lens])
json.dump({"viewBox":[round(x0,1),round(y0,1),round(x1-x0,1),round(y1-y0,1)],"paths":ds,"lengths":[round(l,1) for l in lens]},open('sig.json','w'))
SC=3; img=Image.new('RGB',(int((x1-x0)*SC),int((y1-y0)*SC)),(11,10,15)); d=ImageDraw.Draw(img)
for i,s in enumerate(chains):
    pts=[((x-x0)*SC,(y-y0)*SC) for x,y in s]
    c=cols[i%6]
    for j in range(len(pts)-1):
        d.line([pts[j],pts[j+1]],fill=c,width=int(4*SC))
    for p in pts: d.ellipse([p[0]-6,p[1]-6,p[0]+6,p[1]+6],fill=c)
img.save('sig_preview2.png')
