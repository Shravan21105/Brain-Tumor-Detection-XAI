import os
from PIL import Image, ImageDraw, ImageFont

def generate_logo(output_path: str):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    width, height = 500, 100
    img = Image.new("RGBA", (width, height), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)

    # 1. Draw rounded gradient badge (80x80) at (10, 10)
    bx, by, bw, bh = 10, 10, 80, 80
    badge = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(badge)
    
    # Linear gradient from #2563eb (blue) to #7c3aed (violet)
    for y in range(bh):
        ratio = y / float(bh)
        r = int(37 * (1 - ratio) + 124 * ratio)
        g = int(99 * (1 - ratio) + 58 * ratio)
        b = int(235 * (1 - ratio) + 237 * ratio)
        bdraw.line([(0, y), (bw, y)], fill=(r, g, b, 255))
    
    # Rounded corner mask
    mask = Image.new("L", (bw, bh), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([(0, 0), (bw, bh)], radius=18, fill=255)
    badge.putalpha(mask)

    # Draw white stylized brain network icon on badge
    bdraw2 = ImageDraw.Draw(badge)
    # Brain lobes & neural connections
    # Left & right hemisphere arcs
    bdraw2.arc([16, 20, 40, 60], start=100, end=260, fill=(255, 255, 255, 240), width=4)
    bdraw2.arc([40, 20, 64, 60], start=280, end=80, fill=(255, 255, 255, 240), width=4)
    # Central stem
    bdraw2.line([(40, 24), (40, 56)], fill=(255, 255, 255, 255), width=3)
    # Transverse sulcus branches
    bdraw2.line([(40, 36), (24, 32)], fill=(255, 255, 255, 240), width=3)
    bdraw2.line([(40, 36), (56, 32)], fill=(255, 255, 255, 240), width=3)
    bdraw2.line([(40, 48), (28, 48)], fill=(255, 255, 255, 240), width=3)
    bdraw2.line([(40, 48), (52, 48)], fill=(255, 255, 255, 240), width=3)
    # Neural nodes (dots)
    nodes = [(24, 32), (56, 32), (28, 48), (52, 48), (40, 24), (40, 56)]
    for nx, ny in nodes:
        bdraw2.ellipse([(nx - 3, ny - 3), (nx + 3, ny + 3)], fill=(255, 255, 255, 255))

    img.paste(badge, (bx, by), badge)

    # 2. Typography: "NeuroXAI" + "Medical Explainable AI"
    # Try finding system font or draw cleanly
    font_large = None
    font_small = None
    try:
        font_large = ImageFont.truetype("arialbd.ttf", 38)
        font_small = ImageFont.truetype("arial.ttf", 14)
    except Exception:
        try:
            font_large = ImageFont.truetype("C:\\Windows\\Fonts\\arialbd.ttf", 38)
            font_small = ImageFont.truetype("C:\\Windows\\Fonts\\arial.ttf", 14)
        except Exception:
            font_large = ImageFont.load_default()
            font_small = ImageFont.load_default()

    draw.text((105, 18), "NeuroXAI", font=font_large, fill=(15, 23, 42, 255))
    draw.text((107, 58), "BRAIN MRI EXPLAINABLE AI PLATFORM", font=font_small, fill=(100, 116, 139, 255))

    img.save(output_path, "PNG")
    print(f"Generated logo at {output_path}")

if __name__ == "__main__":
    generate_logo("c:/VII Sem Projects/Brain Tumor Explainable AI VGG16/backend/app/assets/neuroxai_logo.png")
