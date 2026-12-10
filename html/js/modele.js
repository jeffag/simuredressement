/**
 * Modèle du montage (sans DOM) : secondaire sinusoïdal, redressement par une diode ou par un pont,
 * filtrage éventuel par un condensateur en parallèle sur la charge R.
 * Diodes à seuil (U_D) sans résistance : quand elles conduisent, le condensateur suit la tension
 * redressée ; sinon il se décharge dans R (exponentielle de constante RC).
 */

export const CAPACITES = [47e-6, 100e-6, 220e-6, 470e-6, 1000e-6, 2200e-6, 4700e-6, 10000e-6];
export const CHARGES = [10, 22, 47, 100, 220, 470, 1000, 2200];
export const PERIODES = 3; // fenêtre affichée : 3 périodes du réseau

/**
 * p : { us (V eff), f, seuil, montage: 'simple'|'double', avecC, C (F), R (Ω) }
 * Renvoie { n, t[], us[], ur[], ured[], conduit[], T, uMax, ... mesures sur la dernière période }.
 */
export function simuler(p, n = 1800) {
  const T = 1 / p.f;
  const Us = p.us * Math.SQRT2;
  const tFin = PERIODES * T;
  const dt = tFin / n;
  const nDiodes = p.montage === 'double' ? 2 : 1;
  const RC = p.R * p.C;
  const sous = 8; // sous-pas pour la décharge
  const t = new Float64Array(n + 1);
  const us = new Float64Array(n + 1);
  const ur = new Float64Array(n + 1);
  const ured = new Float64Array(n + 1);
  const conduit = new Uint8Array(n + 1);
  const redresse = (u) => Math.max(0, (p.montage === 'double' ? Math.abs(u) : u) - nDiodes * p.seuil);

  let v = 0;
  for (let i = 0; i <= n; i++) {
    const ti = i * dt;
    const u = Us * Math.sin(2 * Math.PI * p.f * ti);
    const e = redresse(u);
    if (p.avecC) {
      if (i > 0) {
        // décharge par sous-pas, recharge dès que la tension redressée dépasse celle du condensateur
        for (let k = 1; k <= sous; k++) {
          const tk = ti - dt + (k * dt) / sous;
          const ek = redresse(Us * Math.sin(2 * Math.PI * p.f * tk));
          v = Math.max(ek, v * Math.exp(-dt / sous / RC));
        }
      } else v = e;
      conduit[i] = e > 0 && e >= v - 1e-6 ? 1 : 0;
    } else {
      v = e;
      conduit[i] = e > 0 ? 1 : 0;
    }
    t[i] = ti;
    us[i] = u;
    ur[i] = v;
    ured[i] = e;
  }

  // mesures sur la dernière période (régime établi)
  const debut = Math.round(n * (1 - 1 / PERIODES));
  let max = -Infinity;
  let min = Infinity;
  let somme = 0;
  for (let i = debut; i <= n; i++) {
    max = Math.max(max, ur[i]);
    min = Math.min(min, ur[i]);
    somme += ur[i];
  }
  const umoy = somme / (n - debut + 1);
  return {
    n, t, us, ur, ured, conduit, T, tFin,
    usMax: Us,
    urMax: Math.max(0, Us - nDiodes * p.seuil),
    urMin: min,
    umoy,
    ondulation: p.avecC ? max - min : max - min,
    fr: p.montage === 'double' ? 2 * p.f : p.f,
    nDiodes,
  };
}

/** Diodes passantes à l'instant d'indice i : [] ou ['D1','D4'] / ['D2','D3'] / ['D'] */
export function diodesPassantes(sim, i, montage) {
  if (!sim.conduit[i]) return [];
  if (montage === 'simple') return ['D'];
  return sim.us[i] >= 0 ? ['D1', 'D4'] : ['D2', 'D3'];
}
