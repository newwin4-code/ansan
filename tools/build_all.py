"""private/pc.html의 매뉴얼 데이터로 포지션별 한 페이지 매뉴얼(private/all.html)을 만든다.
pc.html을 고친 뒤 `python3 tools/build_all.py`를 다시 실행하면 된다."""
import re, json, html
ROOT = __file__.rsplit('/tools/', 1)[0]
s = open(f'{ROOT}/private/pc.html', encoding='utf-8').read()
sec = {x['id']: x for x in json.loads(re.search(r"const sections=(\[.*?\]);\nconst byId", s, re.S).group(1))}
e = html.escape

def hotspot_items(name):
    i = s.find(f"activeHotspot==='{name}'")
    chunk = s[i:s.find("jump(", i)]
    return [{'type': 'bullet', 'text': t} for t in re.findall(r"text['\"]?:\s*['\"](.*?)['\"]\}", chunk)]

def place(name):
    i = s.find(f"activePlace==='{name}'")
    chunk = s[s.find('[', i):s.find('];', i)]
    return re.findall(r"['\"](.+?)['\"]\s*[,\]]?", chunk)

def items(lst):
    out, kind, buf = [], None, []
    def flush():
        nonlocal buf, kind
        if buf:
            tag = 'ol' if kind == 'step' else 'ul'
            out.append(f'<{tag}>' + ''.join(f'<li>{e(t)}</li>' for t in buf) + f'</{tag}>')
        buf, kind = [], None
    for x in lst:
        t = x['type']
        if t in ('bullet', 'step'):
            if kind != t: flush()
            kind = t; buf.append(x['text']); continue
        flush()
        if t == 'heading': out.append(f'<h4>{e(x["text"])}</h4>')
        elif t == 'text': out.append(f'<p>{e(x["text"])}</p>')
        elif t == 'callout': out.append(f'<div class="callout">{e(x["text"]).replace(chr(10), "<br>")}</div>')
        elif t == 'table':
            r = x['rows']
            out.append('<div class="tw"><table><thead><tr>' + ''.join(f'<th>{e(c)}</th>' for c in r[0]) + '</tr></thead><tbody>'
                       + ''.join('<tr>' + ''.join(f'<td>{e(c).replace(chr(10), "<br>")}</td>' for c in row) + '</tr>' for row in r[1:]) + '</tbody></table></div>')
    flush()
    return ''.join(out)

POS = [  # (앵커, 표시 이름, 본문)
    ('common', '공통 운영 기준', items(sec['01']['items'])),
    ('threewaycontrol', '삼거리통제', items(hotspot_items('threewaycontrol'))),
    ('threeway', '삼거리', items(sec['04']['items'])),
    ('worldgate', '월드 입구', items(sec['02']['items'])),
    ('hwaranggate', '화랑 입구', items(sec['03']['items'])),
    ('hallgate', '본관 입구 (VIP)', items(sec['05']['items'])),
    ('hall2', '본관 2층', items(hotspot_items('hall2'))),
    ('world2', '월드 2층 (입·출차 통제)', items(sec['06']['items'])),
    ('world34', '월드 3·4층 (차량 흐름·차단기)', items(sec['07']['items'])),
    ('lawgate', '법조 입구 (차량 식별·티켓)', items(sec['08']['items'])),
    ('law34', '법조 3·4층 (지정 층수 통제)', items(sec['09']['items'])),
    ('shuttle', '셔틀탑승장', items(hotspot_items('shuttle'))),
]
PARK = [('월드타워', 'world'), ('화랑타워', 'hwarang'), ('법조주차장', 'law'), ('신양타운주차장', 'sinyang'), ('대우빌딩', 'daewoo'), ('고릴라주차장', 'gorilla')]
park_html = ''.join(f'<div class="park"><h4>{e(n)}</h4><ul>' + ''.join(f'<li>{e(t)}</li>' for t in place(k)) + '</ul></div>' for n, k in PARK)
EXTRA = [('parking', '주차장 안내', park_html), ('radio', '공통 무전 보고 기준', items(sec['10']['items'])), ('emergency', '돌발 상황 대응', items(sec['11']['items']))]
ALL = POS + EXTRA

safety = '<div class="safety"><b>차도 근무 안전수칙</b> 차는 내 신호에 안 설 수도 있습니다 · 차를 등지지 않기 · 차 정면·차 사이에 서지 않기 · 뛰지 않기 · 차도에서 휴대폰 보지 않기</div>'
nav = ''.join(f'<a href="#{a}">{e(n.split(" (")[0])}</a>' for a, n, _ in ALL)
body = ''.join(f'<section id="{a}" class="card"><h2>{e(n)}</h2>{b}</section>' for a, n, b in ALL)
page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>(주)발렛시티 | 빌라드지디 안산점 포지션별 매뉴얼</title>
<style>:root{{--navy:#14243b;--blue:#2458c5;--line:#e0e6ee;--text:#172337;--muted:#66758a}}*{{box-sizing:border-box}}html{{scroll-behavior:smooth;scroll-padding-top:110px}}body{{margin:0;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;background:#f4f6fa;color:var(--text);font-size:15px;line-height:1.7}}
header{{position:sticky;top:0;z-index:5;background:var(--navy);color:#fff}}.hd{{max-width:860px;margin:auto;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px}}.hd b{{font-size:16px}}.hd small{{color:#b9c9dc;display:block;font-size:12px}}.hd a{{color:#fff;font-size:12px;text-decoration:none;background:#ffffff1f;padding:6px 10px;border-radius:6px;margin-left:4px;white-space:nowrap}}
nav{{background:#fff;border-bottom:1px solid var(--line);overflow-x:auto;white-space:nowrap;padding:8px 12px}}nav a{{display:inline-block;margin:0 3px;padding:6px 11px;border-radius:16px;background:#edf3ff;color:var(--blue);font-size:13px;font-weight:600;text-decoration:none}}
main{{max-width:860px;margin:auto;padding:14px 12px 60px}}.card{{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px;margin:12px 0}}h2{{margin:0 0 10px;font-size:19px;border-left:4px solid var(--blue);padding-left:10px}}h4{{margin:14px 0 6px;font-size:15px}}ul,ol{{margin:6px 0;padding-left:20px}}li{{margin:4px 0}}
.callout{{background:#f1f5fc;border-left:3px solid var(--blue);padding:10px 12px;border-radius:0 7px 7px 0;margin:10px 0}}.tw{{overflow-x:auto}}table{{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}}th,td{{border:1px solid #e6ebf2;padding:8px;text-align:left;vertical-align:top}}th{{background:#f4f6fa}}
.park{{border-top:1px dashed var(--line);padding-top:4px}}.park:first-child{{border-top:0}}.safety{{background:#fff5e8;border:1px solid #f3d6a8;color:#7a4b10;border-radius:10px;padding:12px 14px;font-size:14px;margin:12px 0}}.safety b{{display:block;margin-bottom:2px}}.ver{{color:var(--muted);font-size:12px;text-align:center}}</style></head>
<body><header><div class="hd"><div><b>포지션별 매뉴얼</b><small>(주)발렛시티 · 빌라드지디 안산점</small></div><div><a href="/staff.html?view=training">안전교육</a><a href="/staff.html?logout=1">로그아웃</a></div></div><nav>{nav}</nav></header>
<main>{safety}{body}<p class="ver">현장 운영 기준 · 관리자의 최신 지시가 우선합니다.</p></main></body></html>'''
open(f'{ROOT}/private/all.html', 'w', encoding='utf-8').write(page)
print('ok', len(page))
