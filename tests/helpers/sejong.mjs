// Independent B2 cross sections in game metres on the eastern side
// of Gwanghwamun Square. Apply the same probes to drawn web triangles
// and the final PC packets, after clipping the 3 m dashes.
import assert from 'node:assert/strict';

export function checkSejong(layers) {
  function at(x,z,k,b) {
    const stack=layers(x,z),name='Sejong-daero '+[x,z];
    if(k===0)assert.ok(stack[0]?.[0]>=10,'clear asphalt at '+name);
    else if(b==null)assert.equal(stack[0]?.[0],k,name);
    else assert.deepEqual(stack[0],[k,b],name);
  }
  // B2 501 first, then the actual 503, 505 and 506 dividers.
  // The western third divider ends in the taper by KT. The median
  // grows from two adjacent lines to a 3 m opening by the north stop.
  for(const [z,l,r,solid,dashed] of [
    [-689,-71.66,-71.16,[-77.68,-74.68],[-68.13,-65.15,-62.17]],
    [-697,-72.35,-71.87,[-78.37,-75.35],[-68.84,-65.88,-62.88]],
    [-705,-72.86,-72.34,[-78.86,-75.85],[-69.49,-66.48,-63.54]],
    [-713,-73.18,-72.68,[],[-82.17,-79.18,-76.17,-69.75,-66.77,-63.77]],
    [-721,-73.37,-72.88,[],[-82.37,-79.38,-76.38,-69.93,-66.95,-63.96]],
    [-737,-73.71,-73.21,[],[-82.7,-79.71,-76.7,-70.26,-67.25,-64.24]],
    [-769,-74.34,-73.87,[],[-83.34,-80.33,-77.35,-70.87,-67.86,-64.88]],
    [-785,-74.66,-74.19,[],[-83.66,-80.67,-77.68,-71.21,-68.18,-65.21]],
    [-817,-75.38,-74.86,[],[-84.34,-81.35,-78.35,-71.9,-68.92,-65.93]],
    [-825,-75.56,-75.0,[],[-84.7,-81.74,-78.71,-72.02,-69.12,-66.04]],
    [-833,-75.93,-74.87,[-71.85,-68.86,-65.85],[-85.27,-82.27,-79.27]],
    [-841,-76.61,-74.67,[-71.55,-68.54,-65.54],[-85.85,-82.83,-79.85]],
    [-657,-70.3,-69.82,[-66.84,-63.85,-60.84],[-76.3,-73.32]],
    [-641,-70.03,-69.53,[],[-76.03,-73.03,-66.56,-63.54,-60.51]],
    [-585,-69.06,-68.58,[],[-75.05,-72.06,-65.6,-62.61,-59.62]],
    [-569,-68.9,-68.4,[-74.88,-71.84],[-65.44,-62.43,-59.43]],
    [-537,-68.96,-68.38,[-65.45,-62.45,-59.47],[-74.93,-71.94]],
    [-513,-69.21,-68.71,[],[-75.16,-72.19,-65.68,-62.71,-59.67]],
    [-481,-70.28,-69.77,[],[-76.69,-73.52,-66.69,-63.6]],
    [-457,-71.26,-70.74,[-81.38,-77.88,-74.57],[-67.5,-64.23]]
  ]) {
    at(l,z,3,3);at(r,z,3,3);at((l+r)/2,z,0);
    for(const x of solid)at(x,z,3,62);
    for(const x of dashed)at(x,z,4,62);
  }
  // One painted interval should cross the oblique road seam without
  // resetting, leaving short paint stubs or losing a whole approach.
  for(const z of [-545.8,-545.3,-545.15,-545.04,-544.93,-544.6,-543.3]) {
    for(const x of [-68.94,-68.38])at(x,z,3,3);
    for(const x of [-74.91,-71.91])at(x,z,4,62);
  }
  for(const x of [-74.91,-71.91])for(const z of [-546.5,-542.5])at(x,z,0);
  // One stop bar. Leave asphalt clear beyond it, up to the crossing.
  for(const [z,side,xs] of [
    [-844.55,-1,[-71.42,-68.4,-65.44]],[-683.85,1,[-77.22,-74.21]],
    [-546.9,-1,[-65.44,-62.44,-59.45]],[-565.7,1,[-74.87,-71.84]]
  ])
    for(const x of xs) {
      at(x,z,3,62);
      for(const d of [.55,2,4])at(x,z+side*d,0);
    }
  for(const [x,z] of [[-66.7,-559.1],[-66.2,-555.9],[-68.6,-674.1],[-69.1,-677.4]])
    for(const d of [-8,0,8])at(x+d,z,2.25);
  // Check both ends, including the former gap in the kerb by 530.
  for(const x of [-74.12,-62.45])at(x,-844.55,3,62);
  for(const z of [-853.8,-858.1])for(const x of [-89.8,-76.3,-62.86])at(x,z,2.25);
  // Both B3 534 strips share the 4096 vertex budget with these lanes.
  for(const [x,z] of [[-66.9,-553.29],[-76.8,-850.74]])
    for(const d of [-8,0,8])at(x+d,z,7);
  // The fourth lane opens out of the A4 kerb and the two pavement
  // strips must meet on the corner without covering the split crossing.
  for(const [x,z] of [[-60.3,-450],[-59.7,-477],[-54.7,-531],[-55.34,-612],[-56.48,-666]]) {
    at(x+.46,z,1);at(x-.52,z,0);
  }
  for(const p of [[-57,-438],[-57,-436],[-57,-434],[-57,-432],[-54,-431]])at(...p,1);
  for(const [z,w,e] of [[-785,-88.27,-61.63],[-833,-89.8,-62.19],[-845,-90.84,-61.71]]) {
    at(w-.52,z,1);at(w+.46,z,0);
    at(e+.52,z,1);at(e-.46,z,0);
  }
  for(const p of [[-61,-845],[-61,-850],[-60.7,-854],[-60,-858],[-58,-860],[-56,-860]])at(...p,1);
}
