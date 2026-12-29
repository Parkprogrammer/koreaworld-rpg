// A home-cooked Korean meal. Loaded on the first manual cook, never by the
// schedule. The runner, vase, light and table already belong to the room.
export function setTable(THREE, room) {
  const { table, spots } = room.built;
  const chairs = spots.filter(s => s.seat && /^chair/.test(s.id));
  const host = chairs.find(s => s.id === 'chair0');
  // Three shared plates, then one setting per diner. All pieces share a
  // tapered shape and one draw. Coordinates are metres from the tabletop.
  const sides = 21, perSeat = 14;
  const unit = new THREE.CylinderGeometry(1, .73, 1, 16);
  // A little shade at the foot of each dish without casting more shadows.
  const p = unit.attributes.position, tones = new Uint8Array(3 * p.count);
  for (let j = 0; j < p.count; j++) tones.fill(p.getY(j) < 0 ? 115 : 255, 3 * j, 3 * j + 3);
  unit.setAttribute('color', new THREE.BufferAttribute(tones, 3, true));
  const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.55,
  }), sides + perSeat * chairs.length);
  mesh.name = 'home-meal';
  mesh.position.copy(room.O);
  mesh.position.x += table.x;
  mesh.position.y += table.h;
  mesh.position.z += table.z;
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4(), color = new THREE.Color(), scale = new THREE.Vector3();
  const porcelain = 0xe7eeee, steel = 0xabb8bd;
  let i = 0;
  function piece(x, y, z, radius, height, tint, depth = radius, along = false) {
    if (along) m.makeRotationX(Math.PI / 2);
    else m.identity();
    m.scale(scale.set(radius, height, depth));
    m.setPosition(x, y + (along ? 0 : height / 2), z);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i++, color.setHex(tint));
  }
  // Kimchi, greens and rolled omelette on the cloth between the diners.
  for (const [x, food, top] of [[.16,0xb53513,0xf27532],[0,0x315838,0x78a543],[-.16,0xe29f2b,0xffdb62]]) {
    piece(x, .001, 0, .066, .023, porcelain);
    piece(x, .024, 0, .056, .003, food);
    if (x < 0) {
      for (const s of [-1, 1]) {
        piece(x + s * .022, .027, 0, .021, .013, top, .032);
        piece(x + s * .022, .04, 0, .012, .001, food, .019);
      }
      piece(x + .02, .041, -.006, .005, .001, 0x67894b);
    } else {
      piece(x - .006, .027, -.022, .037, .008, top, .015);
      piece(x + .008, .027, .019, .034, .013, top, .018);
      piece(x + .012, .028, -.004, .029, .015, food, .008);
      piece(x - .022, .035, -.008, .006, .005, x ? 0xffbf73 : 0xbada72, .022);
      piece(x + .013, .04, .015, .013, .003, x ? 0x537632 : 0xf0dc92, .004);
    }
  }
  function place({ seat }) {
    const s = Math.sign(table.z - seat.z), x = seat.x - table.x, z = -.213 * s;
    // Looking toward the centre, rice on the left, soup and utensils on the right.
    const rice = x + .091 * s, soup = x - .06 * s;
    piece(rice, 0, z, .061, .057, 0x668994);
    piece(rice, .045, z, .06, .003, 0x334f6c);
    piece(rice, .057, z, .061, .005, porcelain);
    piece(rice, .062, z, .054, .007, 0xfff9e9);
    piece(rice, .069, z, .044, .005, 0xfff9e9, .039);
    piece(soup, 0, z, .074, .053, 0x404d53);
    piece(soup, .053, z, .065, .003, 0xa33816);
    piece(soup + .022, .056, z - .014, .014, .004, 0xffdeb3, .01);
    piece(soup - .012, .056, z + .02, .017, .004, 0x527742, .007);
    piece(soup - .024, .056, z - .014, .009, .003, 0xa9be56);
    const spoon = x - .169 * s;
    piece(spoon, .003, -.232 * s, .004, .16, steel, .003, true);
    piece(spoon, .001, -.133 * s, .017, .005, steel, .026);
    for (const offset of [.2, .215]) piece(x - offset * s, .003, z, .003, .211, steel, .003, true);
  }
  // Update only on a seat change. A family member still on the way to the
  // chair has a place set, but has not eaten yet.
  let hostSeat = host.seat;
  function arrange(player) {
    if (player) hostSeat = player.seat;
    i = sides;
    for (const sp of chairs) {
      if (sp.seat === hostSeat || room.fam.some(f => !f.leaving && (f.seat === sp || f.goal?.sp === sp))) place(sp);
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = null;
  }
  arrange();
  room.scene.add(mesh);
  return {
    mesh, arrange,
    steam:[host.seat.x - .06, table.h + .058, table.z - .213, .075],
    clear() {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
