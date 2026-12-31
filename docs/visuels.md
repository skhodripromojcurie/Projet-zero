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

## Épisode 2, deuxième passe

- **Chaînette** (`src/environments/chain.js`) : longueur constante, elle contourne
  l’arête de la porte au lieu de traverser le bois ; un test le vérifie.
- **Mains** : Adam est assez près pour atteindre la chaînette, la poignée et la
  barre du chariot ; le pouce se referme sur ce qu’il tient.
- **Infectés** : pied traîné, poids qui bascule d’une jambe sur l’autre, avance
  par à-coups (`lame`, `lurch`, `sway` dans `src/actors/acting.js`).
- **Distances** : testées entre Adam, le fils, le père et chaque infecté. Le
  chariot frappe à la hanche et passe le long de la rampe.
- **Lumière** (`src/ep2/light.js`) : bloc de secours en fin de batterie, qui
  s’éteint au regard de l’infecté, au cri et à l’assaut ; l’épisode 3 enchaîne.
- **Traces** : traînée au sol et main sur le mur, vers l’étage. Elles ne sont
  expliquées nulle part : c’est une mise en scène, pas un fait établi.
- **Titres** « DERRIÈRE LA PORTE » et « PREMIER SANG », comme pour l’épisode 1.

## Épisode 1, corrections après relecture

- **Réveil** : plafond visible dès la première seconde, flou qui se résorbe ;
  mains décalées, doigts à demi fléchis, puis appui sur le matelas.
- **Rue** (`src/pov/across.js`, `src/environments/street.js`) : la rangée
  d’immeubles continue, brume, traces de freinage, bitume irrégulier, vraie
  pièce derrière la silhouette d’en face.
- **Fuyard et passant** (`src/pov/passerby.js`) : le premier reste à l’image près
  de deux secondes ; le second fait des pas plus courts, perd l’équilibre à
  l’arrêt, lève la tête avant le buste. Image nette et caméra stable à ce moment.
- **Système** : la lumière ondule autour du doigt ; objectifs agrandis.
- **Portes** : prise de poignée, bras bas dans le couloir, main qui hésite ;
  chaussures arrondies derrière la porte, un pied avant l’autre.
- **Son** (`src/pov/breath.js`) : sept états de respiration réutilisables ; bruits
  de course calés sur chaque appui et déplacés dans l’espace.
