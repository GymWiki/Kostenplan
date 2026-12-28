import { describe, expect, it } from "vitest";
import { herkenAfbeelding, svgIsVeilig } from "./afbeelding-controle";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(20).fill(0)]);
const tekst = (t: string) => new TextEncoder().encode(t);

describe("herkenAfbeelding", () => {
  it("herkent echte afbeeldingen aan de inhoud", () => {
    expect(herkenAfbeelding(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(herkenAfbeelding(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    expect(herkenAfbeelding(bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61))?.ext).toBe("gif");
    expect(herkenAfbeelding(tekst('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))?.ext).toBe("svg");
    expect(herkenAfbeelding(tekst('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>'))?.ext).toBe("svg");
  });
  it("weigert bestanden die alleen een afbeeldingsnaam of -type hebben", () => {
    expect(herkenAfbeelding(tekst("<html><script>alert(1)</script></html>"))).toBeNull();
    expect(herkenAfbeelding(tekst("MZ\u0090 dit is een programma, geen plaatje"))).toBeNull();
    expect(herkenAfbeelding(tekst("<?xml version='1.0'?><html></html>"))).toBeNull();
    expect(herkenAfbeelding(new Uint8Array(3))).toBeNull();
  });
});

describe("svgIsVeilig", () => {
  it("laat een gewone svg door", () => {
    expect(svgIsVeilig('<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a"/></defs><rect fill="url(#a)"/><image href="data:image/png;base64,AAAA"/></svg>')).toBe(true);
  });
  it.each([
    ["script", '<svg><script>alert(1)</script></svg>'],
    ["gebeurtenis", '<svg onload="alert(1)"></svg>'],
    ["gebeurtenis in element", '<svg><rect onclick = "x()"/></svg>'],
    ["javascript-link", '<svg><a href="javascript:alert(1)"><rect/></a></svg>'],
    ["externe link", '<svg><image href="https://evil.example/x.png"/></svg>'],
    ["foreignObject", "<svg><foreignObject><div/></foreignObject></svg>"],
    ["entiteit", '<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg>&x;</svg>'],
    ["externe url()", '<svg><rect style="fill:url(https://evil.example/a)"/></svg>'],
  ])("weigert %s", (_n, svg) => expect(svgIsVeilig(svg)).toBe(false));
});
