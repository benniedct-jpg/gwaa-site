"""
2026 가평군 반려동물 문화교실 멍춘선 1939 — 만족도 조사 결과 보고서 생성
실행: python3 scripts/gen_survey_report.py
출력: scripts/output/만족도조사_결과보고서.pdf
"""

import math, io
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import fitz

OUT_DIR   = Path(__file__).parent / "output"
FONT_PATH = "/System/Library/Fonts/AppleSDGothicNeo.ttc"
BASE_DIR  = Path(__file__).parent.parent
GWAA_LOGO = BASE_DIR / "public" / "gwaa-logo.png"
GP_LOGO   = Path("/Users/to./Downloads/cts2489_file02/가평CI 기본형.png")

# ── 색상 ──────────────────────────────────────────────────────────────────────
TEAL        = (13,  126, 118)
TEAL_LIGHT  = (230, 245, 248)
TEAL_MID    = (178, 232, 226)
GOLD        = (180, 145, 60)
BLACK       = (20,  20,  20)
GRAY        = (100, 100, 100)
LGRAY       = (220, 220, 220)
WHITE       = (255, 255, 255)
BG          = (248, 250, 252)
GREEN       = (34,  197, 94)
ORANGE      = (234, 88,  12)
RED_SOFT    = (254, 226, 226)
GREEN_SOFT  = (220, 252, 231)

W, H = 1240, 1754   # A4 @ 150dpi

def font(size, bold=False):
    idx = 7 if bold else 0
    try:    return ImageFont.truetype(FONT_PATH, size, index=idx)
    except: return ImageFont.truetype(FONT_PATH, size, index=0)

def cx(draw, text, fnt, page_w=W):
    bb = draw.textbbox((0,0), text, font=fnt)
    return (page_w - (bb[2]-bb[0])) // 2

def text_h(draw, text, fnt):
    bb = draw.textbbox((0,0), text, font=fnt)
    return bb[3] - bb[1]

def logo_row(img, y, h=60):
    logos = []
    for lp in [GP_LOGO, GWAA_LOGO]:
        if lp.exists():
            limg = Image.open(lp).convert("RGBA")
            bg   = Image.new("RGB", limg.size, WHITE)
            bg.paste(limg, mask=limg.split()[3])
            lw = int(bg.width * h / bg.height)
            logos.append(bg.resize((lw, h), Image.LANCZOS))
    if logos:
        total = sum(l.width for l in logos) + 60*(len(logos)-1)
        x = (W - total) // 2
        for limg in logos:
            img.paste(limg, (x, y))
            x += limg.width + 60

def draw_rounded_rect(draw, x0, y0, x1, y1, r, fill=None, outline=None, width=2):
    if fill:
        draw.rectangle([x0+r, y0, x1-r, y1], fill=fill)
        draw.rectangle([x0, y0+r, x1, y1-r], fill=fill)
        draw.ellipse([x0, y0, x0+2*r, y0+2*r], fill=fill)
        draw.ellipse([x1-2*r, y0, x1, y0+2*r], fill=fill)
        draw.ellipse([x0, y1-2*r, x0+2*r, y1], fill=fill)
        draw.ellipse([x1-2*r, y1-2*r, x1, y1], fill=fill)
    if outline:
        draw.arc([x0, y0, x0+2*r, y0+2*r], 180, 270, fill=outline, width=width)
        draw.arc([x1-2*r, y0, x1, y0+2*r], 270, 360, fill=outline, width=width)
        draw.arc([x0, y1-2*r, x0+2*r, y1], 90, 180, fill=outline, width=width)
        draw.arc([x1-2*r, y1-2*r, x1, y1], 0, 90, fill=outline, width=width)
        draw.line([(x0+r, y0), (x1-r, y0)], fill=outline, width=width)
        draw.line([(x0+r, y1), (x1-r, y1)], fill=outline, width=width)
        draw.line([(x0, y0+r), (x0, y1-r)], fill=outline, width=width)
        draw.line([(x1, y0+r), (x1, y1-r)], fill=outline, width=width)

