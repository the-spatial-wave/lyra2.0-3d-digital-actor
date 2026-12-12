import bpy, os
sc=bpy.context.scene; assert bpy.data.filepath.endswith("v81_luce.blend") and sc.world.name=="V4.1_World"
sc.view_settings.look="AgX - Medium High Contrast"
sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.render.resolution_x=700; sc.render.resolution_y=900; sc.render.resolution_percentage=25
BASE={"LYRA_V1_C":1.0,"LYRA_V2_sopracciglia_2mm":1.0,"LYRA_V3_labbra":1.0}
RIP=dict(BASE,eyeBlink=0.12,mouthSmile=0.15,cheekSquint=0.10)
for o in bpy.data.objects:
    if o.type=="MESH" and o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]:
            base=k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
            k.value=RIP.get(k.name,RIP.get(base,0.0))
sc.camera=bpy.data.objects['V1_cam_front']; sc.render.filepath=r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\v41\calib_e0.png'; bpy.ops.render.render(write_still=True)
print("OK", sc.view_settings.look, [o.name for o in bpy.data.collections["V4.1_Luce"].objects])
import bpy, numpy as np, colorsys
exec(open(r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\st.py').read())
sc=bpy.context.scene; O=bpy.data.objects
O["V41_Key"].data.energy=30; O["V41_Fill"].data.energy=10; O["V41_Rim"].data.energy=12
sc.view_settings.exposure=-0.6; sc.render.filepath=r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\v41\calib_b.png'; bpy.ops.render.render(write_still=True)
print("b", st(r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\v41\calib_b.png'))
