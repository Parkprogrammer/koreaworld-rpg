// Imported by the chunk worker only for KP cells with mapped commercial use.
// The category sign, windows and setback are estimates. No shop simulation.
import homes from './north-homes.js';
import { counters } from './north-shops.js';

const { min,max,round,fround,hypot,abs,cos,sin,PI }=Math;
const address=(x,z)=>x*16777216+z;
const panels=new Map();
for(const [,,rows] of counters)for(const row of rows)panels.set(address(row[0],row[1]),row);
const names={
  meal:'식당', goods:'잡화상점', shop:'상점', department:'백화점', food:'식료품',
  fish:'수산물', meat:'고기상점', fruit:'남새상점', drink:'청량음료점', cloth:'조선옷점',
  photo:'사진관', flower:'꽃상점', pharmacy:'약국', barber:'리발관', cafe:'차집',
  book:'책방', foreign:'외국문책방',
};

export default Object.assign(draw,homes);

function draw(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette) {
  const p=b.pts;
  const row=detail && panels.get(address(round(p[0]*10),round(p[1]*10)));
  if(!row || row[2]!==round(p[2]*10) || row[3]!==round(p[3]*10))
    return homes(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette);
  // Keep the existing roof, collision and glass paths. A visible entrance
  // replaces the generic house door only on the chosen street wall.
  const counter={edge:abs(row[4])-1,ceiling:top-.2};
  const done=homes(b,wall,detail,coll,base,top,height,box,quad,earcut,ax,az,a0,w0,a1,w1,palette,counter);
  if(counter.edge*2<p.length)front(p,row,counter,detail,height,quad,box);
  return done;
}

