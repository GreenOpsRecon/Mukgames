// Decoración del nivel con props profesionales (Poly Haven, CC0): barreras, hidrantes, papeleras, coches, barriles, cajas, farolas.
export function dressNeoTokyo(L) {
  const k = L.kit; let n = 0; const r = () => ((n = (n * 9301 + 49297) % 233280), n / 233280); n = 7;
  const P = (name, x, z, o = {}) => k.prop(name, x, z, { rot: o.rot ?? (r() - 0.5) * 0.3, ...o });
  // Plaza
  P('covered_car', -30, 29, { rot: 0.25, solid: true, scale: 1.0 }); P('covered_car', 31, 25, { rot: -1.3, solid: true });
  for (const [x, z] of [[-31, 3], [-29.5, 1.2]]) P('barrel_03', x, z, { solid: true });
  P('plastic_crate_01', -30.5, 4.5, { solid: true, rot: 0.4 }); P('metal_trash_can', 32, 2, { solid: true }); P('fire_hydrant', 20, 34.2); P('fire_hydrant', -20, 34.2);
  // Calle 1
  for (const z of [-20, -44]) { P('fire_hydrant', 12.3, z); P('fire_hydrant', -12.3, z - 4); }
  for (const z of [-28, -52]) { P('metal_trash_can', 12.2, z, { solid: true }); P('metal_trash_can', -12.2, z + 3); }
  for (const z of [-14, -36]) P('concrete_road_barrier', 12.6, z, { rot: Math.PI / 2, solid: true });
  for (const z of [-18, -40, -56]) { P('street_lamp_01', 13.1, z, { rot: Math.PI, emissive: 0xffe0a0, ei: 0.15 }); L.light && L.light(11.5, 6.2, z, 0xffd9a0, 14, 0.9); }
  // Calle 2
  for (const z of [-112, -124, -134]) { P('concrete_road_barrier', 14.2, z, { rot: Math.PI / 2, solid: true }); P('concrete_road_barrier', -14.2, z + 2, { rot: Math.PI / 2, solid: true }); }
  P('barrel_03', 11, -108, { solid: true }); P('barrel_03', 12.2, -108.6, { solid: true }); P('plastic_crate_01', -11.5, -136, { solid: true, rot: 0.6 }); P('metal_trash_can', -12, -108, { solid: true });
  // Arena
  for (const z of [-160, -176, -192, -206]) { P('concrete_road_barrier', 33.5, z, { rot: Math.PI / 2, solid: true }); P('concrete_road_barrier', -33.5, z, { rot: Math.PI / 2, solid: true }); }
  for (const [x, z] of [[31, -150], [-31, -150], [30.5, -208], [-30.5, -208]]) { P('barrel_03', x, z, { solid: true }); P('plastic_crate_01', x + (x > 0 ? -1.4 : 1.4), z, { solid: true, rot: r() }); }
  P('covered_car', -30, -168, { rot: 1.1, solid: true });
}
