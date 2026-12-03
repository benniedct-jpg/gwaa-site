"""
체험부스 프로그램별 참가자 명단 생성
실행: python3 scripts/gen_rosters.py
출력: scripts/output/rosters/명단_[프로그램].pdf + 명단_전체.pdf
"""

import os, re, sys, urllib.request, urllib.parse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import fitz

# ── 경로 ─────────────────────────────────────────────────────────────────────
BASE_DIR  = Path(__file__).parent.parent
ENV_FILE  = BASE_DIR / ".env.local"
OUT_DIR   = Path(__file__).parent / "output" / "rosters"
FONT_PATH = "/System/Library/Fonts/AppleSDGothicNeo.ttc"

# ── 색상 ─────────────────────────────────────────────────────────────────────
BLACK     = (20, 20, 20)
GRAY      = (110, 110, 110)
LIGHTGRAY = (240, 240, 240)
WHITE     = (255, 255, 255)
TEAL      = (0, 120, 140)      # 헤더 배경
TEAL_LIGHT= (230, 245, 248)    # 짝수 행 배경
GOLD      = (170, 135, 50)

# ── A4 @ 150dpi ───────────────────────────────────────────────────────────────
W, H = 1240, 1754

def font(size, bold=False):
    idx = 7 if bold else 0
    try:
        return ImageFont.truetype(FONT_PATH, size, index=idx)
    except Exception:
        return ImageFont.truetype(FONT_PATH, size, index=0)

def load_env(path):
    env = {}
    for line in Path(path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env

def fetch_registrants(env):
    url = env["SUPABASE_URL"]
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    params = urllib.parse.urlencode({
        "select": "name,phone,course,message",
        "course": "ilike.*이벤트#8*",
        "order":  "id.asc",
    })
    req = urllib.request.Request(
        f"{url}/rest/v1/applications?{params}",
        headers={"apikey": key, "Authorization": f"Bearer {key}"}
    )
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read())

# ── 컬럼 레이아웃 ─────────────────────────────────────────────────────────────
# (레이블, 너비, 정렬)
COLS = [
    ("번호",    72,  "center"),
    ("이름",   200,  "left"),
    ("인원",    88,  "center"),
    ("연락처", 240,  "left"),
    ("현장 확인", 160, "center"),
]
TABLE_W  = sum(c[1] for c in COLS)
TABLE_X  = (W - TABLE_W) // 2   # 테이블 좌측 시작 x

ROW_H    = 54
COL_H    = 56   # 컬럼 헤더 높이

PAGE_TOP    = 60   # 여백
HEADER_H    = 220  # 프로그램명+날짜+구분선 영역
PAGE_BOTTOM = 80   # 하단 여백 (총계 행 포함)
ROWS_PER_PAGE = (H - PAGE_TOP - HEADER_H - PAGE_BOTTOM - COL_H) // ROW_H  # ≈26

def col_positions():
    """각 컬럼 (x_start, width) 반환"""
    x = TABLE_X
    pos = []
    for _, w, _ in COLS:
        pos.append((x, w))
        x += w
    return pos

def draw_cell(draw, x, y, w, h, text, fnt, color=BLACK, align="left",
              bg=None, border=True):
    if bg:
        draw.rectangle([x, y, x + w, y + h], fill=bg)
    if border:
        draw.rectangle([x, y, x + w, y + h], outline=(180, 180, 180), width=1)
    if not text:
        return
    bbox = draw.textbbox((0, 0), str(text), font=fnt)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad = 10
    if align == "center":
        tx = x + (w - tw) // 2
    elif align == "right":
        tx = x + w - tw - pad
    else:
        tx = x + pad
    ty = y + (h - th) // 2
    draw.text((tx, ty), str(text), font=fnt, fill=color)