// Original block lettering on an 18 unit grid. Ink is actual geometry in
// the detail mesh so the labels follow oblique, curved and stepped streets.
function oval(x,y,w,h) {
  return Array.from({length:13},(_,i)=>[x+w*cos(PI*i/6),y+h*sin(PI*i/6)]).flat();
}
const tailG=[3,12,15,12,15,17],tailN=[3,12,3,17,15.5,17];
const tailM=[3,12,15,12,15,17,3,17,3,12],tailO=oval(9,14.3,5.5,2.8);
const tailB=[[3,11.5,3,17,15,17,15,11.5],[3,14,15,14]];
const tailL=[[3,11,15,11,15,14,3,14,3,17,15.5,17]];
const a=[13,1,13,9.4],aBar=[13,5,17.4,5],i=[15,1,15,9.4];
const flat=[1,9,17,9],u=[1,8,17,8],stem=[9,8.3,9,11];
const si=[[5,1.2,4.6,4.8,1.3,9],[4.7,4.7,9.1,8.6]];
const ji=[[1,1.9,9.4,1.9],[5.5,2,4.5,5.4,1,9],[4.7,5,9.6,8.7]];
const eye=[1.6,2,7,2,7,5.4,1.6,5.4,1.6,9,7,9];
const glyphs={
  식:[...si,i,tailG],
  당:[[9,1.9,1.9,1.9,1.9,8.7,9.3,8.7],a,aBar,tailO],
  차:[[3.6,1.2,7.6,1.2],[1,4.6,10.2,4.6],[5.7,4.6,5.3,9.4,1,15.3],[5.3,9.3,10.2,14.4],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  집:[...ji,i,...tailB],
  약:[oval(5.2,5.4,3.9,3.9),a,[13,3,17,3],[13,7.3,17,7.3],tailG],
  국:[[3,1.6,14.6,1.6,14.2,7],u,stem,tailG],
  사:[[5.2,2,4.8,9.1,1,15],[4.8,9.1,10,14.7],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  진:[...ji,i,tailN],
  관:[[1.1,1.8,9.3,1.8,8.9,7.1],[.8,10,10.6,9.3],[4.5,6,4.5,9.5],[13.1,1,13.1,12],[13.1,6.1,17.3,6.1],tailN],
  리:[[1.4,2.3,9.6,2.3,9.6,8.6,1.4,8.6,1.4,15.2,10.7,14.5],[15.2,1,15.2,17]],
  발:[[1.6,1.2,1.6,8.6,9.3,8.6,9.3,1.2],[1.6,4.5,9.3,4.5],a,aBar,...tailL],
  꽃:[[2,1.5,8,1.5,8,5.4],[8,1.5,15,1.5,15,5.4],[9,5.2,9,8.3],u,
       [6.5,10.4,11.5,10.4],[2.8,13,15,13],[9,13,7.4,15.1,3.3,17.1],[8.7,14,14.8,17]],
  상:[...si,a,aBar,tailO],
  조:[[2.5,2,15.4,2],[9.3,2,8.5,6,2,10.4],[8.5,5.8,16,10.4],[9,10,9,15.7],[1,15.8,17,15.8]],
  선:[...si,[9.2,4.4,14.7,4.4],[15,1,15,11],tailN],
  옷:[oval(9,4,5.3,2.8),[9,7,9,10],[1,10,17,10],[9,12,7.5,14.8,3.1,17.4],[8.7,13.5,14.8,17.2]],
  백:[[1.2,1.4,1.2,8.9,7,8.9,7,1.4],[1.3,5,7,5],[11,1,11,9.8],[11,5.1,15.7,5.1],[16,1,16,10],tailG],
  화:[[4.5,1,7.4,1],[1,4.1,10.2,4.1],oval(5.6,8.5,3.3,2.7),[5.6,11.4,5.6,14.8],[.7,15.3,11.2,14.4],[13.2,1,13.2,17],[13.2,8,17.5,8]],
  남:[[1.7,1.3,1.7,8.4,9.4,8],a,aBar,tailM],
  새:[[4,2.4,3.6,9.1,.9,14.8],[3.5,9,7.8,14.5],[10.3,1,10.3,16.2],[10.4,8,15.8,8],[16,1,16,17]],
  료:[[3,1.5,14.8,1.5,14.8,5.2,3,5.2,3,9,15.3,9],[5.7,11.4,5.7,15.7],[12.4,11.4,12.4,15.7],[1,15.8,17,15.8]],
  품:[[2.8,1.3,15,1.3],[2.8,5.4,15,5.4],[5,1.3,5,5.4],[13,1.3,13,5.4],u,stem,tailM],
  청:[[4,1,7.4,1],[1,3.8,9.8,3.8],[5.5,3.8,4.5,6.5,1,9.6],[5,6,9.4,9.4],[10.4,5.6,15.1,5.6],i,tailO],
  량:[eye,a,[13,3,17,3],[13,7.3,17,7.3],tailO],
  음:[oval(9,3.9,5.4,2.6),flat,tailM],
  점:[...ji,[9.6,4.9,14.7,4.9],i,tailM],
  잡:[...ji,a,aBar,...tailB],
  외:[oval(6,6,4.2,3.9),[6,10,6,14.5],[1,15,11.7,14],[15,1,15,17]],
  문:[[3,1.1,15,1.1,15,5.8,3,5.8,3,1.1],u,[10,8,10,13],tailN],
  책:[[2.8,1,6,1],[.8,3.9,8.1,3.9],[4.4,4,3.7,6.7,.8,9.5],[4,6.1,7.7,9.3],[11,1,11,9.7],[11,5.3,16,5.3],[16,1,16,10],tailG],
  방:[[1.6,1.2,1.6,8.6,9.3,8.6,9.3,1.2],[1.6,4.5,9.3,4.5],a,aBar,tailO],
  수:[[9.4,1,8.4,4.4,2.6,7.6],[8.7,3.7,15.6,7.6],[1,10.5,17,10.5],[9,10.5,9,17]],
  산:[...si,a,aBar,tailN],
  물:[[3,1,15,1,15,5,3,5,3,1],u,stem,...tailL],
  고:[[3,2.4,15,2.4,14.5,11.3],[6.6,8.4,6.6,15.8],[1,15.8,17,15.8]],
  기:[[1.7,2.5,9.6,2.5,8.7,8.9,5.9,12.8,1.9,15.2],[15,1,15,17]],
};

const paint=hex=>[hex>>16,hex>>8&255,hex&255].map(v=>(v/255)**2.2);
const bone=paint(0xede8d6),milk=paint(0xf7f3e6),silver=paint(0xbcc7c3),shade=paint(0x354046);
const crimson=paint(0xae2d23),gold=paint(0xf8cd66),jade=paint(0x186448),blue=paint(0x245881);
const tile=paint(0x9caaa7),black=paint(0x20353e),brass=paint(0xc9ae6c),wine=paint(0x681535);
const greens=[0x70a797,0x4c8079,0x33705f,0x447b7f].map(paint);
const browns=[0xa66548,0xb97a53,0x88504a,0xb7826b].map(paint);
const glass=[0x476570,0x365969,0x394f57,0x425652].map(paint);
const goods=[0xdbb265,0xc6bf9c,0x9f5237,0xbd804b,0xb8c5b8,0x70937f,0xc68f97,0x907259].map(paint);

// The board is read from the street. A positive screen-right tangent has
// already been chosen from the winding of the *packed* footprint at bake.
function front(p,row,{edge,ceiling,storey=ceiling},mesh,height,quad,box) {
  const k=edge*2,j=(k+2)%p.length;
  const x=(p[k]+p[j])*.5,z=(p[k+1]+p[j+1])*.5;
  const dx=p[j]-p[k],dz=p[j+1]-p[k+1],len=hypot(dx,dz);
  if(len<5.6)return;
  const scale=(row[4]>0?1:-1)/len,ux=dx*scale,uz=dz*scale,nx=-uz,nz=ux;
  const ground=(u,d)=>height(x+ux*u+nx*d,z+uz*u+nz*d);
  const at=(u,h,d)=>[fround(x+ux*u+nx*d),fround(h),fround(z+uz*u+nz*d)];
  const face=(a,b,y,t,d,c)=>quad(mesh,[at(a,y,d),at(b,y,d),at(b,t,d),at(a,t,d)],nx,0,nz,c);
  const slab=(u,y,d,w,h,b,c)=>box(mesh,...at(u,y,d),w,h,b,c,ux,uz,undefined,true);
  const seed=(Math.imul(row[0],2237)^Math.imul(row[1],101))>>>0;
  const name=row[5],word=names[name],dining=name==='meal'||name==='cafe';
  const book=name==='foreign',medicine=name==='pharmacy',takeaway=name==='drink';
  const y=ground(0,.46);
  let w=min(len*.439,5.4);
  // Keep a short fitted bay on a slope. The stone base follows the lower
  // corner. No additional foot collision is introduced by an estimated door.
  while(w>2.64 && max(abs(ground(-w,.3)-y),abs(ground(w,.3)-y))>.48)w-=.38;
  const h=min(ceiling-y,max(2.65,storey-y),3.62),start=y+h;
  if(h<2.28)return;
  const cap=min(.95,max(.51,h-2.12)),door=start-cap,foot=min(y,ground(-w,.3),ground(w,.3))-.24;
  const glassTint=glass[seed&3],bronze=dining&&!!(seed&1),frame=bronze?brass:milk;
  const wall=book?greens[2]:dining?browns[seed&3]:greens[seed&3];
  const sign=book?wine:medicine?jade:takeaway?blue:dining&&seed%3===0?wine:milk;
  const ink=book?gold:medicine||takeaway||sign===wine?milk:crimson;
  const jamb=min(.98,w*.29),head=door-.105,shopHeight=head-y;
  slab(0,foot,.051,2*w,start-foot,.19,wall);
  face(-w,w,foot,y+.45,.184,tile);
  face(-w,w,y+.45,y+.53,.196,bone);
  // Glazing on two planes, deep mullions and transom. The brass or
  // silver-coloured double door stays clear of the display shelves.
  face(-jamb,jamb,y,door,.185,black);
  for(const dir of [-1,1]){
    const u=dir*jamb*.5;
    face(u-jamb*.476,u+jamb*.476,y+.1,head,.238,glassTint);
    face(u-jamb*.47,u+jamb*.47,y+.09,y+.26,.277,frame);
    face(u-jamb*.46,u+jamb*.46,head-.19,head-.04,.265,silver);
    for(const at of [u-jamb*.457,u+jamb*.457])face(at-.03,at+.03,y+.08,head,.304,frame);
    slab(dir*.144,y+.77,.352,.048,.474,.093,frame);
    const a=dir<0?-w+.23:jamb+.19,b=dir<0?-jamb-.19:w-.23;
    const panes=max(1,round((b-a)/1.34));
    const step=(b-a)/panes;
    face(a,b,y+.53,head,.212,black);
    slab((a+b)/2,y+.45,.267,b-a+.13,.13,.29,frame);
    for(let r=0;r<panes;r++){
      const l=a+step*r+.049,t=a+step*(r+1)-.049;
      face(l,t,y+.6,head-.038,.239,glassTint);
      face(l,t,head-.225,head-.094,.281,shade);
      if(Math.min(step,shopHeight)<.62)continue;
      if(!dining && name!=='barber' && name!=='photo' && name!=='cloth') {
        const levels=shopHeight>2.48?3:2;
        for(let level=0;level<levels;level++){
          const hh=y+.66+level*.34;
          face(l,t,hh,hh+.055,.282,silver);
          const count=max(2,round((t-l)/.237));
          const pw=(t-l)/count;
          for(let q=0;q<count;q++){
            const n=(seed+q*33+level*7+dir*13+r*3)&7;
            const x=l+pw*(q+.5),a=book?.4:.354;
            face(x-pw*a,x+pw*a,hh+.06,hh+.17+.022*(n%5),.272,goods[n]);
          }
        }
      }else {
        // Short screens seen behind the ground-floor windows.
        face(l,t,y+.78,y+1.13,.267,dining?browns[seed&3]:tile);
        face(l,t,y+1.125,y+1.18,.28,bronze?brass:silver);
      }
    }
    for(let r=0;r<=panes;r++){
      const u=a+step*r;
      slab(u,y+.56,.277,.072,head-y-.53,.127,frame);
    }
    slab((a+b)*.5,head-.32,.26,b-a,.071,.128,frame);
    slab(dir*(jamb+.04),y,.185,.143,head-y,.342,frame);
  }
  slab(0,y-.124,.291,2*jamb+.31,.203,.634,tile);
  slab(0,head,.389,2*w+.08,.115,.866,bone);
  slab(0,head-.061,.761,2*w+.115,.124,.124,wall);
  const span=min(2*w-.32,word.length*min(1.38,cap*1.73)+.64);
  const pitch=span/word.length,cy=door+cap*.49;
  const individual=sign===milk && !dining && cap>.62;
  if(!individual)slab(0,door+.015,.201,span,cap-.03,.193,sign);
  for(let i=0;i<word.length;i++){
    const u=pitch*(i+.5-word.length*.5);
    if(individual)slab(u,door+.016,.201,pitch-.071,cap-.034,.193,sign);
    const scale=min(cap*.042,pitch*.039);
    for(const trail of glyphs[word[i]])for(let q=2;q<trail.length;q+=2){
      const a=trail[q-2],b=trail[q-1],c=trail[q],d=trail[q+1];
      const length=hypot(c-a,d-b),tx=(c-a)/length,tz=(d-b)/length;
      const stroke=(x,y,s,v)=>at(u+(x-9+tx*s-tz*v)*scale,cy-(y-9+tz*s+tx*v)*scale,.344);
      const thick=1.04,extra=trail.length>12?.24:.59;
      quad(mesh,[stroke(a,b,-extra,-thick),stroke(c,d,extra,-thick),
                 stroke(c,d,extra,thick),stroke(a,b,-extra,thick)],nx,0,nz,ink);
    }
  }
  if(medicine && w>span/2+.74){
    const u=-.5*(w+span/2),s=cap*.31;
    face(u-s,u+s,cy-.41*s,cy+.41*s,.308,milk);
    face(u-.41*s,u+.41*s,cy-s,cy+s,.31,milk);
  }
}
