"""시범 동작의 관절 각도를 역기구학으로 구해 coach.pipe 안의 표를 고쳐 쓴다. form/bust.obj가 먼저 있어야 한다. python3 coach_pose.py"""
import numpy as np, os
from scipy.spatial.transform import Rotation as Ro
D=os.path.dirname(os.path.abspath(__file__)); A=np.array
J=dict(hips=(0,.01,.50),spine=(0,.008,.62),chest=(0,.005,.78),neck=(0,.0145,1.078),neck2=(0,.008,1.122),head=(0,0,1.165),
 shoulder=(.03,.005,1.025),arm=(.162,.006,1.016),arm2=(.2565,.003,.913),forearm=(.351,0,.81),forearm2=(.347,-.122,.805),hand=(.343,-.245,.80))
J={k:A(v,float) for k,v in J.items()}
AX=['spine','chest','neck','neck2','head']; AR=['shoulder','arm','arm2','forearm','forearm2','hand']; FI=['fingers','tips','thumb']
PAR=dict(spine='hips',chest='spine',neck='chest',neck2='neck',head='neck2',shoulder='chest',arm='shoulder',arm2='arm',forearm='arm2',forearm2='forearm',hand='forearm2')
M=np.diag([-1.,1,1]); un=lambda v:v/np.linalg.norm(v)
rv=lambda a,d:Ro.from_rotvec(np.radians(d)*un(A(a,float))).as_matrix()
E=lambda x,y,z:Ro.from_euler('xyz',[x,y,z],degrees=True).as_matrix()
sm=lambda x:(lambda u:u*u*u*(u*(6*u-15)+10))(np.clip(x,0,1))
def minrot(a,b):
    c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,a@b)).as_matrix()
def fr(a,n): return np.stack([a,n,np.cross(a,n)],1)
def twist(R,ax):
    q=Ro.from_matrix(R).as_quat(); return 2*np.arctan2(q[:3]@ax,q[3])
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
def hrot(d,m):
    d=un(A(d,float)); m=A(m,float); m=un(m-d*(m@d)); return np.stack([d,m,np.cross(d,m)],1)@np.stack([[0,-1,0],[0,0,-1],[1,0,0]],1).T
PALM=A([.343,-.300,.7835])-J['hand']
V=A([[float(x) for x in l.split()[1:4]] for l in open(D+'/form/bust.obj') if l.startswith('v ')]); 
if V[:,1].max()>.5: V=np.stack([V[:,0],-V[:,2],V[:,1]],1)
HC=A([0,.004,1.258])
def surf(d): d=un(A(d,float)); W=V[V[:,2]>1.13]-HC; return HC+W[np.argmax((W@d)/np.linalg.norm(W,axis=1))]
def arm(Pc,Rc,lift,W,Rh,hint):
    """왼팔 기준: 가슴의 위치와 회전에서 손목 W, 손 회전 Rh에 닿는 각도"""
    R={'chest':Rc}; R['shoulder']=Rc@E(0,-lift,0)
    o=Pc+Rc@(J['shoulder']-J['chest']); S=o+R['shoulder']@(J['arm']-J['shoulder'])
    u0=J['forearm']-J['arm']; f0=J['hand']-J['forearm']; a,b=map(np.linalg.norm,(u0,f0)); u0/=a; f0/=b
    v=W-S; L=np.linalg.norm(v); e=v/L; lim=.996*(a+b); far=max(0,L-lim); L=min(L,lim)
    h=un(A(hint,float)-e*(e@A(hint,float))); x=(a*a-b*b+L*L)/(2*L); El=S+e*x+h*np.sqrt(max(a*a-x*x,0)); Wr=S+e*L
    u=un(El-S); f=un(Wr-El); n0=un(np.cross(u0,f0)); n=un(np.cross(u,f))
    Ru=fr(u,n)@fr(u0,n0).T; Rf=fr(f,n)@fr(f0,n0).T
    Rm=minrot(R['shoulder']@u0,u)@R['shoulder']; tw=wrap(twist(Ru@Rm.T,u)); R['arm']=Ro.from_rotvec(u*tw*.45).as_matrix()@Rm; R['arm2']=Ru
    tf=wrap(twist(Rh@Rf.T,f)); R['forearm']=Ro.from_rotvec(f*tf*.22).as_matrix()@Rf; R['forearm2']=Ro.from_rotvec(f*tf*.66).as_matrix()@Rf; R['hand']=Rh
    return R,dict(far=round(far*1000,1),tw=round(np.degrees(tw)),tf=round(np.degrees(tf)),elbow=El.round(3),flex=round(np.degrees(np.arccos(u@f))))
