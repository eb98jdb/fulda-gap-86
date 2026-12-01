import math
S=1.3
RAW_A=[[1320,120],[1180,130],[1060,175],[960,250],[880,345],[800,390]]
RAW_B=[[1320,620],[1190,610],[1070,560],[960,480],[870,420],[800,390]]
COMMON=[[800,390],[700,395],[620,450],[560,540],[470,575],[360,545],[290,460],[300,350],[370,270],[330,170],[220,130],[-40,135]]
RIVER=[[560,-10],[545,150],[520,300],[512,450],[515,560],[545,730]]
SLOTS=[[1080,300],[1040,90],[960,580],[860,250],[840,500],[720,300],[700,520],[620,350],[440,470],[600,640],[240,560],[400,370],[440,190],[220,250],[100,230],[1180,520]]
sc=lambda L:[[x*S,y*S] for x,y in L]
def catmull(p,seg=8):
    out=[]
    for i in range(len(p)-1):
        p0=p[max(i-1,0)];p1=p[i];p2=p[i+1];p3=p[min(i+2,len(p)-1)]
        for k in range(seg):
            t=k/seg;t2=t*t;t3=t2*t
            out.append([0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3) for j in (0,1)])
    out.append(p[-1]);return out
PA=catmull(sc(RAW_A+COMMON[1:]));PB=catmull(sc(RAW_B+COMMON[1:]));RV=catmull(sc(RIVER))
def segd(px,py,P):
    best=(1e9,0,0)
    for (ax,ay),(bx,by) in zip(P,P[1:]):
        dx,dy=bx-ax,by-ay;l2=dx*dx+dy*dy or 1;t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/l2));qx,qy=ax+dx*t,ay+dy*t;d=math.hypot(px-qx,py-qy)
        if d<best[0]:best=(d,qx,qy)
    return best
def road(px,py):
    a=segd(px,py,PA);b=segd(px,py,PB);return a if a[0]<b[0] else b
# original road distance for each slot (unscaled map)
PA0=catmull(RAW_A+COMMON[1:]);PB0=catmull(RAW_B+COMMON[1:])
out=[]
for (x,y) in SLOTS:
    d0=min(segd(x,y,PA0)[0],segd(x,y,PB0)[0])
    X,Y=x*S,y*S; d,qx,qy=road(X,Y)
    f=d0/d; nx,ny=qx+(X-qx)*f,qy+(Y-qy)*f
    out.append([round(nx),round(ny)])
W,H=1664,936
def ok(x,y,others,mind=108):
    d=road(x,y)[0]
    if not(80<=d<=115):return False
    if segd(x,y,RV)[0]<75:return False
    if x<60 or x>W-90 or y<50 or y>H-50: return False
    return all(math.hypot(x-a,y-b)>=mind for a,b in others)
for i,(x,y) in enumerate(out):
    print(i,(x,y),'road',round(road(x,y)[0]),'river',round(segd(x,y,RV)[0]),'ok', ok(x,y,[o for j,o in enumerate(out) if j!=i]))
# add new slots greedily: prefer points near the common route, maximise distance from existing
extra=[]
cands=[(x,y) for x in range(60,W-90,8) for y in range(50,H-50,8)]
for n in range(5):
    best=None;bs=-1
    for (x,y) in cands:
        if not ok(x,y,out+extra,140):continue
        md=min(math.hypot(x-a,y-b) for a,b in out+extra)
        if md>bs:bs=md;best=(x,y)
    if best: extra.append(best); print('extra',best,round(bs))
print('SLOTS=',out+[list(e) for e in extra])
