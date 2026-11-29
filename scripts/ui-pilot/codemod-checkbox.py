# Zet zichtbare <input type="checkbox"> om naar de Checkbox-wrapper (shadcn). Overslaan: sr-only-invoer (tegels die als knop werken),
# de klantdocumenten (offerte-publiek, offerte-document) en de formule-engine van de rekentool.
import re, sys
BESTANDEN = [
 "app/components/ui/photo-input.tsx", "app/components/factuur/factuur-beheer.tsx", "app/components/werkgebied/werkgebied-formulier.tsx",
 "app/portaal/[slug]/calculator.tsx", "app/dashboard/tools/[toolId]/producten/product-form.tsx",
 "app/dashboard/tools/[toolId]/producten/[id]/bewerken/material-categories-manager.tsx", "app/dashboard/tools/[toolId]/producten/velden/kosten-blok.tsx",
 "app/dashboard/tools/[toolId]/editor/embed-varianten.tsx", "app/dashboard/tools/[toolId]/prijzen/cost-settings-form.tsx",
 "app/dashboard/tools/[toolId]/bouwer/stappen-tab.tsx", "app/dashboard/tools/[toolId]/uiterlijk/auto-branding.tsx",
]
def tag_einde(s, i):
    d = 0; q = None; j = i
    while j < len(s):
        c = s[j]
        if q:
            if c == q and s[j-1] != "\\": q = None
        elif c in "\"'`": q = c
        elif c == "{": d += 1
        elif c == "}": d -= 1
        elif c == ">" and d == 0 and s[j-1] != "=": return j
        j += 1
    return len(s)
tot = 0
for p in BESTANDEN:
    s = open(p, encoding="utf8").read()
    uit = []
    for m in re.finditer(r"<input(?=[\s>/])", s):
        e = tag_einde(s, m.start()); tag = s[m.start():e+1]
        if 'type="checkbox"' not in tag or "sr-only" in tag: continue
        n = tag.replace("<input", "<Checkbox", 1).replace('type="checkbox"', "")
        n = n.replace("accent-[var(--brand-primary)]", "data-[state=checked]:border-[var(--brand-primary)] data-[state=checked]:bg-[var(--brand-primary)]")
        n = re.sub(r"\s+accent-[^\s\"]+", "", n)
        n = re.sub(r'(className="[^"]*?)\s+rounded(?=[\s"])', r"\1", n)
        n = re.sub(r'(className="[^"]*?)\s+border-input(?=[\s"])', r"\1", n)
        n = re.sub(r"[ \t]{2,}", " ", n) if "\n" not in n else n
        uit.append((m.start(), e+1, n)); tot += 1
    if not uit: continue
    for a, b, t in reversed(uit): s = s[:a] + t + s[b:]
    if 'components/ui/checkbox"' not in s:
        # na de laatste import
        k = [m for m in re.finditer(r'^import .*?;\n', s, re.M | re.S)]
        pos = k[-1].end() if k else 0
        s = s[:pos] + 'import { Checkbox } from "@/app/components/ui/checkbox";\n' + s[pos:]
    open(p, "w", encoding="utf8").write(s)
print(tot, "checkboxes omgezet")
