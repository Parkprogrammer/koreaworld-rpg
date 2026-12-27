// Rain reaches parked vehicles, moving cars and the trees before the
// first fleet is built. Keep their common uniform and the licence plate
// setup available without pulling the mesh and shader code into boot.
export const carWet = { value: 0 };
export let plate;
export const setPlateFinish = data => { plate = data; };
