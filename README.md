# SimuRedressement

Transformateur, redressement simple et double alternance, filtrage par condensateur : schéma animé et
oscillogrammes pour le Bac Pro CIEL.

D'après l'applet GeoGebra « Simulation redressement diode » de Jean-Philippe Potet
(<https://www.geogebra.org/m/gmwn7u2b>), dans la même présentation que SimuOscillo, SimuOTDR et SimuFresnel.

Site statique en HTML/CSS/JavaScript (modules ES), sans construction ni dépendance.
Les fichiers doivent être servis par un serveur web (les modules ne se chargent pas en `file://`) :

```bash
cd html
python -m http.server 8792
```

puis http://localhost:8792/

## Ce que contient l'application

- **Schéma** : réseau 230 V ~, transformateur (primaire, secondaire, tension *u*ₛ), une diode
  (simple alternance) ou pont de diodes D1 à D4 (double alternance), condensateur polarisé *C*
  (case à cocher), charge *R*, tension de sortie *u*_R. Les diodes passantes sont en vert et le
  trajet du courant est animé (D1-D4 puis D2-D3 ; décharge de *C* dans *R* quand les diodes sont bloquées).
- **Oscillogrammes** : *u*ₛ en haut, *u*_R en bas, même échelle verticale et même base de temps
  (3 périodes). Valeur moyenne en pointillés ; avec le condensateur, la tension redressée non filtrée
  reste affichée pour comparer, et la charge au démarrage est visible.
- **Réglages** : *U*ₛ efficace (3 → 24 V, rapport *m* = *U*ₛ / 230), simple ou double alternance,
  seuil des diodes (idéale, 0,6 V, 0,7 V), *C* (47 µF → 10 mF), *R* (10 Ω → 2,2 kΩ), 50 ou 60 Hz,
  lecture / pause, curseur du temps, vitesse. Clavier : barre d'espace, ← →.
- **Mesures** : *Û*ₛ, *U*_R max, *U*_moy, ondulation Δ*U*, fréquence de la sortie, valeurs instantanées.
- **Entraînement** : montage tiré au hasard, redresseur et réglages masqués. L'élève mesure *Û*ₛ,
  *U*ₛ, *U*_R max, *f*_R, reconnaît le type de redressement et, avec condensateur, mesure Δ*U*.
  Tolérances : 5 % (au moins 0,3 V) sur les tensions, 3 % sur la fréquence, 15 % (au moins 0,2 V)
  sur l'ondulation. Correction détaillée, score conservé dans le navigateur.

Modèle : diodes à seuil sans résistance ; quand elles conduisent, *C* suit la tension redressée,
sinon il se décharge dans *R* (constante de temps *RC*).

## Organisation

Le dépôt reprend la structure de `/var/www/simuredressement/` sur SRV-WEB-CIEL (7.22.0.20, Apache) :

```
html/    ->  /var/www/simuredressement/html/   DocumentRoot du vhost simuredressement.eetaae.fr (contenu copié tel quel)
logs/    ->  /var/www/simuredressement/logs/   error.log et access.log d'Apache (vide dans le dépôt)
```

- `html/index.html`, `html/css/style.css`, `html/icons/` — page, apparence, icône.
- `html/js/modele.js` — calcul des tensions (sans DOM) : secondaire, redressement, filtrage, mesures.
- `html/js/schema.js` — schéma du montage (SVG), diodes passantes et trajet du courant.
- `html/js/ecran.js` — oscillogrammes (canvas).
- `html/js/app.js` — commandes, animation, mesures, entraînement.
- `html/js/format.js` — nombres à la française (commun aux simulateurs).
- `deploiement/deployer.sh` — mise à jour sur le serveur nginx du labo (comme SimuOscillo).
- `deploiement/deployer-ciel.sh` — copie de `html/` sur SRV-WEB-CIEL (à lancer seulement sur demande).
