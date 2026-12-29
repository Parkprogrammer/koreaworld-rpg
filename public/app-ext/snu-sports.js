export function addSportsCenter(sportsShell, col, b, p, yBase, minY, ground) {
  return sportsShell(col, b, p, yBase, minY, ground, cladding);
}

function cladding({ col, L, B, point, eave, rise, face, silver, rim, reveal, frame, pane,
  half, n, skin, section, inside, recess }) {
  // A continuous skin. The glazing replaces metal panels and the seams share their edges.
  const bands = 18;
  for (let j = 0; j < 2*n; j++) {
    const track = Math.min(j, 2*n-1-j);
    const strip = (a,c,mat) => face(section(a,skin[j]), section(c,skin[j]), section(c,skin[j+1]), section(a,skin[j+1]), mat);
    for (let i = 0; i < bands; i++) {
      const a = i * L / bands, c = (i+1) * L / bands, end = i === bands-1 ? c : c-.065;
      const glass = track > 0 && track < 6 && (j<n ? i>=2 && i<16 : i>=4 && i<14);
      const u = .006 + (i%4)*.123, v = .005 + (j%5)*.071;
      strip(a, end, glass ? [...pane,u,v,u+.116,v+.069] : i%2 ? silver : [.73,.79,.81]);
      if (end < c) strip(end, c, glass ? frame : reveal);
    }
  }

  // The glazing sits behind the folded lip. A clipped fan keeps the window grid
  // vertical all the way into the curved shoulders without a rectangular backing wall.
  // Intersect the outer limb of the profile with a mullion or transom.
  const span = (axis, k) => {
    for (let i = n; i > 0; i--) {
      const a = half[i-1], c = half[i];
      if (k >= Math.min(a[axis],c[axis]) && k <= Math.max(a[axis],c[axis]))
        return a[1-axis] + (c[1-axis]-a[1-axis]) * (k-a[axis]) / (c[axis]-a[axis]);
    }
  };
  for (const left of [true,false]) {
    const x = left ? 0 : L, g = left ? recess : L-recess;
    const side = (a,c,d,e,mat) => left ? face(a,c,d,e,mat) : face(e,d,c,a,mat);
    const ring = skin.concat([skin[0]]);
    const uv = ([z,y]) => [.25 + .242*z, .023 + .32*y];
    for (let j = 0; j < ring.length-1; j++) {
      const a = ring[j], c = ring[j+1];
      const A = section(x,a,inside), C = section(x,c,inside);
      side(section(x,a), section(x,c), C, A, rim);
      side(A, C, section(g,c,inside), section(g,a,inside), reveal);
      const [s,t] = left ? [a,c] : [c,a], center = [0,.44];
      col.tri(...section(g,center,inside), ...section(g,s,inside), ...section(g,t,inside), ...pane, ...uv(center), ...uv(s), ...uv(t));
    }
    // Shallow metal fins rise from the dark lines of the shared curtain-wall atlas.
    // The crossbars sit behind the uprights, so the two front faces never coincide.
    const rail = (z0,z1,y0,y1,depth) => {
      const row = u => [[y0,z0],[y0,z1],[y1,z1],[y1,z0]].map(([h,v])=>point(u,h,v));
      const front = row(g + (left ? -depth : depth)), root = row(g);
      side(...front, frame);
      for (let k = 0; k < 4; k++) {
        const l = (k+1)%4;
        side(front[k],root[k],root[l],front[l],reveal);
      }
    };
    const width = B-inside, h = rise-2*inside, bottom = eave+inside;
    for (let i = -3; i <= 3; i++) {
      const t = i / (16*.242), z = t*width;
      rail(z-.055,z+.055,bottom,bottom+h*span(0,Math.abs(t))-.08,.17);
    }
    for (let i = 1; i <= 4; i++) {
      const t = (i/14-.023)/.32, y = bottom+h*t, r = width*span(1,t)-.12;
      rail(-r,r,y-.06,y+.06,.105);
    }
  }
}