def make_page(program_name: str, rows: list, page_no: int,
              total_pages: int, total_apps: int, total_people: int) -> Image.Image:
    img = Image.new("RGB", (W, H), WHITE)
    draw = ImageDraw.Draw(img)

    # ── 상단 헤더 ─────────────────────────────────────────────────────────────
    # 배경 띠
    draw.rectangle([0, 0, W, PAGE_TOP + HEADER_H - 20], fill=(248, 250, 252))
    draw.line([(0, PAGE_TOP + HEADER_H - 20), (W, PAGE_TOP + HEADER_H - 20)],
              fill=TEAL, width=3)

    # 프로그램명
    p_fnt = font(52, bold=True)
    bbox = draw.textbbox((0, 0), program_name, font=p_fnt)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, PAGE_TOP + 10), program_name, font=p_fnt, fill=TEAL)

    # 날짜 + 페이지
    sub = f"2026년 11월 14일 (토)  |  총 {total_apps}건 / {total_people}명"
    if total_pages > 1:
        sub += f"  |  {page_no}/{total_pages} 페이지"
    s_fnt = font(26)
    bbox = draw.textbbox((0, 0), sub, font=s_fnt)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, PAGE_TOP + 80), sub, font=s_fnt, fill=GRAY)

    # ── 컬럼 헤더 ─────────────────────────────────────────────────────────────
    col_top = PAGE_TOP + HEADER_H - 10
    pos = col_positions()
    h_fnt = font(26, bold=True)
    for i, (label, _, align) in enumerate(COLS):
        cx, cw = pos[i]
        draw_cell(draw, cx, col_top, cw, COL_H, label, h_fnt,
                  color=WHITE, align=align, bg=TEAL, border=False)
    # 헤더 하단 선
    draw.line([(TABLE_X, col_top + COL_H),
               (TABLE_X + TABLE_W, col_top + COL_H)], fill=TEAL, width=2)

    # ── 데이터 행 ─────────────────────────────────────────────────────────────
    r_fnt  = font(28)
    rn_fnt = font(24)
    row_y  = col_top + COL_H

    for i, (seq, name, count, phone) in enumerate(rows):
        bg = TEAL_LIGHT if i % 2 == 1 else WHITE
        ry = row_y + i * ROW_H
        # 행 배경
        draw.rectangle([TABLE_X, ry, TABLE_X + TABLE_W, ry + ROW_H], fill=bg)
        # 셀 데이터
        vals = [str(seq), name, f"{count}명", phone, ""]
        for j, (val, _, align) in enumerate(COLS):
            cx, cw = pos[j]
            draw_cell(draw, cx, ry, cw, ROW_H, vals[j],
                      rn_fnt if j == 0 else r_fnt,
                      color=BLACK, align=align, bg=None, border=False)
        # 행 하단 구분선
        draw.line([(TABLE_X, ry + ROW_H), (TABLE_X + TABLE_W, ry + ROW_H)],
                  fill=(210, 210, 210), width=1)

    # ── 세로 구분선 ───────────────────────────────────────────────────────────
    table_bottom = row_y + len(rows) * ROW_H
    for cx, _ in pos:
        draw.line([(cx, col_top), (cx, table_bottom)],
                  fill=(180, 180, 180), width=1)
    draw.line([(TABLE_X + TABLE_W, col_top), (TABLE_X + TABLE_W, table_bottom)],
              fill=(180, 180, 180), width=1)
    draw.line([(TABLE_X, col_top), (TABLE_X, table_bottom)],
              fill=(180, 180, 180), width=1)

    # ── 마지막 페이지 하단 총계 ───────────────────────────────────────────────
    if page_no == total_pages:
        sum_y = table_bottom + 20
        draw.rectangle([TABLE_X, sum_y, TABLE_X + TABLE_W, sum_y + ROW_H],
                       fill=(245, 245, 220))
        draw.rectangle([TABLE_X, sum_y, TABLE_X + TABLE_W, sum_y + ROW_H],
                       outline=(180, 180, 180), width=1)
        summary = f"합계  {total_apps}건  /  참여 인원 {total_people}명"
        sb = draw.textbbox((0, 0), summary, font=font(28, bold=True))
        sw = sb[2] - sb[0]
        draw.text(((W - sw) // 2, sum_y + (ROW_H - (sb[3]-sb[1])) // 2),
                  summary, font=font(28, bold=True), fill=TEAL)

    # ── 하단 GWAA 브랜딩 ──────────────────────────────────────────────────────
    draw.line([(60, H - 50), (W - 60, H - 50)], fill=(210, 210, 210), width=1)
    gwaa_fnt = font(22)
    gwaa_txt = "강원도반려동물협회 GWAA  ·  2026 가평군 반려동물 문화교실 멍춘선 1939"
    gb = draw.textbbox((0, 0), gwaa_txt, font=gwaa_fnt)
    gw = gb[2] - gb[0]
    draw.text(((W - gw) // 2, H - 42), gwaa_txt, font=gwaa_fnt, fill=GRAY)

    return img

def image_to_pdf_bytes(img: Image.Image) -> bytes:
    import io
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=95)
    buf.seek(0)
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    page.insert_image(fitz.Rect(0, 0, 595, 842), stream=buf.read())
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()

def build_program_pdf(program_name: str, entries: list) -> bytes:
    """entries: [(seq, name, count, phone), ...]"""
    total_apps   = len(entries)
    total_people = sum(e[2] for e in entries)

    # 페이지 분할
    chunks = [entries[i:i+ROWS_PER_PAGE]
              for i in range(0, max(len(entries), 1), ROWS_PER_PAGE)]
    total_pages = len(chunks)

    combined = fitz.open()
    for p_no, chunk in enumerate(chunks, start=1):
        img = make_page(program_name, chunk, p_no, total_pages,
                        total_apps, total_people)
        pdf_bytes = image_to_pdf_bytes(img)
        part = fitz.open("pdf", pdf_bytes)
        combined.insert_pdf(part)

    import io
    out = io.BytesIO()
    combined.save(out)
    return out.getvalue()

# ── 메인 ──────────────────────────────────────────────────────────────────────
def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    env  = load_env(ENV_FILE)
    rows = fetch_registrants(env)
    print(f"총 {len(rows)}건 조회")

    # 프로그램별 그룹핑 (중복 신청 처리: 한 행에 여러 프로그램)
    programs = {}
    for row in rows:
        course = row.get("course", "")
        name   = (row.get("name") or "").strip()
        phone  = row.get("phone", "").strip()
        msg    = row.get("message", "")
        m      = re.search(r"(\d+)명", msg)
        count  = int(m.group(1)) if m else 1

        part = re.sub(r"\[이벤트#8\]\s*", "", course).strip()
        for w in [x.strip() for x in part.split("/") if x.strip()]:
            programs.setdefault(w, []).append((name, count, phone))

    # 순번 붙이기 + PDF 생성
    all_pdf = fitz.open()
    order = ["반려견 케이크 만들기", "반려견 샴푸 만들기",
             "반려견 치약 만들기", "달고나 만들기"]
    for prog in order:
        entries_raw = programs.get(prog, [])
        entries = [(i+1, n, c, p) for i, (n, c, p) in enumerate(entries_raw)]
        print(f"  {prog}: {len(entries)}건")

        pdf_bytes = build_program_pdf(prog, entries)
        safe_name = prog.replace(" ", "_").replace("/", "_")
        path = OUT_DIR / f"명단_{safe_name}.pdf"
        path.write_bytes(pdf_bytes)

        part = fitz.open("pdf", pdf_bytes)
        all_pdf.insert_pdf(part)

    all_path = OUT_DIR / "명단_전체.pdf"
    all_pdf.save(str(all_path))

    print(f"\n완료 → {OUT_DIR}")
    print(f"  개별 4개 + 합본 명단_전체.pdf")

if __name__ == "__main__":
    main()
