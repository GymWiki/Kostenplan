# Vergelijkt screenshots/before met screenshots/after: aantal afwijkende pixels en een voor/na/verschil-afbeelding.
import sys, os
from PIL import Image, ImageChops
voor, na, uit = "screenshots/before", "screenshots/after", "screenshots/vergelijking"
os.makedirs(uit, exist_ok=True)
for f in sorted(os.listdir(voor)):
    a, b = Image.open(f"{voor}/{f}").convert("RGB"), Image.open(f"{na}/{f}").convert("RGB")
    if a.size != b.size:
        print(f"{f}: AFMETING {a.size} -> {b.size}"); continue
    d = ImageChops.difference(a, b)
    bb = d.getbbox()
    n = sum(1 for px in d.getdata() if max(px) > 8)
    print(f"{f}: {n} px afwijkend ({100*n/(a.size[0]*a.size[1]):.3f}%)  bbox={bb}")
    w, h = a.size
    sheet = Image.new("RGB", (w*3+40, h), "white")
    sheet.paste(a, (0,0)); sheet.paste(b, (w+20,0))
    amp = d.point(lambda v: 255 if v > 8 else 0)
    sheet.paste(amp, (2*w+40,0))
    sheet.save(f"{uit}/{f}")
