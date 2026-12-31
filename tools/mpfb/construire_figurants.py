"""Construit les personnages de l'épisode 2 (tools/mpfb/figurants.json) et les exporte en GLB.

    blender --background --python tools/mpfb/construire_figurants.py -- dossier_sortie [Nom...]

Chaque corps est un humain MPFB (CC0). La peau photographiée, les cheveux, les
sourcils et les vêtements viennent du candidat Adam (ressources MakeHuman CC0,
docs/adam-candidat) ; ils sont retaillés sur le nouveau corps par un champ de
déplacement lisse, puis repeints (teinte, barbe, tissu, cernes, sang séché).
Textures dessinées par ce module, graines fixes : résultat reproductible.
"""

import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [ICI, os.path.join(ICI, "..", "blender")]

import bpy  # noqa: E402  (avant bmesh avec le module bpy)
import bmesh  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from mathutils.kdtree import KDTree  # noqa: E402

import commun  # noqa: E402
import expressions_mpfb  # noqa: E402
import finaliser  # noqa: E402
import mpfb_outils  # noqa: E402
import peinture  # noqa: E402
import pilosite  # noqa: E402
from habiller_adam import appliquer, exporter_glb, lier_au_squelette, masquer_peau  # noqa: E402

RACINE = os.path.join(ICI, "..", "..")
CANDIDAT = os.path.join(RACINE, "public", "assets", "models", "Adam_Morel_candidat.glb")
PIECES = {
    "cheveux": "Human.short02",
    "sourcils": "Adam_Morel.eyebrow001",
    "haut": "Sweat_anthracite_tisse",
    "bas": "Jean_indigo_use",
    "chaussures": "Chaussures",
    "peau": "Adam_Morel.body",
    "oreilles": "Adam_Morel.ears",
    "levres": "Adam_Morel.lips",
    "yeux": "Adam_Morel.high-poly",
}

# Homme moyen, proche du candidat : sert à retailler ce que ses vêtements cachent.
MANNEQUIN = {
    "gender": 1.0, "age": 0.5, "muscle": 0.52, "weight": 0.45, "proportions": 0.6, "height": 0.55,
    "cupsize": 0.5, "firmness": 0.5, "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0},
}


# ------------------------------------------------------------------ outils


def pixels(image):
    tableau = np.empty(image.size[0] * image.size[1] * 4, np.float32)
    image.pixels.foreach_get(tableau)
    return tableau.reshape(image.size[1], image.size[0], 4)


def image(nom, tableau, alpha=False):
    img = bpy.data.images.new(nom, tableau.shape[1], tableau.shape[0], alpha=alpha)
    if tableau.shape[2] == 3:
        tableau = np.dstack([tableau, np.ones(tableau.shape[:2], np.float32)])
    img.pixels.foreach_set(np.clip(tableau, 0, 1).astype(np.float32).ravel())
    img.pack()
    return img


def flou(tableau, rayon):
    """Trois moyennes glissantes : proche d'une gaussienne, sans dépendance."""
    for axe in (0, 1):
        for _ in range(3):
            cumul = np.cumsum(np.concatenate([np.take(tableau, range(-rayon - 1, 0), axe), tableau, np.take(tableau, range(rayon), axe)], axe), axe)
            n = tableau.shape[axe]
            tableau = (np.take(cumul, range(2 * rayon + 1, n + 2 * rayon + 1), axe) - np.take(cumul, range(n), axe)) / (2 * rayon + 1)
    return tableau


def bruit(points, echelle, graine=0):
    """Bruit de valeur lisse (0-1), calculé sur des positions : aucune couture d'UV."""
    p = np.asarray(points, np.float64) * echelle + graine * 7.31
    i = np.floor(p).astype(np.int64)
    f = p - i
    f = f * f * (3 - 2 * f)

    def h(d):
        q = i + np.array(d)
        n = (q[..., 0] * 73856093) ^ (q[..., 1] * 19349663) ^ (q[..., 2] * 83492791)
        n = (n ^ (n >> 13)) * 1274126177
        return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0

    total = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                w = (f[..., 0] if x else 1 - f[..., 0]) * (f[..., 1] if y else 1 - f[..., 1]) * (f[..., 2] if z else 1 - f[..., 2])
                total = total + w * h((x, y, z))
    return total


