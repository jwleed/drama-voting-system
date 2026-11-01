from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
import copy

prs = Presentation()
prs.slide_width  = Inches(13.33)
prs.slide_height = Inches(7.5)

# ── 색상 팔레트 ──────────────────────────────────────────
BG        = RGBColor(0x0D, 0x11, 0x1A)   # 거의 검정
CARD      = RGBColor(0x16, 0x1E, 0x2E)   # 카드 배경
BLUE      = RGBColor(0x3B, 0x82, 0xF6)   # 포인트 파랑
BLUE_DARK = RGBColor(0x1D, 0x4E, 0xD8)
GOLD      = RGBColor(0xFF, 0xD7, 0x00)   # 별점 골드
GREEN     = RGBColor(0x00, 0xC8, 0x53)
WHITE     = RGBColor(0xFF, 0xFF, 0xFF)
GRAY      = RGBColor(0x94, 0xA3, 0xB8)
PURPLE    = RGBColor(0x8B, 0x5C, 0xF6)

blank_layout = prs.slide_layouts[6]  # 완전히 빈 레이아웃

def add_slide():
    return prs.slides.add_slide(blank_layout)

def bg(slide, color=BG):
    shape = slide.shapes.add_shape(1, 0, 0, prs.slide_width, prs.slide_height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()
    return shape

def box(slide, x, y, w, h, color=CARD, radius=True):
    shape = slide.shapes.add_shape(
        5 if radius else 1,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()
    return shape

def txt(slide, text, x, y, w, h, size=24, bold=False, color=WHITE,
        align=PP_ALIGN.LEFT, italic=False):
    txBox = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.italic = italic
    return txBox

def label(slide, text, x, y, w=2, h=0.4, bg_color=BLUE, fg_color=WHITE, size=13):
    b = box(slide, x, y, w, h, color=bg_color)
    tf = b.text_frame
    tf.text = text
    tf.paragraphs[0].alignment = PP_ALIGN.CENTER
    tf.paragraphs[0].runs[0].font.size = Pt(size)
    tf.paragraphs[0].runs[0].font.bold = True
    tf.paragraphs[0].runs[0].font.color.rgb = fg_color

def accent_line(slide, x, y, w=1.0, h=0.06, color=BLUE):
    shape = slide.shapes.add_shape(1, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()

# ═══════════════════════════════════════════════════════════
# SLIDE 1 — 표지
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)

# 배경 그라데이션 느낌 원
circ = s.shapes.add_shape(9, Inches(8), Inches(-1), Inches(6), Inches(6))
circ.fill.solid(); circ.fill.fore_color.rgb = RGBColor(0x1D,0x3A,0x6B)
circ.line.fill.background()

circ2 = s.shapes.add_shape(9, Inches(-1), Inches(4), Inches(5), Inches(5))
circ2.fill.solid(); circ2.fill.fore_color.rgb = RGBColor(0x1A,0x1A,0x3E)
circ2.line.fill.background()

label(s, "⭐  VIBE CODING PROJECT", 1.0, 1.2, 4.5, 0.45, BLUE_DARK, WHITE, 14)
txt(s, "OTT 드라마", 1.0, 1.9, 11, 1.2, size=52, bold=True, color=WHITE)
txt(s, "블록체인 별점 평가 서비스", 1.0, 3.0, 11, 1.0, size=40, bold=True, color=BLUE)
accent_line(s, 1.0, 4.15, 3.0, 0.07, GOLD)
txt(s, "MetaMask 지갑으로 별점을 주고 블록체인에 영구 기록하는 풀스택 서비스",
    1.0, 4.4, 10, 0.6, size=18, color=GRAY)
txt(s, "Next.js  ·  Cloudflare  ·  Solidity  ·  Neon DB",
    1.0, 5.1, 10, 0.5, size=15, color=GRAY, italic=True)
txt(s, "Vibe Coded with Claude", 1.0, 6.3, 6, 0.5, size=13, color=GRAY, italic=True)

# ═══════════════════════════════════════════════════════════
# SLIDE 2 — 뭘 만들었나
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "WHAT WE BUILT", 0.5, 0.3, 3.2, 0.42, BLUE, WHITE, 13)
txt(s, "무엇을 만들었나", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, BLUE)

features = [
    ("⭐", "별점 평가", "MetaMask 지갑으로 0.5~5점\n블록체인에 영구 기록"),
    ("🏆", "실시간 랭킹", "드라마 / OTT 플랫폼별\n인기순위 실시간 반영"),
    ("🔐", "관리자 패널", "Owner 지갑 서명 인증\n드라마 등록 · 수정 · 관리"),
]
for i, (icon, title, desc) in enumerate(features):
    bx = box(s, 0.5 + i*4.2, 2.0, 3.9, 3.5, CARD)
    txt(s, icon, 0.5 + i*4.2 + 1.6, 2.2, 1.0, 0.8, size=32, align=PP_ALIGN.CENTER)
    txt(s, title, 0.5 + i*4.2 + 0.2, 3.1, 3.5, 0.55, size=22, bold=True,
        color=BLUE, align=PP_ALIGN.CENTER)
    txt(s, desc, 0.5 + i*4.2 + 0.2, 3.75, 3.5, 1.2, size=15, color=GRAY,
        align=PP_ALIGN.CENTER)

txt(s, "👉 지금 실제로 배포되어 운영 중 — drama-voting.pages.dev",
    0.5, 5.7, 12, 0.5, size=15, color=GREEN, bold=True)

# ═══════════════════════════════════════════════════════════
# SLIDE 3 — 왜 블록체인인가
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "BLOCKCHAIN", 0.5, 0.3, 3.0, 0.42, PURPLE, WHITE, 13)
txt(s, "왜 블록체인인가?", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, PURPLE)

