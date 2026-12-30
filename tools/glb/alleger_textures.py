"""Allège les textures d'un GLB : PNG -> WebP, géométrie et squelette inchangés.

    python3 tools/glb/alleger_textures.py source.glb sortie.glb
"""
import io
import json
import struct
import sys

from PIL import Image

data = open(sys.argv[1], "rb").read()
size = struct.unpack("<I", data[12:16])[0]
gltf = json.loads(data[20 : 20 + size])
binary = data[28 + size :]
views = gltf["bufferViews"]
pictures = {image["bufferView"]: image for image in gltf["images"]}
blob = bytearray()
for index, view in enumerate(views):
    start = view.get("byteOffset", 0)
    chunk = binary[start : start + view["byteLength"]]
    if index in pictures:
        picture = Image.open(io.BytesIO(chunk))
        out = io.BytesIO()
        # exact : la couleur sous les pixels transparents (cheveux) est gardée.
        picture.save(out, "WEBP", quality=93, method=6, exact=True)
        if out.tell() < len(chunk):
            chunk = out.getvalue()
            pictures[index]["mimeType"] = "image/webp"
    while len(blob) % 4:
        blob.append(0)
    view["byteOffset"], view["byteLength"] = len(blob), len(chunk)
    blob += chunk
while len(blob) % 4:
    blob.append(0)
for texture in gltf["textures"]:
    if gltf["images"][texture["source"]]["mimeType"] == "image/webp":
        texture["extensions"] = {"EXT_texture_webp": {"source": texture.pop("source")}}
for key in ("extensionsUsed", "extensionsRequired"):
    gltf[key] = sorted({*gltf.get(key, []), "EXT_texture_webp"})
gltf["buffers"][0]["byteLength"] = len(blob)
text = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode()
text += b" " * (-len(text) % 4)
with open(sys.argv[2], "wb") as file:
    file.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob)))
    file.write(struct.pack("<I4s", len(text), b"JSON") + text)
    file.write(struct.pack("<I4s", len(blob), b"BIN\0") + blob)
print(f"{len(data) / 1e6:.1f} Mo -> {(28 + len(text) + len(blob)) / 1e6:.1f} Mo")
