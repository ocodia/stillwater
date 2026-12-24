"""Seamless linear data tiles. RG tangent normal, B value, A roughness."""
import struct
import zlib
from math import tau
import numpy as np
from mesh_tools import out

N=512
y,x=np.mgrid[:N,:N]/N
rng=np.random.default_rng(817)

def noise(w,h):
    # Periodic cubic interpolation leaves no seam under repeat filtering.
    field=rng.normal(size=(h,w))
    col,row=(x*w).astype(int),(y*h).astype(int)
    a,b=x*w-col,y*h-row
    a=a*a*(3-2*a)
    b=b*b*(3-2*b)
    top=field[row,col]*(1-a)+field[row,(col+1)%w]*a
    bottom=field[(row+1)%h,col]*(1-a)+field[(row+1)%h,(col+1)%w]*a
    return top*(1-b)+bottom*b

def save(name,height,value,rough):
    def diff(axis):
        return np.roll(height,1,axis)-np.roll(height,-1,axis)
    tile=np.stack([.5+diff(1),.5+diff(0),value,rough],axis=-1)
    scanlines=b''.join(b'\0'+row.tobytes() for row in (np.clip(tile,0,1)*255).astype('uint8'))
    def chunk(code,data):
        return struct.pack('>I',len(data))+code+data+struct.pack('>I',zlib.crc32(code+data))
    path=out/('landing-'+name+'.png')
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',N,N,8,6,0,0,0))
                     +chunk(b'IDAT',zlib.compress(scanlines,9))+chunk(b'IEND',b''))

def build_maps():
    coarse=noise(5,6)*.48+noise(11,12)*.31+noise(29,31)*.21
    grain=noise(70,72)*.55+noise(160,159)*.27+noise(403,404)*.18
    pits=np.maximum(0,noise(143,136)-1.15)
    flakes=np.sin(tau*(y*11+noise(5,19)*.37+coarse*.7))
    relief=coarse*.09+grain*.089-pits*.13+flakes*.016
    save('mineral',relief,.51+.147*coarse+.122*grain-.19*pits+.027*flakes,.87-grain*.06-coarse*.03)
    # Long fibres bend around elliptical knot cores. One repeat is 3.6 x .95 m.
    warp=y+.012*noise(2,7)+.003*noise(7,12)
    knots=0
    for cx,cy,r in [(.23,.19,.039),(.79,.58,.025),(.51,.82,.032),(.38,.4,.018)]:
        dx,dy=(x-cx)*2.06,y-cy
        distance=np.hypot(dx,dy)/r
        warp-=dy*np.exp(-distance**2*.22)*.84
        knots+=np.exp(-distance**2)*(.48+.12*np.cos(distance*14))
    phase=tau*(warp*38+.21*noise(2,16)+.047*noise(14,39))
    rings=(.5+.5*np.sin(phase))**5
    fibre=noise(18,331)*.72+noise(92,470)*.28
    split=np.maximum(0,noise(6,220)-1.32)
    timber=.55+.078*noise(3,39)+.045*fibre-.127*rings-knots-.21*split
    save('timber',timber*.29+.012*fibre,timber,.84+.042*fibre+.08*split-.05*rings)
