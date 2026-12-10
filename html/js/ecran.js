/**
 * Oscillogrammes : u_s (secondaire) en haut, u_R (sortie) en bas, même base de temps et même
 * échelle verticale pour comparer. En bas, la tension redressée sans filtrage est rappelée en
 * pointillés quand le condensateur est en place, avec la valeur moyenne.
 */
import { si, propre } from './format.js';

const PLAGES = [
  [5, 1],
  [10, 2],
  [20, 5],
  [40, 10],
];
export function plagePour(amax) {
  for (const [p, pas] of PLAGES) if (amax * 1.08 <= p) return { plage: p, pas };
  return { plage: 40, pas: 10 };
}

function couleurs() {
  const s = getComputedStyle(document.documentElement);
  const v = (n) => s.getPropertyValue(n).trim();
  return { fond: v('--ecran-fond'), grille: v('--ecran-grille'), axe: v('--ecran-axe'), texte: v('--ecran-texte'), c1: v('--c1'), c2: v('--c2'), c3: v('--c3') };
}

function fleche(ctx, x0, y0, x1, y1, t = 8) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - t * Math.cos(a - 0.4), y1 - t * Math.sin(a - 0.4));
  ctx.lineTo(x1 - t * Math.cos(a + 0.4), y1 - t * Math.sin(a + 0.4));
  ctx.closePath();
  ctx.fill();
}

/**
 * etat : { sim, idx (indice de l'instant), avecC, plage, pas, nPer }
 */
export function dessiner(canvas, etat) {
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = couleurs();
  ctx.fillStyle = c.fond;
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const { sim, idx, plage, pas, nPer } = etat;
  const x0 = 58;
  const x1 = W - 26;
  const xDe = (i) => x0 + (i / sim.n) * (x1 - x0);
  const hautPanneau = (H - 34) / 2;

  const panneau = (top, titre, coul, bas) => {
    // bas : si vrai, seulement 0 → +plage (tension redressée) ; sinon −plage → +plage
    const yHaut = top + 20;
    const yBas = top + hautPanneau - 8;
    const y0 = bas ? yBas - 6 : (yHaut + yBas) / 2;
    const k = bas ? (y0 - yHaut) / plage : (y0 - yHaut) / plage;
    const yDe = (u) => y0 - u * k;
    // grille
    ctx.strokeStyle = c.grille;
    ctx.lineWidth = 1;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = c.texte;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let u = bas ? 0 : -plage; u <= plage + 1e-9; u += pas) {
      ctx.beginPath();
      ctx.moveTo(x0, yDe(u));
      ctx.lineTo(x1, yDe(u));
      ctx.stroke();
      ctx.fillText(propre(u), x0 - 6, yDe(u));
    }
    for (let q = 1; q <= nPer * 4; q++) {
      const x = x0 + (q / (nPer * 4)) * (x1 - x0);
      ctx.beginPath();
      ctx.moveTo(x, yHaut);
      ctx.lineTo(x, bas ? y0 : yBas);
      ctx.stroke();
    }
    // axes
    ctx.strokeStyle = c.axe;
    ctx.fillStyle = c.axe;
    ctx.lineWidth = 1.3;
    fleche(ctx, x0, y0, x1 + 14, y0);
    fleche(ctx, x0, bas ? y0 : yBas, x0, yHaut - 12);
    ctx.font = 'italic 16px "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = coul;
    ctx.fillText('u', x0 + 10, yHaut - 4);
    ctx.font = 'italic 12px "Times New Roman", serif';
    ctx.fillText(titre[0], x0 + 18, yHaut);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(titre[1], x0 + 30, yHaut - 4);
    return { yDe, y0, yHaut, yBas };
  };

  const courbe = (tab, yDe, coul, de, a, epais, tirets) => {
    if (a <= de) return;
    ctx.strokeStyle = coul;
    ctx.lineWidth = epais;
    ctx.setLineDash(tirets || []);
    ctx.beginPath();
    for (let i = de; i <= a; i++) {
      const x = xDe(i);
      const y = yDe(tab[i]);
      i === de ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  };

  // ---- haut : secondaire
  const h = panneau(0, ['s', '(V) — secondaire du transformateur'], c.c1, false);
  ctx.globalAlpha = 0.4;
  courbe(sim.us, h.yDe, c.c1, 0, sim.n, 1.5, [6, 5]);
  ctx.globalAlpha = 1;
  courbe(sim.us, h.yDe, c.c1, 0, idx, 2.6);

  // ---- bas : sortie
  const b = panneau(hautPanneau + 6, ['R', '(V) — sortie du redresseur'], c.c2, true);
  if (etat.avecC && !etat.masque) {
    ctx.globalAlpha = 0.5;
    courbe(sim.ured, b.yDe, c.texte, 0, sim.n, 1.2, [3, 4]);
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 0.4;
  courbe(sim.ur, b.yDe, c.c2, 0, sim.n, 1.5, [6, 5]);
  ctx.globalAlpha = 1;
  courbe(sim.ur, b.yDe, c.c2, 0, idx, 2.8);
  // valeur moyenne (cachée pendant l'exercice)
  const ym = b.yDe(sim.umoy);
  if (!etat.masque) {
  ctx.strokeStyle = c.c3;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(x0, ym);
  ctx.lineTo(x1, ym);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = c.c3;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`U moy = ${propre(sim.umoy, 3)} V`, x1, ym - 3);
  }

  // repère de l'instant et points courants
  const x = xDe(idx);
  ctx.strokeStyle = c.texte;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, h.yHaut);
  ctx.lineTo(x, b.y0);
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (const [tab, p, coul] of [[sim.us, h, c.c1], [sim.ur, b, c.c2]]) {
    ctx.fillStyle = coul;
    ctx.beginPath();
    ctx.arc(x, p.yDe(tab[idx]), 5, 0, 2 * Math.PI);
    ctx.fill();
  }

  // base de temps
  ctx.fillStyle = c.texte;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let q = 1; q <= nPer * 2; q++) {
    const xx = x0 + (q / (nPer * 2)) * (x1 - x0);
    ctx.textAlign = q === nPer * 2 ? 'right' : 'center';
    ctx.fillText(`${q % 2 ? `${q === 1 ? '' : q}T/2` : `${q / 2 === 1 ? '' : q / 2}T`} · ${si((q / 2) * sim.T, 's')}`, xx, b.y0 + 8);
  }
  ctx.font = 'italic 15px "Times New Roman", serif';
  ctx.fillText('t', x1 + 8, b.y0 + 6);
}
