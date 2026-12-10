/**
 * SimuRedressement — commandes, animation, schéma, oscillogrammes, mesures, entraînement.
 */
import { simuler, diodesPassantes, CAPACITES, CHARGES, PERIODES } from './modele.js';
import { construire, majSchema } from './schema.js';
import { dessiner, plagePour } from './ecran.js';
import { nombre, propre, si, lireNombre, clamp } from './format.js';

const $ = (id) => document.getElementById(id);

const etat = {
  us: 12,
  montage: 'double',
  seuil: 0.7,
  avecC: false,
  cap: 4,
  res: 3,
  f: 50,
  frac: 0,
  lecture: true,
  vitesse: 1,
  exo: null,
};
let sim = null;

const svg = $('schema');
const canvas = $('ecran');
construire(svg);

const parametres = () => ({
  us: etat.us, f: etat.f, seuil: etat.seuil, montage: etat.montage,
  avecC: etat.avecC, C: CAPACITES[etat.cap], R: CHARGES[etat.res],
});
const capTexte = (i) => `${Math.round(CAPACITES[i] * 1e6)} µF`;
const resTexte = (i) => si(CHARGES[i], 'Ω');

function recalculer() {
  sim = simuler(parametres());
}

function indice() {
  return clamp(Math.round((etat.frac / PERIODES) * sim.n), 0, sim.n);
}

/* ---------------------------------------------------------------- rendu */
function rendu() {
  const i = indice();
  const p = plagePour(sim.usMax);
  dessiner(canvas, { sim, idx: i, avecC: etat.avecC, masque: !!etat.exo, plage: p.plage, pas: p.pas, nPer: PERIODES });
  majSchema(svg, {
    montage: etat.montage,
    avecC: etat.avecC,
    passantes: diodesPassantes(sim, i, etat.montage),
    us: sim.us[i],
    conduit: !!sim.conduit[i],
    f: etat.f,
    masque: !!etat.exo,
  });
}

function majTextes() {
  const exo = etat.exo;
  const i = indice();
  $('pUs').textContent = exo ? '?' : `${etat.us} V`;
  $('pMontage').textContent = exo ? '?' : etat.montage === 'double' ? 'double alternance' : 'simple alternance';
  $('pFiltre').textContent = exo ? '?' : etat.avecC ? `C = ${capTexte(etat.cap)}` : 'sans';
  $('pUmoy').textContent = exo ? '?' : `${nombre(sim.umoy, 2)} V`;

  $('usVal').textContent = `${etat.us} V eff`;
  $('rapport').innerHTML = `Rapport <i>m</i> = ${etat.us} / 230 = ${nombre(etat.us / 230, 3)} · <i>Û</i><sub>s</sub> = ${nombre(sim.usMax, 1)} V`;
  $('capVal').textContent = capTexte(etat.cap);
  $('resVal').textContent = resTexte(etat.res);
  $('vitesseVal').textContent = `× ${propre(etat.vitesse)}`;

  const m = (nom, val, cl = '') => `<div><span>${nom}</span><b class="${cl}">${exo ? '?' : val}</b></div>`;
  let h = m('Amplitude secondaire Û<sub>s</sub>', `${nombre(sim.usMax, 2)} V`, 's');
  h += m('Maximum sortie U<sub>R max</sub>', `${nombre(sim.urMax, 2)} V`, 'r');
  h += m('Valeur moyenne U<sub>moy</sub>', `${nombre(sim.umoy, 2)} V`, 'r');
  h += etat.avecC ? m('Ondulation ΔU', `${nombre(sim.ondulation, 2)} V`, 'r') : m('Ondulation ΔU', 'sans filtrage', 'r');
  h += m('Fréquence de u<sub>R</sub>', si(sim.fr, 'Hz'), 'r');
  $('mesuresBloc').innerHTML = h;

  $('tTexte').textContent = `t = ${si(sim.t[i], 's', 3)}`;
  if (exo) $('instant').textContent = '—';
  else {
    const d = diodesPassantes(sim, i, etat.montage);
    $('instant').innerHTML =
      `<span style="color:var(--c1)">u<sub>s</sub> = ${nombre(sim.us[i], 2)} V</span><br>` +
      `<span style="color:var(--c2)">u<sub>R</sub> = ${nombre(sim.ur[i], 2)} V</span><br>` +
      `<span style="color:var(--c3);font-size:15px">${d.length ? `${d.join(' et ')} passante${d.length > 1 ? 's' : ''}` : etat.avecC ? 'diodes bloquées : C se décharge dans R' : 'diodes bloquées'}</span>`;
  }
  $('temps').value = etat.frac;
  $('lire').textContent = etat.lecture ? '⏸' : '▶';
}

