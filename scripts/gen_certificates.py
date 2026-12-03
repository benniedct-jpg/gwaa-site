"""
수료증 일괄 생성 스크립트 — 가평군 반려동물 문화교실 멍춘선 1939
실행: python3 scripts/gen_certificates.py
출력: scripts/output/certificates/수료증_[이름].pdf + 수료증_전체.pdf
"""

import os, re, sys, urllib.request, urllib.parse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import fitz  # PyMuPDF

# ── 경로 설정 ────────────────────────────────────────────────────────────────
BASE_DIR   = Path(__file__).parent.parent
ENV_FILE   = BASE_DIR / ".env.local"
OUT_DIR    = Path(__file__).parent / "output" / "certificates"
GWAA_LOGO  = BASE_DIR / "public" / "gwaa-logo.png"
GP_LOGO    = Path("/Users/to./Downloads/cts2489_file02/가평CI 기본형.png")
FONT_PATH  = "/System/Library/Fonts/AppleSDGothicNeo.ttc"

# ── .env.local 파싱 ──────────────────────────────────────────────────────────
def load_env(path):
    env = {}
    for line in Path(path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env

# ── Supabase 조회 ─────────────────────────────────────────────────────────────
def fetch_registrants(env):
    url = env["SUPABASE_URL"]
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    # course 에 '[이벤트#8]' 포함된 신청자 전원
    params = urllib.parse.urlencode({
        "select": "name,phone,course,message",
        "course": "ilike.*이벤트#8*",
        "order": "id.asc",
    })
    endpoint = f"{url}/rest/v1/applications?{params}"
    req = urllib.request.Request(
        endpoint,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        }
    )
    with urllib.request.urlopen(req) as res:
        data = json.loads(res.read())
    return data

# ── 수료증 이미지 생성 (Pillow) ───────────────────────────────────────────────
# A4 @ 150dpi = 1240 × 1754 px
W, H = 1240, 1754

GOLD       = (180, 145, 60)
DARK_GOLD  = (140, 108, 30)
BLACK      = (20, 20, 20)
GRAY       = (100, 100, 100)
BG         = (255, 255, 255)

def font(size, bold=False, index=None):
    # AppleSDGothicNeo.ttc: index 0=Regular, 7=Bold (근사치)
    idx = index if index is not None else (7 if bold else 0)
    try:
        return ImageFont.truetype(FONT_PATH, size, index=idx)
    except Exception:
        return ImageFont.truetype(FONT_PATH, size, index=0)

def centered_text(draw, y, text, fnt, color=BLACK):
    bbox = draw.textbbox((0, 0), text, font=fnt)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, y), text, font=fnt, fill=color)
    return bbox[3] - bbox[1]  # height

def make_certificate(name: str) -> Image.Image:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)

    # ── 레이아웃 기준값 ───────────────────────────────────────────────────────
    margin  = 44
    inner   = margin + 16
    lx1     = inner + 40
    lx2     = W - inner - 40
    content_top    = inner + 80   # 첫 콘텐츠 시작 y
    content_bottom = H - inner - 80  # 마지막 콘텐츠 끝 y (로고 하단)

    # ── 이중 테두리 ───────────────────────────────────────────────────────────
    draw.rectangle([margin, margin, W - margin, H - margin],
                   outline=GOLD, width=6)
    draw.rectangle([inner, inner, W - inner, H - inner],
                   outline=GOLD, width=2)

    # ── 상단 장식 가로선 ──────────────────────────────────────────────────────
    draw.line([(lx1, content_top), (lx2, content_top)], fill=GOLD, width=2)

    # ── 제목 ─────────────────────────────────────────────────────────────────
    title_y = content_top + 36
    centered_text(draw, title_y, "수  료  증", font(100, bold=True), BLACK)

    # ── 제목 하단 이중선 ──────────────────────────────────────────────────────
    tline_y = title_y + 136
    draw.line([(lx1, tline_y),     (lx2, tline_y)],     fill=GOLD, width=3)
    draw.line([(lx1, tline_y + 8), (lx2, tline_y + 8)], fill=GOLD, width=1)

    # ── 이름 ─────────────────────────────────────────────────────────────────
    name_y = tline_y + 100
    centered_text(draw, name_y, name, font(76, bold=True), BLACK)

    # ── 귀하 ─────────────────────────────────────────────────────────────────
    gwiha_y = name_y + 110
    centered_text(draw, gwiha_y, "귀  하", font(34), GRAY)

    # ── 얇은 구분선 ───────────────────────────────────────────────────────────
    sep_y = gwiha_y + 80
    draw.line([(lx1, sep_y), (lx2, sep_y)], fill=(200, 200, 200), width=1)

    # ── 본문 텍스트 ───────────────────────────────────────────────────────────
    body_lines = [
        ("위 사람은 경기도 • 가평군에서 실시한",           False),
        ("「2026년 가평군 반려동물 문화교실 멍춘선 1939」", True),
        ("과정을 성실히 수료하였기에",                     False),
        ("이 증서를 수여합니다.",                          False),
    ]
    body_y    = sep_y + 160
    line_gap  = 80
    for i, (line, bold) in enumerate(body_lines):
        centered_text(draw, body_y + i * line_gap, line, font(34, bold=bold), BLACK)

    # ── 날짜 ─────────────────────────────────────────────────────────────────
    date_y = body_y + len(body_lines) * line_gap + 180
    centered_text(draw, date_y, "2026년  11월  14일", font(30), GRAY)

    # ── 하단 로고 (가평군 + GWAA) — content_bottom 기준으로 역산 ─────────────
    logo_h   = 120
    logo_gap = 100
    logo_y   = content_bottom - logo_h  # 하단 경계선에 맞춤

    logos = []
    for lpath in [GP_LOGO, GWAA_LOGO]:
        if lpath.exists():
            limg = Image.open(lpath).convert("RGBA")
            bg   = Image.new("RGB", limg.size, BG)
            mask = limg.split()[3] if limg.mode == "RGBA" else None
            bg.paste(limg, mask=mask)
            lw = int(bg.width * logo_h / bg.height)
            logos.append(bg.resize((lw, logo_h), Image.LANCZOS))

    if logos:
        total_w = sum(l.width for l in logos) + logo_gap * (len(logos) - 1)
        x = (W - total_w) // 2
        for limg in logos:
            img.paste(limg, (x, logo_y))
            x += limg.width + logo_gap

    # ── 로고 위 얇은 구분선 ───────────────────────────────────────────────────
    draw.line([(lx1, logo_y - 30), (lx2, logo_y - 30)],
              fill=(200, 200, 200), width=1)

    # ── 하단 장식 가로선 (테두리 바로 위) ────────────────────────────────────
    draw.line([(lx1, content_bottom + 36), (lx2, content_bottom + 36)],
              fill=GOLD, width=2)

    return img