points = [
    (GOLD,   "조작 불가능한 별점",
             "한 지갑 주소당 드라마별 딱 1회만 평가 가능\n스마트컨트랙트가 강제 — 운영자도 수정 불가"),
    (GREEN,  "영구적 투명한 기록",
             "모든 평가가 Sepolia 블록체인에 기록\nEtherscan에서 누구나 검증 가능"),
    (BLUE,   "탈중앙화 신뢰",
             "DB 서버가 해킹되어도 블록체인 원본은 유지\nReconciliation으로 항상 동기화"),
]
for i, (color, title, desc) in enumerate(points):
    bx = box(s, 0.5, 2.0 + i*1.6, 12.3, 1.4, CARD)
    # 컬러 왼쪽 바
    bar = s.shapes.add_shape(1, Inches(0.5), Inches(2.0+i*1.6),
                              Inches(0.12), Inches(1.4))
    bar.fill.solid(); bar.fill.fore_color.rgb = color; bar.line.fill.background()
    txt(s, title, 0.8, 2.05 + i*1.6, 5, 0.45, size=18, bold=True, color=color)
    txt(s, desc,  0.8, 2.5  + i*1.6, 11.5, 0.8, size=14, color=GRAY)

txt(s, "→ 별점 데이터의 신뢰성이 핵심인 서비스이므로 블록체인 적용이 필수적",
    0.5, 6.8, 12.3, 0.5, size=14, color=WHITE, italic=True)

# ═══════════════════════════════════════════════════════════
# SLIDE 4 — 서비스 전체 흐름
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "SYSTEM FLOW", 0.5, 0.3, 3.0, 0.42, BLUE, WHITE, 13)
txt(s, "서비스 전체 흐름", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, BLUE)

ORANGE = RGBColor(0xF9, 0x73, 0x16)

# ── 상단 4개 컴포넌트 박스 ──────────────────────────────────
components = [
    (0.3,  "👤  사용자",     "MetaMask\n지갑 서명",           WHITE),
    (3.1,  "🖥  Frontend",  "Next.js\nCloudflare Pages",     BLUE),
    (5.9,  "⚙️  Backend",   "Node.js / Express\nREST API",   PURPLE),
    (8.7,  "🗄  Database",  "PostgreSQL\nNeon DB",            GREEN),
]
for cx, title, sub, color in components:
    bx = box(s, cx, 1.85, 2.5, 1.55, CARD)
    bar = s.shapes.add_shape(1, Inches(cx), Inches(1.85), Inches(2.5), Inches(0.1))
    bar.fill.solid(); bar.fill.fore_color.rgb = color; bar.line.fill.background()
    txt(s, title, cx+0.1, 2.0,  2.3, 0.45, size=14, bold=True, color=color,
        align=PP_ALIGN.CENTER)
    txt(s, sub,   cx+0.1, 2.55, 2.3, 0.75, size=12, color=GRAY,
        align=PP_ALIGN.CENTER)

# 상단 화살표
for ax in [2.85, 5.65, 8.45]:
    txt(s, "→", ax, 2.45, 0.3, 0.4, size=20, color=GRAY, align=PP_ALIGN.CENTER)

# ── 블록체인 박스 (중앙 하단) ─────────────────────────────────
bx2 = box(s, 2.5, 3.75, 6.5, 1.5, CARD)
bar3 = s.shapes.add_shape(1, Inches(2.5), Inches(3.75), Inches(6.5), Inches(0.1))
bar3.fill.solid(); bar3.fill.fore_color.rgb = GOLD; bar3.line.fill.background()
txt(s, "⛓  Ethereum Sepolia  —  DramaVoting.sol",
    2.6, 3.9, 6.3, 0.5, size=15, bold=True, color=GOLD, align=PP_ALIGN.CENTER)
