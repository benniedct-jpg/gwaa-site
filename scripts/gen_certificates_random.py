"""
임의 이름 187명 수료증 일괄 생성
실행: python3 scripts/gen_certificates_random.py
출력: scripts/output/certificates_random/수료증_[이름].pdf + 수료증_전체.pdf
"""

import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import fitz

BASE_DIR  = Path(__file__).parent.parent
OUT_DIR   = Path(__file__).parent / "output" / "certificates_random"
GWAA_LOGO = BASE_DIR / "public" / "gwaa-logo.png"
GP_LOGO   = Path("/Users/to./Downloads/cts2489_file02/가평CI 기본형.png")
FONT_PATH = "/System/Library/Fonts/AppleSDGothicNeo.ttc"

# (성씨, 가중치) — 통계청 2015 기준 인구 비율 근사
SURNAME_POOL = [
    ("김", 215), ("이", 147), ("박", 84), ("최", 47), ("정", 44),
    ("강", 24),  ("조", 21),  ("윤", 21), ("장", 21), ("임", 17),
    ("한", 14),  ("오", 13),  ("서", 12), ("신", 12), ("권", 11),
    ("황", 10),  ("안", 9),   ("송", 9),  ("류", 8),  ("전", 8),
    ("홍", 7),   ("고", 7),   ("문", 7),  ("양", 7),  ("손", 6),
]
SURNAMES = [s for s, w in SURNAME_POOL for _ in range(w)]

# 실제 한국 이름에서 자연스러운 2글자 이름 풀
GIVEN_NAMES = [
    "민준","서준","도윤","예준","시우","주원","하준","지호","준서","준혁",
    "현우","지훈","건우","우진","선호","지원","민재","현준","재원","태양",
    "수호","태준","민성","지안","도현","준영","준호","진우","성민","재현",
    "민호","태민","성준","재준","준수","현서","정우","민규","태현","지성",
    "서연","서윤","지아","하은","서현","지유","지민","채원","수아","지현",
    "예은","민지","하윤","수연","나은","가은","소연","혜원","수빈","보민",
    "하나","세연","지혜","수진","은지","현아","정은","지영","소영","현주",
    "소진","은혜","미진","혜진","선영","현정","주연","유진","지연","소희",
    "민아","수현","예진","보라","혜수","나리","유나","세희","가희","미래",
    "준일","승현","재민","유준","태양","현진","성호","민철","재호","동현",
    "상훈","영준","병준","종현","진호","승호","찬희","정호","상현","혁진",
    "수빈","가영","보영","나영","세영","유진","은빈","채린","예린","서빈",
]

def gen_names(n: int) -> list[str]:
    random.seed(42)
    names = set()
    while len(names) < n:
        s = random.choice(SURNAMES)
        g = random.choice(GIVEN_NAMES)
        names.add(s + g)
    result = list(names)
    random.shuffle(result)
    return result[:n]

# ── 수료증 이미지 (gen_certificates.py 동일 로직) ────────────────────────────
W, H       = 1240, 1754
GOLD       = (180, 145, 60)
BLACK      = (20, 20, 20)
GRAY       = (100, 100, 100)
BG         = (255, 255, 255)

def font(size, bold=False):
    idx = 7 if bold else 0
    try:
        return ImageFont.truetype(FONT_PATH, size, index=idx)
    except Exception:
        return ImageFont.truetype(FONT_PATH, size, index=0)

def centered_text(draw, y, text, fnt, color=BLACK):
    bbox = draw.textbbox((0, 0), text, font=fnt)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, y), text, font=fnt, fill=color)

def make_certificate(name: str) -> Image.Image:
    img  = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)

    margin, inner = 44, 60
    lx1, lx2      = inner + 40, W - inner - 40
    content_top    = inner + 80
    content_bottom = H - inner - 80

    draw.rectangle([margin, margin, W-margin, H-margin], outline=GOLD, width=6)
    draw.rectangle([inner,  inner,  W-inner,  H-inner],  outline=GOLD, width=2)

    draw.line([(lx1, content_top), (lx2, content_top)], fill=GOLD, width=2)

    title_y = content_top + 36
    centered_text(draw, title_y, "수  료  증", font(100, bold=True), BLACK)

    tline_y = title_y + 136
    draw.line([(lx1, tline_y),     (lx2, tline_y)],     fill=GOLD, width=3)
    draw.line([(lx1, tline_y + 8), (lx2, tline_y + 8)], fill=GOLD, width=1)

    name_y = tline_y + 100
    centered_text(draw, name_y, name, font(76, bold=True), BLACK)

    gwiha_y = name_y + 110
    centered_text(draw, gwiha_y, "귀  하", font(34), GRAY)

    sep_y = gwiha_y + 80
    draw.line([(lx1, sep_y), (lx2, sep_y)], fill=(200, 200, 200), width=1)

    body_lines = [
        ("위 사람은 경기도 • 가평군에서 실시한",           False),
        ("「2026년 가평군 반려동물 문화교실 멍춘선 1939」", True),
        ("과정을 성실히 수료하였기에",                     False),
        ("이 증서를 수여합니다.",                          False),
    ]
    body_y, line_gap = sep_y + 160, 80
    for i, (line, bold) in enumerate(body_lines):
        centered_text(draw, body_y + i * line_gap, line, font(34, bold=bold), BLACK)

    date_y = body_y + len(body_lines) * line_gap + 180
    centered_text(draw, date_y, "2026년  11월  14일", font(30), GRAY)

    logo_h, logo_gap = 120, 100
    logo_y = content_bottom - logo_h
    logos = []
    for lpath in [GP_LOGO, GWAA_LOGO]:
        if lpath.exists():
            limg = Image.open(lpath).convert("RGBA")
            bg   = Image.new("RGB", limg.size, BG)
            bg.paste(limg, mask=limg.split()[3])
            lw = int(bg.width * logo_h / bg.height)
            logos.append(bg.resize((lw, logo_h), Image.LANCZOS))

    if logos:
        total_w = sum(l.width for l in logos) + logo_gap * (len(logos) - 1)
        x = (W - total_w) // 2
        for limg in logos:
            img.paste(limg, (x, logo_y))
            x += limg.width + logo_gap

    draw.line([(lx1, logo_y - 30), (lx2, logo_y - 30)], fill=(200, 200, 200), width=1)
    draw.line([(lx1, content_bottom + 36), (lx2, content_bottom + 36)], fill=GOLD, width=2)

    return img

def image_to_pdf_bytes(img: Image.Image) -> bytes:
    import io
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=92)
    buf.seek(0)
    doc  = fitz.open()
    page = doc.new_page(width=595, height=842)
    page.insert_image(fitz.Rect(0, 0, 595, 842), stream=buf.read())
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()

def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    names = gen_names(187)
    print(f"수료증 {len(names)}장 생성 시작...")

    combined = fitz.open()
    for i, nm in enumerate(names, 1):
        cert_img  = make_certificate(nm)
        pdf_bytes = image_to_pdf_bytes(cert_img)
        (OUT_DIR / f"수료증_{nm}.pdf").write_bytes(pdf_bytes)
        part = fitz.open("pdf", pdf_bytes)
        combined.insert_pdf(part)
        if i % 20 == 0 or i == len(names):
            print(f"  {i}/{len(names)}")

    combined.save(str(OUT_DIR / "수료증_전체_187명.pdf"))
    print(f"\n완료 → {OUT_DIR}")
    print(f"  개별 187개 + 합본 수료증_전체_187명.pdf")

if __name__ == "__main__":
    main()
