// Illustrative parked delivery scooter. Metres, +Z forward, ground at y=0.
// Each prop pool gets one indexed mesh, with the same silhouette and paint.
const REAR = -.66, FRONT = .655;
export function parkedScooter(T) {
  // The street props namespace exposes primitive constructors only. Reuse the
  // handlebar's box geometry and attributes as the base for the indexed mesh.
  const g = new T.BoxGeometry(.62, .038, .043).translate(0, 1.018, .40);
  const A = g.attributes.position.constructor, xyz = [...g.attributes.position.array], idx = [...g.index.array];
  const ink = [.012,.016,.022], steel = [.35,.41,.48];
  // Part 0 is unpainted metal or rubber, 1 wheel, 2 body, 3 case, 4 fender.
  const white = [1,1,1];
  const colors = Array.from({length: xyz.length}, (_, i) => ink[i%3]);
  const ids = new Array(xyz.length/3).fill(0);
  const vertex = (x,y,z,c) => {
    const part = typeof c === 'number' ? c : 0;
    ids.push(part);
    colors.push(...(part ? white : c));
    return xyz.push(x,y,z) / 3 - 1;
  };
  const quad = (a,b,c,d) => idx.push(a,b,d,b,c,d);
  const sides = [-1,1];
  for (const z of [REAR, FRONT]) {
    const ring = x => Array.from({length:12}, (_,i) => {
      const a = i * Math.PI / 6;
      return vertex(x,.252 + .252*Math.cos(a),z + .252*Math.sin(a),1);
    });
    const l = ring(-.063), r = ring(.063);
    for (let i=0;i<12;i++) { const j=(i+1)%12; quad(l[i],l[j],r[j],r[i]); }
    for (const s of sides) {
      const edge = s<0 ? l : r, hub = vertex(s*.078,.252,z,1);
      for (let i=0;i<12;i++) {
        const j=(i+1)%12;
        idx.push(hub,edge[s>0?i:j],edge[s>0?j:i]);
      }
    }
  }
  // Swept sections from the tail, under the seat and forward to the nose.
  let last;
  for (const [z,w,b,m,t] of [
    [-.836,.119,.568,.61,.68],[-.64,.196,.518,.64,.787],
    [-.33,.201,.319,.582,.764],[-.101,.168,.237,.555,.709],
    [.034,.168,.201,.295,.382],[.246,.173,.212,.311,.379],
    [.389,.189,.375,.744,1.079],[.533,.21,.552,.836,.992],
    [.698,.167,.613,.787,.916],[.782,.067,.682,.759,.828],
  ]) {
    const row = [];
    for (const s of sides) {
      const a = [vertex(s*w*.78,b,z,2),vertex(s*w,m,z,2),vertex(s*w*.7,t,z,2)];
      row.push(...(s<0 ? a : a.reverse()));
    }
    if (last) for(let i=0;i<5;i++) quad(last[i],row[i],row[i+1],last[i+1]);
    else for(let i=1;i<5;i++) idx.push(row[0],row[i],row[i+1]);
    last = row;
  }
  for(let i=1;i<5;i++) idx.push(last[0],last[i+1],last[i]);
  for (const s of sides) {
    // The fork and swingarm join the wheel centres to the chassis.
    const leg = (a,b,c,d) => {
      const pts = [a,b,c,d].map(([y,z])=>vertex(s*.089,y,z,steel));
      quad(...(s<0 ? pts.reverse() : pts));
    };
    leg([.228,.628],[.647,.448],[.647,.504],[.228,.686]);
    leg([.199,-.701],[.274,-.708],[.396,-.201],[.312,-.186]);
  }
  // The front fender rides over the tread, joined to the forks.
  const rim = [[.495,.485],[.62,.536],[.729,.528],[.847,.447]].map(([z,y]) =>
    sides.map(s => vertex(s*.09,y,z,4)));
  for (let i=1;i<rim.length;i++) quad(rim[i-1][0],rim[i][0],rim[i][1],rim[i-1][1]);
  // Chamfered insulated top case.
  let prev;
  for(const y of [.77,1.199]) {
    const row = [[-.179,-.899],[.179,-.899],[.226,-.852],[.226,-.501],[.179,-.454],[-.179,-.454],[-.226,-.501],[-.226,-.852]].map(([x,z])=>vertex(x,y,z,3));
    if(prev) for(let i=0;i<8;i++){const j=(i+1)%8;quad(prev[i],row[i],row[j],prev[j]);}
    else for(let i=1;i<7;i++) idx.push(row[0],row[i],row[i+1]);
    prev = row;
  }
  for(let i=1;i<7;i++) idx.push(prev[0],prev[i+1],prev[i]);
  g.clearGroups(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g.setIndex(idx); g.setAttribute('position',new A(xyz,3)); g.setAttribute('color',new A(colors,3));
  g.setAttribute('bikePart',new A(ids,1));
  g.computeVertexNormals();
  return g;
}

// Keep the shared Lambert lighting and shop spill. Paint just the body and
// luggage, and resolve the five spokes and trim in local space without meshes.
export function scooterPaint(material) {
  material.onBeforeCompile = shader => {
    const varying = 'varying vec4 vBike;\n';
    shader.vertexShader = 'attribute float bikePart;\n'+varying+shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vBike = vec4(position,bikePart);
      if (bikePart < .5) vColor.rgb = color.rgb;`);
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rubber = vec3(.008,.011,.016), trim = vec3(.021,.027,.038), alloy = vec3(.386,.445,.508);
      float x = abs(vBike.x), y = vBike.y, z = vBike.z;
      if (vBike.w > 3.5) {
        diffuseColor.rgb *= .72;
      } else if (vBike.w > 2.5) {
        if (y > 1.147 || y < .823) diffuseColor.rgb = rubber;
        else if (y > 1.129) diffuseColor.rgb = alloy;
        else if (z < -.895 && x < .13 && y > .907 && y < .959) diffuseColor.rgb = vec3(.91,.033,.016);
      } else if (vBike.w > 1.5) {
        if (z < .04 && y > .623-.123*z) diffuseColor.rgb = trim;
        else if (z < -.736 && y > .61) diffuseColor.rgb = vec3(.87,.025,.011);
        else if (y < .335-.253*z || (y < .57 && z < .135+.315*y && z > .152-.483*y))
          diffuseColor.rgb = rubber;
        else if (z < .237 && y < .358-.253*z) diffuseColor.rgb = alloy;
        else if (z > .316+.2*y && y < .59+.196*(z-.43)) diffuseColor.rgb = trim;
        else if (y > 1.075-.222*z) diffuseColor.rgb = vec3(.043,.072,.099);
        else if (z > .628 && y > .699 + .82*x && y < .809 + .659*x) {
          diffuseColor.rgb = y > .781 + .67*x ? vec3(.76,.928,1.) : trim;
          if (y > .741 + .71*x && y < .769 + .64*x && x > .046 && x < .136) diffuseColor.rgb = alloy;
        }
      } else if (vBike.w > .5) {
        vec2 p = vec2(abs(z - (z > 0. ? .655 : -.66)), y-.252)/.252;
        float d = length(p), spoke = p.y > 0. ? min(p.x,abs(.309*p.x-.951*p.y)) : abs(.809*p.x+.588*p.y);
        float rim = max(1.-smoothstep(.047,.075,spoke),smoothstep(.507,.54,d));
        diffuseColor.rgb = mix(trim,alloy,rim*(1.-smoothstep(.622,.65,d)));
        if (d > .65) diffuseColor.rgb = rubber;
        else if (d < .159) diffuseColor.rgb = trim;
      }`);
  };
}

// Park parallel to the pavement, facing across the rider's path to the door.
// A wide height discontinuity is a curb or another level, not a steep driveway.
export function parkingPose(T, path, base, surface) {
  const a = Math.atan2(path[2] - path[0], path[3] - path[1]);
  const dx = Math.sin(a), dz = Math.cos(a);
  const x = path[0] - dx * .9, z = path[1] - dz * .9;
  const pose = new T.Matrix4().makeRotationY(a + Math.PI / 2);
  if (!surface) return pose.setPosition(x, base, z);
  const h = d => surface(x + dz * d, z - dx * d, base, .7);
  const rear = h(REAR), front = h(FRONT);
  if (Math.abs(front - rear) <= .35 && Math.abs(rear - base) < .7) {
    const slope = (front - rear) / (FRONT - REAR);
    pose.multiply(new T.Matrix4().makeRotationX(-Math.atan(slope)));
    return pose.setPosition(x, rear - REAR * slope, z);
  }
  return pose.setPosition(x, base, z);
}