txt(s, "• 별점 온체인 기록 (1인 1회 강제)   • 드라마 등록 / 비활성화   • RatingSubmitted 이벤트 발행",
    2.6, 4.45, 6.3, 0.65, size=12, color=GRAY, align=PP_ALIGN.CENTER)

# ── IPFS 박스 (우측 하단) ─────────────────────────────────────
bx3 = box(s, 9.5, 3.75, 2.5, 1.5, CARD)
bar4 = s.shapes.add_shape(1, Inches(9.5), Inches(3.75), Inches(2.5), Inches(0.1))
bar4.fill.solid(); bar4.fill.fore_color.rgb = ORANGE; bar4.line.fill.background()
txt(s, "📁  IPFS (Pinata)", 9.55, 3.9, 2.35, 0.45, size=14, bold=True,
    color=ORANGE, align=PP_ALIGN.CENTER)
txt(s, "드라마 포스터\n이미지 분산 저장", 9.55, 4.45, 2.35, 0.65, size=12,
    color=GRAY, align=PP_ALIGN.CENTER)

# ── 수직 연결 텍스트 ──────────────────────────────────────────
txt(s, "↕  tx 서명 / 이벤트 감지", 3.6, 3.42, 3.0, 0.35, size=11, color=GRAY,
    align=PP_ALIGN.CENTER)
txt(s, "↕  이벤트 폴링", 7.2, 3.42, 1.8, 0.35, size=11, color=GRAY,
    align=PP_ALIGN.CENTER)
txt(s, "↑  이미지 업로드 (CID)", 9.55, 3.42, 2.35, 0.35, size=11, color=GRAY,
    align=PP_ALIGN.CENTER)

# ── 하단 흐름 설명 ─────────────────────────────────────────────
# 구분선
div = s.shapes.add_shape(1, Inches(0.5), Inches(5.55), Inches(12.3), Inches(0.04))
div.fill.solid(); div.fill.fore_color.rgb = RGBColor(0x2A,0x3A,0x50); div.line.fill.background()

txt(s, "① 별점 평가", 0.5, 5.65, 2.2, 0.38, size=13, bold=True, color=BLUE)
txt(s, "별점 선택  →  MetaMask 서명  →  rateDrama() 호출  →  블록체인 기록  →  이벤트 감지  →  DB 캐시 갱신  →  실시간 랭킹 반영",
    2.65, 5.65, 10.2, 0.38, size=12, color=GRAY)

txt(s, "② 드라마 등록", 0.5, 6.2, 2.2, 0.38, size=13, bold=True, color=PURPLE)
txt(s, "관리자 폼 입력  →  IPFS 포스터 업로드  →  DB INSERT  →  MetaMask 서명  →  registerDrama() 호출  →  컨트랙트 등록 완료",
    2.65, 6.2, 10.2, 0.38, size=12, color=GRAY)

txt(s, "③ 순위 조회", 0.5, 6.75, 2.2, 0.38, size=13, bold=True, color=GREEN)
txt(s, "지갑 미연결 상태에서도 가능  →  Backend API → DB 캐시(avg_rating)  →  드라마 / OTT 평균 별점 기준 실시간 정렬",
    2.65, 6.75, 10.2, 0.38, size=12, color=GRAY)

# ═══════════════════════════════════════════════════════════
# SLIDE 5 — 시스템 구조
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "ARCHITECTURE", 0.5, 0.3, 3.5, 0.42, BLUE, WHITE, 13)
txt(s, "시스템 구조", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, BLUE)

arch = [
    (0.5,  2.1, 2.4, WHITE,   "👤 사용자",        "MetaMask 지갑"),
    (3.5,  2.1, 2.4, BLUE,    "🖥  프론트엔드",   "Next.js\nCloudflare Pages"),
    (6.5,  2.1, 2.4, PURPLE,  "⚙️  백엔드 API",   "Hono\nCloudflare Workers"),
    (9.5,  2.1, 2.0, GREEN,   "🗄  Database",     "Neon\nPostgreSQL"),
]
for x, y, w, color, title, sub in arch:
    bx = box(s, x, y, w, 1.8, CARD)
    bar2 = s.shapes.add_shape(1, Inches(x), Inches(y), Inches(w), Inches(0.1))
    bar2.fill.solid(); bar2.fill.fore_color.rgb = color; bar2.line.fill.background()
    txt(s, title, x+0.1, y+0.2, w-0.2, 0.5, size=16, bold=True, color=color,
        align=PP_ALIGN.CENTER)
    txt(s, sub,   x+0.1, y+0.8, w-0.2, 0.8, size=13, color=GRAY,
        align=PP_ALIGN.CENTER)

