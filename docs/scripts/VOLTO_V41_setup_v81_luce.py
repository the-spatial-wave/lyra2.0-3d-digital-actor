import bpy, os
from mathutils import Vector
WS=r"C:\Users\utente\LYRA_3D_WORKSPACE"; V80=os.path.join(WS,r"blender\realtime\lyra2_REALTIME_v80_pelle.blend"); V81=os.path.join(WS,r"blender\realtime\lyra2_REALTIME_v81_luce.blend")
assert bpy.data.filepath==V80 and not os.path.exists(V81)
bpy.ops.wm.save_as_mainfile(filepath=V81, copy=False); assert bpy.data.filepath==V81
sc=bpy.context.scene
col=bpy.data.collections.new("V4.1_Luce"); sc.collection.children.link(col)
F=Vector((0,-0.05,1.65))
def mk(n,pos,E,size,color):
    L=bpy.data.lights.new(n,"AREA"); L.energy=E; L.size=size; L.color=color; L.shape="DISK"
    o=bpy.data.objects.new(n,L); col.objects.link(o); o.location=pos
    o.rotation_euler=(F-Vector(pos)).to_track_quat('-Z','Y').to_euler(); return o
mk("V41_Key",(-0.67,-0.72,2.20),60,0.6,(1.0,0.93,0.86))
mk("V41_Fill",(0.70,-0.88,1.84),20,0.6,(0.97,0.98,1.0))
mk("V41_Rim",(0.70,0.65,2.34),18,0.4,(1.0,0.95,0.92))
for c in ("Lyra2_Luci_Ritratto","V2_luci_simmetriche"):
    bpy.data.collections[c].hide_render=True
# world: forest.exr (lo stesso della Material Preview), forza 0,30; world vecchio conservato
p=os.path.join(bpy.utils.resource_path('LOCAL'),"datafiles","studiolights","world","forest.exr")
w=bpy.data.worlds.new("V4.1_World"); w.use_nodes=True; nt=w.node_tree
bg=[n for n in nt.nodes if n.type=="BACKGROUND"][0]; bg.inputs["Strength"].default_value=0.30
env=nt.nodes.new("ShaderNodeTexEnvironment"); env.image=bpy.data.images.load(p, check_existing=True)
nt.links.new(env.outputs["Color"], bg.inputs["Color"]); sc.world=w
looks=[i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items]; print(looks)
sc.view_settings.look=[l for l in looks if "Medium High" in l][0]
sc.view_settings.exposure=0.0
sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.render.resolution_x=700; sc.render.resolution_y=900; sc.render.resolution_percentage=25
BASE={"LYRA_V1_C":1.0,"LYRA_V2_sopracciglia_2mm":1.0,"LYRA_V3_labbra":1.0}
RIP=dict(BASE,eyeBlink=0.12,mouthSmile=0.15,cheekSquint=0.10)
for o in bpy.data.objects:
    if o.type=="MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]:
            base=k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
            k.value=RIP.get(k.name,RIP.get(base,0.0))
sc.camera=bpy.data.objects["V1_cam_front"]; sc.render.filepath=r"\v41\calib_e0.png"; bpy.ops.render.render(write_still=True)
print("OK", sc.view_settings.look)
