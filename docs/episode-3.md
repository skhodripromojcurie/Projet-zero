# Épisode 3 · « Premier sang »

80 secondes, vertical 9:16, un seul plan par les yeux d'Adam. Il reprend à l'image
exacte où l'épisode 2 s'arrête : la caméra, les mains et les cinq infectés sont lus
dans `src/ep2/`, pas recopiés.

- Page interactive : `episode-3.html`. Navigation entre épisodes sous l'image.
- Infecté, barre, commerce et cartes du Système, un par un : `modeles.html`.
- Vidéo : `npm run dev -- --port 5173`, puis
  `node tools/video/filmer-episode.mjs artifacts/episode-3.mp4 3`.

## Découpage

| Plan | Temps     | Ce qu'il vit                                                                    |
| ---- | --------- | ------------------------------------------------------------------------------- |
| C01  | 0 – 12 s  | Il fonce entre les infectés, descend deux étages, manque une marche, sort       |
| C02  | 12 – 22 s | La rue au petit matin : cri, fuyard, infecté penché, poursuivants derrière lui  |
| C03  | 22 – 35 s | Le commerce : clochette, verrou, caché derrière le comptoir pendant qu'on passe |
| C04  | 35 – 47 s | « Il me faut une arme. » Barre de fer, Identification, objectif optionnel       |
| C05  | 47 – 54 s | Un bruit dans la réserve, une chaussure derrière les cartons                    |
| C06  | 54 – 66 s | L'ex-employé surgit. Repoussé, il revient ; Adam fait basculer l'étagère        |
| C07  | 66 – 74 s | Ses mains tremblent. +20 XP, puis bonus d'improvisation +5 XP                   |
| C08  | 74 – 80 s | Niveau 2. « J'ai pris un niveau ? » Noir, « ÉPISODE 4 »                         |

Le premier combat et ses suites occupent 26 secondes. Les seuils d'expérience ne sont
jamais montrés, l'Identification ne révèle pas le niveau de l'infecté, l'inventaire
reste verrouillé : Adam porte vraiment sa barre.

## Réutilisable

- `src/rpg/items.js` : objets, six raretés et leurs couleurs, récompenses, et
  `ADAM_AFTER_EPISODE_3`, l'état de départ de l'épisode 4. Toutes les valeurs sont là.
- `src/pov/panel.js` : carte d'équipement, notification d'expérience, montée de niveau.
- `src/pov/held.js` : une prise en main calculée sur l'objet, pour toute arme.
- `src/environments/shop.js` et `shop-plan.js` : commerce et réserve ;
  `avenue.js` : la rue au niveau du sol ; `entrance.js` : le hall ; `iron-bar.js`.
- `src/ep3/props.js` : chute de l'étagère et de chaque carton, fonction absolue du temps.
- `src/pov/foley.js` : pas, chocs de métal, cartons, grognements.

## Écarts assumés avec le script

- La géographie des épisodes 1 et 2 est conservée : dans l'escalier la rampe est à sa
  droite, et la voiture arrêtée se trouve à sa droite en sortant.
- L'immeuble est privé de courant depuis l'épisode 1 ; le commerce d'en face garde un
  néon qui faiblit, comme le demande le script.

## Limites connues

- Les visages restent simples, sans expression fine.
- L'étagère, les cartons et la chute de l'infecté sont animés, pas simulés : de petites
  traversées restent possibles entre les cartons tombés.
- Les poursuivants de la rue réutilisent les infectés de l'épisode 2, le fuyard aussi.
- Les voix sont synthétiques : texte vérifié par reconnaissance vocale, jeu à juger à
  l'oreille, en particulier le « Putain ! » du combat et la dernière réplique.
- Mobile : vérifié dans un navigateur au format téléphone, pas sur un vrai appareil.

## Reprise après relecture

- Ouverture : une infectée barre la porte d'Adam, il ne peut plus rentrer chez lui.
- Combat et chute de l'étagère repris (appuis, recul, cartons, réaction du corps).
- Hall, rue, devanture et rayons détaillés (`src/environments/aftermath.js`).
- Infectés : peau marbrée, regard désaccordé, visage asymétrique.
- « De l'expérience… ? » devient « Un bonus pour une étagère… Sérieusement ? ».
- Récompenses plus lisibles, niveau 2 à 75 s, noir à 78 s. Gains d'XP inchangés.

## Passe visuelle

- `src/characters/ravages.js` : infectés (yeux voilés, lèvres fendues, mâchoire de travers,
  cheveux collés, accrocs) et mains d'Adam (phalanges, tendons, plis des manches).
  Réservé à l'épisode 3 pour l'instant ; s'applique à tout modèle de la série.
- `src/pov/throats.js` : huit sons d'infectés synthétisés (sifflement, grognement, mâchoire,
  râle, inspiration, alerte, effort, dernier souffle) et une gorge par personnage.
- Rien n'est téléchargé : ni texture, ni enregistrement externe.