def pente(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def materiau_de(objet):
    return objet.material_slots[0].material.name.split(".0")[0] if objet.material_slots else ""


def image_de(materiau, normale=False):
    """Image reliée à la couleur (ou à la carte de relief) d'un matériau importé."""
    for noeud in materiau.node_tree.nodes:
        if noeud.type == "TEX_IMAGE":
            vers = {lien.to_node.type for sortie in noeud.outputs for lien in sortie.links}
            if ("NORMAL_MAP" in vers or "SEPARATE_COLOR" in vers) == normale:
                return noeud.image
    return None


# ------------------------------------------------------------------ candidat


def charger_candidat():
    """Importe le candidat et renvoie ses pièces, son squelette, ses images."""
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(CANDIDAT))
    nouveaux = [o for o in bpy.data.objects if o not in avant]
    armature = next(o for o in nouveaux if o.type == "ARMATURE")
    armature.data.pose_position = "REST"
    # Un objet par matériau.
    for objet in [o for o in nouveaux if o.type == "MESH" and len(o.data.materials) > 1]:
        for autre in bpy.context.view_layer.objects:
            autre.select_set(autre == objet)
        bpy.context.view_layer.objects.active = objet
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.separate(type="MATERIAL")
        bpy.ops.object.mode_set(mode="OBJECT")
    pieces = {}
    for objet in bpy.data.objects:
        if objet in avant or objet.type != "MESH":
            continue
        nom = objet.data.materials[0].name if objet.data.materials else ""
        for cle, attendu in PIECES.items():
            if nom == attendu:
                pieces[cle] = objet
    return armature, pieces


def monde(objet):
    m = np.array(objet.matrix_world)
    co = np.empty(len(objet.data.vertices) * 3)
    objet.data.vertices.foreach_get("co", co)
    return co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]


def uv_par_sommet(objet):
    uv = np.zeros((len(objet.data.vertices), 2))
    couche = objet.data.uv_layers.active.data
    for boucle in objet.data.loops:
        uv[boucle.vertex_index] = couche[boucle.index].uv
    return uv


