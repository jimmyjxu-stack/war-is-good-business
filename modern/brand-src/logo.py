"""Draws the wordmarks as plain SVG paths from Titan One (OFL).

python modern/brand-src/logo.py TitanOne-Regular.ttf OUTDIR
Then copy the chosen file to modern/logo.svg and set the name in modern/brand.js."""
import sys,math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
F=TTFont(sys.argv[1]);G=F.getGlyphSet();C=F.getBestCmap();U=F['head'].unitsPerEm
def word(t,size,x,y,tilt=0,arc=0,track=0,bounce=0):
    """Letters laid out from a centre point. arc lifts the middle, bounce rocks each letter a little."""
    k=size/U;adv=[G[C[ord(c)]].width*k+track for c in t];w=sum(adv)-track;cx=-w/2;out=[];box=[1e9,1e9,-1e9,-1e9]
    for i,c in enumerate(t):
        g=G[C[ord(c)]];m=cx+adv[i]/2;f=m/(w/2);dy=arc*f*f;a=math.radians(tilt+f*arc*.28+(bounce if i%2 else -bounce));ca,sa=math.cos(a),math.sin(a)
        ta=math.radians(tilt);px=x+m*math.cos(ta)-dy*math.sin(ta);py=y+m*math.sin(ta)+dy*math.cos(ta)
        ox=-g.width*k/2;T=(k*ca,k*sa,k*sa,-k*ca,px+ox*ca-0,py+ox*sa)
        p=SVGPathPen(G,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.'));g.draw(TransformPen(p,T));out.append(p.getCommands())
        b=BoundsPen(G);g.draw(TransformPen(b,T))
        if b.bounds: box=[min(box[0],b.bounds[0]),min(box[1],b.bounds[1]),max(box[2],b.bounds[2]),max(box[3],b.bounds[3])]
        cx+=adv[i]
    return ''.join(out),box
OR=('#FFB23E','#FF7A12');PU=('#B98BFF','#7A35F2');TE=('#4FE0C0','#12A387');GO=('#FFE07A','#FFB800')
INK='#2A1250';CREAM='#FFF6E3'
def logo(words,pad=26,sub=None):
    """words: list of (text,size,x,y,colors,opts)"""
    ds=[];bx=[1e9,1e9,-1e9,-1e9]
    for t,s,x,y,col,o in words:
        d,b=word(t,s,x,y,**o);ds.append((d,col,s,b));bx=[min(bx[0],b[0]),min(bx[1],b[1]),max(bx[2],b[2]),max(bx[3],b[3])]
    x0,y0,x1,y1=bx[0]-pad,bx[1]-pad,bx[2]+pad,bx[3]+pad+8
    g=''.join(f'<linearGradient id="brand{i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{b[1]:.0f}" y2="{b[3]:.0f}"><stop offset=".12" stop-color="{c[0]}"/><stop offset=".9" stop-color="{c[1]}"/></linearGradient>' for i,(d,c,s,b) in enumerate(ds))
    all_=''.join(d for d,*_ in ds)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}" role="img" aria-label="{sub}"><defs>{g}<path id="brandline" d="{all_}"/></defs><g stroke-linejoin="round" stroke-linecap="round">'
    svg+=f'<use href="#brandline" transform="translate(0 9)" fill="{INK}" stroke="{INK}" stroke-width="38"/><use href="#brandline" fill="{CREAM}" stroke="{CREAM}" stroke-width="32"/><use href="#brandline" transform="translate(0 5)" fill="{INK}" stroke="{INK}" stroke-width="15"/>'
    for i,(d,c,s,b) in enumerate(ds): svg+=f'<path d="{d}" fill="url(#brand{i})" stroke="{INK}" stroke-width="9" paint-order="stroke"/>'
    return svg+'</g></svg>'
L={
 'arms-and-charms':('Arms & Charms',[('CHARMS',132,0,136,PU,dict(tilt=-3,arc=-10,track=1,bounce=1.5)),('ARMS',150,-40,0,OR,dict(tilt=-3,arc=12,track=2,bounce=1.5)),('&',116,226,2,GO,dict(tilt=8))]),
 'hocus-pew-pew':('Hocus Pew Pew',[('HOCUS',138,0,0,PU,dict(tilt=-3,arc=12,track=2,bounce=1.5)),('PEW',134,-142,136,OR,dict(tilt=-3,track=1,bounce=2)),('PEW',134,150,121,TE,dict(tilt=-3,track=1,bounce=2))]),
 'grudge-mart':('Grudge Mart',[('GRUDGE',132,0,0,PU,dict(tilt=-3,arc=12,track=1,bounce=1.5)),('MART',150,10,136,OR,dict(tilt=-3,arc=-10,track=3,bounce=1.5))]),
 'mage-and-sarge':('Mage & Sarge',[('SARGE',138,20,134,OR,dict(tilt=-3,arc=-10,track=1,bounce=1.5)),('MAGE',142,-46,0,PU,dict(tilt=-3,arc=12,track=2,bounce=1.5)),('&',112,226,-6,GO,dict(tilt=8))]),
}
for k,(n,w) in L.items(): open(f'{sys.argv[2]}/{k}.svg','w').write(logo(w,sub=n.replace('&','&amp;')))
