// 보신각 (종로구 관철동 종로네거리, 1979 중건 정면 5칸,측면 4칸 중층 팔작지붕 종루 + 보신각종)
import { BOSINGAK_SPEC, localFrame } from '../index.js';

export function buildBosingak(A) {
  const o = BOSINGAK_SPEC;
  const { V, box, stairs } = localFrame(A, o.ry);
  const D = o.D, SK = o.skirt;

  // 1) 화강석 장대석 기단 (지반 경사 대응 −2.4m 스커트) + 갑석 + 전,후면 화강석 계단 및 소맷돌
  box('stone', 0, SK, 0, o.baseW, D - SK, o.baseD, 0xc5beb0);
  box('stone', 0, D - 0.22, 0, o.baseW + 0.5, 0.25, o.baseD + 0.5, 0xdad3c6);
  // 2단 기단 테두리 화강석 띠
  box('stone', 0, D * 0.45, 0, o.baseW + 0.18, 0.14, o.baseD + 0.18, 0xb8b0a1);
  // Seoul City, mediahub.seoul.go.kr/archives/2006911, front view from
  // Jonggak. One roof over two storeys. Relative sizes and colours are
  // estimates within the OSM envelope, not survey or conservation drawings.
  const hz = o.baseD / 2, [half, run, count, rise] = o.steps;
  for (let i=0; i<count; i++) {
    const top=D-i*rise, z=hz+.2+run*(i+.5);
    box('stone',0,SK,z,half*2,top-SK,run,i%2 ? 0xb8b5ad : 0xc5c2ba);
    for(const sign of [-1,1]) box('stone',sign*(half+.2),SK,z,.4,top+.17-SK,run,0xd3cfc5);
  }
  // 후면(−Z) 보조 계단
  stairs(-3.2, 3.2, -(hz + 0.2), -1, D, -0.75, 0.42, 0xcbc4b7);

  // 기단 가장자리 전통 석조 난간대 (전면 계단 개구부 제외)
  for (const sx of [-1, 1]) {
    box('stone', sx * (o.baseW * 0.5 - 0.35), D, 0, 0.36, 0.72, o.baseD - 0.8, 0xd4cdc0);
    // The front stone balustrade has open bays and waisted supports.
    // Profiles and spacing are visual estimates within the existing span.
    const railZ = hz - 0.35;
    const inner=half+.4, outer=10.46, span=outer-inner;
    for(const [h,thick] of [[0,.12],[.56,.16]])
      box('stone',sx*(inner+span/2),D+h,railZ,span,thick,.36,0xd4cdc0);
    for(const lx of [inner+.18,outer-.18]) {
      box('stone',sx*lx,D,railZ,.36,.87,.36,0xcac3b7);
      box('stone',sx*lx,D+.87,railZ,.43,.12,.43,0xd4cdc0);
    }
    for(let i=1;i<=7;i++) {
      const [x,,z]=V(sx*(inner+span*i/8),0,railZ);
      A.frustum('stone',x,D+.12,z,.39,.22,.17,.13,.22,6,o.ry,0xcac3b7,0,0,false,false);
      A.frustum('stone',x,D+.34,z,.17,.13,.39,.22,.22,6,o.ry,0xd0c9bd,0,0,false,false);
    }
  }
  box('stone', -6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);
  box('stone', 6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);

  // 2) 1층 개방 주랑 (정면 5칸 × 측면 4칸 주홍 원기둥 + 화강석 주초석 + 단청 창방)
  const col = (lx, y0, lz, r, h) => {
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, y0, z, r, r, r * 0.9, r * 0.9, h, 10, 0, 0xa22e22, 0, 0, false, false);
  };
  const L1H = 4.1, y1Top = D + L1H;
  for (let ix = 0; ix < o.c1x.length; ix++) {
    for (let iz = 0; iz < o.c1z.length; iz++) {
      const edge = ix === 0 || ix === o.c1x.length - 1 || iz === 0 || iz === o.c1z.length - 1;
      const core = (ix === 2 || ix === 3) && (iz === 1 || iz === 3);
      if (!edge && !core) continue; // 아래층 개방 구조 (외주 18본 + 종가 지지 내진주 4본)
      const lx = o.c1x[ix], lz = o.c1z[iz];
      box('stone', lx, D, lz, 0.86, 0.34, 0.86, 0xd3ccc0);
      col(lx, D + 0.32, lz, core ? 0.34 : 0.30, L1H - 0.32);
    }
  }
  // 1층 외주 창방,평방 단청 보
  for (const lz of [o.c1z[0], o.c1z[4]]) box('heritage', 0, y1Top - 0.46, lz, o.c1x[5] * 2 + 0.8, 0.46, 0.44, 0x2b6650);
  for (const lx of [o.c1x[0], o.c1x[5]]) box('heritage', lx, y1Top - 0.46, 0, 0.44, 0.46, o.c1z[4] * 2 + 0.8, 0x2b6650);
  // Projecting balcony and continuous rail. The lower colonnade stays open.
  const y2 = y1Top + .35, L2H = 4.99, y2Top = y2 + L2H;
  const red = 0xa23b2b, pine = 0x226452, jade = 0x489d87, cream = 0xe2be78;
  const rx=10.1, rz=7.54;
  A.box('heritage',0,y2-.4,0,rx*2+.36,.42,rz*2+.36,o.ry,0x773023,0,0,true);
  // Painted faces only. Avoid modelling tiny solid caps on every picket.
  const paint = (x,y,z,dx,dz,h,color) => {
    A.b.heritage.pushQuad(...V(x-dx,y,z-dz),...V(x+dx,y,z+dz),
      ...V(x+dx,y+h,z+dz),...V(x-dx,y+h,z-dz),...A.rgb(color));
  };
  for(const s of [-1,1]) {
    for(const [dy,h,w,color] of [[-.23,.28,.26,red],[.29,.09,.11,pine],[.73,.13,.17,red]]) {
      box('heritage',0,y2+dy,s*rz,2*rx+w,h,w,color);
      box('heritage',s*rx,y2+dy,0,w,h,2*rz-w,color);
    }
    const post = (x,z,side) => {
      box('heritage',x,y2+.02,z,.104,.91,.104,red);
      for(const [y,h,color] of [[.64,.09,jade],[.86,.07,cream]]) {
        if(side) paint(x+s*.056,y2+y,z,0,-s*.061,h,color);
        else paint(x,y2+y,z+s*.056,s*.061,0,h,color);
      }
    };
    for(let i=-12;i<=12;i++) post(i*rx/12,s*rz,false);
    for(let i=-8;i<=8;i++) post(s*rx,i*rz/9,true);
  }
  const eaves = y2Top + .69;
  for(const x of o.c2x) for(const z of o.c2z) {
    if(Math.abs(x)<o.c2x[5] && Math.abs(z)<o.c2z[4]) continue;
    col(x,y2,z,.35,L2H);
    const [u,,v]=V(x,0,z);
    for(const [offset,h,color] of [[0,.47,pine],[.12,.21,jade],[.35,.045,cream]]) {
      A.frustum('heritage',u,y2Top-1.24+offset,v,.345+offset*.026,.345+offset*.026,
        .345+offset*.026,.345+offset*.026,h,10,0,color,0,0,false,false);
    }
    box('heritage',x,y2Top-.83,z,.92,.23,.92,0x194c40);
    box('heritage',x,y2Top-.60,z,1.44,.23,1.44,pine);
    box('heritage',x,y2Top-.37,z,1.8,.12,1.8,red);
  }
  for(const s of [-1,1]) {
    for(const [offset,h,col] of [[-.78,.35,pine],[-.52,.07,cream],[-.43,.14,red]]) {
      box('heritage',0,y2Top+offset,s*6.6,19.4,h,.48,col);
      box('heritage',s*9.2,y2Top+offset,0,.48,h,13.2,col);
    }
    // Paired bracket arms beneath the rafters, with painted end grain.
    for(let i=-10;i<=10;i++) {
      const x=i*.98;
      box('heritage',x,eaves-.78,s*7.9,.29,.29,1.72,i%2 ? pine : red);
      paint(x,eaves-.68,s*8.77,s*.09,0,.096,cream);
    }
  }

  // 4) 중앙 보신각종 (높이 3.18m, 입지름 2.28m 실측 비례 범종 + 목조 종가 + 당목)
  box('heritage', 0, y2 + 3.36, 0, 6.2, 0.52, 0.55, 0x7c251c); // 대들보 종가
  for (const sx of [-2.4, 2.4]) col(sx, y2, 0, 0.28, L2H - 0.35);
  // 청동 범종 (용뉴 + 견부 + 유곽 몸통 + 하대 구연, metal 버킷으로 청동 광택)
  A.frustum('metal', 0, y2 + 0.48, 0, 1.16, 1.16, 1.02, 1.02, 0.72, 14, 0, 0x967348, 0, 0, false, true);
  A.frustum('metal', 0, y2 + 1.20, 0, 1.02, 1.02, 0.86, 0.86, 1.25, 14, 0, 0xb0905a, 0, 0, false, false);
  A.frustum('metal', 0, y2 + 2.45, 0, 0.86, 0.86, 0.56, 0.56, 0.52, 14, 0, 0x856438, 0, 0, true, false);
  A.frustum('metal', 0, y2 + 2.97, 0, 0.24, 0.24, 0.16, 0.16, 0.48, 8, 0, 0x8f7744); // 용뉴 고리
  // 타종 당목 (범종 옆 수평 매달린 나무 막대)
  A.beam('heritage', ...V(1.65, y2 + 1.25, 0), ...V(4.2, y2 + 1.25, 0), 0.16, 0x7a4a28);
  for (const lx of [2.1, 3.6]) A.beam('heritage', ...V(lx, y2 + 1.3, 0), ...V(lx, y2Top - 0.5, 0), 0.05, 0x3b322b);

  // The single tiled canopy covers both levels. The ridges follow the same
  // piecewise surface as koreanRoof, including its corner lift.
  const {w,d,h}=o.roof;
  A.koreanRoof(...V(0,eaves,0),w,d,h,o.ry,0x345670,pine,0x435461);
  for(const side of [-1,1]) {
    for(let i=-23;i<=23;i++) {
      const s=i/24, q=Math.abs(s), t=q<.5 ? q*.5 : .25+(q-.5)*1.5;
      const lift=Math.min(1.6,Math.max(.55,h*.26))*(q<.5 ? q*2*.5**2.1 : .5**2.1+(q*2-1)*(1-.5**2.1));
      const z=side*d*.5*(.96+.04*t);
      const pt=(f,ds)=>V((s+ds)*w*(.5-.28*f),eaves+h*f**1.55+lift*(1-f)+.025,z*(1-f));
      for(let k=0;k<4;k++) {
        const a=k/4,b=(k+1)/4;
        const P=[pt(a,-.004),pt(a,.004),pt(b,.004),pt(b,-.004)];
        if(side<0) P.reverse();
        A.b.heritage.pushQuad(...P.flat(),...A.rgb(0x6489a3));
      }
      // Rafter tails stay visible when looking up from the forecourt.
      A.beam('heritage',...V(s*w*.435,eaves-.29,z*.86),...V(s*w*.5,eaves+lift-.08,z),.095,i%2?jade:pine);
      paint(s*w*.5,eaves+lift-.148,z+side*.025,side*.063,0,.125,0xcab88b);
    }
  }
  // Gilt right-to-left inscription. Original stroke diagram, not a copied
  // photograph or a font texture. Flush front-facing quads share the timber.
  box('heritage',0,9.55,8.18,3.36,1.38,.20,0x743425);
  box('heritage',0,9.62,8.29,3.22,1.24,.055,0x211817);
  const glyphs = [
    // 閣
    [[0,0,0,16],[0,0,6,0,6,5,0,5],[0,2.5,6,2.5],[10,0,16,0,16,16,14,15],[10,0,10,5,16,5],[10,2.5,16,2.5],
     [7,5,4,8],[6,6.5,11.5,6.5,8,9,3,11],[5.5,7.5,9,9,13,10.5],[5,11,11,11,11,15,5,15,5,11]],
    // 信
    [[5,0,3,5,0,8],[3,5,3,16],[9,0,11,2],[5,3,16,3],[7,5.5,14,5.5],[7,8,14,8],[6.5,16,6.5,10.5,14.5,10.5,14.5,16],[7,15,14,15]],
    // 普
    [[4,0,6,2.5],[12,0,10,2.5],[1,2.6,15,2.6],[6,3,6,8],[10,3,10,8],[2,4,4,6.5],[14,4,12,6.5],[0,8,16,8],
     [3,16,3,10,13,10,13,16],[3,12.6,13,12.6],[3,15.5,13,15.5]],
  ];
  glyphs.forEach((strokes,i)=>{
    for(const line of strokes) for(let j=2;j<line.length;j+=2) {
      const [a,b,x,y]=line.slice(j-2,j+2), angle=Math.atan2(y-b,x-a);
      const u=Math.cos(angle),v=Math.sin(angle);
      const pt=(l,t,k,end)=>V(i-1+(l-8)*.049-k*v*.034+end*u*.016,10.24+(8-t)*.055-k*u*.034-end*v*.016,8.324);
      A.b.heritage.pushQuad(...pt(a,b,1,-1),...pt(x,y,1,1),...pt(x,y,-1,1),...pt(a,b,-1,-1),...A.rgb(0xffcc68));
    }
  });
  // Concealed lights behind the balcony. No luminous stripe across the sign.
  for (const s of [-1,1]) {
    box('glow',0,y1Top-.19,s*6.36,18.7,.052,.08,0xffce86);
    box('glow',s*8.95,y1Top-.19,0,.08,.052,13.1,0xffce86);
  }
  // Bronze mouldings follow the bell instead of two floating light rings.
  for(const [y,r] of [[.55,1.16],[1.1,1.06],[2.34,.898]]) {
    A.frustum('metal',0,y2+y,0,r,r,r-.01,r-.01,.065,14,0,0xb79860,0,0,false,false);
  }
  box('glow', 0, D + .035, hz + .08, half * 2, .035, .04, 0xffe0a4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box('glow', sx * (o.baseW * 0.5 - 0.7), D + 0.04, sz * (o.baseD * 0.5 - 0.7), 0.45, 0.28, 0.45, 0xffe4b4);
  }
}
