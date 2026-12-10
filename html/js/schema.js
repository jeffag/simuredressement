/**
 * Schéma du montage (SVG 960 × 290) : réseau → transformateur → une diode ou pont de diodes
 * → condensateur polarisé (option) → charge R. Les diodes passantes et le trajet du courant
 * sont surlignés à chaque instant.
 */

/** Diode de (x1, y1) (anode) vers (x2, y2) (cathode), avec ses fils, et son nom en (lx, ly). */
function diode(id, x1, y1, x2, y2, lx, ly) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return `<g class="diode" id="${id}">
    <path class="fil" d="M${x1} ${y1} L${x2} ${y2}" />
    <g transform="translate(${mx} ${my}) rotate(${a})">
      <rect x="-13" y="-13" width="26" height="26" fill="transparent" />
      <path class="tri" d="M-11 -11 L10 0 L-11 11 Z" />
      <line x1="11" y1="-11" x2="11" y2="11" />
    </g>
    <text x="${lx}" y="${ly}" text-anchor="middle">${id}</text>
  </g>`;
}

const bobine = (x, y0, sens) => {
  // 4 spires entre y0 et y0 + 120, tournées vers la droite (sens = 1) ou la gauche (−1)
  let d = `M${x} ${y0}`;
  for (let k = 0; k < 4; k++) d += ` a15 15 0 0 ${sens > 0 ? 1 : 0} 0 30`;
  return `<path class="fil" d="${d}" />`;
};

