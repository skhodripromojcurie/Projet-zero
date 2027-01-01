# Avant un tournage · contrôles obligatoires

Demande du 1er janvier 2027 : aucun bras ni aucune main dans un mur, un objet ou un
personnage. Un tournage dure plus d'une heure : tout se vérifie avant, puis les défauts sont
corrigés en une seule passe et seules les scènes touchées sont refilmées (`REPRISE=1`).

## 1. Mesure

`node tools/video/controler-collisions.mjs <épisode> [début] [fin] [pas]`

- Repère les membres dans les murs, les meubles, les rambardes et les autres personnages,
  ainsi que les petits objets qui traversent une main.
- Tout point « vu » doit être corrigé, ou regardé de près et justifié. Passer les gestes
  (prendre, ouvrir, pousser, frapper) avec un pas de 0,1 s.
- Ne voit pas : les cheveux, les vêtements amples, les très petits détails, ni une bouteille
  tenue, dont la surface compte trop peu de points. Ceux-là se contrôlent à l'œil.

`node tools/video/controler-prises.mjs <épisode> [début] [fin] [pas]`

- Vérifie que la main arrive bien jusqu'à ce qu'elle tient. Sinon : rapprocher Adam ou le
  baisser, jamais laisser la main à côté.
- Une barre, une poignée : `fist`. Un bouton, une chaînette, une fermeture : `pinch`
  (`src/pov/held.js`). Ne jamais placer un poignet à la main pour ces gestes.
- Après toute retouche des mains : `tools/video/banc-des-mains.html`.

## 2. À l'œil, sur des images rapprochées

- Les doigts touchent vraiment ce qu'ils tiennent, sans le traverser.
- Aucun objet ne flotte ; les mains et les pieds au sol ne s'y enfoncent pas.
- Les visages importants ne sont pas cachés par les cheveux ou un front baissé.
- Aucun mur sombre ne remplit l'image pendant un déplacement.
- Rien de lumineux ne passe derrière un texte ; les sous-titres restent lisibles.

## 3. Après le tournage

Revoir le film en mouvement, pas seulement des images fixes, avant de l'envoyer.
