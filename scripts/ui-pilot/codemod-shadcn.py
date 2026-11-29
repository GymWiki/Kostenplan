# Zet imports van de oude UI-primitieven (button, card, input, badge) om naar de shadcn-versies, voor de productpagina's
# (niet voor landing en marketing). Draai vanuit de projectroot.
import re, os, sys
UITSLUITEN = (
    "app/components/landing/", "app/components/marketing/", "app/components/shadcn/", "app/blog/", "app/features/", "app/kennisbank/",
    "app/prijzen/", "app/voor/", "app/rekentool/", "app/rekentool-op-eigen-website/", "app/rekentool-templates/", "app/online-offerte-maken/",
    "app/offerte-calculator/", "app/prijs-calculator/", "app/voorbeelden-rekentools/", "app/stijlgids/", "app/zz-preview/", "app/demo/",
    "app/test-embed/", "app/algemene-voorwaarden/", "app/privacybeleid/", "app/generated/",
)
UITSLUITEN_BESTAND = ("app/page.tsx", "app/components/ui/button.tsx", "app/components/ui/card.tsx", "app/components/ui/input.tsx", "app/components/ui/badge.tsx")
IMPORT = re.compile(r'import\s*\{([^}]*)\}\s*from\s*"@/app/components/ui/(button|card|input|badge)";\n', re.S)
BRON = {
    "Button": ("button", "Button"), "LinkButton": ("link-button", "LinkButton"),
    "Card": ("card", "Card"), "CardHeader": ("card", "CardHeader"), "CardTitle": ("card", "CardTitle"), "CardDescription": ("card", "CardDescription"),
    "CardContent": ("card", "CardContent"), "CardFooter": ("card", "CardFooter"),
    "Input": ("input", "Input"), "DecimalInput": ("input", "DecimalInput"), "PasswordInput": ("input", "PasswordInput"),
    "Textarea": ("textarea", "Textarea"), "Label": ("label", "Label"), "Select": ("native-select", "NativeSelect as Select"),
    "Badge": ("badge", "Badge"),
}

def omzetten_import(m):
    namen = [n.strip() for n in m.group(1).split(",") if n.strip()]
    per = {}
    for n in namen:
        if n not in BRON: raise SystemExit(f"onbekende import {n}")
        mod, naam = BRON[n]
        per.setdefault(mod, []).append(naam)
    return "".join(f'import {{ {", ".join(v)} }} from "@/app/components/shadcn/{k}";\n' for k, v in per.items())

def tag_einde(s, i):
    # i wijst op '<' van een openingstag; geeft de index van het sluitende '>' (accolades en aanhalingstekens in acht nemen)
    diepte = 0; q = None; j = i
    while j < len(s):
        c = s[j]
        if q:
            if c == q and s[j-1] != "\\": q = None
        elif c in "\"'`" and diepte == 0 or (c in "\"'`" and diepte > 0):
            q = c
        elif c == "{": diepte += 1
        elif c == "}": diepte -= 1
        elif c == ">" and diepte == 0 and s[j-1] != "=": return j
        j += 1
    return len(s)

def props_omzetten(s):
    uit = []; pos = 0
    for m in re.finditer(r"<(Button|LinkButton|Badge)(?=[\s>/])", s):
        if m.start() < pos: continue
        e = tag_einde(s, m.start())
        tag = s[m.start():e+1]
        naam = m.group(1)
        if naam in ("Button", "LinkButton"):
            tag = tag.replace('variant="primary"', 'variant="default"')
            tag = re.sub(r'\s+size="md"', "", tag)
        elif naam == "Badge":
            tag = tag.replace('variant="muted"', 'variant="secondary"')
        uit.append((m.start(), e+1, tag))
    for a, b, t in reversed(uit):
        s = s[:a] + t + s[b:]
    return s

gewijzigd = []
for root, _, files in os.walk("app"):
    for f in files:
        if not f.endswith(".tsx"): continue
        p = os.path.join(root, f).replace("\\", "/")
        if p.startswith(UITSLUITEN) or p in UITSLUITEN_BESTAND: continue
        s = open(p, encoding="utf8").read()
        if not IMPORT.search(s): continue
        n = IMPORT.sub(omzetten_import, s)
        n = props_omzetten(n)
        if n != s:
            open(p, "w", encoding="utf8").write(n); gewijzigd.append(p)
print(len(gewijzigd), "bestanden")
open("/tmp/gewijzigd.txt", "w").write("\n".join(gewijzigd))
