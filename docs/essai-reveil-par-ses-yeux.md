# Essai · Le réveil par les yeux d'Adam

Un seul plan de 16 s à la première personne, inspiré du principe des vidéos « POV » :
on ne voit que ses mains, peu de texte, le danger se devine. C'est un essai : le
studio et les plans A01 à A04 ne changent pas.

- Page interactive : `essai-reveil.html` (`/Projet-zero/essai-reveil.html`).
- Vidéo : `npm run dev -- --port 5173`, puis
  `node tools/video/filmer-reveil.mjs artifacts/reveil-par-ses-yeux.mp4`
  (demande ffmpeg ; `CHROMIUM_PATH` si Chromium est déjà installé).

## Découpage

| Temps | Ce qu'il vit |
| --- | --- |
| 0 – 3 s | Noir, paupières lourdes, plafond flou |
| 3 – 5,4 s | Il lève ses mains et les retourne. « Je me réveille chez moi. » |
| 5,5 s | Un cri dehors ; il se redresse d'un coup |
| 6,5 – 8 s | Ses mains tremblent sur la couette |
| 8 – 10 s | La fenêtre. En face, quelqu'un le regarde. « Quelqu'un a crié dehors. » |
| 10,3 s | Coupure de courant |
| 11 – 14 s | Le Système apparaît ; il tend la main |
| 14,3 – 16 s | Noir, titre |

## Fonctionnement (`src/pov`)

- `timeline.js` : tout le plan, fonction absolue du temps. Le corps reprend le
  redressement d'A01.
- `arms.js` : bras par cinématique inverse, paumes orientées d'après les phalanges,
  doigts repliés. Propre aux squelettes MPFB « game engine ».
- `scene.js` : caméra à la place des yeux, tête repliée, paupières, mise au point,
  coupure de courant.
- `sound.js` : bande-son entièrement synthétisée (respiration, cœur, cri, coupure,
  Système). Aucun échantillon, aucune licence.
- `filmer-reveil.mjs` : flou de mouvement obtenu en moyennant plusieurs instants.

## Limites

- Rendu proche d'un jeu vidéo, pas d'une vidéo réelle : peau lisse, décor simple.
- Le flou de mouvement n'existe que dans la vidéo, pas dans la page.
- Le cri est une voix synthétique provisoire ; un vrai enregistrement sera meilleur.
- La page demande le modèle MPFB déclaré dans le manifeste (11 Mo à charger).
