# Visuels des épisodes 1 à 3

Reprise des images sans toucher à l'histoire, aux textes, aux voix, aux cadrages
ni à l'apparence d'Adam.

| Quoi                                          | Où                                                     |
| --------------------------------------------- | ------------------------------------------------------ |
| Mèches de cheveux posées sur la coiffure      | `src/characters/strands.js`                            |
| Plis des vêtements, grain de la peau          | `src/characters/surface.js`                            |
| Usure légère des surfaces unies               | `src/environments/objects.js` (`material`)             |
| Façades en relief, nuages                     | `src/environments/avenue.js`                           |
| Trottoir en dalles                            | `src/environments/street.js`                           |
| Vitres dépolies, porte à moulures             | `src/environments/landing.js`                          |
| Dos des affiches                              | `src/environments/shop.js`                             |
| Lumière renvoyée par les murs sur les visages | `src/pov/reflection.js`                                |
| Ombres de contact                             | `src/scenes/rendering.js`                              |
| Pyjama à pois                                 | `tools/mpfb/figurants.json`, `construire_figurants.py` |

Tout est calculé : aucune image ni aucun modèle extérieur n'a été ajouté.

## Qualités

- Sans réglage, les pages d'épisode jouent en qualité **standard** : pas d'ombres
  de contact, moins de mèches. C'est ce que voit un téléphone.
- `?qualite=haute` : tout, pour un ordinateur avec une bonne carte graphique.
- `?qualite=film` : pour `tools/video/filmer-episode.mjs` seulement. Chaque image
  est la moyenne de 4 à 12 instants décalés d'une fraction de pixel ; les ombres
  de contact y sont calculées en demi-taille.

## Limites

- Les visages restent simples en gros plan.
- Les plis sont dessinés sur le tissu : ils ne changent pas avec le mouvement.
- La fluidité sur un vrai téléphone n'a pas été mesurée.