const noeud = (x, y) => `<circle class="noeud" cx="${x}" cy="${y}" r="3.6" />`;
const borne = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="var(--composant-fond)" stroke="var(--fil)" stroke-width="2" />`;

export function construire(svg) {
  svg.innerHTML = `
  <defs>
    <marker id="pointeUs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="var(--c1)" /></marker>
    <marker id="pointeUr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="var(--c2)" /></marker>
  </defs>
  <style>@keyframes defile { to { stroke-dashoffset: -32; } } #schema .courant { animation: defile .7s linear infinite; }</style>

  <text class="titre-cmp" x="80" y="26" text-anchor="middle">RÉSEAU</text>
  <text class="titre-cmp" x="220" y="26" text-anchor="middle">TRANSFORMATEUR</text>
  <text class="titre-cmp" x="480" y="26" text-anchor="middle" id="titreRedr">PONT DE DIODES</text>
  <text class="titre-cmp" x="680" y="26" text-anchor="middle" id="titreC">FILTRAGE</text>
  <text class="titre-cmp" x="780" y="26" text-anchor="middle">CHARGE</text>

  <!-- réseau 230 V -->
  <path class="fil" d="M80 119 V65 H190 V85 M80 171 V225 H190 V205" />
  <circle class="composant" cx="80" cy="145" r="26" />
  <path class="fil" d="M64 145 q8 -12 16 0 t16 0" />
  <text class="texte" x="70" y="206" text-anchor="end">230 V ~</text>
  <text class="texte" x="70" y="224" text-anchor="end" id="txtF">50 Hz</text>

  <!-- transformateur -->
  ${bobine(190, 85, 1)}
  ${bobine(250, 85, -1)}
  <line x1="214" y1="80" x2="214" y2="210" stroke="var(--fil)" stroke-width="2.6" />
  <line x1="226" y1="80" x2="226" y2="210" stroke="var(--fil)" stroke-width="2.6" />
  <text class="texte" x="190" y="252" text-anchor="middle">primaire</text>
  <text class="texte" x="255" y="272" text-anchor="middle">secondaire</text>
  <path class="fil" d="M250 85 V65 H320 M250 205 V225 H320" />
  <g class="fleche-us">
    <line x1="290" y1="212" x2="290" y2="80" stroke-width="2.4" marker-end="url(#pointeUs)" />
    <text class="math" x="296" y="152">u<tspan dy="5" font-size="13">s</tspan></text>
  </g>

  <!-- pont de diodes -->
  <g id="grpPont">
    <path class="fil" d="M320 65 H360 V145 H400" />
    <path class="fil" d="M320 225 V262 H610 V252 a7 7 0 0 0 0 -14 V145 H560" />
    <path class="fil" d="M480 65 V40 H640 M480 225 V245 H640" />
    ${diode('D1', 400, 145, 480, 65, 424, 96)}
    ${diode('D2', 560, 145, 480, 65, 536, 96)}
    ${diode('D3', 480, 225, 400, 145, 424, 206)}
    ${diode('D4', 480, 225, 560, 145, 536, 206)}
    ${noeud(400, 145)}${noeud(480, 65)}${noeud(560, 145)}${noeud(480, 225)}
    <text class="texte" x="492" y="58">+</text>
    <text class="texte" x="492" y="242">−</text>
  </g>

  <!-- une seule diode -->
  <g id="grpSimple">
    <path class="fil" d="M320 65 H420 M500 65 H540 V40 H640 M320 225 V245 H640" />
    ${diode('D', 420, 65, 500, 65, 460, 98)}
  </g>

  <!-- rails, condensateur, charge -->
  <path class="fil" d="M640 40 H830 M640 245 H830" />
  <g id="grpC">
    <path class="fil" d="M680 40 V133 M680 153 V245" />
    <line x1="660" y1="133" x2="700" y2="133" stroke="var(--fil)" stroke-width="3" />
    <rect x="660" y="146" width="40" height="7" fill="var(--fil)" />
    <text class="texte" x="706" y="128" font-weight="700">+</text>
    <text class="math" x="652" y="160" text-anchor="end" fill="var(--ecran-texte)">C</text>
    ${noeud(680, 40)}${noeud(680, 245)}
  </g>
  <path class="fil" d="M780 40 V110 M780 180 V245" />
  <rect class="composant" x="768" y="110" width="24" height="70" rx="3" />
  <text class="math" x="764" y="150" text-anchor="end" fill="var(--ecran-texte)">R</text>
  ${noeud(780, 40)}${noeud(780, 245)}
  ${borne(830, 40)}${borne(830, 245)}
  <g class="fleche-ur">
    <line x1="855" y1="235" x2="855" y2="52" stroke-width="2.4" marker-end="url(#pointeUr)" />
    <text class="math" x="864" y="150">u<tspan dy="5" font-size="13">R</tspan></text>
  </g>

  <!-- trajets du courant -->
  <path class="courant cache" id="iPontPos" d="M320 65 H360 V145 H400 L480 65 V40 H780 V245 H480 V225 L560 145 H610 V262 H320 V225" />
  <path class="courant cache" id="iPontNeg" d="M320 225 V262 H610 V145 H560 L480 65 V40 H780 V245 H480 V225 L400 145 H360 V65 H320" />
  <path class="courant cache" id="iSimple" d="M320 65 H540 V40 H780 V245 H320 V225" />
  <path class="courant cache" id="iDecharge" d="M680 133 V40 H780 V245 H680 V153" />
  `;
}

/** e : { montage, avecC, passantes: ['D1', …], us (signe), conduit, f } */
export function majSchema(svg, e) {
  const q = (id) => svg.querySelector('#' + id);
  const double = e.montage === 'double';
  q('grpPont').classList.toggle('cache', !double);
  q('grpSimple').classList.toggle('cache', double);
  q('grpC').classList.toggle('cache', !e.avecC);
  q('titreC').classList.toggle('cache', !e.avecC);
  q('titreRedr').textContent = e.masque ? 'REDRESSEUR' : double ? 'PONT DE DIODES' : 'DIODE';
  q('txtF').textContent = `${e.f} Hz`;
  for (const d of svg.querySelectorAll('.diode')) d.classList.toggle('passante', e.passantes.includes(d.id));
  for (const c of svg.querySelectorAll('.courant')) c.style.display = e.masque ? 'none' : '';
  q('iPontPos').classList.toggle('cache', !(double && e.conduit && e.us >= 0));
  q('iPontNeg').classList.toggle('cache', !(double && e.conduit && e.us < 0));
  q('iSimple').classList.toggle('cache', !(!double && e.conduit));
  q('iDecharge').classList.toggle('cache', !(e.avecC && !e.conduit));
}
