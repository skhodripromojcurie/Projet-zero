# Épisode 1 · « 06 h 42 », par les yeux d'Adam

80 secondes, vertical 9:16, un seul plan à la première personne. On ne voit
d'Adam que ses mains et ses bras. Le studio et ses plans A01 à A04 ne changent pas.

- Page interactive : `episode-1.html` (`/Projet-zero/episode-1.html`).
- Vidéo : `npm run dev -- --port 5173`, puis
  `node tools/video/filmer-episode.mjs artifacts/episode-1.mp4`
  (demande ffmpeg ; `CHROMIUM_PATH` si Chromium est déjà installé).

## Découpage

| Plan              | Temps     | Ce qu'il vit                                                                                |
| ----------------- | --------- | ------------------------------------------------------------------------------------------- |
| A01 Le réveil     | 0 – 11 s  | Paupières lourdes, ses mains, un cri dehors, coupure de courant                             |
| A02 L'interface   | 11 – 24 s | « Initialisation terminée », puis sa fiche. Il ferme les yeux : elle reste                  |
| A03 La fenêtre    | 24 – 32 s | Il se lève et s'approche                                                                    |
| A04 La rue        | 32 – 41 s | Quartier dans le noir, voiture arrêtée portière ouverte, quelqu'un court                    |
| A05 La silhouette | 41 – 50 s | Une personne traîne la jambe, lève la tête vers lui ; les phares s'éteignent, plus personne |
| A06 L'alerte      | 50 – 58 s | Quête « Les 72 premières heures », compte à rebours                                         |
| A07 La porte      | 58 – 67 s | Un choc dans l'appartement ; il ouvre la chambre, voit la porte d'entrée                    |
| A08 Le doute      | 67 – 74 s | Deux pieds coupent la lumière du palier, le judas devient noir                              |
| A09 La poignée    | 74 – 80 s | Il tend la main, la poignée tourne. Noir, titre                                             |

## Bible et choix proposés

Le découpage suit la bible enrichie (80 s, niveau 1, aucune classe, quête unique,
aucun zombie identifiable, seuils d'XP jamais affichés). Restent **à valider** :

- le texte des pensées d'Adam (`CAPTIONS` dans `src/pov/timeline.js`) ;
- les textes du Système (`PAGES` dans `src/pov/panel.js`) ;
- la coupure de courant, la voiture arrêtée et les phares qui s'éteignent ;
- la silhouette dans la fenêtre éclairée d'en face, à 9 s.

## Choix validés, modèle pour les épisodes suivants

- 80 s, vertical, pour TikTok puis Instagram.
- Ouverture immédiate sur le cri, avec l'heure à l'écran dès la première image.
- Pensées dites d'une voix basse et posée **et** écrites, mot par mot, en blanc, sans
  effet : seul le Système brille.
- Pas de musique : bruitages, silence, et un grondement grave qui monte jusqu'à la fin.
- Fin coupée net, puis « Épisode 2 » seul sur le noir. L'appel à s'abonner va dans la légende.
- Adam a 29 ans.

## Publication

Légende du premier post (TikTok puis Instagram) :

> Tu te réveilles à 6 h 42. Le monde a changé. Et quelqu'un est derrière ta porte.
> #ProjetZero #zombie #litrpg #animation3d #survie

## Fonctionnement

- `src/pov/timeline.js` : tout l'épisode, fonction absolue du temps (regard, trajet,
  mains, Système, rue, porte). Les pas suivent la distance parcourue.
- `src/environments/street.js`, `hallway.js` : la rue et le couloir d'entrée, réutilisables.
- `src/pov/scene.js` : caméra à la place des yeux, paupières, mise au point, lumières.
- `src/pov/passerby.js` : celui qui fuit et celui qui boite. La jambe valide se pose et
  ne glisse pas, l'autre racle ; le buste suit avec un temps de retard.
- Le passant est `Infecte_A.glb`, le premier infecté de l'épisode 2 : chemise à carreaux
  rouges, sang autour de la bouche. On découvre son visage quand il lève la tête ; rien ne le nomme.
- `src/environments/car.js`, `belongings.js` : voitures ; bureau, étagère et affiches de la
  chambre (épisode seulement, le studio A01–A04 garde son décor).
- `src/pov/sound.js` : vrais enregistrements CC0 (cris, souffle, pas, coups, serrure,
  rue ; sources dans `THIRD_PARTY_NOTICES.md`), sons du Système et nappes synthétisés.
  Rue et palier sont placés dans l'espace et tournent avec le regard (casque conseillé).
- `filmer-episode.mjs` : `REPRISE=1` ne refait que les textes et le son ; flou de mouvement obtenu en moyennant plusieurs instants.

## Limites

- Rendu proche d'un jeu vidéo : peau et tissus encore lisses de près.
- La voix des pensées est une voix de synthèse ; une vraie voix d'acteur ferait mieux.
- Son contrôlé par la mesure (niveaux, calage), pas à l'oreille.
- La page demande le modèle MPFB déclaré dans le manifeste (2,2 Mo, textures allégées par `tools/glb/alleger_textures.py`).