function majCommandes() {
  $('us').value = etat.us;
  for (const r of document.querySelectorAll('input[name="montage"]')) r.checked = r.value === etat.montage;
  $('seuil').value = String(etat.seuil);
  $('avecC').checked = etat.avecC;
  $('cap').value = etat.cap;
  $('res').value = etat.res;
  $('cap').disabled = !etat.avecC;
  $('freq').value = String(etat.f);
  $('vitesse').value = etat.vitesse;
}

function tout(recalcul = true) {
  if (recalcul) recalculer();
  majCommandes();
  majTextes();
  rendu();
}

/* ---------------------------------------------------------------- commandes */
const lier = (el, evt, fn, recalcul = true) =>
  el.addEventListener(evt, (e) => {
    fn(e.target);
    tout(recalcul);
  });
lier($('us'), 'input', (el) => (etat.us = +el.value));
for (const r of document.querySelectorAll('input[name="montage"]')) lier(r, 'change', (el) => (etat.montage = el.value));
lier($('seuil'), 'change', (el) => (etat.seuil = +el.value));
lier($('avecC'), 'change', (el) => (etat.avecC = el.checked));
lier($('cap'), 'input', (el) => (etat.cap = +el.value));
lier($('res'), 'input', (el) => (etat.res = +el.value));
lier($('freq'), 'change', (el) => (etat.f = +el.value));
lier($('vitesse'), 'input', (el) => (etat.vitesse = +el.value), false);
lier($('temps'), 'input', (el) => { etat.frac = +el.value; etat.lecture = false; }, false);
lier($('lire'), 'click', () => (etat.lecture = !etat.lecture), false);
lier($('zero'), 'click', () => (etat.frac = 0), false);

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea, button')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    etat.lecture = !etat.lecture;
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    etat.lecture = false;
    etat.frac = clamp(etat.frac + (e.key === 'ArrowRight' ? 1 : -1) / 40, 0, PERIODES);
  } else return;
  majTextes();
  rendu();
});

/* ---------------------------------------------------------------- animation */
let avant = performance.now();
function boucle(maintenant) {
  const dt = Math.min(0.1, (maintenant - avant) / 1000);
  avant = maintenant;
  if (etat.lecture) {
    etat.frac += (dt * etat.vitesse) / 2; // une période du réseau en 2 s à la vitesse × 1
    if (etat.frac >= PERIODES) etat.frac -= PERIODES;
    majTextes();
    rendu();
  }
  requestAnimationFrame(boucle);
}

/* ---------------------------------------------------------------- thème, plein écran, taille */
$('theme').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'sombre' ? 'clair' : 'sombre';
  document.documentElement.dataset.theme = t;
  localStorage.setItem('theme', t);
  rendu();
});
$('pleinEcran').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else $('scene').requestFullscreen?.();
});
function taille() {
  const w = canvas.clientWidth;
  canvas.style.height = `${Math.round(w < 600 ? w * 0.9 : clamp(w * 0.42, 300, 440))}px`;
  rendu();
}
new ResizeObserver(taille).observe($('ecranCadre'));
document.addEventListener('fullscreenchange', taille);

/* ---------------------------------------------------------------- entraînement */
const SCORE = 'simuredressement-score';
const score = JSON.parse(localStorage.getItem(SCORE) || '{"juste":0,"total":0}');
const afficherScore = () => ($('score').textContent = score.total ? `Score : ${score.juste} / ${score.total}` : '');
let sauvegarde = null;
const auHasard = (t) => t[Math.floor(Math.random() * t.length)];

function masquer(oui) {
  $('commandesMasque').hidden = !oui;
  svg.querySelector('#grpPont').style.visibility = oui ? 'hidden' : '';
  svg.querySelector('#grpSimple').style.visibility = oui ? 'hidden' : '';
  let m = svg.querySelector('#grpMasque');
  if (!m) {
    svg.insertAdjacentHTML(
      'beforeend',
      `<g id="grpMasque"><path class="fil" d="M320 65 H372 M320 225 V245 H372 M588 40 H640 M588 245 H640" />
       <rect x="372" y="34" width="216" height="222" rx="10" fill="var(--ecran-grille)" stroke="var(--fil)" stroke-dasharray="6 5" />
       <text x="480" y="150" text-anchor="middle" font-size="56" font-weight="700" fill="var(--ecran-texte)">?</text>
       <text x="480" y="186" text-anchor="middle" class="texte">redresseur masqué</text></g>`,
    );
    m = svg.querySelector('#grpMasque');
  }
  m.style.display = oui ? '' : 'none';
}