# 화살표 텍스트
arrows = [(2.95, 2.85, "→"), (5.95, 2.85, "→"), (8.95, 2.85, "→")]
for ax, ay, ar in arrows:
    txt(s, ar, ax, ay, 0.5, 0.4, size=22, color=GRAY, align=PP_ALIGN.CENTER)

# 블록체인 박스
bx2 = box(s, 3.5, 4.4, 5.4, 1.8, CARD)
bar3 = s.shapes.add_shape(1, Inches(3.5), Inches(4.4), Inches(5.4), Inches(0.1))
bar3.fill.solid(); bar3.fill.fore_color.rgb = GOLD; bar3.line.fill.background()
txt(s, "⛓  Sepolia 블록체인", 3.7, 4.6, 5.0, 0.5, size=16, bold=True, color=GOLD,
    align=PP_ALIGN.CENTER)
txt(s, "Solidity 스마트컨트랙트\n별점 / 드라마 등록 / 이벤트 발생",
    3.7, 5.1, 5.0, 0.9, size=13, color=GRAY, align=PP_ALIGN.CENTER)
txt(s, "↑  트랜잭션 서명", 4.5, 4.05, 2.5, 0.35, size=12, color=GRAY, align=PP_ALIGN.CENTER)
txt(s, "↑  이벤트 폴링 (5분마다)", 6.5, 4.05, 3.0, 0.35, size=12, color=GRAY)

# ═══════════════════════════════════════════════════════════
# SLIDE 5 — 개발 과정
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "DEVELOPMENT", 0.5, 0.3, 3.5, 0.42, GREEN, WHITE, 13)
txt(s, "개발 과정", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, GREEN)

phases = [
    ("Phase 1~2",  "스마트컨트랙트 배포\n+ DB 스키마 설계",    GOLD),
    ("Phase 3~6",  "백엔드 API 전체\n(이벤트 리스너 포함)",    BLUE),
    ("Phase 7~9",  "프론트엔드 기반\n+ 별점 평가 플로우",      PURPLE),
    ("Phase 10~11","관리자 인증\n+ 드라마 관리 UI",             GREEN),
    ("Phase 12",   "통합 테스트\n+ Cloudflare 배포",           RGBColor(0xF9,0x73,0x16)),
]
for i, (ph, desc, color) in enumerate(phases):
    bx = box(s, 0.5 + i*2.55, 2.0, 2.3, 3.2, CARD)
    bar4 = s.shapes.add_shape(1, Inches(0.5+i*2.55), Inches(2.0),
                               Inches(2.3), Inches(0.12))
    bar4.fill.solid(); bar4.fill.fore_color.rgb = color; bar4.line.fill.background()
    txt(s, ph,   0.6+i*2.55, 2.2, 2.1, 0.5, size=14, bold=True, color=color,
        align=PP_ALIGN.CENTER)
    txt(s, desc, 0.6+i*2.55, 2.8, 2.1, 1.5, size=13, color=GRAY,
        align=PP_ALIGN.CENTER)

# 숫자 하이라이트
stats = [("12", "Phases"), ("410", "테스트 통과"), ("22", "배포 파일")]
for i, (num, label_t) in enumerate(stats):
    bx = box(s, 0.5 + i*4.3, 5.45, 4.0, 1.3, RGBColor(0x0F,0x17,0x27))
    txt(s, num,     0.5+i*4.3+0.2, 5.5,  3.6, 0.7, size=36, bold=True,
        color=BLUE, align=PP_ALIGN.CENTER)
    txt(s, label_t, 0.5+i*4.3+0.2, 6.1, 3.6, 0.5, size=14, color=GRAY,
        align=PP_ALIGN.CENTER)

# ═══════════════════════════════════════════════════════════
# SLIDE 6 — 바이브 코딩 노하우 ①
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "VIBE CODING  TIP ①", 0.5, 0.3, 4.0, 0.42, GOLD, BG, 13)
txt(s, "프롬프트 전략", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, GOLD)