# ── PIL Image → PDF 1페이지 (fitz) ────────────────────────────────────────────
def image_to_pdf_bytes(img: Image.Image) -> bytes:
    import io
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=92)
    buf.seek(0)
    jpeg_bytes = buf.read()

    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4 pt
    rect = fitz.Rect(0, 0, 595, 842)
    page.insert_image(rect, stream=jpeg_bytes)
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()

# ── 메인 ──────────────────────────────────────────────────────────────────────
def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # 환경변수 로드
    env = load_env(ENV_FILE)

    # Supabase 조회
    print("Supabase에서 신청자 조회 중...")
    try:
        rows = fetch_registrants(env)
    except Exception as e:
        print(f"  Supabase 오류: {e}")
        print("  테스트용 샘플 데이터로 실행합니다.")
        rows = [{"name": "홍길동", "phone": "010-0000-0000", "course": "[이벤트#8] 테스트", "message": ""}]

    # (이름+연락처) 기준 중복 제거 → 같은 이름 다른 연락처만 접미사
    seen_key = set()   # (이름, 연락처) 중복 제거용
    name_count = {}    # 이름 등장 횟수
    names_list = []
    for row in rows:
        nm = (row.get("name") or "").strip()
        phone = re.sub(r"\D", "", row.get("phone", ""))
        if not nm:
            continue
        key = (nm, phone)
        if key in seen_key:
            continue  # 완전 중복 → 스킵
        seen_key.add(key)
        name_count[nm] = name_count.get(nm, 0) + 1
        names_list.append((nm, phone))

    # 이름 접미사 처리 (같은 이름 여러 명인 경우)
    final_names = []
    name_idx = {}
    for nm, phone in names_list:
        if name_count[nm] > 1:
            suffix = phone[-4:] if len(phone) >= 4 else phone
            final_names.append(f"{nm}({suffix})")
        else:
            final_names.append(nm)

    if not final_names:
        print("신청자가 없습니다.")
        return

    print(f"  → {len(final_names)}명 대상")

    # 개별 PDF 생성
    all_pdfs = []
    for nm in final_names:
        print(f"  생성 중: {nm}")
        cert_img = make_certificate(nm)
        pdf_bytes = image_to_pdf_bytes(cert_img)
        out_path = OUT_DIR / f"수료증_{nm}.pdf"
        out_path.write_bytes(pdf_bytes)
        all_pdfs.append(pdf_bytes)

    # 합본 PDF
    print("합본 PDF 생성 중...")
    combined = fitz.open()
    for pb in all_pdfs:
        import io
        part = fitz.open("pdf", pb)
        combined.insert_pdf(part)
    combined_path = OUT_DIR / "수료증_전체.pdf"
    combined.save(str(combined_path))

    print(f"\n완료! 저장 위치: {OUT_DIR}")
    print(f"  개별 파일: {len(all_pdfs)}개")
    print(f"  합본 파일: 수료증_전체.pdf")

if __name__ == "__main__":
    main()