function nouveau() {
  if (!sauvegarde) sauvegarde = { ...etat, exo: null };
  const avecC = $('exoC').checked && Math.random() < 0.5;
  Object.assign(etat, {
    us: auHasard([6, 9, 12, 15, 18, 24]),
    montage: auHasard(['simple', 'double']),
    seuil: 0.7,
    avecC,
    cap: auHasard([3, 4, 5, 6]),
    res: auHasard([2, 3, 4, 5]),
    f: 50,
    frac: PERIODES,
    lecture: false,
    exo: { avecC, compte: false },
  });
  masquer(true);
  $('questions').hidden = false;
  $('quitter').hidden = false;
  $('bilan').hidden = true;
  $('corrige').hidden = true;
  for (const q of document.querySelectorAll('.question')) {
    q.classList.remove('juste', 'faux');
    q.querySelector('.verdict').textContent = '';
    q.querySelector('input, select').value = '';
    q.hidden = q.dataset.q === 'du' && !avecC;
  }
  $('consigne').textContent = 'Mesurez sur les oscillogrammes (diodes au silicium, seuil 0,7 V). Utilisez le curseur du temps si besoin.';
  tout();
  $('scene').scrollIntoView({ behavior: 'smooth' });
}

function verifier(e) {
  e.preventDefault();
  const exo = etat.exo;
  if (!exo) return;
  const proche = (r, v, rel, abs) => Number.isFinite(r) && Math.abs(r - v) <= Math.max(rel * Math.abs(v), abs);
  const tests = {
    us: (r) => proche(r, sim.usMax, 0.05, 0.3),
    ueff: (r) => proche(r, etat.us, 0.05, 0.3),
    urmax: (r) => proche(r, sim.urMax, 0.05, 0.3),
    fr: (r) => proche(r, sim.fr, 0.03, 1),
    du: (r) => proche(r, sim.ondulation, 0.15, 0.2),
  };
  let juste = 0;
  let total = 0;
  for (const q of document.querySelectorAll('.question:not([hidden])')) {
    const id = q.dataset.q;
    const ok = id === 'montage' ? $('rMontage').value === etat.montage : tests[id](lireNombre(q.querySelector('input').value));
    total++;
    if (ok) juste++;
    q.classList.toggle('juste', ok);
    q.classList.toggle('faux', !ok);
    q.querySelector('.verdict').textContent = ok ? '✔ juste' : '✘ à revoir';
  }
  const b = $('bilan');
  b.hidden = false;
  b.classList.toggle('bravo', juste === total);
  b.textContent = juste === total ? `Bravo, tout est juste (${juste}/${total}) !` : `${juste} réponse(s) juste(s) sur ${total}.`;
  if (!exo.compte) {
    exo.compte = true;
    score.total++;
    if (juste === total) score.juste++;
    localStorage.setItem(SCORE, JSON.stringify(score));
    afficherScore();
  }
}

function correction() {
  const exo = etat.exo;
  if (!exo) return;
  const double = etat.montage === 'double';
  let h = '<h3>Correction</h3><ul>';
  h += `<li><i>Û</i><sub>s</sub> = <b>${nombre(sim.usMax, 1)} V</b> : sommet de la courbe du haut.</li>`;
  h += `<li><i>U</i><sub>s</sub> = <i>Û</i><sub>s</sub> / √2 = <b>${nombre(etat.us, 1)} V</b> (valeur efficace).</li>`;
  h += `<li>La sortie a <b>${double ? 'une bosse par alternance' : 'une bosse sur deux alternances'}</b> : redressement <b>${double ? 'double' : 'simple'} alternance</b>, donc <i>f</i><sub>R</sub> = <b>${sim.fr} Hz</b>.</li>`;
  h += `<li><i>U</i><sub>R max</sub> = <i>Û</i><sub>s</sub> − ${double ? '2 × 0,7' : '0,7'} = <b>${nombre(sim.urMax, 1)} V</b> (${double ? 'deux diodes' : 'une diode'} en conduction).</li>`;
  if (exo.avecC) h += `<li>Ondulation Δ<i>U</i> = <i>U</i><sub>max</sub> − <i>U</i><sub>min</sub> = <b>${nombre(sim.ondulation, 2)} V</b> (C = ${capTexte(etat.cap)}, R = ${resTexte(etat.res)} ; estimation <i>U</i><sub>R max</sub>/(<i>RCf</i><sub>R</sub>) = ${nombre(sim.urMax / (CHARGES[etat.res] * CAPACITES[etat.cap] * sim.fr), 2)} V).</li>`;
  h += '</ul>';
  $('corrige').innerHTML = h;
  $('corrige').hidden = false;
  etat.exo = null;
  masquer(false);
  tout();
}

function quitter() {
  if (sauvegarde) Object.assign(etat, sauvegarde);
  sauvegarde = null;
  etat.exo = null;
  masquer(false);
  $('questions').hidden = true;
  $('quitter').hidden = true;
  $('consigne').textContent = 'Cliquez sur « Nouvel exercice » : le montage est tiré au hasard et les réglages sont masqués.';
  tout();
}

$('nouveau').addEventListener('click', nouveau);
$('questions').addEventListener('submit', verifier);
$('correction').addEventListener('click', correction);
$('quitter').addEventListener('click', quitter);
afficherScore();

/* ---------------------------------------------------------------- démarrage */
tout();
taille();
requestAnimationFrame(boucle);