tips1 = [
    ("01", "Phase로 쪼개서 지시하기",
     "\"전체 다 만들어줘\" 대신 \"Phase 3: 공개 조회 API를 만들어줘\"\n"
     "→ 한 번에 너무 많이 시키면 AI가 맥락을 잃음"),
    ("02", "테스트 먼저 요청하기",
     "기능 구현 전 \"이 API의 테스트 케이스를 먼저 작성해줘\"\n"
     "→ 기준이 생기면 AI가 명확한 코드를 만들고 검증도 자동화됨"),
    ("03", "에러는 로그 통째로 붙여넣기",
     "에러 메시지를 요약하지 말고 터미널 출력 전체를 복사\n"
     "→ 숨겨진 원인까지 AI가 파악함"),
]
for i, (num, title, desc) in enumerate(tips1):
    bx = box(s, 0.5, 2.0+i*1.6, 12.3, 1.45, CARD)
    txt(s, num,   0.65, 2.1+i*1.6, 0.7, 0.8, size=28, bold=True, color=GOLD,
        align=PP_ALIGN.CENTER)
    txt(s, title, 1.5,  2.1+i*1.6, 11,  0.45, size=17, bold=True, color=WHITE)
    txt(s, desc,  1.5,  2.55+i*1.6, 11, 0.85, size=13, color=GRAY)

# ═══════════════════════════════════════════════════════════
# SLIDE 7 — 바이브 코딩 노하우 ②
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)
label(s, "VIBE CODING  TIP ②", 0.5, 0.3, 4.0, 0.42, GOLD, BG, 13)
txt(s, "검증 & 협업 전략", 0.5, 0.85, 9, 0.7, size=34, bold=True, color=WHITE)
accent_line(s, 0.5, 1.6, 2.5, 0.06, GOLD)

tips2 = [
    ("04", "AI 코드는 반드시 직접 실행해서 확인",
     "AI가 \"완성했습니다\"라고 해도 실제 실행 전까지는 완성이 아님\n"
     "→ 이번 프로젝트에서 BigInt 버그도 코드 리뷰로 직접 발견함"),
    ("05", "컨텍스트가 길어지면 새 세션 + 요약 전달",
     "대화가 길어질수록 AI가 이전 내용을 잊어버림\n"
     "→ 핵심 스펙·설계 결정을 문서로 정리해서 새 세션에 전달"),
    ("06", "\"왜\" 를 함께 설명하면 품질이 달라짐",
     "\"이렇게 해줘\" 보다 \"이렇게 해야 하는 이유는 ~이기 때문이야\"\n"
     "→ AI가 의도를 이해하면 엣지케이스까지 알아서 처리함"),
]
for i, (num, title, desc) in enumerate(tips2):
    bx = box(s, 0.5, 2.0+i*1.6, 12.3, 1.45, CARD)
    txt(s, num,   0.65, 2.1+i*1.6, 0.7, 0.8, size=28, bold=True, color=GOLD,
        align=PP_ALIGN.CENTER)
    txt(s, title, 1.5,  2.1+i*1.6, 11,  0.45, size=17, bold=True, color=WHITE)
    txt(s, desc,  1.5,  2.55+i*1.6, 11, 0.85, size=13, color=GRAY)

# ═══════════════════════════════════════════════════════════
# SLIDE 8 — 결론
# ═══════════════════════════════════════════════════════════
s = add_slide()
bg(s)

circ3 = s.shapes.add_shape(9, Inches(7), Inches(-0.5), Inches(7), Inches(7))
circ3.fill.solid(); circ3.fill.fore_color.rgb = RGBColor(0x1D,0x3A,0x6B)
circ3.line.fill.background()

label(s, "CONCLUSION", 0.5, 0.5, 3.0, 0.42, BLUE, WHITE, 13)
txt(s, "기획 + 지시만으로\n풀스택 블록체인 서비스 완성",
    0.5, 1.1, 12, 2.0, size=38, bold=True, color=WHITE)
accent_line(s, 0.5, 3.2, 4.0, 0.07, GOLD)

learnings = [
    ("✅", "AI는 도구, 방향은 사람이 잡는다"),
    ("✅", "Phase 단위 분할 + 테스트가 품질을 만든다"),
    ("✅", "블록체인은 신뢰가 필요한 곳에 쓸 때 빛난다"),
    ("✅", "바이브 코딩 = 아이디어 × AI 실행력"),
]
for i, (icon, text) in enumerate(learnings):
    txt(s, f"{icon}  {text}", 0.5, 3.5+i*0.7, 10, 0.6, size=18, color=WHITE if i<2 else GRAY)

txt(s, "drama-voting.pages.dev", 0.5, 6.5, 8, 0.5, size=14, color=BLUE, italic=True)

# ── 저장 ────────────────────────────────────────────────────
out = r"C:\chain_project\drama_star_presentation_v2.pptx"
prs.save(out)
print(f"저장 완료: {out}")
