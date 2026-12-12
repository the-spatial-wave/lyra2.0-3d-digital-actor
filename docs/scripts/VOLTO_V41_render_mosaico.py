import bpy, os, numpy as np, colorsys, time
exec(open(r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\st.py').read())
sc=bpy.context.scene; sc.render.resolution_percentage=100
BASE={"LYRA_V1_C":1.0,"LYRA_V2_sopracciglia_2mm":1.0,"LYRA_V3_labbra":1.0}
RIP=dict(BASE,eyeBlink=0.12,mouthSmile=0.15,cheekSquint=0.10)
D=dict(BASE,mouthSmile=1,cheekSquint=0.75,eyeSquint=0.5,eyeBlink=0.15,noseSneer=0.15,mouthUpperUp=0.5,mouthDimple=0.2,jawOpen=0.05,LYRA_V3_sorriso_angoli=0.65)
def setm(w):
    for o in bpy.data.objects:
        if o.type=="MESH" and o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks[1:]:
                b=k.name[:-4] if k.name.endswith("Left") else (k.name[:-5] if k.name.endswith("Right") else k.name)
                k.value=w.get(k.name,w.get(b,0.0))
t0=time.time()
for cam in ("V1_cam_front","V1_cam_34"):
    for en,w in (("riposo",RIP),("D",D)):
        setm(w); sc.camera=bpy.data.objects[cam]; p=os.path.join(r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\v41', f"V41_{cam[-5:].strip('_')}_{en}.png"); sc.render.filepath=p; bpy.ops.render.render(write_still=True); print(os.path.basename(p), st(p), round(time.time()-t0))
setm({})
for n in ("V4_front_riposo","V4_front_D"): print(n, st(os.path.join(r'C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v4f', n+".png")))
bpy.ops.wm.save_mainfile(); print("SAVED", bpy.data.filepath)
# mosaico
exec(open(r"C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\s50_mosaico_v3.py", encoding="utf-8").read().split("CW, CH = 700, 350")[0])
L=lambda d,n: load(os.path.join(d, n+".png")); Wc,Hc=466,600; crop=lambda px: px[150:750,100:600]
rows=[]
for cam,lab in (("front","frontale"),("am_34","tre quarti")):
    for en,el in (("riposo","riposo"),("D","sorriso D")):
        ref=FT if en=="riposo" else V1s
        rows.append(hrow([cell(ref,Wc,Hc,"Riferimento Lyra AI"+("" if en=="riposo" else " (video 1, sorriso)")), cell(crop(L(r'C:\Users\utente\AppData\Local\Temp\claude\s\065226333629\scratchpad\v4f',f"V4_{cam}_{en}")),Wc,Hc,f"v80 · luce attuale · {lab} · {el}"), cell(crop(L(r'C:\Users\utente\AppData\Local\Temp\claude\s\525696206530\scratchpad\v41',f"V41_{cam}_{en}")),Wc,Hc,f"v81 · luce V4.1 · {lab} · {el}")]))
save("L8_V4.1_luce_confronto_2026-12-03", vstack(rows), REP); print("MOSAICO DONE")
