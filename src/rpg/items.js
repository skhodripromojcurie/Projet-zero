// Equipment of the series. Everything here is provisional and meant to be
// edited: the pages of the System are drawn from these values.
export const RARITIES = {
  commun: { label: "COMMUNE", colour: "#aeb6ba" },
  "peu-commun": { label: "PEU COMMUNE", colour: "#63c987" },
  rare: { label: "RARE", colour: "#5aa2ff" },
  epique: { label: "ÉPIQUE", colour: "#b07bff" },
  legendaire: { label: "LÉGENDAIRE", colour: "#ff9a3d" },
  mythique: { label: "MYTHIQUE", colour: "#ff5148" },
};

export const ITEMS = {
  "barre-de-fer": {
    name: "BARRE DE FER",
    rarity: "commun",
    category: "Arme contondante",
    level: 1,
    damage: [4, 7],
    durability: [34, 40],
    // Two blows in the street cost it five points.
    wornAfterEpisode6: [29, 40],
  },
};

export const REWARDS = {
  // Half a bar at level 1; the first kill and its bonus bring the other half.
  rescue: 25,
  infected: 20,
  improvised: 5,
  precision: 5,
  shelter: 10,
  pointsPerLevel: 3,
};

/** What the man by Building B had on him. */
export const LOOT = { credits: 12, keys: ["cles-batiment-b-24"] };

/** The identification card of any weapon, ready for the panel. */
export function weaponPage(id) {
  const { name, rarity, category, level, damage, durability } = ITEMS[id];
  const { label, colour } = RARITIES[rarity];
  return {
    head: "IDENTIFICATION",
    title: name,
    accent: colour,
    dense: 0.6,
    tag: label,
    note: category,
    rows: [
      ["Niveau requis", String(level)],
      ["Dégâts", damage.join("–")],
      ["Durabilité", durability.join("/")],
    ],
  };
}

/** What the next episode starts from. */
export const ADAM_AFTER_EPISODE_3 = {
  name: "Adam Morel",
  level: 2,
  class: null,
  profession: null,
  freePoints: 3,
  equipped: "barre-de-fer",
  inventory: "verrouillé",
  kills: 1,
  bonuses: ["Élimination environnementale"],
  quests: {
    active: ["Les 72 premières heures"],
    optionalDone: ["Obtenir une arme de mêlée"],
  },
  place: {
    where: "réserve du commerce",
    shopDoor: "verrouillée",
    shelf: "renversée",
    infected: "éliminé, sous le rayonnage",
  },
};
