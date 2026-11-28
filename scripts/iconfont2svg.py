"""从 iconfont.ttf 里把选定的字形倒成独立 SVG，方便当普通图标资源用。
用法：python scripts/iconfont2svg.py <ttf> <json> <outdir> <name1,name2,...>
SVG 用 currentColor 着色，和 Lucide 那套行为一致。
"""
import json
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Identity

TEMPLATE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="24" height="24" fill="currentColor">
  <path d="{d}" />
</svg>
"""

def main() -> None:
    ttf, meta, outdir, names = sys.argv[1:5]
    wanted = [n.strip() for n in names.split(",") if n.strip()]
    glyphs = {g["name"]: int(g["unicode"], 16) for g in json.loads(Path(meta).read_text(encoding="utf-8"))["glyphs"]}

    font = TTFont(ttf)
    cmap = font.getBestCmap()
    glyf_order = font.getGlyphOrder()
    glyf_set = font.getGlyphSet()
    upem = font["head"].unitsPerEm
    out = Path(outdir)
    out.mkdir(parents=True, exist_ok=True)

    for name in wanted:
        code = glyphs.get(name)
        if code is None:
            print(f"skip  {name}: 不在字体里")
            continue
        gname = cmap.get(code)
        if gname is None:
            print(f"skip  {name}: cmap 无此码位")
            continue
        pen = SVGPathPen(glyf_set)
        # iconfont 字形通常在 1024 em 方框里，y 轴向上，需翻转成 SVG 坐标
        transform = TransformPen(pen, Identity.scale(1024 / upem, -1024 / upem).translate(0, -upem))
        glyf_set[gname].draw(transform)
        svg = TEMPLATE.format(d=pen.getCommands())
        (out / f"{name}.svg").write_text(svg, encoding="utf-8")
        print(f"ok    {name}.svg")
    print(f"total {len(list(out.glob('*.svg')))} svg in {out}")


if __name__ == "__main__":
    main()
