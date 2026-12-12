"""Estrae fotogrammi di riferimento dai video di Lyra con il sequencer di Blender.
Output: references/moodboard/video/frames/<video>_<tempo>s_<etichetta>.png

Uso:
  blender.exe -b --factory-startup --python docs/scripts/REF_estrai_fotogrammi.py
"""
import bpy, os

WS = r"C:\Users\utente\LYRA_3D_WORKSPACE"
VID = os.path.join(WS, r"references\moodboard\video")
OUT = os.path.join(VID, "frames")
os.makedirs(OUT, exist_ok=True)

SHOTS = {
    "lyra2_ref_video1_presentazione.mp4": [
        (1.0, "E1_sorriso_selfie"), (5.0, "E3_parlato"), (7.0, "E3_parlato_sopracciglia"),
        (8.5, "E2_frontale_sorriso_sicuro"), (10.0, "E2_ammiccante"), (24.5, "E1_tre_quarti"),
        (40.0, "gesto_invito"), (51.8, "corpo_profilo"),
    ],
    "lyra2_ref_video2_tunnel.mp4": [
        (6.3, "E5_curiosita"), (43.0, "E6_preoccupazione"), (44.5, "testa_profilo"), (47.5, "E7_sorpresa"),
    ],
    "lyra2_ref_video3_sguardo.mp4": [
        (0.5, "E4_attenzione"), (1.3, "E4_attenzione_vicino"), (2.0, "occhio"),
    ],
}

sc = bpy.context.scene
sc.render.image_settings.file_format = "PNG"
sc.render.use_sequencer = True
ed = sc.sequence_editor_create()
coll = ed.strips if hasattr(ed, "strips") else ed.sequences  # (una collezione vuota è "falsa": niente `or`)

for name, shots in SHOTS.items():
    for s in list(coll):
        coll.remove(s)
    strip = coll.new_movie(name="v", filepath=os.path.join(VID, name), channel=1, frame_start=1)
    elem = strip.elements[0]
    sc.render.resolution_x, sc.render.resolution_y = elem.orig_width, elem.orig_height
    sc.render.resolution_percentage = 100
    fps = strip.fps
    sc.frame_start, sc.frame_end = 1, strip.frame_final_end
    tag = name.split("_")[2]  # video1, video2, ...
    for t, label in shots:
        f = 1 + int(round(t * fps))
        sc.frame_set(f)
        sc.render.filepath = os.path.join(OUT, f"{tag}_{t:04.1f}s_{label}.png")
        bpy.ops.render.render(write_still=True)
        print("FOTOGRAMMA", sc.render.filepath)
