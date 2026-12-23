vec3 rN=normalize(vR01N);\
float rRf=uR01Giwa*(1.-step(-5000.,vR01D)),rBa=clamp(fwidth(vR01D),1e-4,.25),rPl=uR01Granite*(1.-step(.3,abs(rN.y)))*(1.-S(1.-rBa,1.+rBa,vR01D));\
vec2 rfU=r03(vR01L.xz,1./3.,1.)*vec2(1.,-1.),rfX=dFdx(rfU),rfY=dFdy(rfU);\
vec3 wT=normalize(cross(vec3(0.,1.,0.),rN)+vec3(1e-5,0.,0.));\
vec2 wlU=vec2(dot(vR01L,wT),vR01W.y)/1.80,wlX=dFdx(wlU),wlY=dFdy(wlU);\
vec2 wqM=vec2(dot(vR01L,wT),vR01L.y),wqX=dFdx(wqM),wqY=dFdy(wqM),rqM=vec2(vR01L.x,-vR01L.z)*.390625,rqX=dFdx(rqM),rqY=dFdy(rqM);\
float wFinish=step(.5,abs(vR01D-5000.));\
float wQb=0.,wQt=0.,rCo=0.,rRg=.86;\
float tG=step(vT45,-256.),wFc=wFinish*(1.-step(.45,abs(rN.y)))*(1.-max(rRf,rPl))*(1.-tG),wLod=0.,wWm=0.,wWs=0.,wRf=0.,wRg=.86,wMt=.03,w1=.5,w2=.5;\
int wA=1;\
vec3 wLight=vec3(0.);\
float wTrim=0.;\
vec3 sillProfile=vec3(0.);\
ivec4 wCl=ivec4(0);\
vec3 wBk=vColor.rgb;\
vec2 wFu=vec2(.06,.5);\
vec3 wEye=vec3(0.),wSpill=vec3(0.);\
vec4 wCov=vec4(1.,1.,1.,0.);\
vec3 wBn=vec3(0.),wBh=vec3(0.);
float wNr=0.,wAa=0.,wRim=0.,slatN=0.,poured=0.,wKind=-1.;
#ifdef USE_MAP
vec2 wfw=fwidth(vMapUv);\
if(wFc>.01){\
wFu=fract(vMapUv);\
wCl=t45Cell(vMapUv);\
vec2 wC=vec2(wCl.yz),wB=floor(vR01W.xz*.065);\
float wU=dot(vR01L,wT);\
wWs=step(1e-5,wfw.x)*step(1e-5,wfw.y);\
w1=t45Sample(wCl.x,wCl.y,wCl.z+203);
w2=t45Sample(wCl.x,wCl.y,wCl.z-83);\
if(wWs>.5){\
vec3 bC=vColor.rgb;\
float wOv=step(5500.,vR01D)*(1.-step(8500.,vR01D)),rb=(bC.r-bC.b)/max(bC.r+bC.g+bC.b,1e-4);\
wA=wOv>.5?(vR01D<6500.?6:vR01D<7500.?1:4):(rb<-.055?0:rb<.018?5:rb<.048?3:rb<.088?1:rb<.125?2:4);\
if(wOv<.5){\
int rA;\
vec3 rC=r12Rg(bC,wCl.x,vR01W.y-vR01D,rA);\
if(rA>0){\
bC=rC;\
wA=rA;\
}\
}\
if(wA==4)wBk=bC=mix(brickTone(bC),bC,wOv*.5);\
if(wOv<.5&&wBk.r==bC.r&&(wA==1||wA==2||wA==5)){\
vec4 f=finishOf(bC);\
wBk=bC=f.rgb;\
wKind=f.a;\
}\
wEye=normalize(cameraPosition-vR01W);\
float wR=1.-clamp(dot(rN,wEye),0.,1.);\
float aa=1.-S(.1,.36,wfw.x),fl=wC.y,st=.94+.08*pxH(vec2(floor(wU*1.4),wB.x)),mc=.96+.08*pxH(floor(vec2(wU,vR01W.y)*5.5)),rK=wA==5?4.:mod(float(wA)*2.+1.,5.),r0=10.+rK,isR=(wA!=3&&wA!=4&&wA!=6)?step(r0,fl)*(1.-step(.5,mod(fl-r0,12.+rK))):0.,wFr=.04+.96*(wR*wR)*(wR*wR);\
vec3 wlC=bC*st*mc,gBs=vec3(.04,.055,.075),skT=vec3(.34,.46,.6);\
float gMk=0.,shd=1.;\
if(isR>.5){\
float sl=.7+.3*sin(wFu.y*56.)*aa,tr=clamp(step(wFu.y,.1)+step(.9,wFu.y)+step(wFu.x,.05)+step(.95,wFu.x),0.,1.);\
wlC=mix(vec3(.145,.162,.186)*sl,vec3(.24,.26,.29),tr)+uSkyTint*.18*wFr*(1.-uNight*.45)*sl;\
wRg=mix(.35,.28,tr);\
wMt=mix(.56,.44,tr);\
wRf=aa;\
}\
else if(wA==0){\
gMk=step(.07,wFu.x)*step(wFu.x,.93)*step(.16,wFu.y)*step(wFu.y,.9);\
vec4 clad=claddingOf(bC);
wlC=clad.rgb*mix(1.,1.09,clamp(step(wFu.x,.07)+step(.93,wFu.x),0.,1.))*st;\
gBs=vec3(.068,.084,.104);\
skT=vec3(.38,.44,.51);\
wRg=mix(.74,.42,clad.a);
wMt=.24*step(.9,clad.a);\
}\
else if(wA==1){\
gMk=step(.21,wFu.x)*step(wFu.x,.79)*step(.23,wFu.y)*step(wFu.y,.8);\
wlC=bC*(1.-.28*S(.78,.84,wFu.y)*step(.18,wFu.x)*step(wFu.x,.82))*(.92+.1*step(.82,wFu.y))*mc;\
shd=1.-.24*S(.72,.8,wFu.y);\
wRg=.74;\
wMt=.04;\
}\
else if(wA==2){\
gMk=step(.24,wFu.y)*step(wFu.y,.79)*step(.02,wFu.x)*step(wFu.x,.98);\
shd=1.-.34*S(.71,.79,wFu.y);\
wlC=bC*(.94+.1*S(0.,.24,wFu.y))*st;\
gBs=vec3(.04,.06,.08);\
skT=vec3(.36,.48,.6);\
wRg=.46;\
wMt=.22;\
}\
else if(wA==3){\
float rl=step(.12,wFu.x)*step(wFu.x,.88)*step(.16,wFu.y)*step(wFu.y,.41),cpH=pxH(floor(vR01W.xz/140.)+9.2),iBd=step(3.,float(wCl.z)+wFu.y)*(1.-step(.5,mod(fl,5.)))*(1.-step(.16,wFu.y)*step(wFu.y,.84));\
gMk=step(.12,wFu.x)*step(wFu.x,.88)*step(.41,wFu.y)*step(wFu.y,.82);\
wlC=mix(bC*vec3(.98,.97,.94)*mc,cpH<.34?vec3(.11,.145,.2):cpH<.68?vec3(.24,.135,.095):vec3(.15,.17,.14),iBd*.72);\
if(rl>.5)wlC=mix(bC*.64,vec3(.18,.21,.24),.38)*(.86+.14*sin(wFu.x*52.)*aa);\
wRg=mix(.84,.44,rl);\
wMt=mix(.02,.18,rl);\
}\
else if(wA==4){\
float lnt=step(.2,wFu.x)*step(wFu.x,.8)*step(.79,wFu.y)*step(wFu.y,.87),bR=floor(vR01W.y*14.9);\
vec2 bU=vec2(wU*5.+mod(bR,2.)*.5,vR01W.y*14.9),bf=fract(bU),bW=fwidth(bU);\
float bFd=1.-S(.18,.5,max(bW.x,bW.y)),mrt=(1.-S(.04,.1,min(bf.x,1.-bf.x))*S(.08,.17,min(bf.y,1.-bf.y)))*bFd;\
gMk=step(.24,wFu.x)*step(wFu.x,.76)*step(.23,wFu.y)*step(wFu.y,.79);\
wlC=mix(mix(bC*mix(.82,.94,wOv)*mix(.97,.86+.24*pxH(floor(bU)),bFd),vec3(.24,.22,.2),mrt*.55),vec3(.27,.245,.215),lnt);\
if(uR01Fac>.5){\
wlC=mix(r02Brk(bC*mix(.82,.94,wOv),wqM,wqX,wqY),vec3(.27,.245,.215),lnt);\
wQb=1.-lnt;\
poured=lnt;\
}\
wRg=.9;\
wMt=.02;\
}\
else if(wA==6){\
gMk=step(.12,wFu.x)*step(wFu.x,.88)*step(.24,wFu.y)*step(wFu.y,.76);\
float pj=1.-.11*(1.-S(.02,.055,min(abs(fract(wU*.75)-.5)*2.,abs(fract(vR01W.y*.65)-.5)*2.)))*aa;\
wlC=bC*pj*(.95+.07*S(0.,.24,wFu.y))*st*mc;\
gBs=vec3(.06,.072,.09);\
skT=vec3(.39,.44,.51);\
shd=1.-.26*S(.68,.76,wFu.y);\
wRg=.34;\
wMt=.24;\
}\
else{\
gMk=step(.09,wFu.x)*step(wFu.x,.91)*step(.2,wFu.y)*step(wFu.y,.84);\
wlC=bC*(.92+.14*S(0.,.22,wFu.y))*st;\
gBs=vec3(.04,.06,.085);\
skT=vec3(.4,.5,.62);\
wRg=.4;\
wMt=.36;\
}\
if(wKind>=0.&&isR<.5){\
wRg=wKind<.3?.5:wKind<.7?.72:.42;\
wMt=wKind>.7?.24:.03;\
if(uR01Fac>.5&&wKind<.3){\
float tq=r02At(wqM*.625,vec2(0.),wqX*.625,wqY*.625,.5);\
wlC*=.92+.16*tq;\
wRg=mix(.5,.86,1.-S(.3,.44,tq));\
wQt=1.;\
}\
}\
if(uR01Fac>.5&&isR<.5&&(wA==3||wKind<0.&&wA==1))wlC*=r02Pl(wqM,wqX,wqY);\
wWm=gMk*wFc;\
float edgeX=min(wFu.x,1.-wFu.x);
float frame=wA==0?.07:wA==1?.21:wA==2?.02:wA==3||wA==6?.12:wA==4?.24:.09;
float sill=wA==0?.16:wA==1||wA==4?.23:wA==3?.41:wA==5?.20:.24;
float lintel=wA==0?.90:wA==1?.80:wA==3?.82:wA==6?.76:wA==5?.84:.79;
float span=lintel-sill;
/* relief openings */
#ifndef FACADE_RELIEF
if(isR<.5&&wFc>.5&&vR01D>1.&&edgeX>frame&&wFu.y>sill&&wFu.y<lintel&&reliefCell(floor(vR01W.xz*.03125))){discard;return;}
#endif
/* /relief openings */
float yd=wFu.y-sill;
float salt=fract(float(wCl.x)*.618+.27);
float clear=1.-S(.06,.2,max(wfw.x,wfw.y));
if(wOv<.5&&wA!=4&&wA!=3&&isR<.5)wlC*=mix(.93,1.07,fract(salt*4.3));
if(wWm>.5){
// Glass has no masonry courses. Without this the frame bars carried the relief of the brick around them.
wQb=wQt=0.;
float y=yd/span;
float paneY=min(yd,lintel-wFu.y);
float shade=1.-S(.01,.11,min(paneY,edgeX-frame));
// Recess the glass behind the outer opening. The offset is in bay
// units, capped at grazing angles. Sills catch more light than heads.
vec2 slope=vec2(dot(wEye,wT),wEye.y)/max(.35,dot(wEye,rN));
vec2 inset=wFu-slope*(wA==0?.023:.046);
/* relief panes */
#ifdef FACADE_RELIEF
inset=wFu;
#endif
/* /relief panes */
vec2 margin=vec2(min(inset.x,1.-inset.x)-frame,min(inset.y-sill,lintel-inset.y));
vec2 fw=max(wfw*.52,vec2(.002));
float gap=min(margin.x,margin.y);
float width=margin.x<margin.y?fw.x:fw.y;
float jamb=1.-S(.007-width,.007+width,gap);
float resolved=1.-S(.018,.076,max(wfw.x,wfw.y));
float face=margin.y<margin.x?(inset.y<.5?.90:.42):.72;
float reveal=jamb*resolved;
// Glass colour per building (estimated shares): mostly clear float glass, some
// bronze, and green reflective coating on a few, as on older office blocks.
float coat=fract(salt*7.7);
vec3 deepTone=coat<.13?vec3(.047,.105,.1):coat<.25?vec3(.085,.07,.055):vec3(.058,.066,.074);
vec3 paleTone=coat<.13?vec3(.33,.5,.51):coat<.25?vec3(.46,.42,.37):vec3(.41,.46,.51);
gBs=mix(gBs,deepTone,.85);
skT=mix(skT,paleTone,.85);
vec3 wSk=mix(skT,mix(vec3(dot(uSkyTint,vec3(.3,.59,.11))),uSkyTint,.54),.50);
float az=clamp(.22+wFr*.76,0.,.94);
vec3 view=mix(gBs*(.66+.77*w1),wSk*(.38+.87*wFr)*(.62+.56*S(-.16,.4,-wEye.y))*(1.-uNight*.42),az)*shd;
wLight=skyGlass(wEye,rN,vR01W,skT,wFr,clear,fl+wFu.y)*(.85+.25*w2);
if(uWallRough>.5&&clear>.01){
// Project the opposing elevation in metres. A slight pane bow bends
// the reflection at its edges without bending the frame or the sign.
float facing=max(.25,dot(wEye,rN));
vec2 projected=r03(vR01L.xz,wT.xz,112.);
vec2 at=vec2(projected.x+projected.y,(fl+wFu.y)*3.35);
vec2 ray=vec2(dot(wEye,wT),wEye.y);
vec2 bow=vec2(wFu.x-.5,y-.5);
vec2 hit=at-ray*(24./facing)+bow*(.15+dot(bow,bow)*.32);
vec2 probeUV=(hit+vec2(435.75,6.))/vec2(112.,56.);
probeUV.y=clamp(probeUV.y,.035,.947);
float footprint=clamp(max(wfw.x,wfw.y)*6./facing,.32,4.);
vec2 blur=footprint/vec2(112.,56.);
vec2 tower=surfaceRead(tR01Data,vec3(probeUV,2.),vec2(blur.x,0.),vec2(0.,blur.y)).rb;
float sky=tower.r*tower.r;
vec3 reflected=mix(uSkyTint,skT,.38)*(.025+.31*sky)*(.6+1.35*wFr);
vec3 lit=vec3(1.,.65,.33)*tower.g*tower.g*.096;
wLight=mix(wLight,mix(reflected,lit,uNight),clear*.86);
view*=1.-clear*(1.-uNight)*(.31-.22*sky);
}
if(uCladding>.5)wLight=streetReflection(tR01BrickA,wLight,vR01W,rN,clear);
if(clear>.01){
// A dark rubber gasket, the brushed sill and a narrow opening light.
// The bar follows the bay, not a coarse world-space coordinate.
float aw=clamp(wfw.y*.48,.002,.1);
float line=y-.245;
float transom=(wA==0||wA==5||wA==6||wA==2)?1.:0.;
float bar=transom*(1.-S(max(0.,.012-aw),.012+aw,abs(line)*span))*min(1.,.015/aw);
float seal=1.-S(.002,.018+aw,min(paneY,edgeX-frame));
float opening=step(.78,w1)*(1.-S(-.02,.02,line))*transom;
float light=1.-S(0.,.018+aw,abs(line*span-.014));
float cover=fract(w2*7.31+w1*3.7);
float blind=step(cover,wCl.w==1?.61:.34);
float endY=mix(.86,.25,fract(cover*1.67));
// Offset recessed blinds separately from the metal frame.
float innerY=y-.071*slope.y;
float height=S(endY-.016-aw,endY+aw,innerY);
float slats=step(.82,fract(innerY*23.))*(1.-S(.15,.5,wfw.y*23./span));
float pull=1.-S(.005,.017+aw,abs(innerY-endY)*span);
vec3 fabric=mix(vec3(.34,.37,.37),vec3(.61,.55,.46),fract(w1*5.3));
float shut=blind*height;
// What hangs in front of the room lamps after dark. Read by the nightRoom section.
vec3 lace=fabric*(1.10-.17*slats-.60*pull);
view=mix(view,fabric*(1.-.24*slats-.48*pull)*(1.-uNight*.6),
shut*.74*(1.-.65*wFr)*clear);
// Homes: about one window in five has curtains parted by hand, one in four obscured glass, whole or only its
// lower half. Shares and colours are estimated.
if(wCl.w!=1&&(wA==1||wA==3||wA==4)){
float pick=fract(cover*17.3),thin=1.-S(.012,.05,wfw.x),veil=0.;
vec3 cloth=vec3(0.);
if(cover>.34&&cover<.56){
float x=wFu.x-.05*slope.x;
float part=(.5-frame)*.75*pick*S(.2,.4,pick);
float fold=sin(x*155.+3.*sin(x*21.+w1*9.));
veil=S(part-aw,part+.006+aw,abs(x-.5));
cloth=mix(pick<.35?vec3(.50,.47,.41):pick<.7?vec3(.57,.56,.53):vec3(.31,.33,.35),vec3(.46,.39,.33),step(.86,w2))*(1.+.16*fold*thin)*(.74+.26*y);
}else if(cover>.56&&cover<.80){
veil=pick<.62?1.:1.-S(.5-aw,.5+aw,y);
cloth=mix(vec3(.30,.345,.335),vec3(.40,.425,.42),w1)*(.80+.28*y);
}
view=mix(view,cloth*(1.-uNight*.6),veil*.80*(1.-.65*wFr)*clear);
wLight*=1.-.45*veil*clear*step(.56,cover);
shut=max(shut,veil);
if(veil>.0)lace=cloth*mix(vec3(1.2),vec3(2.2,2.02,2.),step(.56,cover));
// Small panes face the houses opposite, not the open sky.
float grey=.5*clear*(1.-uNight);
vec3 lum=vec3(.3,.59,.11);
view=mix(view,vec3(dot(view,lum))*vec3(.99,1.01,1.),grey);
wLight=mix(wLight,vec3(dot(wLight,lum))*vec3(.99,1.01,1.),grey);
}
wCov=vec4(lace,shut);
wNr=clear*S(.32,.7,uNight);
wAa=.004+.6*max(wfw.x,wfw.y);
float head=S(.62,.95,innerY);
float corner=S(.32,.48,abs(wFu.x-.5-.09*slope.x));
float openRoom=(1.-shut)*resolved*(1.-wFr)*(1.-uNight);
view*=1.-.34*shade*clear;
view*=1.+openRoom*(.53*head-.37*corner-.16);
if(uTrace>1.5 && openRoom>.01){
vec2 size=vec2(1.-2.*frame,span);
vec2 uv=(wFu-vec2(frame,sill))/size;
vec3 light=officeInterior(uv,slope/size,w2,max(.003,aw));
vec3 roomTone=mix(vec3(.087,.105,.126),vec3(.22,.19,.15),w1);
view=mix(view,light*roomTone,openRoom*.64);
view*=1.-openRoom*.39*S(.74,.95,y);
}
// Shops and small offices by day: every floor is one tenant, so its blinds share one cloth. What stands behind clear
// glass differs along the floor: mostly nothing, else chair backs, a monitor, a plant or a blind let down over one sash.
// Blinds hang exactly where the night picture has them. After dark this fades out. Shares and colours are estimated.
float sun=clear*(1.-uNight);
if(sun>.01&&(wA==0||wA==2||wA==5||wA==6)){
float tenant=t45Sample(wCl.x,-71,wCl.z),item=t45Sample(wCl.x,wCl.y,wCl.z+601),free=(1.-shut)*sun;
vec2 mb=(abs(wqX)+abs(wqY))/max(wfw,vec2(1e-6)),pa=max(abs(wqX)+abs(wqY),vec2(.002));
bool small=(wA==2||wA==6)&&wCl.z<8;
float see=1.-.6*wFr;
// True angle in metres: the capped slope of the reveals would bend straight rows of lamps.
vec2 way=vec2(dot(wEye,wT),wEye.y)/max(.06,dot(wEye,rN));
// Two or three blinds side by side, with a slit between them.
float slit=abs(fract(wFu.x*4.)-.5)*mb.x*.25,cut=(1.-S(.006,.010+pa.x,slit))*min(1.,.02/pa.x)*step(.4,fract(tenant*5.7));
// roller blinds are plain cloth, the others keep their slats
float dye=fract(tenant*7.31),roll=step(.45,fract(tenant*13.7));
vec3 own=dye<.36?vec3(.62,.62,.59):dye<.62?vec3(.56,.50,.40):dye<.84?vec3(.36,.38,.39):vec3(.13,.18,.23);
view=mix(view,own*(1.-.26*slats*(1.-roll)-.45*pull)*(.80+.24*y)*(1.-.5*cut),shut*sun*.88*see);
if(tenant<.40){
// Lamps on the ceiling, seen from the street through clear glass: tubes, or small square panels on some floors.
float rise=max(-way.y,.02),d=(.95-wFu.y)*3.35/rise;
vec2 at=vec2((wU-way.x*d)*.55,d*.52+tenant*9.);
vec2 soft=vec2(pa.x+pa.y*abs(way.x)/rise,pa.y/rise)*vec2(.55,.52)+.012;
vec2 lamp=tenant<.14?vec2(.10,.09):vec2(.34,.06),box=clamp((lamp-abs(fract(at)-.5))/soft+.5,0.,1.)*min(vec2(1.),2.*lamp/soft);
float roof=(1.-S(5.,7.,d))*step(.02,-way.y)*free;
view=mix(view,vec3(.21,.215,.21)*(1.-.07*d),roof*.8*see);
wLight*=1.-.35*free;
wLight+=vec3(.30,.315,.32)*box.x*box.y*roof*see;
}
// Things stand along the wall in steps of 2.4 m, seen through whichever pane is in front: the position in metres is
// steady close up, a bay width taken from derivatives is not. It moves with the eye by the distance from the pane.
if(wCl.w==1&&free>.01){
vec2 at=vec2(wU,yd*3.35)-slope*.34;
float place=floor(at.x/2.4),what=t45Sample(wCl.x,int(place),wCl.z+777),vary=fract(what*977.3),fine=max(pa.x,pa.y),solid=0.;
vec2 q=vec2(at.x-(place+.5)*2.4-(vary-.5)*1.3,at.y);
vec3 thing=vec3(0.);
if(what<.20){
// The back of an office chair.
solid=clamp(.5-(length(max(abs(q)-vec2(.13,.18+.10*vary),0.))-.09)/fine,0.,1.);
thing=(what<.12?vec3(.075,.08,.088):vec3(.15,.165,.19))*(.8+.35*S(.0,.35,q.y));
}else if(what<.34){
// A monitor on a desk at the window.
float d=max(abs(q.x)-.27,abs(q.y-.29)-.165),leg=max(abs(q.x)-.035,q.y-.2);
solid=clamp(.5-min(d,leg)/fine,0.,1.);
thing=what<.28?vec3(.055,.058,.063):vec3(.28,.29,.295);
}else if(what<.42){
// A pot plant.
q.y=(q.y-.16-.16*vary)*.8;
float leaf=abs(sin(atan(q.y,q.x)*3.5+vary*9.)),len=length(q);
solid=clamp(.5-(len-(.20+.16*vary)*(.45+.55*sqrt(leaf)))/fine,0.,1.);
thing=mix(vec3(.045,.075,.035),vec3(.13,.19,.075),leaf*S(.02,.3,len))*(.8+.5*S(-.2,.3,q.y));
}else if(small&&wCl.z<6&&what>.94&&t45Sample(wCl.x,-71,-9)<.3){
// Now and then an older small building has a few cartons left at the window.
float x=q.x/.45+.5*step(.5,vary),col=floor(x),n=fract(vary*37.7+col*.383),lay=.26+.09*fract(n*5.);
float level=floor(at.y/lay),h=fract(n*17.3+level*.37),gap=(.40+.10*h-abs(x-col-.5))*.45,rung=fract(at.y/lay)*lay;
solid=clamp((lay*floor(1.+n*2.4)-at.y)/fine+.5,0.,1.)*clamp(gap/fine+.5,0.,1.)*step(-1.5,col)*step(col,.5);
thing=(h<.75?vec3(.33,.245,.16)*(.8+.4*h):vec3(.42,.42,.40))*(1.-.45*(1.-S(.004,.012+fine,min(rung,lay-rung))));
}
if(item>.42&&item<.55){
// One roller blind let down in front of one sash only.
float drop=(yd-span*mix(.15,.75,fract(item*61.7)))*3.35,lean=step(.485,item)*2.-1.;
float cloth=clamp(drop/fine+.5,0.,1.)*clamp(((wFu.x-.5)*lean*mb.x-.02)/fine+.5,0.,1.);
thing=mix(thing,own*(.72+.2*y)*(1.-.4*(1.-S(.012,.02+fine,drop))),cloth);
solid=max(solid,cloth);
}
solid*=free;
view=mix(view,thing,solid*.92*see);
wLight*=1.-.5*solid;
}
if(small&&item>.90){
// One sash pushed aside: no pane there, so no reflection either.
float gapW=.12+2.*(item-.90),gone=clamp((gapW-(wFu.x-frame))*mb.x/pa.x+.5,0.,1.)*S(-.01,.01,line)*sun;
view*=1.-.45*gone*(1.-shut);
wLight*=1.-.93*gone;
}else if(item>.78&&item<.86){
// a pane replaced later, with glass from another batch
vec3 batch=item<.82?vec3(1.06,.98,.88):vec3(.80,.97,.95);
view*=mix(vec3(1.),batch,free);
wLight*=mix(vec3(1.),batch,free);
}
}
// Glass sits behind the projecting head. Occlusion falls off into
// the reveal and is independent of the street reflection.
float hood=(1.-S(.008,.095+aw,lintel-wFu.y))*resolved;
float sideShade=S(.34,.49,abs(wFu.x-.5))*resolved;
float occlusion=(.57*hood+.25*sideShade)*(1.-.74*uNight);
view*=1.-occlusion;
wLight*=(1.-.65*shut*clear)*(1.-occlusion);
wLight*=mix(.70,1.18,w2);
view=mix(view,vec3(.026,.032,.037),max(bar,seal*.8)*clear);
view+=vec3(.12,.128,.125)*light*transom*clear;
wLight*=1.-.63*max(bar,seal)*clear;
wLight*=1.-.6*opening*clear;
// The sides of the opening are the wall itself, in the shades of the drawn reveals (facade-relief.js), so
// that windows do not change from black outlines to pale stone where the drawn parts take over.
view=mix(view,wlC*face,jamb*resolved);
float joined=0.;
#ifndef FACADE_RELIEF
// The joinery of facade-relief.js in short: frame and sash in metres, with the same finish and the insect
// screen on the same side, so a window keeps its look where the drawn parts take over. Thin bars melt into their mean.
{
vec2 mp=abs(wqX)+abs(wqY),mb=mp/max(wfw,vec2(1e-6)),q=margin*mb,pa=max(mp,vec2(.001));
bool sashes=wA!=0&&wA!=5;
float pick=t45Sample(wCl.x,-53,-59);
vec3 tone=(!sashes?pick>.3:wA==2||wA==6?pick>.6:pick>.9)?vec3(.05,.053,.058)
:sashes&&(wA==2||wA==6?pick<.25:pick<.5)?vec3(.7,.69,.66)
:sashes&&wA!=2&&wA!=6&&pick>=.68?vec3(.105,.068,.045):vec3(.36,.37,.38);
vec2 edge=clamp((vec2(sashes?.094:.045)-q)/pa+.5,0.,1.)*clamp(q/pa+.5,0.,1.)*min(vec2(1.),.13/pa);
float at=wA==3?.13:wA==5?.1667:0.,off=(abs(inset.x-.5)-at)*mb.x,d=abs(off);
float post=clamp((.028-d)/pa.x+.5,0.,1.)*min(1.,.056/pa.x);
if(wA==1)post=max(post,clamp((.026-abs(inset.y-.64)*mb.y)/pa.y+.5,0.,1.)*min(1.,.052/pa.y));
float solid=1.-(1.-edge.x)*(1.-edge.y)*(1.-post);
float open=clamp(min(q.x/pa.x,q.y/pa.y)+.5,0.,1.);
solid*=open;
if(sashes){
float run=wqX.x*dFdx(vMapUv.x)+wqY.x*dFdy(vMapUv.x),x=run<0.?1.-inset.x:inset.x;
float behind=clamp((.5-at-x)*mb.x/pa.x+.5,0.,1.)*open;
// the front sash shades the pane behind it
view*=1.-.45*behind*(1.-S(.02,.12,(.5-at-x)*mb.x))*clear;
float net=w2<.78?behind*clear:0.;
view=mix(view,vec3(.075,.08,.085),.45*net);
wLight*=1.-.6*net;
// groove between the outer frame and the sash
float groove=1.-S(.004,.006+pa.x,abs(min(q.x,q.y)-.042));
tone*=1.-.55*groove*min(1.,.012/pa.x);
tone*=mix(1.,.72,behind*(1.-edge.x)*(1.-edge.y)*S(0.,.02,-off));
}
view=mix(view,tone*(1.-.4*hood),solid);
wRg=mix(wRg,.5,solid);
joined=solid;
wLight*=1.-solid;
}
#endif
wTrim=max(max(reveal,joined),max(bar,seal*.77)*clear);
wLight*=1.-reveal;
wWm*=1.-.985*wTrim;
}
diffuseColor.rgb=view;
}else{
if(isR<.5&&clear>.001){
float fx=max(wfw.x,.003),fy=max(wfw.y,.003);
float col=edgeX-frame;
float vert=S(-.05,.0,yd)*(1.-S(span,span+.045,yd));
float post=1.-S(.001,.04+fx,abs(col));
float line=1.-S(.001,.024+fy,min(abs(yd),abs(wFu.y-lintel)));
float within=S(-.025,.012,col);
// One profile per real opening. Below the edge the exposed metal
// folds down, with a narrower highlight and a shaded underside.
float apron=S(-.033-fx,-.019+fx,col);
float ym=-yd;
float lip=apron*(1.-S(.035,.088+fy,ym))*S(.016,.038,ym);
float cap=apron*(1.-S(.006,.012+.5*fy,abs(ym-.012)))*min(1.,.016/fy);
float cornerRun=1.-S(.006,.058+fx,abs(col+.009));
float wetEdge=S(.015,.055,ym)*(1.-S(.06,.19+.11*w2,ym));
sillProfile=vec3(cap,lip,cornerRun*wetEdge)*clear;
wTrim=max(wTrim,cap*clear);
float pocket=max(post*vert,line*within);
float middle=within*step(0.,yd)*step(wFu.y,lintel);
wTrim=max(wTrim,max(middle*.3,pocket*.5)*clear);
float relief=1.-.37*pocket;
wlC=mix(wlC,wlC*relief,clear);
wlC=mix(wlC,vec3(.054,.065,.074),middle*clear*.3);
if(wA==6||wA==5||wA==1){
float seam=1.-S(.004,.018+fy,abs(wFu.y-.055));
float lit=1.-S(.006,.022+fx,abs(col+.051));
wlC*=1.+((wA==6?.21:0.)*lit-.33*seam)*clear;
}
}
diffuseColor.rgb=wlC;
}{float fF=S(.14,.46,max(wfw.x,wfw.y));wLod=fF;
/* eveningSill */
if(uNight>.5&&wWm<.5&&isR<.5&&wLod<1.){
  float lip=1.-S(.006,.126,abs(yd+.012));
  float edge=S(-.071,.093,edgeX-frame);
  wRim=(1.-wLod)*(.044+.046*w2)*lip*edge;
}
/* /eveningSill */
if(fF>.001)diffuseColor.rgb=mix(diffuseColor.rgb,mix(wlC,mix(gBs,skT*.42,.3)*(1.-uNight*.42),.42),fF);\
}\
}\
else{\
diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));
/* roof edge */
#ifdef FACADE_RELIEF
// Heads and sills of brick windows: one piece of cast stone, no tile or brick pattern.
if(abs(vColor.r-.27)+abs(vColor.b-.215)<.004)poured=1.;
#endif
if(vR01D>9000.){
vec3 eB=vColor.rgb,eC=eB;
float eS=eB.r+eB.g+eB.b,eH=(eB.r-eB.b)/max(eS,1e-4);
wA=eH<-.055?0:eH<.018?5:eH<.048?3:eH<.088?1:eH<.125?2:4;
if(eS<(wA==0?1.07:1.25))diffuseColor.rgb*=wA==0?.42:1.;
else if(wA!=4){
float eA=.5;
// The reveals of the drawn windows already carry the finished colour.
#ifndef FACADE_RELIEF
if(wA==3)eC*=vec3(.96,.95,.92);
else{
vec4 eF=wA==0?claddingOf(eB):finishOf(eB);
eC=eF.rgb;
eA=eF.a;
}
#endif
diffuseColor.rgb=eC*(.94+.08*pxH(vec2(floor(wU*1.4),wB.x)));
wRg=wA==3?.84:mix(.74,.42,eA);
wMt=.24*step(.9,eA);
}
}
/* /roof edge */
vec3 pC=vColor.rgb;\
if(vR01D<5000.){\
int rA;\
vec3 rC=r12Rg(pC,wCl.x,vR01W.y-vR01D,rA);\
if(rA>0){\
diffuseColor.rgb*=rC/max(pC,vec3(.02));\
pC=rA==1?vec3(.5):rC;\
}\
}\
if(uR01Fac>.5&&(pC.r-pC.b)/max(pC.r+pC.g+pC.b,1e-4)>=.125){\
wBk=brickTone(pC);\
diffuseColor.rgb*=wBk/max(pC,vec3(.02));\
diffuseColor.rgb=r02Brk(diffuseColor.rgb,wqM,wqX,wqY);\
wQb=1.;\
}\
else if(uR01Fac>.5)diffuseColor.rgb*=r02Pl(wqM,wqX,wqY);
/* workshop front */
// The street side of a workshop comes in three flat colours: the bays, the band above them and the posts between.
// Read the bays as roller shutters (about two walls in three) or cement render. Which one, its paint and its rust
// are estimated. They follow the plane of the wall, so the posts and the band agree with their bays.
vec3 fc=vColor.rgb;
float bay=1.-step(.004,abs(fc.r-.2)+abs(fc.b-.22)),band=1.-step(.004,abs(fc.r-.5)+abs(fc.g-.5)+abs(fc.b-.48)),post=1.-step(.004,abs(fc.r-.03)+abs(fc.b-.03));
bool front=vR01D>9000.&&abs(rN.y)<.1&&bay+band+post>.5,blank=vR01D<5000.&&wfw.x<1e-5&&wfw.y>1e-5&&!(wQb>.5);
if(front||blank){
vec2 at=vec2(wU,vR01W.y),fw=vec2(length(vec2(wqX.x,wqY.x)),length(vec2(wqX.y,wqY.y)));
float px=max(max(fw.x,fw.y),1e-4),plane=dot(vR01L.xz,rN.xz),k=trN(vec2(plane*.37,3.));
if(front&&k>.4){
float t=trN(vec2(plane*.29+9.,1.)),g=trN(at*vec2(.7,.45)+k*31.),r=trN(at*vec2(8.3,1.7)+5.)*.6+trN(at*vec2(23.,7.))*.4;
vec3 paint=mix(vec3(.36,.365,.355),vec3(.43,.405,.33),S(.36,.38,t));
paint=mix(mix(paint,vec3(.17,.235,.205),S(.52,.54,t)),vec3(.185,.222,.255),S(.66,.68,t));
float worn=S(.56,.80,g*.5+r*.5);
if(bay>.5){
// Slats 75 mm high: a rounded face, a dark lap under each. They melt into their mean before they alias.
float s=fract(at.y/.075),a=fw.y/.075,near=1.-S(.30,.75,a);
float lap=1.-S(.10,.16+a,min(s,1.-s));
slatN=(s-.5)*.9*near*(1.-lap);
paint*=mix(.86,(.82+.30*s)*(1.-.52*lap),near);
worn=clamp(worn*(.55+.45*lap)+.45*lap*near*S(.4,.7,g*.6+r*.4),0.,1.);
wRg=mix(.48,.86,worn);
wMt=.30*(1.-worn);
}else{
float seam=abs(fract(at.x/2.4+k*5.)-.5)*2.4,w=.004+px*.6;
paint=mix(paint,vec3(.40,.40,.38),.35)*(post>.5?.62:1.04)*(1.-band*.4*S(1.2-w*1.5,1.2-w*.5,seam)*min(1.,.012/px));
wRg=.6;
wMt=.2;
}
diffuseColor.rgb=mix(paint*(.88+.24*g),vec3(.105,.058,.034)*(.7+.6*r),worn*(bay>.5?.55:.28));
wTrim=1.;
}else{
if(front){
diffuseColor.rgb*=(bay>.5?vec3(.255,.253,.242):band>.5?vec3(.37,.36,.34):vec3(.17,.167,.16))/max(fc,vec3(.02));
}
poured=1.;
// Bright gables are mostly repainted apartment blocks: keep them cleaner.
diffuseColor.rgb*=mix(vec3(1.),cementWear(at,px,k),front?1.:1.-.6*S(.55,.68,fc.b));
if(blank)diffuseColor.rgb*=1.-vec3(.24,.26,.30)*(1.-S(.05,.25+.7*trN(vec2(at.x*2.3,7.)),vR01D));
}
}
/* /workshop front */
/* parking bay */
// The open ground floor of a villa: the worker draws one sheet and gives the height of the ground along it in uv.x.
// Look through the sheet into a bay 4.6 m deep: concrete floor with stall lines and wheel stops, a rendered back wall
// with the lit entrance door, letter boxes and meters, columns with yellow and black corner guards, a slatted ceiling
// with a pipe and slim LED tubes, a car in about every other stall. Daylight comes in from the street side only:
// wBn and wBh hand the surface found here to the normal stage, which keeps the sun off whatever the storey above shades.
// Layout, cars and colours are estimated; nothing here is measured.
if(wfw.y<1e-4&&abs(vR01D-2.)<.01&&abs(vMapUv.y-.06)<1e-3&&abs(vMapUv.x-.06)>1e-4&&abs(vColor.r-vColor.g)<.003&&abs(vColor.b/max(vColor.r,1e-3)-1.053)<.02){
// The window branch above did not run for this sheet, so the view ray is made here.
wEye=normalize(cameraPosition-vR01W);
vec3 dr=vec3(-dot(wEye,wT),-wEye.y,max(dot(wEye,rN),.02)),po=vec3(wU,clamp(vR01W.y-vMapUv.x-.16,.0,2.55),0.);
// The floor follows the street: lean the whole bay with it, so lines, stops and cars stand on the slope.
float du=abs(wqX.x)>abs(wqY.x)?wqX.x:wqY.x,rise=abs(wqX.x)>abs(wqY.x)?dFdx(vMapUv.x):dFdy(vMapUv.x);
if(abs(du)>1e-6)dr.y-=clamp(rise/du,-.35,.35)*dr.x;
float far=4.6/dr.z,fl=dr.y>0.?(2.56-po.y)/dr.y:-po.y/min(dr.y,-1e-4),th=min(far,fl);
vec3 hp=po+dr*th,nn=vec3(0.,0.,-1.),c;
float px=max(length(vec2(wqX.x,wqY.x)),1e-4)*(1.+hp.z*.12),pl=dot(vR01L.xz,rN.xz),em=0.,glow=0.;
float kin=fract(sin(floor(pl*.7)*7.1)*913.7),way=floor(kin*4.),wall=fract(kin*37.);
float cell=floor(hp.x/2.5),lx=hp.x-(cell+.5)*2.5,turn=mod(cell-way,4.);
if(far<fl){
float n=trN(hp.xy*vec2(1.3,.8)+pl);
c=(wall<.45?vec3(.52,.51,.48):wall<.8?vec3(.40,.385,.35):vec3(.30,.31,.32))*(.80+.28*n);
c*=1.-.30*(1.-S(1.02-px,1.02+px,hp.y));
c*=.55+.45*S(.0,.35,hp.y+.12*n);
// Conduit under the ceiling and a drain pipe.
c*=1.-.45*(1.-S(.03,.03+px,abs(hp.y-2.28)));
c=mix(c,vec3(.46,.46,.44)*(1.-.5*S(.02,.055,abs(lx+1.02))),(1.-S(.055,.055+px,abs(lx+1.02)))*step(.5,turn));
if(turn<.5){
// The way in: stone surround, aluminium door with a pane, letter boxes beside it.
float ax=abs(lx+.25);
c=mix(c,vec3(.20,.195,.185)*(.9+.2*n),(1.-S(.80-px,.80+px,ax))*(1.-S(2.38-px,2.38+px,hp.y)));
if(ax<.52&&hp.y<2.1){
float rim=min(min(.52-ax,2.1-hp.y),min(ax+.03,hp.y));
float pane=S(.05-px,.05+px,rim);
c=mix(vec3(.34,.35,.36),vec3(.10,.095,.08)*(.7+.5*S(.3,1.9,hp.y)),pane);
c=mix(c,vec3(.55),(1.-S(.02,.02+px,abs(ax-.12)))*(1.-S(.45-px,.45+px,abs(hp.y-1.1))));
glow=pane*(.35+.65*S(.1,1.9,hp.y));
}
vec2 lb=vec2(lx-.86,hp.y-1.35),lg=abs(fract(lb/vec2(.24,.15))-.5)*vec2(.24,.15);
if(abs(lb.x)<.24&&abs(lb.y)<.30)c=mix(vec3(.10),vec3(.50,.51,.52),S(-px,px+.004,min(.112-lg.x,.066-lg.y))*(1.-.6*step(lg.y,.012)*step(lg.x,.07)));
em=(1.-S(.17,.17+px,length(vec2(lx+.25,(hp.y-2.27)*2.))))*.8;
c=mix(c,vec3(.75,.74,.70),em);
}else if(turn<1.5){
// Row of meters in grey cases.
vec2 mb=vec2(lx+.1,hp.y-1.55),mg=vec2(abs(fract(mb.x/.36)-.5)*.36,abs(mb.y));
if(abs(mb.x)<.72)c=mix(c,mix(vec3(.44,.45,.44),vec3(.06,.07,.07),(1.-S(.075-px,.075+px,length(vec2(mg.x,mb.y-.05))))),S(-px,px,min(.135-mg.x,.20-mg.y)));
}
}else if(dr.y>0.){
nn=vec3(0.,-1.,0.);
c=vec3(.50,.50,.47)*(1.-.45*(1.-S(.012,.012+px*1.5,abs(fract(hp.z/.3)-.5)*.3))*min(1.,.03/px));
c=mix(c,vec3(.36,.36,.35)*(1.15-6.*abs(hp.z-3.1)),(1.-S(.06,.06+px,abs(hp.z-3.1))));
em=(1.-S(.62-px,.62+px,abs(hp.x-(floor(hp.x/5.)+.5)*5.)))*(1.-S(.045,.045+px,abs(hp.z-1.9)));
c=mix(c,vec3(.80),em);
}else{
nn=vec3(0.,1.,0.);
float gr=trN(hp.xz*.9+pl);
// Where the pavement lies lower, the edge of the slab shows.
bool lip=vR01W.y-vMapUv.x<.155;
c=vec3(.27,.265,.25)*(.72+.5*gr);
c=mix(c,vec3(.58,.58,.55)*(.75+.3*gr),(1.-S(.055,.055+px*1.5,1.25-abs(lx)))*(lip?0.:.85)*min(1.,.05/px));
if(lip)nn=vec3(0.,0.,-1.);
c*=1.-.45*S(.55,.8,trN(hp.xz*vec2(1.7,1.3)+9.));
c*=.6+.4*(1.-S(4.0,4.6,hp.z));
}
// Wheel stops: two rubber blocks a stall, 11 cm high.
vec3 qp=po+dr*(3.86/dr.z);
float qc=floor(qp.x/2.5);
bool stop=qp.y>0.&&qp.y<.11;
if(!stop&&nn.y>.5&&hp.z>3.86&&hp.z<4.02){stop=true;qp=hp;}
if(stop&&mod(qc-way,4.)>.5&&abs(abs(qp.x-(qc+.5)*2.5)-.55)<.27&&3.86/dr.z<th+.3){
th=qp.z/dr.z;hp=qp;em=glow=0.;
c=mix(vec3(.03),vec3(.60,.42,.04),step(.5,fract(qp.x*5.)));
}
// Column on every second stall line, near the back, with foam guards that wrap its corners down to the floor.
vec3 ci=1./(abs(dr)+1e-4)*sign(dr+1e-6),cl=po-vec3(floor((po.x+dr.x/dr.z*3.4)/5.+.5)*5.,0.,3.6);
if(nn.y>.5&&hp.z>3.)c*=.55+.45*S(.2,.55,max(abs(hp.x-floor(hp.x/5.+.5)*5.),abs(hp.z-3.6)));
vec2 ca=(vec2(-.22)-cl.xz)*ci.xz,cb=(vec2(.22)-cl.xz)*ci.xz,cn=min(ca,cb),cx=max(ca,cb);
float ct=max(cn.x,cn.y);
if(ct>0.&&ct<min(cx.x,cx.y)&&ct<th){
th=ct;hp=po+dr*ct;em=glow=0.;
vec3 g=cl+dr*ct;
bool face=cn.y>cn.x;
nn=face?vec3(0.,0.,-1.):vec3(-sign(dr.x),0.,0.);
c=vec3(.50,.49,.46)*(.85+.2*trN(hp.xy*vec2(3.,1.1)));
float side=.22-abs(face?g.x:g.z);
c=mix(c,mix(vec3(.02),vec3(.72,.47,.02),S(.5-px*3.,.5+px*3.,abs(fract((hp.y+side)*2.6)-.5)*2.)),(1.-S(.095,.095+px,side))*(1.-S(1.2,1.2+px,hp.y)));
}
// Cars: a body and a cabin, convex shapes cut from boxes. The nearer hit wins. Most stand nose out.
float id=floor(po.x/2.5+dr.x/dr.z*.55/2.5);
for(int q=0;q<2;q++){
float stall=id+(q==0?0.:sign(dr.x+1e-5)),h=fract(sin(stall*41.3+floor(pl*.7)*17.7)*4375.85);
if(h>.55||mod(stall-way,4.)<.5)continue;
bool nose=fract(h*131.)<.62;
vec3 o=po-vec3((stall+.5)*2.5+(h-.27)*.4,0.,.40),fg=o+dr*th;
if(hp.y<.02)c*=1.-.88*(1.-S(.70,1.08,abs(fg.x)))*(1.-S(1.95,2.45,abs(fg.z-2.05)));
float tone=fract(h*57.3);
vec3 body=tone<.34?vec3(.68,.68,.66):tone<.52?vec3(.022,.023,.026):tone<.72?vec3(.15,.155,.165):tone<.86?vec3(.38,.39,.40):tone<.93?vec3(.03,.05,.11):tone<.97?vec3(.17,.028,.025):vec3(.25,.23,.19);
for(int k=0;k<2;k++){
vec3 lo=k==0?vec3(-.90,0.,0.):vec3(-.80,.86,.2),hi=k==0?vec3(.90,.93,4.1):vec3(.80,1.46,nose?3.9:3.0);
vec3 a=(lo-o)*ci,b=(hi-o)*ci,n=min(a,b),x=max(a,b);
float t0=max(max(n.x,n.y),n.z),t1=min(min(x.x,x.y),x.z);
vec3 m=n.z>=max(n.x,n.y)?vec3(0.,0.,-1.):n.y>n.x?vec3(0.,-sign(dr.y),0.):vec3(-sign(dr.x),0.,0.);
// Rounded corners and top edge of the body; leaning sides and windscreen of the cabin.
for(int j=0;j<4;j++){
if(j==3&&(k==1||!nose))continue;
vec4 f=k==0?(j==3?vec4(0.,.97,-.243,.672):j==2?(nose?vec4(0.,.80,-.60,.515):vec4(0.,.90,-.436,.72)):vec4(j==0?.80:-.80,0.,-.60,.63)):(j==2?(nose?vec4(0.,.829,-.56,.214):vec4(0.,.544,-.84,.28)):vec4(j==0?.92:-.92,.39,0.,1.087));
float dn=dot(f.xyz,dr),t=(f.w-dot(f.xyz,o))/(abs(dn)<1e-5?1e-5:dn);
if(dn<0.){if(t>t0){t0=t;m=f.xyz;}}else t1=min(t1,t);
}
if(t0<0.||t0>t1||t0>th)continue;
vec3 g=o+dr*t0;
bool back=m.z<-.3,top=m.y>.85;
float wheel=min(length(g.yz-vec2(.32,.78)),length(g.yz-vec2(.32,3.3)));
// Under the sill only the tyres are solid.
if(k==0&&g.y<.22&&(back?abs(g.x)<.62:wheel>.32))continue;
th=t0;hp=po+dr*t0;em=glow=0.;nn=m;
c=body*(.9+.15*g.y);
// Paint and glass mirror the bright street.
float sheen=.05+.10*S(.2,.95,g.y)*max(0.,m.y-m.z*.4);
if(k==1&&m.y<.85){
float post=back?max((1.-S(.07-px,.07+px,(1.087-.39*g.y)/.92-abs(g.x))),S(1.40-px,1.40+px,g.y)):max(S(1.37-px,1.37+px,g.y),(1.-S(.05,.05+px,abs(g.z-1.75))));
c=mix(vec3(.03,.036,.042)+vec3(.09,.10,.11)*S(.9,1.45,g.y),c,post);
}else c+=sheen*vec3(.9,.97,1.);
if(k==0&&back){
float ax=abs(g.x);
c*=1.-.6*(1.-S(.008,.008+px,abs(g.y-(nose?.27:.60))))*min(1.,.01/px);
if(nose){
c=mix(c,vec3(.02),(1.-S(.46-px,.46+px,ax))*(1.-S(.07-px,.07+px,abs(g.y-.49))));
float lens=min(min(ax-.50,.86-ax),.062-abs(g.y-.55-.07*(ax-.5)));
c=mix(c,mix(vec3(.05,.055,.06),vec3(.75,.78,.82),S(.012,.03+px,lens)*S(.52,.60,ax)),S(-px,px,lens));
}else c=mix(c,vec3(.34,.018,.014),S(-px,px,min(ax-.50,.08-abs(g.y-.72))));
c=mix(c,vec3(.72),S(-px,px,min(.26-ax,.055-abs(g.y-(nose?.36:.50)))));
c=mix(c,vec3(.022),1.-S(.27-px,.27+px,g.y));
}
if(k==0&&!back&&!top){
c=mix(c,vec3(.015),(1.-S(.36-px,.36+px,wheel)));
c=mix(c,vec3(.34),(1.-S(.20-px,.20+px,wheel))*.8);
}
}
}
// Daylight is what each surface sees of the opening: walls that face the street get most, floor and ceiling fade fast.
float zz=hp.z+.8,open=1.25/sqrt(zz*zz+1.6);
float sky=.13+.87*min(1.,max(-nn.z,0.)*open+abs(nn.x)*.55*open+abs(nn.y)*(nn.y>0.?1.:.62)*(1.-zz/sqrt(zz*zz+6.)));
// After dark the ceiling tubes burn in about half of the bays, the lamp over the door in all.
vec3 tube=hp-vec3((floor(hp.x/5.)+.5)*5.,2.5,1.9),door=vec3(mod(hp.x-(way+.4)*2.5+5.,10.)-5.,hp.yz-vec2(2.1,4.2));
tube.x=max(abs(tube.x)-.6,0.);
float on=step(.5,fract(kin*11.));
diffuseColor.rgb=c*sky;
wLight=uNight*(on*vec3(.88,.96,1.)*c*1.2/(.7+dot(tube,tube)*.8)+vec3(1.,.80,.52)*(c*.55/(.5+dot(door,door)*1.3)+glow*.40)+em*(dr.y>0.&&nn.y<-.5?on*vec3(1.,1.05,1.1):vec3(1.,.84,.60))*1.1);
wBn=nn;wBh=hp;
wRg=.9;wTrim=1.;
}
/* /parking bay */
}\
}
#endif
if(rRf>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(surfaceRead(tR01Colour,vec3(rfU,0.),rfX,rfY).r/0.1128),rRf);\
if(rPl>.001)diffuseColor.rgb=mix(diffuseColor.rgb,(surfaceRead(tR01Colour,vec3(wlU,1.),wlX,wlY).rgb/0.1091)*mix(vec3(.23,.225,.22),vColor.rgb*.62,.25),rPl);\
rCo=uR01Fac*S(.9,.97,rN.y)*step(9000.,vR01D)*(1.-rRf)*(1.-tG);\
if(rCo>.001){\
vec3 vC=vColor.rgb;\
float cL=pow(r02At(rqM,vec2(0.,.5),rqX,rqY,.41),2.2),cM=S(.3,.7,trN(r03(vR01L.xz,.06,1024.)+3.7)),cG=S(.012,.035,vC.g-max(vC.r,vC.b)),cW=S(.19,.34,cL)*(.35+.65*cM);\
vec3 cB=diffuseColor.rgb*(1.+(.3+.2*cM)*(clamp(cL/.1362,.5,1.8)-1.))*(1.+.12*cW*(1.-cG));\
float cK=cW*cG*.75;\
diffuseColor.rgb=mix(diffuseColor.rgb,mix(cB,vec3(.28,.28,.27)*(.85+.3*clamp(cL/.3,0.,1.5)),cK),rCo);\
rRg=mix(mix(.86,.62,cG),.88,cK);\
}\
{\
float rH=step(9000.,vR01D)*(1.-rRf)*(1.-tG),rT=S(.9,.97,rN.y)*rH;rH*=S(.5,.7,rN.y);\
if(rH>.001){\
vec2 rl=vR01L.xz;\
float rB=trN(rl*.17+7.7),rC=trN(rl*.29),rQ=trN(rl*.07+vec2(3.1,9.4))*.65+rC*.35,rG=trN(rl*.6+2.);
float rM=trN(rl*.045+1.3)*.6+rB*.4,rS=S(.5,.8,rQ),rP=rG*.5+trN(rl*2.1)*.5;
/* flat roof wear */
// Painted hip roofs (rH) fade the same way, without the standing water.
// Urethane membrane (green or oxide red): it chalks and fades in the sun, is rolled again in patches, and
// keeps a tide line of dust where rain stood. How far gone each roof is follows its own colour (estimated).
vec3 rc=vColor.rgb,c=diffuseColor.rgb*(.86+.28*rM)*(.93+.14*rP);
float px=2.56*max(length(rqX),length(rqY)),near=1.-S(.12,.6,px);
float coat=max(S(.012,.035,rc.g-max(rc.r,rc.b)),S(1.6,2.2,rc.r/max(rc.g,.01)));
float age=.5+.5*sin(rc.g*150.),L=dot(c,vec3(.2126,.7152,.0722));
c=mix(c,vec3(L)*vec3(1.16,1.15,1.08),coat*(.24+.20*age+.30*rS));
float aa=.012+px*.3,patch_=rB*.8+rG*.2;
float fresh=S(.60-aa,.60+aa,patch_)*(1.-.6*age);
c*=1.-coat*fresh*vec3(.26,.19,.21);
float tide=1.-S(.012,.03+aa,abs(rQ-.60)),pool=S(.59,.66,rQ);
c*=1.-vec3(.17,.19,.23)*pool*rT;
c+=(vec3(.055,.052,.044)+.10*L)*tide*(.35+.65*rP)*near*rT;
diffuseColor.rgb=mix(diffuseColor.rgb,c,rH);
/* /flat roof wear */
rRg=mix(rRg,.95,rS*rT);\
}\
}\
float wD=wFinish*step(-.5,vR01D)*(1.-step(.45,abs(rN.y))),wUp=S(.55,.9,rN.y),wSp=uWet*max(wUp,wD*(1.-S(0.,2.5,vR01D))),wSn=trN(r03(vR01L.xz,.14,1024.)),wS=uSnow*wUp*(.75+.25*wSn);\
if(wD>.5&&(vR01D<5000.||vR01D>9000.)){\
float wu=dot(vR01L,wT),sk=trN(vec2(wu*.9,vR01W.y*.045))*.65+trN(vec2(wu*3.1+5.,vR01W.y*.11))*.35;\
diffuseColor.rgb*=mix(.84,1.,S(0.,22.,max(vR01D,0.)))*(1.-(.15-.11*wWm)*S(.45,.85,sk));
// Rain carries roof dust over the coping: thin dark runs on the band above the top floor.
if(vR01D>9000.){
float run=trN(vec2(wu*5.3+2.,vR01W.y*.17))*S(.2,.75,trN(vec2(wu*.31+4.,1.5))),fine=1.-S(.05,.2,length(vec2(wqX.x,wqY.x)));
diffuseColor.rgb*=1.-vec3(.23,.24,.26)*mix(.25,S(.32,.75,run*.6+sk*.4),fine);
}
}\
diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,mix(mix(.68,.9,uNight),1.,S(0.,1.35,max(vR01D,0.))),wD)*mix(1.,.78-.07*trN(r03(vR01L.xz,3.,1024.)+vR01W.y*.3),wSp*(1.-.35*uNight)),WSN*(.94+.12*wSn),wS);\
if(tG>.5)discard;
/* masonry */
float stBase=max(0.,vR01D);
vec2 stAxis=abs(rN.x)>abs(rN.z)?vec2(0.,1.):vec2(1.,0.);
vec2 stFacade=vec2(dot(vR01L.xz,stAxis),vR01L.y);
vec2 stFX=dFdx(stFacade),stFY=dFdy(stFacade);
float stFoot=max(length(stFX),length(stFY));
vec2 wallSlope=vec2(0.);
float stMix=0.,stRough=.8,stRelief=0.;
if(wD>.5&&wWm<.99&&uExterior>.5&&stFoot<.065){
float seed=trH(vec2(float(wCl.x),floor(vColor.r*83.)));
float id;
if(rPl>.5)id=seed<.52?4.:5.;
else if(wQb>.5)id=seed<.64?0.:1.;
else if(wQt>.5)id=seed<.48?2.:3.;
else if(poured>.5)id=6.;
else if(wA==0){float a=claddingOf(vColor.rgb).a;id=a>.9?8.:a>.4?4.:3.;}
else if(wKind>=0.)id=wKind>.7?8.:4.;
else if(wA==6)id=8.;
else id=seed<.33?9.:(seed<.66?6.:3.);
float k=id==0.?.53125:id==1.?.71875:id==3.?1.09375:id==4.?.84375:id==5.?1.25:(id==6.||id==7.?.25:1.);
stMix=(1.-S(.012,.052,stFoot*max(1.,k)))*(1.-wWm)*(1.-wS)*(1.-wTrim);
// Further away the scan is gone, but the slab joints still draw a faint grid. Their share of a pixel sets how dark they are.
if(id==4.&&stMix<.99){
vec2 slab=stFacade*vec2(.875,1.75)+vec2(seed,.06),cut=min(fract(slab),1.-fract(slab))/vec2(.875,1.75);
vec2 px=max(vec2(length(vec2(stFX.x,stFY.x)),length(vec2(stFX.y,stFY.y))),vec2(.004));
vec2 line=(1.-S(px*.4,px,cut))*min(vec2(1.),.011/px);
float far=(1.-stMix)*(1.-S(.045,.065,stFoot))*(1.-wWm)*(1.-wTrim)*(1.-wS);
diffuseColor.rgb*=1.-far*(.7*max(line.x,line.y)-.14*(trH(mod(floor(slab),vec2(7168.,14336.))+1.3)-.5));
}
if(stMix>.001){
vec2 finish=exteriorCell(id,stFacade*k,stFX*k,stFY*k);
float relief=finish.r-.502;
stRelief=relief*(id<2.?.032:.016);
stRough=finish.g;
vec3 body=diffuseColor.rgb;
if(rPl>.5)body=mix(body,mix(vec3(.20,.195,.19),vColor.rgb*.60,.35),.80);
else if(wQb>.5)body=mix(body,wBk*vec3(.88,.82,.79),.84);
else if(wQt>.5)body=mix(body,wBk,.74);
vec3 finishColor=body*max(.38,1.+relief*(wQt>.5?1.:id<6.?2.75:1.85));
if(id<2.)finishColor=mix(finishColor,vec3(.45,.414,.374),S(.17,.31,relief));
// Pores, mineral flecks and vertical weathering follow the same
// scanned coordinates, including the dominant-axis frame on side walls.
vec2 panelRate=id==4.?vec2(.875,1.75):id==7.?vec2(.5,.625):vec2(.75,1.);
vec2 panel=stFacade*panelRate+vec2(seed,.06);
vec2 panelID=mod(floor(panel),8192.*panelRate);
if(uCladding>.5){
// Preserve contiguous brick courses. Granite can change at panel cuts.
// Quantised metres per repeat avoid a pop when the 8192 m anchor moves.
bool brick=id<2., stone=id==4.||id==5., render=id==6.||id==9.||id==3.;
vec2 tile=brick?vec2(0.,1.):stone?vec2(1.):render?vec2(0.):vec2(1.,0.);
float scale=brick?1.:stone?.43505859375:render?.5:.462890625;
vec2 phase=vec2(seed,fract(seed*13.7));
if(id==4.)phase+=vec2(trH(panelID+1.3),trH(panelID+8.1));
SurfaceSample finishScan=readScan(tile,stFacade*scale+phase,stFX*scale,stFY*scale);
float influence=(1.-S(.018,.06,stFoot))*(wQt>.5?.28:1.);
vec3 mineral=clamp(finishScan.tint*finishScan.tint,.24,2.45);
vec3 base=brick?mix(body,vec3(.255,.142,.1),.5):body;
if(brick){
base=mix(base,vec3(.34,.295,.257),.55*S(1.32,2.45,mineral.b));
mineral=clamp(mix(vec3(1.),mineral,.59),.56,1.46);
}
finishColor=mix(finishColor,base*mineral,influence*(brick?.96:stone?.90:.77));
wallSlope=finishScan.slope*influence*(brick?1.22:.92);
stRelief*=1.-.95*influence;
stRough=mix(stRough,(stone?.56:brick?.76:.79)+finishScan.rough,influence);
}else if(uScans>.5&&id>=4.&&id!=5.){
vec2 rate=id==8.?vec2(.5,.375):vec2(.5);
// Change the texture origin at actual panel cuts. Mortar hides the
// discontinuity while uninterrupted render keeps a continuous sample.
vec2 shift=id==6.||id==9.?vec2(seed):vec2(trH(panelID+1.3),trH(panelID+8.1));
SurfaceSample cement=readScan(vec2(1.,0.),stFacade*rate+shift,stFX*rate,stFY*rate);
float amount=(id==4.?.31:id==8.?.48:.62)*(1.-S(.014,.047,stFoot));
vec3 grain=mix(vec3(dot(cement.tint,vec3(.25,.6,.15))),cement.tint,.72);
finishColor*=mix(vec3(1.),clamp(grain*grain,.39,1.78),amount);
wallSlope=cement.slope*amount;
stRough+=amount*(cement.rough+.28*(1.-grain.g));
}
// Split granite, precast panels and ribbed concrete. Only the opaque
// material gets joints. Existing brick and mosaic courses keep their scale.
if(id==4.||id==7.||id==8.){
vec2 cell=panelID;
vec2 uv=fract(panel);
vec2 edge=min(uv,1.-uv)/panelRate;
float joint=min(edge.x,edge.y);
float aw=max(.001,.5*length((edge.x<edge.y?vec2(stFX.x,stFY.x):vec2(stFX.y,stFY.y))));
float width=id==4.?.005:.009;
float grout=(1.-S(width-aw,width+aw,joint))*min(1.,width/aw);
float bevel=1.-S(width,width+.016+aw,joint);
float cut=trH(cell)-.5;
float tint=trH(cell+3.7)-.5;
float drip=trN(vec2(stFacade.x*4.,mod(cell.y,1024.)));
float trail=S(.48,.88,drip)*(1.-S(.01,.64,1.-uv.y));
// Break the uniform grey with stone grain and oxidised vertical runs.
finishColor*=vec3(1.+.14*tint,1.+.044*tint,1.-.08*tint)*(1.+.21*cut);
finishColor*=1.-trail*vec3(.18,.21,.24);
// Opposed bevels catch different light at each panel joint.
vec2 dir=sign(.5-uv);
vec2 normalCut=edge.x<edge.y?vec2(dir.x,0.):vec2(0.,dir.y);
float flank=bevel*(1.-grout)*min(1.,.014/aw);
wallSlope-=normalCut*.49*flank;
finishColor*=1.-.64*grout-.13*bevel-.17*flank*normalCut.y;
stRelief-=.007*bevel+.003*grout;
stRough+=.13*cut+.18*grout+.08*trail;
}
// Low-frequency exposure remains legible when the scan mips out.
float weathering=trN(stFacade*vec2(1.25,.25)+seed*31.);
float erosion=trN(stFacade*vec2(13.,.75)+seed*11.);
float runoff=sillProfile.z*S(.21,.82,erosion*.67+weathering*.33);
finishColor*=1.+(.28*weathering+.095*erosion-.1875)*(id<2.?.46:1.);
finishColor*=1.-vec3(.41,.46,.49)*runoff;
stRough+=.13*runoff+.11*(weathering-.5);
if(uTrace>1.5){
// Wind-driven rain follows cap ends and panel edges. Porous mortar
// darkens more than a sealed slab and retains a rougher finish.
float seam=min(fract(panel.x),1.-fract(panel.x))/panelRate.x;
float bead=1.-S(.004,.023+stFoot,seam);
float dirt=trN(vec2(stFacade.x*5.,stFacade.y*.375)+seed*17.);
float wick=S(.31,.83,.68*dirt+.32*erosion);
float splash=1.-S(.09,.52+.41*weathering,stBase);
float wet=uWet*clamp(.22+.58*wick+.34*splash+.51*runoff+.34*bead,0.,1.);
float absorb=S(.42,.86,stRough);
finishColor*=1.-vec3(.16,.18,.19)*(bead*wick+splash*.74)
-wet*(.15+.23*absorb);
stRough=mix(stRough,.28+.22*absorb,wet);
wallSlope+=vec2((dirt-.5)*.16,(erosion-.5)*.06)*(wet+.38)*wick;
}
diffuseColor.rgb=mix(diffuseColor.rgb,finishColor,stMix*(1.-.30*wSp));
}
if(stBase<3.6){
vec2 q=vec2(stFacade.x*.25,stBase*.25);
float patina=trH(vec2(mod(floor(q.x),2048.)*.703125,13.+stAxis.x*31.));
float mark=10.+floor(patina*6.);
float stretch=mix(1.,1.55,fract(patina*19.))*(mark==10.||mark==13.?1.75:1.);
float span=mark==11.?1.65:1.;
vec2 uv=vec2((fract(q.x)-.5)*span+.5,q.y*stretch*span);
float edge=abs(uv.x-.5);
float contact=.32*(1.-S(0.,.48,stBase));
float fade=(1.-S(.38,.49,edge))*(1.-S(.74,.89,uv.y));
vec2 scale=vec2(.25,.25*stretch)*span;
float stain=exteriorCell(mark,uv,stFX*scale,stFY*scale).r*fade;
vec3 aged=mark==11.?mix(diffuseColor.rgb,vec3(.55,.53,.48),stain*.19):
diffuseColor.rgb*(1.-stain*(mark==14.?vec3(.87):vec3(.49,.42,.53)));
diffuseColor.rgb=mix(diffuseColor.rgb,aged*(1.-contact),stMix);
}
}
wQb*=1.-stMix;
wQt*=1.-stMix;
/* /masonry */
/* sillEdge */
diffuseColor.rgb*=1.-.58*sillProfile.y;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.38,.39),.85*sillProfile.x);
/* /sillEdge */