class Champ:
    """Déplacement lisse candidat -> nouveau corps, calé sur les UV communs (hm08) et les os."""

    def __init__(self, pieces, os_source, humain, os_cible, mannequin):
        corps = np.vstack([monde(pieces[c]) for c in ("peau", "oreilles", "levres") if c in pieces])
        uv = np.vstack([uv_par_sommet(pieces[c]) for c in ("peau", "oreilles", "levres") if c in pieces])
        cible, arbre = monde(humain), KDTree(len(humain.data.loops))
        couche = humain.data.uv_layers.active.data
        for i, boucle in enumerate(humain.data.loops):
            arbre.insert((*couche[boucle.index].uv, 0), i)
        arbre.balance()
        a, b = [], []
        for p, t in zip(corps, uv):
            _, i, d = arbre.find((*t, 0))
            if d < 1.5e-3:
                a.append(p)
                b.append(cible[humain.data.loops[i].vertex_index])
        self.trouves = len(a)
        # Sous les vêtements, la peau du candidat manque : un homme moyen de même
        # maillage donne la correspondance, sommet par sommet.
        connus = KDTree(len(a))
        for i, p in enumerate(a):
            connus.insert(p, i)
        connus.balance()
        for p, q in zip(mannequin, cible):
            if connus.find(p)[2] > 0.035:
                a.append(p)
                b.append(q)
        # Les os complètent là où la peau du candidat manque sous ses vêtements.
        for bone in os_source.data.bones:
            autre = os_cible.data.bones.get(bone.name)
            if autre and not bone.name.startswith(("eye", "Root", "root")):
                a.append(np.array(os_source.matrix_world @ bone.head_local))
                b.append(np.array(os_cible.matrix_world @ autre.head_local))
        self.a, self.d = np.array(a), np.array(b) - np.array(a)

    def __call__(self, points, voisins=40, douceur=0.012):
        resultat = np.empty_like(points)
        for k in range(0, len(points), 400):
            p = points[k : k + 400]
            d2 = ((p[:, None] - self.a[None]) ** 2).sum(-1)
            i = np.argpartition(d2, voisins, 1)[:, :voisins]
            proches = np.take_along_axis(d2, i, 1)
            w = 1 / (proches + douceur**2 + 0.05 * proches[:, :].min(1, keepdims=True)) ** 1.5
            resultat[k : k + 400] = p + (self.d[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
        return resultat


def retailler(source, nom, champ, armature, corps, ecart=None):
    """Copie d'une pièce du candidat, déplacée, posée hors de la peau, liée au squelette."""
    points = champ(monde(source))
    copie = source.copy()
    copie.data = source.data.copy()
    copie.name = copie.data.name = nom
    bpy.context.scene.collection.objects.link(copie)
    for m in list(copie.modifiers):
        copie.modifiers.remove(m)
    copie.parent = None
    copie.matrix_world.identity()
    copie.data.vertices.foreach_set("co", points.ravel())
    copie.data.update()
    bm = bmesh.new()
    bm.from_mesh(copie.data)
    # L'export glTF sépare les sommets aux coutures : on les recoud pour lisser.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    if ecart:
        for _ in range(3):
            bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=0.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(copie.data)
    bm.free()
    if ecart:
        enveloppe = copie.modifiers.new("Enveloppe", "SHRINKWRAP")
        enveloppe.target = corps
        enveloppe.wrap_method = "NEAREST_SURFACEPOINT"
        enveloppe.wrap_mode = "OUTSIDE"
        enveloppe.offset = ecart
        appliquer(copie, enveloppe.name)
    for p in copie.data.polygons:
        p.use_smooth = True
    for attribut in ("custom_normal", "sharp_face", "sharp_edge"):
        if attribut in copie.data.attributes:
            copie.data.attributes.remove(copie.data.attributes[attribut])
    for groupe in list(copie.vertex_groups):
        copie.vertex_groups.remove(groupe)
    lier_au_squelette([copie], corps, armature)
    return copie


# ------------------------------------------------------------------ peinture


def par_position(humain, img, fonctions):
    """Repeint l'image pixel par pixel ; fonctions(position monde) -> (couleur sRVB, alpha)."""
    maillage = humain.data
    h, l = img.shape[:2]
    points = monde(humain)
    carte = np.full((h, l, 3), np.nan, np.float32)
    uv = maillage.uv_layers.active.data
    for p in maillage.polygons:
        boucles = list(p.loop_indices)
        for k in range(1, len(boucles) - 1):
            coins = [boucles[0], boucles[k], boucles[k + 1]]
            pts = np.array([[uv[i].uv.x * l, uv[i].uv.y * h] for i in coins])
            pos = points[[maillage.loops[i].vertex_index for i in coins]]
            x0, y0 = np.maximum(np.floor(pts.min(0)).astype(int) - 1, 0)
            x1, y1 = np.minimum(np.ceil(pts.max(0)).astype(int) + 1, [l - 1, h - 1])
            if x1 < x0 or y1 < y0:
                continue
            xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = pts
            aire = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(aire) < 1e-9:
                continue
            w1 = ((xs - ax) * (cy - ay) - (cx - ax) * (ys - ay)) / aire
            w2 = ((bx - ax) * (ys - ay) - (xs - ax) * (by - ay)) / aire
            w0 = 1 - w1 - w2
            dedans = (w0 > -0.15) & (w1 > -0.15) & (w2 > -0.15)
            zone = carte[y0 : y1 + 1, x0 : x1 + 1]
            valeurs = w0[..., None] * pos[0] + w1[..., None] * pos[1] + w2[..., None] * pos[2]
            zone[dedans] = valeurs[dedans]
    masque = ~np.isnan(carte[..., 0])
    p = carte[masque]
    rgb = img[masque][:, :3]
    for fonction in fonctions:
        couleur, alpha = fonction(p, rgb)
        rgb = rgb * (1 - alpha[:, None]) + np.asarray(couleur) * alpha[:, None]
    img[masque, :3] = rgb
    return img


def peindre_peau(humain, recette, base, reperes):
    peau = recette["peau"]
    img = base[..., :3].copy()
    if peau.get("imberbe"):
        # Sans barbe : les tons de la joue, avec le grain de la peau d'origine.
        doux = flou(img, 14)
        grain = (img - flou(img, 3)).mean(-1, keepdims=True)
    gris = img.mean(-1, keepdims=True)
    img = (gris + (img - gris) * peau["saturation"]) * np.array(peau["teinte"], np.float32)
    yeux = [np.array(reperes["joint-l-eye"]), np.array(reperes["joint-r-eye"])]
    milieu = sum(yeux) / 2
    e = np.linalg.norm(yeux[0] - yeux[1])
    bouche = np.array([0, milieu[1] - 0.35 * e, milieu[2] - 1.22 * e])
    infecte = recette.get("infecte", 0)
    zone_barbe = pilosite.zone_barbe(reperes)
    couches = []

    if peau.get("imberbe"):
        joue = np.array([0.89, 0.71, 0.6]) * np.array(peau["teinte"])
        if infecte:
            joue = joue.mean() + (joue - joue.mean()) * peau["saturation"]

        def sans_barbe(p, rgb):
            bas = pente(-p[:, 2], -(milieu[2] - 0.5 * e), -(milieu[2] - 0.85 * e)) * pente(p[:, 2], milieu[2] - 3.4 * e, milieu[2] - 2.8 * e)
            devant = pente(-p[:, 1], -(milieu[1] + 1.9 * e), -(milieu[1] + 1.1 * e))
            levres = pente(np.hypot(p[:, 0] / (0.5 * e), (p[:, 2] - bouche[2]) / (0.2 * e)), 0.85, 1.15)
            fin = bruit(p, 900, 3)[:, None] * 0.035 - 0.017 + (bruit(p, 90, 4)[:, None] - 0.5) * 0.05
            return joue + fin, bas * devant * levres * 0.93

        couches.append(sans_barbe)
    if recette.get("barbe"):
        poil = peinture.srgb(recette["barbe"]["couleur"])

        def barbe(p, rgb):
            dedans = np.array([zone_barbe(Vector(q)) for q in np.round(p[:: max(1, len(p) // 60000)], 4)], np.float32)
            del dedans
            bas = pente(-p[:, 2], -(milieu[2] - 0.62 * e), -(milieu[2] - 0.95 * e)) * pente(p[:, 2], milieu[2] - 2.6 * e, milieu[2] - 2.2 * e)
            devant = pente(-p[:, 1], -(milieu[1] + 1.35 * e), -(milieu[1] + 1.0 * e))
            joue = pente(-p[:, 2] + 0.35 * np.abs(p[:, 0]), -(milieu[2] - 0.75 * e), -(milieu[2] - 1.05 * e))
            levres = pente(np.hypot(p[:, 0] / (0.47 * e), (p[:, 2] - bouche[2]) / (0.17 * e)), 0.9, 1.2)
            brins = 0.45 + 0.55 * pente(bruit(p, np.array([1500, 1500, 500]), 9), 0.35, 0.65)
            return poil, bas * devant * joue * levres * brins * recette["barbe"]["opacite"]

        couches.append(barbe)

    def cernes(p, rgb):
        d = np.minimum(*[np.linalg.norm((p - o) / np.array([0.36 * e, 0.6 * e, 0.27 * e]) + np.array([0, 0, 0.28]), axis=1) for o in yeux])
        teinte = [0.23, 0.15, 0.17] if infecte else [0.42, 0.26, 0.25]
        return teinte, pente(-d, -1.25, -0.35) * peau.get("cernes", 0.0)

    couches.append(cernes)
    if recette.get("cheveux"):
        racines = np.array([0.075, 0.066, 0.06]) * np.array(recette["cheveux"]["couleur"])

        def cuir(p, rgb):
            # Sous les mèches, jamais de peau nue : la ligne descend vers la nuque.
            recul = np.clip((p[:, 1] - milieu[1]) / e, -0.2, 3.0)
            ligne = milieu[2] + np.interp(recul, [-0.2, 0.6, 1.2, 1.9, 2.6], [1.5, 1.15, 0.7, -0.1, -0.75]) * e
            ligne = ligne + (bruit(p, 160, 41) - 0.5) * 0.3 * e
            grain = 0.75 + 0.5 * bruit(p, 900, 42)[:, None]
            return racines * grain, pente(p[:, 2] - ligne, 0.0, 0.3 * e) * 0.94

        couches.append(cuir)
    if infecte:

        def veines(p, rgb):
            fil = np.abs(bruit(p, np.array([42, 42, 26]), 21) - 0.5) + 0.35 * np.abs(bruit(p, 95, 22) - 0.5)
            ou = pente(bruit(p, 14, 23), 0.45, 0.75)
            return [0.2, 0.24, 0.3], pente(-fil, -0.045, -0.01) * ou * 0.5 * infecte

        def taches(p, rgb):
            a = bruit(p, 34, 24) * 0.5 + bruit(p, 12, 25) * 0.3 + bruit(p, 110, 26) * 0.2
            return [0.27, 0.25, 0.26], pente(a, 0.42, 0.72) * 0.55 * infecte

        def levres(p, rgb):
            d = np.hypot(p[:, 0] / (0.46 * e), (p[:, 2] - bouche[2]) / (0.17 * e))
            return [0.36, 0.31, 0.32], pente(-d, -1.15, -0.7) * (p[:, 1] < bouche[1] + 0.35 * e) * 0.8

        def sang(p, rgb):
            # Une éclaboussure de travers, coulée sur le menton et le cou ; les mains.
            devant = p[:, 1] < milieu[1] + 0.5 * e
            tache = 0.62 * bruit(p, 62, 31) + 0.38 * bruit(p, 190, 36)
            d = np.hypot((p[:, 0] - 0.16 * e) / (0.8 * e), (p[:, 2] - bouche[2] + 0.3 * e) / (0.62 * e))
            autour = pente(tache - 0.62 * d, 0.02, 0.16) * devant
            filets = pente(bruit(p, np.array([150, 150, 10]), 32) - 0.12 * bruit(p, 60, 37), 0.55, 0.68)
            sous = pente(-p[:, 2], -bouche[2] + 0.05 * e, -bouche[2] + 0.4 * e) * pente(p[:, 2], bouche[2] - 3.2 * e, bouche[2] - 1.0 * e) * pente(-np.abs(p[:, 0] - 0.12 * e), -0.55 * e, -0.3 * e) * devant
            mains = pente(np.abs(p[:, 0]), 0.4, 0.5) * pente(bruit(p, 55, 33) * 0.6 + bruit(p, 17, 34) * 0.4, 0.42, 0.6)
            nuance = 0.45 + 0.75 * bruit(p, 150, 35)[:, None]
            return np.array([0.22, 0.05, 0.04]) * nuance, np.maximum(np.maximum(autour, filets * sous * 0.8), mains * 0.85) * 0.92 * infecte

        couches += [veines, taches, levres, sang]
    return par_position(humain, img, couches)


def tissu(recette, reference, taille=1024):
    """Motif du vêtement ; les ombres de l'image d'origine (coutures, usure) sont gardées."""
    ref = reference[..., :3].mean(-1)
    ref = ref / max(ref.mean(), 1e-4)
    y, x = np.mgrid[0:taille, 0:taille]
    alea = np.random.default_rng(3)
    couleur = np.array(recette["couleur"], np.float32)
    img = np.ones((taille, taille, 3), np.float32) * couleur
    motif = recette["motif"]
    if motif == "chine":
        img = img * (0.8 + 0.4 * alea.random((taille, taille, 1)))
    elif motif == "jean":
        img = img * (0.82 + 0.36 * np.repeat(alea.random((taille, taille // 2, 1)), 2, 1))
    trame = 0.94 + 0.06 * ((x + y) % 4 < 2)
    if ref.shape != (taille, taille):
        ref = np.ones((taille, taille))
    return img * trame[..., None] * np.clip(ref, 0.45, 1.5)[..., None] ** 0.8


def dessiner_motif(objet, img, motif, epaule, coude, taille_m):
    """Carreaux et rayures posés d'après la position : ils se suivent d'une pièce à l'autre."""
    k = 1.75 / taille_m
    a, axe = np.array(epaule), np.array(coude) - np.array(epaule)
    axe = axe / np.linalg.norm(axe)
    travers = np.array([axe[2], 0, -axe[0]])

    def reperer(p):
        q = p.copy()
        miroir = np.sign(q[:, 0])
        q[:, 0] = np.abs(q[:, 0])
        manche = (q[:, 0] > a[0] * 1.02) & (q[:, 2] > a[2] - 0.55 * taille_m / 1.75)
        long_, large = q[:, 2] * k, q[:, 0] * miroir * k
        s = (q - a) @ axe
        long_ = np.where(manche, (a[2] - s) * k, long_)
        # Autour du corps : l'angle remplace x, sinon les côtés s'étirent.
        large = np.where(manche, ((q - a) @ travers - 0.6 * q[:, 1]) * k, large - 0.55 * p[:, 1] * miroir * k)
        return long_, large

    def bandes(v, pas, largeur, decalage=0.0):
        r = np.abs(((v + decalage) / pas) % 1 - 0.5) * pas
        return pente(-r, -largeur / 2 - 0.0012, -largeur / 2 + 0.0012)

    def carreaux(ton, pas, largeur, decalage, force, sens):
        def f(p, rgb):
            return ton, bandes(reperer(p)[sens], pas, largeur, decalage) * force
        return f

    def etiquette(p, rgb):
        # Badge vierge : ni nom, ni marque.
        dx, dz = np.abs(p[:, 0] * k - 0.082) - 0.03, np.abs((p[:, 2] - a[2]) * k + 0.13) - 0.016
        d = np.where(p[:, 1] < 0, np.maximum(dx, dz), 1.0)
        return [0.78, 0.77, 0.72], pente(-d, -0.0015, 0.0015)

    def boutonnage(p, rgb):
        haut_ = np.where((p[:, 1] < 0) & ((p[:, 2] - a[2]) * k > -0.13), np.abs(p[:, 0] * k) - 0.016, 1.0)
        return [0.62, 0.6, 0.52], pente(-haut_, -0.0015, 0.0015) * 0.8

    def pois(p, rgb):
        # Un point par case d'un réseau dans l'espace : rond partout, sans étirement.
        pas = 0.034
        q = p * k / pas
        case = np.floor(q)
        d = np.full(len(p), 9.0)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    c = case + [dx, dy, dz]
                    ecart = np.stack([bruit(c + 0.5, 1.0, g) for g in (51, 52, 53)], 1) * 0.5 + 0.25
                    d = np.minimum(d, np.linalg.norm(q - c - ecart, axis=1))
        return [0.62, 0.7, 0.8], pente(-d * pas, -0.0062, -0.005) * 0.85

    couches = {
        "badge": [boutonnage, carreaux([0.62, 0.6, 0.52], 0.3, 0.012, 0.05, 0.75, 0), etiquette],
        "carreaux": [
            carreaux([0.3, 0.09, 0.08], 0.085, 0.042, 0, 0.6, 0), carreaux([0.3, 0.09, 0.08], 0.085, 0.042, 0, 0.6, 1),
            carreaux([0.5, 0.46, 0.38], 0.085, 0.004, 0.04, 0.55, 0), carreaux([0.5, 0.46, 0.38], 0.085, 0.004, 0.04, 0.55, 1),
        ],
        "rayures": [carreaux([0.5, 0.48, 0.44], 0.07, 0.022, 0, 0.9, 0)],
        "pyjama": [pois],
    }.get(motif, [])
    return par_position(objet, img, couches) if couches else img


def salir(objet, img, infecte, bouche_z):
    """Sang séché, crasse et usure sur les vêtements d'un infecté."""

    def crasse(p, rgb):
        a = bruit(p, 8, 41) * 0.6 + bruit(p, 30, 42) * 0.4 + 0.22 * pente(-p[:, 2], -0.8, -0.1)
        return [0.1, 0.085, 0.065], pente(a, 0.45, 0.85) * 0.6 * infecte

    def sang(p, rgb):
        poitrine = np.linalg.norm((p - np.array([0.02, -0.12, bouche_z - 0.28])) / np.array([0.13, 0.16, 0.24]), axis=1)
        manche = np.linalg.norm((p - np.array([-0.44, 0.0, bouche_z - 0.5])) / np.array([0.13, 0.2, 0.2]), axis=1)
        d = np.minimum(poitrine, manche) - 1.1 * (bruit(p, 17, 43) - 0.35) - 0.4 * (bruit(p, 60, 44) - 0.5)
        nuance = 0.7 + 0.5 * bruit(p, 70, 45)[:, None]
        return np.array([0.17, 0.035, 0.028]) * nuance, pente(-d, -0.75, -0.35) * 0.93 * infecte

    return par_position(objet, img, [crasse, sang])


def principled(nom, img, rugosite, relief=None, force=1.0, alpha=False):
    mat = finaliser.materiau_simple(nom, (1, 1, 1), rugosite, img)
    noeuds, liens = mat.node_tree.nodes, mat.node_tree.links
    bsdf = noeuds["Principled BSDF"]
    if alpha:
        tex = next(n for n in noeuds if n.type == "TEX_IMAGE")
        liens.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        mat.surface_render_method = "BLENDED"
    if relief:
        tex = noeuds.new("ShaderNodeTexImage")
        tex.image = relief
        tex.image.colorspace_settings.name = "Non-Color"
        carte = noeuds.new("ShaderNodeNormalMap")
        carte.inputs["Strength"].default_value = force
        liens.new(tex.outputs["Color"], carte.inputs["Color"])
        liens.new(carte.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def couper_manches(objet, armature, part):
    """Manches courtes : coupe nette du bras à « part » du trajet épaule-coude."""
    if part >= 1:
        return
    bm = bmesh.new()
    bm.from_mesh(objet.data)
    for cote in "lr":
        a = armature.matrix_world @ armature.data.bones[f"upperarm_{cote}"].head_local
        b = armature.matrix_world @ armature.data.bones[f"lowerarm_{cote}"].head_local
        axe = (b - a).normalized()
        point = a.lerp(b, part)
        signe = 1 if a.x > 0 else -1

        def au_bras(p):
            # Le flanc d'un corps large passe aussi le plan de coupe : rester près de l'os.
            return signe * p.x > abs(a.x) * 0.9 and (p - a - axe * (p - a).dot(axe)).length < 0.12 + 0.6 * max(0.0, (p - b).dot(axe))

        geom = [f for f in bm.faces if au_bras(f.calc_center_median())]
        geom += list({e for f in geom for e in f.edges}) + list({v for f in geom for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=point, plane_no=axe)
        dehors = [v for v in bm.verts if au_bras(v.co) and (v.co - point).dot(axe) > 1e-4]
        bmesh.ops.delete(bm, geom=dehors, context="VERTS")
    bm.to_mesh(objet.data)
    bm.free()


def yeux_images(source, vitreux):
    img = pixels(source)[..., :3].copy()
    if vitreux:
        gris = img.mean(-1, keepdims=True)
        img = gris + (img - gris) * 0.35
        img = img * 0.4 + np.array([0.2, 0.21, 0.185])  # voile laiteux
    else:
        img *= 0.92
    return img


def construire(nom, recette, sortie):
    commun.vider_scene()
    for bloc in (bpy.data.images, bpy.data.materials, bpy.data.meshes, bpy.data.armatures):
        for element in list(bloc):
            bloc.remove(element)
    HumanService, TargetService, _ = mpfb_outils.services()
    moyen = HumanService.create_human(macro_detail_dict=MANNEQUIN)
    mannequin = np.array(mpfb_outils.sommets_evalues(moyen))
    corps = moyen.vertex_groups["body"].index
    mannequin = mannequin[[any(g.group == corps and g.weight >= 0.5 for g in v.groups) for v in moyen.data.vertices]]
    mannequin *= 1.797 / np.ptp(mannequin[:, 2])
    bpy.data.objects.remove(moyen)
    humain = HumanService.create_human(macro_detail_dict=recette["macros"])
    manquantes = mpfb_outils.charger_cibles(humain, recette["visage"], TargetService)
    if manquantes:
        print("Cibles ignorées :", manquantes)
    facteur = recette["taille_m"] / mpfb_outils.hauteur_corps(humain)
    humain.scale = [s * facteur for s in humain.scale]
    with bpy.context.temp_override(object=humain, active_object=humain, selected_editable_objects=[humain]):
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    chemin = mpfb_outils.trouver_ressource("eyes/high-poly/high-poly.mhclo", "eyes")
    yeux = HumanService.add_mhclo_asset(chemin, humain, asset_type="Eyes", subdiv_levels=0, material_type="MAKESKIN")
    yeux.name = "Yeux"
    humain.name = "Corps"
    canaux = expressions_mpfb.ajouter_expressions(humain)
    squelette = HumanService.add_builtin_rig(humain, "game_engine")
    squelette.name = nom
    reperes = mpfb_outils.reperes(humain)
    finaliser.figer_formes(humain, canaux)
    couleurs = {"dents": [0.55, 0.48, 0.34], "langue": [0.2, 0.09, 0.09]} if recette.get("infecte") else {"dents": [0.8, 0.76, 0.68], "langue": [0.42, 0.15, 0.14]}
    bouche = finaliser.bouche(humain, couleurs)
    finaliser.retirer_aides(humain, squelette, bouche)
    finaliser.retirer_cornees(yeux)
    finaliser.os_des_yeux(squelette, yeux, reperes)
    for objet in bouche:
        finaliser.lier(objet, squelette)
    for p in humain.data.polygons:
        p.use_smooth = True

    source, pieces = charger_candidat()
    champ = Champ(pieces, source, humain, squelette, mannequin)
    print(nom, "correspondances :", champ.trouves, flush=True)
    base = pixels(image_de(pieces["peau"].data.materials[0]))
    peau = image(f"{nom} peau", peindre_peau(humain, recette, base, reperes))
    rugosite = 0.62 if recette.get("infecte") else 0.56
    finaliser.remplacer_materiau(humain, principled("Peau", peau, rugosite))
    for p in humain.data.polygons:
        p.material_index = 0
    iris = image(f"{nom} yeux", yeux_images(image_de(pieces["yeux"].data.materials[0]), recette["yeux"] == "vitreux"))
    finaliser.remplacer_materiau(yeux, principled("Yeux", iris, 0.12))

    porte = [humain, yeux, *bouche]
    bouche_z = reperes["joint-l-eye"].z - 0.075
    vetements = []
    for cle, ecart in (("haut", 0.011), ("bas", 0.007), ("chaussures", None)):
        if not recette.get(cle):
            continue
        objet = retailler(pieces[cle], {"haut": "Haut", "bas": "Pantalon", "chaussures": "Chaussures"}[cle], champ, squelette, humain, ecart)
        if cle == "chaussures":
            objet.data.materials.clear()
            objet.data.materials.append(finaliser.materiau_simple("Chaussures", recette[cle], 0.8))
        else:
            if cle == "haut":
                couper_manches(objet, squelette, recette[cle]["manches"])
            origine = pieces[cle].data.materials[0]
            dessin = tissu(recette[cle], pixels(image_de(origine)))
            bras = [squelette.matrix_world @ squelette.data.bones[b].head_local for b in ("upperarm_l", "lowerarm_l")]
            dessin = dessiner_motif(objet, dessin, recette[cle]["motif"], *bras, recette["taille_m"])
            if recette.get("infecte"):
                dessin = salir(objet, dessin, recette["infecte"], bouche_z)
            objet.data.materials.clear()
            objet.data.materials.append(principled("Haut" if cle == "haut" else "Pantalon", image(f"{nom} {cle}", dessin), 0.9, image_de(origine, True)))
        vetements.append(objet)
    if recette.get("cheveux"):
        reglages = recette["cheveux"]
        objet = retailler(pieces["cheveux"], "Cheveux", champ, squelette, humain)
        centre = np.array(reperes["joint-head"]) + np.array([0, 0, 0.07])
        p = monde(objet)
        alea = np.random.default_rng(reglages["graine"])
        ecarts = bruit(p, 30, reglages["graine"])[:, None] - 0.5
        p = centre + (p - centre) * (reglages["gonfle"] + 0.004 + ecarts * reglages["desordre"] * 14)
        if reglages.get("longueur"):
            # Mèches longues : l'arrière et les côtés tombent, le dessus reste en place.
            arriere = pente(p[:, 1], centre[1] - 0.045, centre[1] + 0.02)
            bas = pente(-p[:, 2], -(centre[2] + 0.03), -(centre[2] - 0.06))
            chute = arriere * bas
            p[:, 2] -= chute * reglages["longueur"] * (0.8 + 0.4 * alea.random(len(p)))
            p[:, 0] *= 1 + 0.12 * chute
            p[:, 1] += 0.012 * chute
        objet.data.vertices.foreach_set("co", p.ravel())
        objet.data.update()
        meches = pixels(image_de(pieces["cheveux"].data.materials[0])).copy()
        gris = meches[..., :3].mean(-1, keepdims=True)
        blanc = (np.random.default_rng(9).random((1, meches.shape[1], 1)) < reglages["gris"]).astype(np.float32) * 0.35
        meches[..., :3] = meches[..., :3] * np.array(reglages["couleur"]) * (1 - blanc) + gris * 1.6 * blanc
        objet.data.materials.clear()
        objet.data.materials.append(principled("Cheveux", image(f"{nom} cheveux", meches, True), 0.85, alpha=True))
        porte.append(objet)
    sourcils = retailler(pieces["sourcils"], "Sourcils", champ, squelette, humain)
    poils = pixels(image_de(pieces["sourcils"].data.materials[0])).copy()
    poils[..., :3] *= np.array(recette["sourcils"])
    sourcils.data.materials.clear()
    sourcils.data.materials.append(principled("Sourcils", image(f"{nom} sourcils", poils, True), 0.8, alpha=True))
    porte.append(sourcils)

    masquer_peau(humain, vetements)
    if recette.get("chaussures"):
        dessus = monde(vetements[-1])[:, 2].max() - 0.015
        bm = bmesh.new()
        bm.from_mesh(humain.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z < dessus for v in f.verts)], context="FACES")
        bm.to_mesh(humain.data)
        bm.free()
    garder = {squelette, *porte, *vetements}
    for objet in list(bpy.data.objects):
        if objet not in garder:
            bpy.data.objects.remove(objet, do_unlink=True)
    for objet in garder:
        if objet.type == "MESH":
            objet.data.name = objet.name
    chemin = os.path.join(sortie, f"{nom}.glb")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(sortie, f"{nom}.blend"))
    exporter_glb(chemin, export_image_format="WEBP", export_image_quality=82, export_morph_normal=False, export_vertex_color="NONE")
    triangles = sum(len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in garder if o.type == "MESH")
    print(f"{nom} : {triangles} triangles, {os.path.getsize(chemin) / 1e6:.1f} Mo", flush=True)


def main():
    args = commun.arguments()
    with open(os.path.join(ICI, "figurants.json"), encoding="utf-8") as f:
        recettes = json.load(f)["personnages"]
    sortie = os.path.abspath(args[0])
    os.makedirs(sortie, exist_ok=True)
    for nom in args[1:] or recettes:
        construire(nom, recettes[nom], sortie)


if __name__ == "__main__":
    main()