def loc(R,k): return Ro.from_matrix(R[PAR[k]].T@R[k]).as_euler('xyz',degrees=True)
# ---- 자세 정의 (왼팔 기준 좌표)
THIGH=(A([.135,-.262,.612]),hrot((-.12,-1,-.10),(0,.12,-1)),(.75,.55,-.1))
_g=hrot((-.10,-.05,-1),(-1,0,.1)); GRIP=(A([.2035,.012,.450])-_g@PALM,_g,(.35,1,0))
IDLE=dict(neck=5,neck2=2,head=-6)
def axial(kind,s,b):
    P={'hips':J['hips']}; R={'hips':np.eye(3)}; t=lambda *a:Ro.from_rotvec(np.radians(a))
    base={'spine':t(-.35*b,0,0),'chest':t(-1.1*b,0,0),'neck':t(5+.6*b,0,0),'neck2':t(2+.4*b,0,0),'head':t(-6+.3*b,0,0)}
    if kind=='side': g={'spine':(0,1,0),'chest':(0,2,0),'neck':(0,10,0),'neck2':(0,10,0),'head':(0,9,0)}
    elif kind=='nod':
        q=Ro.from_matrix(rv((0,0,1),42))*Ro.from_rotvec(np.radians([33,0,0])); w=np.degrees(q.as_rotvec())
        g={'spine':(1,0,1),'chest':(2,0,2),'neck':w*.32,'neck2':w*.32,'head':w*.36}
    elif kind=='tuck': g={'spine':(-.5,0,0),'chest':(-1.5,0,0),'neck':(-17,0,0),'neck2':(-5,0,0),'head':(25.5,0,0)}
    else: g={k:(0,0,0) for k in AX}
    p='hips'
    for k in AX:
        P[k]=P[p]+R[p]@(J[k]-J[p]); R[k]=R[p]@(Ro.from_rotvec(np.radians(A(g[k])*s))*base[k]).as_matrix(); p=k
    return P,R
HOLD=dict(side=dict(d=(-.42,.05,.90),f=(-.90,-.12,-.42),hint=(.8,.1,.75),fc=(28,26),lift=20,gap=.0045),
          nod=dict(d=(.05,.85,.52),f=(-.45,.40,-.80),hint=(.5,-.5,.9),fc=(14,14),lift=16,gap=.0015))
def pose(kind,t,info=None):
    """kind: idle side nod tuck. _R 클립 기준(오른쪽이 늘어나고 왼손이 머리에 닿는다)"""
    if t>4: t2=8-t
    else: t2=t
    b=.5-.5*np.cos(np.pi*t/2)
    sh=sm(t2/1.55) if kind in('side','nod') else 0; s=sm((t2-(.65 if kind!='tuck' else .1))/(1.35 if kind!='tuck' else 1.9)) if kind!='idle' else 0
    P,R=axial(kind,s,b); out={}
    for k in AX: out[k]=loc(R,k)
    for side in 'lr':
        m=np.eye(3) if side=='l' else M; Pc=m@P['chest']; Rc=m@R['chest']@m; W,Rh,h=THIGH; lift=1.2*b; fc=A([5.,7.])
        if side=='l' and sh>0:
            H=HOLD[kind]; q=surf(H['d']); nr=un((q-HC)/A([.076,.095,.092])**2); Rl=hrot(H['f'],-nr)
            RH=R['head']@Rl; WH=P['head']+R['head']@(q+nr*H['gap']-J['head'])-RH@PALM
            C1=A([.52,-.28,1.16]); nw=R['head']@nr; C2=WH+nw*.24+A([.12,0,.05])
            u=sh; W=(1-u)**3*W+3*(1-u)**2*u*C1+3*(1-u)*u*u*C2+u**3*WH
            Rm=hrot((-.35,-.55,.75),(-.75,.5,0.1)); g=Ro.from_matrix([Rh,Rm,RH]); from scipy.spatial.transform import Slerp
            Rh=Slerp([0,.5,1],g)(min(1,u*1.3)).as_matrix(); h=(1-u)*A(h)+u*A(H['hint']); lift+=H['lift']*sh; fc=(1-u)*fc+u*A(H['fc'])
        if side=='r' and kind=='side':
            sg=sm(t2/1.5); W2,R2,h2=GRIP; C=A([.30,-.16,.66]); W=(1-sg)**2*W+2*sg*(1-sg)*C+sg*sg*W2
            from scipy.spatial.transform import Slerp
            Rh=Slerp([0,1],Ro.from_matrix([Rh,R2]))(sg).as_matrix(); h=(1-sg)*A(h)+sg*A(h2); lift-=6*sg; fc=(1-sg)*fc+sg*A([22,38])
        r,i=arm(Pc,Rc,lift,W,Rh,h)
        if info is not None: info.append((side,round(t,2),i))
        q={k:loc(r,k) for k in AR}; q['fingers']=A([fc[0],0,0]); q['tips']=A([fc[1],0,0]); q['thumb']=A([0,0,0.])
        for k,v in q.items(): out[k+'_'+side]=v if side=='l' else v*A([1,-1,-1])
    return out
if __name__=='__main__':
    NM=list(pose('idle',0)); L=[]
    fmt=lambda v:'('+','.join(('%.1f'%x).replace('-0.0','0.0') if abs(x)<.05 else '%.1f'%x for x in v)+')'
    L.append('_N = ['+','.join('"%s"'%n for n in NM)+']')
    for kind,dur in(('idle',4),('side',8),('nod',8),('tuck',8)):
        ts=[0,.5,1,1.5,2,2.5,3,3.5,4] if kind=='idle' else sorted(set([round(.1*i,2) for i in range(21)]+[2.5,3,3.5,4,4.5,5,5.5]+[round(6+.1*i,2) for i in range(21)]))
        rows=[]
        for t in ts:
            inf=[]; p=pose(kind,t,inf); rows.append('(%g,['%t+','.join(fmt(p[n]) for n in NM)+'])')
            if t in(0,.5,1,1.5,2): print(kind,t,[x for x in inf])
        L.append('_K_%s = ['%kind+',\n  '.join(rows)+']')
    s=open(D+'/coach.pipe').read() if os.path.exists(D+'/coach.pipe') else ''
    if '_N = [' in s and '_NM = [' in s: open(D+'/coach.pipe','w').write(s[:s.index('_N = [')]+'\n'.join(L)+'\n'+s[s.index('# 왼쪽이 늘어나는'):])
    