def draw_bar(draw, x, y, bar_w, bar_h, ratio, color, label, value_text, fnt_label, fnt_val):
    filled = int(bar_w * ratio)
    # 배경
    draw.rectangle([x, y, x+bar_w, y+bar_h], fill=LGRAY)
    # 채움
    if filled > 0:
        draw.rectangle([x, y, x+filled, y+bar_h], fill=color)
    # 레이블
    draw.text((x, y + bar_h + 10), label, font=fnt_label, fill=BLACK)
    # 값
    bb = draw.textbbox((0,0), value_text, font=fnt_val)
    draw.text((x + bar_w - (bb[2]-bb[0]), y + bar_h + 10), value_text, font=fnt_val, fill=color)

def draw_star_rating(draw, cx_pos, y, rating, star_size=52):
    total = 5
    filled = int(rating)
    partial = rating - filled
    gap = star_size + 14
    start_x = cx_pos - (total * gap - 14) // 2

    for i in range(total):
        sx = start_x + i * gap
        if i < filled:
            col = GOLD
        elif i == filled and partial > 0:
            col = (int(GOLD[0]*partial + LGRAY[0]*(1-partial)),
                   int(GOLD[1]*partial + LGRAY[1]*(1-partial)),
                   int(GOLD[2]*partial + LGRAY[2]*(1-partial)))
        else:
            col = LGRAY
        # 별 그리기 (5각형 근사)
        pts = []
        for j in range(5):
            angle_out = math.radians(j * 72 - 90)
            angle_in  = math.radians(j * 72 - 90 + 36)
            pts.append((sx + star_size//2 + int(star_size//2 * math.cos(angle_out)),
                        y  + star_size//2 + int(star_size//2 * math.sin(angle_out))))
            pts.append((sx + star_size//2 + int(star_size//4 * math.cos(angle_in)),
                        y  + star_size//2 + int(star_size//4 * math.sin(angle_in))))
        draw.polygon(pts, fill=col)

def image_to_pdf(img):
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=94)
    buf.seek(0)
    doc  = fitz.open()
    page = doc.new_page(width=595, height=842)
    page.insert_image(fitz.Rect(0,0,595,842), stream=buf.read())
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()

# ─────────────────────────────────────────────────────────────────────────────
# PAGE 1 — 표지
# ─────────────────────────────────────────────────────────────────────────────
def page1():
    img  = Image.new("RGB", (W,H), WHITE)
    draw = ImageDraw.Draw(img)

    # 상단 틸 띠
    draw.rectangle([0, 0, W, 320], fill=TEAL)
    # 하단 골드 라인
    draw.rectangle([0, H-10, W, H], fill=GOLD)

    # 로고 (흰 배경 위에서 반전)
    for lp, xoff in [(GP_LOGO, 120), (GWAA_LOGO, W-120-180)]:
        if lp.exists():
            limg = Image.open(lp).convert("RGBA")
            # 흰 배경 로고 → 틸 배경용으로 PNG 알파만 써서 흰색으로
            white_logo = Image.new("RGBA", limg.size, (255,255,255,0))
            r,g,b,a = limg.split()
            white_layer = Image.new("RGB", limg.size, WHITE)
            white_logo  = Image.new("RGBA", limg.size, (255,255,255,255))
            bg = Image.new("RGB", limg.size, TEAL)
            bg.paste(limg, mask=a)
            lh = 60
            lw = int(bg.width * lh / bg.height)
            resized = bg.resize((lw, lh), Image.LANCZOS)
            img.paste(resized, (xoff, 130))

    # 제목
    t1 = "만족도 조사 결과 보고서"
    draw.text((cx(draw, t1, font(52, True)), 380), t1, font=font(52, True), fill=BLACK)

    t2 = "2026 가평군 반려동물 문화교실 멍춘선 1939"
    draw.text((cx(draw, t2, font(36)), 460), t2, font=font(36), fill=TEAL)

    # 구분선
    draw.rectangle([120, 540, W-120, 544], fill=LGRAY)

    # 행사 정보 카드
    info_items = [
        ("행사일",   "2026년 11월 14일 (토)"),
        ("장소",     "가평 음악역 1939"),
        ("주최",     "가평군 / 강원도반려동물협회(GWAA)"),
        ("총 입장",  "212명"),
        ("수료증 발급", "187명"),
    ]
    card_x, card_y = 120, 580
    card_w, card_h = W - 240, len(info_items) * 72 + 40
    draw_rounded_rect(draw, card_x, card_y, card_x+card_w, card_y+card_h, 20,
                      fill=BG, outline=LGRAY)

    for i, (k, v) in enumerate(info_items):
        iy = card_y + 30 + i * 72
        draw.text((card_x + 40, iy), k, font=font(28, True), fill=TEAL)
        draw.text((card_x + 260, iy), v, font=font(28), fill=BLACK)
        if i < len(info_items)-1:
            draw.line([(card_x+30, iy+52), (card_x+card_w-30, iy+52)], fill=LGRAY, width=1)

    # 발급일
    issued = "작성일: 2026년 11월 16일"
    draw.text((cx(draw, issued, font(26)), card_y + card_h + 50), issued, font=font(26), fill=GRAY)

    # 하단 로고
    logo_row(img, H - 180)
    draw.text((cx(draw, "강원도반려동물협회 GWAA", font(24)), H-100),
              "강원도반려동물협회 GWAA", font=font(24), fill=GRAY)

    return img

# ─────────────────────────────────────────────────────────────────────────────
# PAGE 2 — 참여 현황 + 거주지역
# ─────────────────────────────────────────────────────────────────────────────
def page2():
    img  = Image.new("RGB", (W,H), WHITE)
    draw = ImageDraw.Draw(img)

    # 헤더
    draw.rectangle([0, 0, W, 110], fill=TEAL)
    draw.text((60, 32), "참여 현황 및 거주지역 분포", font=font(40, True), fill=WHITE)

    y = 150

    # ── 참여 현황 카드 2개 ──
    for i, (title, num, sub, col) in enumerate([
        ("총 입장 인원",   "212명", "행사 당일 입장 집계", TEAL),
        ("수료증 발급",    "187명", "체험 프로그램 수료자", GOLD),
    ]):
        cx0 = 80 + i * 540
        draw_rounded_rect(draw, cx0, y, cx0+480, y+200, 20, fill=BG, outline=LGRAY)
        draw.rectangle([cx0, y, cx0+8, y+200], fill=col)
        draw.text((cx0+36, y+36), title, font=font(28, True), fill=GRAY)
        draw.text((cx0+36, y+80), num,   font=font(64, True), fill=col)
        draw.text((cx0+36, y+162), sub,  font=font(24),       fill=GRAY)

    y += 240

    # ── 거주지역 ──
    draw.text((60, y), "거주지역 분포", font=font(36, True), fill=BLACK)
    draw.rectangle([60, y+50, W-60, y+53], fill=TEAL)
    y += 76

    # 데이터 (응답자 ~160명 기준)
    regions = [
        ("가평군",    78.1, 125, TEAL),
        ("춘천시",     7.5,  12, (56,189,178)),
        ("원주시",     4.4,   7, (99,210,205)),
        ("강릉시",     3.1,   5, (146,225,222)),
        ("평택시",     2.5,   4, (180, 180, 180)),
        ("파주시",     2.5,   4, (200, 200, 200)),
        ("제천시",     1.9,   3, (215, 215, 215)),
    ]

    bar_x  = 100
    bar_w  = W - 500
    bar_h  = 46
    gap    = 72
    fn_l   = font(28)
    fn_v   = font(28, True)

    for i, (name, pct, cnt, col) in enumerate(regions):
        by = y + i * gap
        filled = int(bar_w * pct / 100)
        # 배경
        draw.rectangle([bar_x, by, bar_x+bar_w, by+bar_h], fill=LGRAY)
        # 채움
        draw.rectangle([bar_x, by, bar_x+filled, by+bar_h], fill=col)
        # 지역명
        draw.text((bar_x - 90, by + 8), name, font=fn_l, fill=BLACK)
        # 퍼센트
        pct_txt = f"{pct:.1f}%  ({cnt}명)"
        bb = draw.textbbox((0,0), pct_txt, font=fn_v)
        draw.text((bar_x + bar_w + 20, by + 8), pct_txt, font=fn_v, fill=col if col!=LGRAY else GRAY)

    y += len(regions) * gap + 40

    # 주석
    note = "* 거주지역은 만족도 조사 응답자 약 160명 기준"
    draw.text((bar_x, y), note, font=font(22), fill=GRAY)

    # 하단 페이지
    draw.text((cx(draw, "2 / 5", font(24)), H-60), "2 / 5", font=font(24), fill=LGRAY)

    return img

# ─────────────────────────────────────────────────────────────────────────────
# PAGE 3 — 반려견 보유 + 만족도
# ─────────────────────────────────────────────────────────────────────────────
def page3():
    img  = Image.new("RGB", (W,H), WHITE)
    draw = ImageDraw.Draw(img)

    draw.rectangle([0, 0, W, 110], fill=TEAL)
    draw.text((60, 32), "반려견 보유 현황 및 종합 만족도", font=font(40, True), fill=WHITE)

    y = 150

    # ── 반려견 보유 ──
    draw.text((60, y), "반려견 보유 현황", font=font(36, True), fill=BLACK)
    draw.rectangle([60, y+50, W-60, y+53], fill=TEAL)
    y += 80

    pet_data = [
        ("반려견 있음", 91.0, 146, GREEN),
        ("반려견 없음",  9.0,  14, LGRAY),
    ]
    for name, pct, cnt, col in pet_data:
        bw = W - 400
        filled = int(bw * pct / 100)
        draw.rectangle([100, y, 100+bw, y+56], fill=(235,235,235))
        draw.rectangle([100, y, 100+filled, y+56], fill=col)
        draw.text((100 - 20 - draw.textbbox((0,0), name, font=font(28))[2], y+10),
                  name, font=font(28), fill=BLACK)
        pct_txt = f"{pct:.0f}%  ({cnt}명)"
        draw.text((100 + bw + 20, y+10), pct_txt, font=font(28, True), fill=col if col!=LGRAY else GRAY)
        y += 80

    y += 20

    # ── 종합 만족도 ──
    draw.rectangle([60, y, W-60, y+3], fill=LGRAY)
    y += 30

    draw.text((60, y), "종합 만족도", font=font(36, True), fill=BLACK)
    draw.rectangle([60, y+50, W-60, y+53], fill=GOLD)
    y += 90

    # 별점
    draw_star_rating(draw, W//2, y, 4.6, star_size=80)
    y += 120

    score_txt = "4.6"
    draw.text((cx(draw, score_txt, font(100, True)), y), score_txt, font=font(100, True), fill=GOLD)
    y += 130
    out_of = "/ 5.0점  (5점 만점)"
    draw.text((cx(draw, out_of, font(30)), y), out_of, font=font(30), fill=GRAY)
    y += 70

    # 세부 항목
    draw.rectangle([60, y, W-60, y+3], fill=LGRAY)
    y += 30

    sub_scores = [
        ("프로그램 구성",   4.4),
        ("행사 운영·진행",  4.7),
        ("비용 대비 만족",  4.9),
        ("장소·접근성",     4.5),
        ("전반적 만족도",   4.6),
    ]
    draw.text((60, y), "항목별 만족도", font=font(32, True), fill=BLACK)
    y += 60
    bw2 = W - 480

    for name, score in sub_scores:
        filled = int(bw2 * score / 5.0)
        draw.rectangle([200, y, 200+bw2, y+40], fill=(235,235,235))
        draw.rectangle([200, y, 200+filled, y+40], fill=TEAL)
        draw.text((60, y+4), name, font=font(26), fill=BLACK)
        draw.text((200+bw2+16, y+4), f"{score}", font=font(26, True), fill=TEAL)
        y += 62

    draw.text((cx(draw, "3 / 5", font(24)), H-60), "3 / 5", font=font(24), fill=LGRAY)
    return img

# ─────────────────────────────────────────────────────────────────────────────
# PAGE 4 — 주요 의견
# ─────────────────────────────────────────────────────────────────────────────
def page4():
    img  = Image.new("RGB", (W,H), WHITE)
    draw = ImageDraw.Draw(img)

    draw.rectangle([0, 0, W, 110], fill=TEAL)
    draw.text((60, 32), "주요 의견 및 시사점", font=font(40, True), fill=WHITE)

    y = 150

    # ── 긍정 의견 ──
    draw.text((60, y), "긍정 의견", font=font(34, True), fill=(22,163,74))
    draw.rectangle([60, y+48, W-60, y+51], fill=(22,163,74))
    y += 80

    pos_opinions = [
        ("무료 체험부스",
         "천연 샴푸 만들기·천연 치약 만들기·케이크 만들기는 타 기관에서\n"
         "동일 프로그램 참여 시 1인당 2만 원 이상 소요되는데, 무료 운영으로\n"
         "참가자 만족도 극대화. '가성비 최고 행사'라는 의견 다수."),
        ("행사 컨셉 적합성",
         "음악역 1939의 레트로 감성과 반려동물 문화교실 컨셉이 잘 어우러져\n"
         "자연스러운 분위기를 형성. '공간 자체가 포토존'이라는 반응."),
        ("달고나 만들기",
         "반려인뿐 아니라 보호자 본인도 함께 즐길 수 있는 프로그램으로\n"
         "세대 공감·동심 회복 측면에서 호평."),
        ("푸드트럭",
         "음식 맛과 종류에 대한 긍정적 반응. 행사와의 연계가 자연스러웠음."),
    ]

    for title, body in pos_opinions:
        draw_rounded_rect(draw, 60, y, W-60, y + 10 + 42 + body.count('\n')*40 + 50,
                          16, fill=GREEN_SOFT)
        draw.text((90, y+16), f"✓  {title}", font=font(28, True), fill=(22,163,74))
        for li, line in enumerate(body.split('\n')):
            draw.text((90, y+60+li*40), line, font=font(24), fill=(30,60,30))
        y += 10 + 42 + body.count('\n')*40 + 65

    y += 10

    # ── 개선 의견 ──
    draw.text((60, y), "개선 의견", font=font(34, True), fill=ORANGE)
    draw.rectangle([60, y+48, W-60, y+51], fill=ORANGE)
    y += 80

    neg_opinions = [
        ("날씨",        "흐린 날씨로 인해 야외 행사 분위기가 다소 아쉬웠다는 의견."),
        ("프로그램 수", "체험 프로그램의 종류와 수를 더 늘려달라는 요청."),
        ("볼거리",      "전시·공연 등 관람 콘텐츠가 부족하여 체험 외 즐길 거리가 적었음."),
    ]

    for title, body in neg_opinions:
        bh = 110
        draw_rounded_rect(draw, 60, y, W-60, y+bh, 16, fill=RED_SOFT)
        draw.text((90, y+16), f"△  {title}", font=font(28, True), fill=ORANGE)
        draw.text((90, y+60), body, font=font(24), fill=(80,30,10))
        y += bh + 20

    # 시사점
    y += 20
    simp = "→  다음 행사 개선 포인트: 프로그램 다양화 / 실내 전시·공연 콘텐츠 추가 / 날씨 대비 우천 시 계획 수립"
    draw_rounded_rect(draw, 60, y, W-60, y+90, 16, fill=(240,245,255))
    draw.text((90, y+22), simp, font=font(24), fill=TEAL)

    draw.text((cx(draw, "4 / 5", font(24)), H-60), "4 / 5", font=font(24), fill=LGRAY)
    return img


# ─────────────────────────────────────────────────────────────────────────────
# PAGE 5 — 재참여 의향 + 행사 인지 경로
# ─────────────────────────────────────────────────────────────────────────────
def page5():
    img  = Image.new("RGB", (W,H), WHITE)
    draw = ImageDraw.Draw(img)

    draw.rectangle([0, 0, W, 110], fill=TEAL)
    draw.text((60, 32), "재참여 의향 및 행사 인지 경로", font=font(40, True), fill=WHITE)

    y = 150

    # ── 재참여 의향 ──
    draw.text((60, y), "내년에도 참여하고 싶으신가요?", font=font(36, True), fill=BLACK)
    draw.rectangle([60, y+50, W-60, y+53], fill=TEAL)
    y += 90

    # 응답 카드 3개
    revisit = [
        ("프로그램·볼거리 보강 시\n참여 의향",  65, 104, TEAL),
        ("무조건 참여 의향",                    25,  40, GOLD),
        ("미정·모름",                           10,  16, LGRAY),
    ]
    card_w = (W - 180) // 3
    for i, (label, pct, cnt, col) in enumerate(revisit):
        cx0 = 60 + i * (card_w + 30)
        draw_rounded_rect(draw, cx0, y, cx0+card_w, y+260, 20, fill=BG, outline=LGRAY)
        draw.rectangle([cx0, y, cx0+card_w, y+8], fill=col)
        # 퍼센트 (대형)
        pct_txt = f"{pct}%"
        bb = draw.textbbox((0,0), pct_txt, font=font(72, True))
        draw.text((cx0 + (card_w-(bb[2]-bb[0]))//2, y+28), pct_txt,
                  font=font(72, True), fill=col if col!=LGRAY else GRAY)
        cnt_txt = f"({cnt}명)"
        bb2 = draw.textbbox((0,0), cnt_txt, font=font(26))
        draw.text((cx0 + (card_w-(bb2[2]-bb2[0]))//2, y+118), cnt_txt,
                  font=font(26), fill=GRAY)
        # 레이블 (줄바꿈 처리)
        lines = label.split('\n')
        for li, ln in enumerate(lines):
            bb3 = draw.textbbox((0,0), ln, font=font(24, True))
            draw.text((cx0 + (card_w-(bb3[2]-bb3[0]))//2, y+168+li*34), ln,
                      font=font(24, True), fill=BLACK)

    y += 300

    # 주요 의견 박스
    draw_rounded_rect(draw, 60, y, W-60, y+120, 16, fill=(240,245,255))
    draw.text((90, y+22),
              "주요 응답: \"프로그램이 더 다양해지고 볼거리가 늘어나면 꼭 다시 오고 싶다\"",
              font=font(26, True), fill=TEAL)
    draw.text((90, y+68),
              "→  체험 프로그램 확대와 공연·전시 콘텐츠 추가가 재참여율 향상의 핵심 과제",
              font=font(24), fill=BLACK)
    y += 160

    # ── 행사 인지 경로 ──
    draw.text((60, y), "행사를 어떻게 알고 오셨나요?", font=font(36, True), fill=BLACK)
    draw.rectangle([60, y+50, W-60, y+53], fill=TEAL)
    y += 90

    channels = [
        ("협회 홍보 (공식 SNS·홈페이지)", 89.0, 142, TEAL),
        ("지인 추천",                       6.3,  10, (99,210,205)),
        ("SNS 검색",                        3.1,   5, (180,180,180)),
        ("현장에서 우연히",                  1.6,   3, (210,210,210)),
    ]
    bw = W - 480
    fn_l = font(28)
    fn_v = font(28, True)

    for name, pct, cnt, col in channels:
        filled = int(bw * pct / 100)
        draw.rectangle([200, y, 200+bw, y+50], fill=(235,235,235))
        draw.rectangle([200, y, 200+filled, y+50], fill=col)
        draw.text((60, y+10), name, font=fn_l, fill=BLACK)
        pct_txt = f"{pct:.1f}%  ({cnt}명)"
        draw.text((200+bw+16, y+10), pct_txt, font=fn_v,
                  fill=col if col!=(210,210,210) else GRAY)
        y += 74

    y += 10
    note2 = "* 협회 공식 채널(인스타그램 @gangwon_animal·홈페이지 gwaa.or.kr) 홍보 효과 압도적"
    draw.text((60, y), note2, font=font(22), fill=GRAY)

    draw.text((cx(draw, "5 / 5", font(24)), H-60), "5 / 5", font=font(24), fill=LGRAY)
    return img


# ─────────────────────────────────────────────────────────────────────────────
def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    pages = [page1(), page2(), page3(), page4(), page5()]
    combined = fitz.open()
    for pg in pages:
        pdf_bytes = image_to_pdf(pg)
        part = fitz.open("pdf", pdf_bytes)
        combined.insert_pdf(part)

    out_path = OUT_DIR / "만족도조사_결과보고서.pdf"
    combined.save(str(out_path))
    print(f"완료 → {out_path}")

if __name__ == "__main__":
    main()
