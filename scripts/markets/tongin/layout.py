"""Tongin Market, shop by shop: which trade stands where, and what its board says.

Order and trades follow the road view inside the market (Kakao Map, 5 and 6 November 2013, looked at by eye, nothing stored) and
newer photographs (Seoul's city magazine 2020 to 2025). x0 and x1 are metres of the game, east to west. Boards carry general words
only, never the name of a real shop. That today's trades stand in the same places as in 2013 is an estimate.
"""
# the middle of the street, metres of the game. Same line as the row `tongin` of public/props-ext/market-lanes.js
LINE = [(-630, -1588.28), (-651.4, -1584.6), (-668.4, -1581.3), (-690.75, -1578.1), (-715, -1575.25), (-734.75, -1572.9), (-750.4, -1570.25),
        (-756.5, -1570.6), (-763, -1573.9), (-772.5, -1579.4), (-779, -1580.7), (-800, -1581.3), (-821, -1581.7)]

SKY, OCHRE, ORANGE, LIME, GREEN, GREY, CREAM, WHITE, NAVY, SALMON, TEAL, RED, YELLOW, BLUE = (
    '#8fc0d2', '#dcb14c', '#dd8a35', '#a3bf4e', '#3f8a48', '#b9b8b4', '#e3dbb0', '#e6e6e2', '#1f2f63', '#c98274', '#3d7f86', '#b3262b', '#f0c63a', '#3f93c4')
INK, DKBLUE, DKRED, DKGREEN, PAPER = '#23262b', '#2c4368', '#b8402f', '#1f5a34', '#f7f4ea'

# side (N, S), x0, x1, trade, board, small line, ground, ink, face, squares (l left, r right, '' none), words of the round sign
SHOPS = [
    ('N', -631, -636.2, 'fruit', '과일 슈퍼', '과일 음료 생필품', GREY, DKBLUE, 'gothic', 'l', '과일'),
    ('N', -636.2, -641.2, 'grill', '순두부 찌개', '가마솥밥 백반', SALMON, PAPER, 'brush', '', '순두부'),
    ('N', -641.2, -646.2, 'soup', '식혜 수정과', '손두부 도토리묵', ORANGE, DKRED, 'gothic', 'l', '두부'),
    ('N', -646.2, -651.6, 'pots', '그릇 혼수용품 도소매', '', GREY, DKRED, 'gothic', 'l', '그릇'),
    ('N', -651.6, -656.4, 'eggs', '달걀 김 건어물', '계란 묵 튀김 일회용기', LIME, DKGREEN, 'black', 'l', '달걀'),
    ('N', -656.4, -662, 'banchan', '시골 반찬', '김치 나물 젓갈', LIME, DKGREEN, 'black', '', '반찬'),
    ('N', -662, -667.6, 'shoes', '신발 전문', '운동화 숙녀화 아동화', GREY, DKRED, 'gothic', 'l', '신발'),
    ('N', -667.6, -672.4, 'gimbap', '손김밥', '김밥 유부초밥', OCHRE, DKRED, 'black', '', '김밥'),
    ('N', -672.4, -677.2, 'diner', '가정식 백반', '된장찌개 제육볶음', GREY, DKRED, 'gothic', 'l', '백반'),
    ('N', -677.2, -681.2, 'gim', '즉석 김구이', '', SKY, DKBLUE, 'gothic', '', '김구이'),
    ('N', -681.2, -685.4, 'grain', '곡물 참기름', '들기름 미숫가루', OCHRE, DKRED, 'gothic', 'r', '참기름'),
    ('N', -685.4, -690, 'tailor', '옷수선 전문점', '양장 양복 수선', NAVY, PAPER, 'black', '', '수선'),
    ('N', -690, -694.4, 'greens', '야채 식품', '', NAVY, PAPER, 'black', '', '야채'),
    ('N', -694.4, -698.4, 'shoes', '수제 구두', '구두 수선', GREY, INK, 'gothic', 'l', '구두'),
    ('N', -698.4, -713.2, 'center', '고객만족센터', '', WHITE, WHITE, 'black', '', ''),
    ('N', -713.2, -718.6, 'salon', '미용실', '커트 파마', GREY, DKRED, 'gothic', 'r', '미용실'),
    ('N', -718.6, -723.6, 'gimbap', '손맛 김밥', '', GREY, DKRED, 'pen', 'lr', '김밥'),
    ('N', -723.6, -729.2, 'cloth', '속옷 양말 내의', '', RED, PAPER, 'black', '', '속옷'),
    ('N', -729.2, -734.6, 'diner', '해물 칼국수', '바지락 수제비', YELLOW, DKRED, 'brushfat', '', '칼국수'),
    ('N', -734.6, -740.2, 'fish', '생선 해산물', '회 매운탕 전문', SKY, DKBLUE, 'gothic', 'l', '생선'),
    ('N', -740.2, -746.2, 'diner', '밥집', '', LIME, DKGREEN, 'black', '', '밥집'),
    ('N', -746.2, -752.2, 'clothes', '옷 가게', '', '#1d3a25', '#c9b26a', 'serif', '', '옷'),
    ('N', -758, -762.4, 'boxes', '한우 정육', '한우 암소 전문', ORANGE, DKRED, 'black', 'l', '정육'),
    ('N', -762.4, -767.4, 'diner', '잔치국수', '칼국수 왕만두', WHITE, DKRED, 'brush', '', '국수'),
    ('N', -767.4, -772.4, 'greens', '농산물 직판', '야채 청과 주문배달', LIME, DKGREEN, 'black', 'l', '농산물'),
    ('N', -772.4, -777.6, 'greens', '우리 농산물', '야채 청과 주문배달', LIME, DKGREEN, 'black', 'l', '채소'),
    ('N', -777.6, -783.2, 'craft', '공방 가게', '', 'mosaic', PAPER, 'brush', '', '공방'),
    ('N', -783.2, -789, 'chicken', '생닭 전문', '닭 오리 토종닭', 'tiles', PAPER, 'myeongjo', '', '닭집'),
    ('N', -789, -795, 'gimbap', '김밥 호떡', '모시잎 호떡', SKY, DKBLUE, 'black', '', '호떡'),
    ('N', -795, -800.6, 'banchan', '엄마손 반찬', '', ORANGE, DKRED, 'round', '', '반찬'),
    ('N', -804.4, -808.8, 'herb', '인삼 홍삼 수삼', '', YELLOW, DKRED, 'black', '', '인삼'),
    ('N', -808.8, -814.4, 'greens', '야채 과일', '', LIME, DKGREEN, 'gothic', 'lr', '야채'),
    ('N', -814.4, -820.6, 'dried', '건어물 상회', '멸치 오징어 황태', OCHRE, INK, 'myeongjo', 'l', '건어물'),

    ('S', -626.4, -631.4, 'dried', '건어물 잡곡', '', BLUE, PAPER, 'black', 'r', '건어물'),
    ('S', -631.4, -636.2, 'eggs', '달걀 두부 오뎅', '오뎅 계란', OCHRE, INK, 'brush', 'l', '두부'),
    ('S', -636.2, -640.8, 'greens', '채소 나물', '', OCHRE, INK, 'gothic', 'l', '채소'),
    ('S', -640.8, -645.8, 'butcher', '정육점', '한우 한돈', ORANGE, '#a31510', 'brushfat', '', '정육점'),
    ('S', -645.8, -650.4, 'bags', '우산 가방 수선', '', BLUE, INK, 'serif', 'l', '가방'),
    ('S', -650.4, -655.4, 'clothes', '숙녀복 멋내기', '', WHITE, DKBLUE, 'round', '', '숙녀복'),
    ('S', -655.4, -661, 'tteok', '떡집', '이바지떡 돌떡 잔치떡', '#c4bfb1', INK, 'myeongjo', '', '떡집'),
    ('S', -661, -665.2, 'gimbap', '꼬마 김밥', '', ORANGE, INK, 'round', '', '김밥'),
    ('S', -665.2, -674.4, 'herb', '전통 식품', '산삼 도라지 석청', WHITE, DKGREEN, 'myeongjo', '', '전통식품'),
    ('S', -674.4, -681, 'tteokbokki', '원조 기름떡볶이', '간장 떡볶이 고추 떡볶이', CREAM, DKBLUE, 'brush', '', '떡볶이'),
    ('S', -681, -684.6, 'jeon', '빈대떡 모둠전', '', WHITE, DKRED, 'brush', '', '빈대떡'),
    ('S', -684.6, -688.8, 'case', '반찬 하나', '밑반찬 주문', CREAM, DKRED, 'round', '', '반찬'),
    ('S', -688.8, -696, 'mill', '떡 방앗간', '맞춤떡 쌀 고춧가루', GREY, INK, 'myeongjo', 'l', '방앗간'),
    ('S', -696, -702.4, 'tteokbokki', '옛날 떡볶이', '빈대떡 모둠전 전문', OCHRE, DKBLUE, 'brush', 'l', '떡볶이'),
    ('S', -705.4, -713, 'case', '반찬 나라', '각종 반찬 주문 전문', ORANGE, INK, 'myeongjo', '', '반찬'),
    ('S', -713, -718, 'herb', '건강원', '즙 다림 전문', GREEN, PAPER, 'brush', 'l', '건강원'),
    ('S', -718, -723, 'dumpling', '손만두 돈가스', '수제 돈가스', RED, PAPER, 'brush', '', '손만두'),
    ('S', -723, -731, 'case', '중앙 반찬', '반찬 김밥 전문', ORANGE, INK, 'gothic', 'l', '반찬'),
    ('S', -731, -737, 'bedding', '이불집', '이불 베개 커튼', GREEN, PAPER, 'serif', 'l', '이불'),
    ('S', -737, -741.4, 'salt', '나물 소금 잡곡', '각종 나물류 소금', '#c2c64a', DKBLUE, 'black', '', '잡곡'),
    ('S', -741.4, -746.2, 'kimchi', '김치 젓갈', '김치 젓갈 반찬', OCHRE, INK, 'brush', 'l', '김치'),
    ('S', -746.2, -750.6, 'fruit', '과일 나라', '', LIME, PAPER, 'black', 'r', '과일'),
    ('S', -757.6, -764, 'plastics', '그릇 만물상', '', '#8d2030', PAPER, 'gothic', '', '만물상'),
    ('S', -764, -768, 'dried', '건어물 김 미역', '', WHITE, DKGREEN, 'round', '', '미역'),
    ('S', -768, -773, 'mill', '떡 방앗간', '각종 잔치 행사 떡', CREAM, INK, 'myeongjo', 'l', '떡'),
    ('S', -773, -777.8, 'jeon', '만두 족발', '탕수육 장육', '#6e1c22', PAPER, 'black', '', '족발'),
    ('S', -777.8, -789, 'temple', '사찰 음식', '사찰음식 전문점', WHITE, INK, 'brushfat', '', '사찰음식'),
    ('S', -791, -796.2, 'greens', '채소 가게', '', BLUE, PAPER, 'gothic', 'l', '채소'),
    ('S', -796.2, -802.4, 'wood', '즙 다림 건강', '각종 중탕', BLUE, INK, 'brush', 'l', '건강'),
    ('S', -802.4, -807, 'banchan', '손맛 반찬', '', WHITE, DKBLUE, 'brush', 'l', '반찬'),
    ('S', -807, -813, 'greens', '채소 나라', '', LIME, DKGREEN, 'gothic', 'r', '채소'),
    ('S', -813, -819.6, 'fruit', '백과 과일', '제철 과일', OCHRE, INK, 'gothic', 'l', '과일'),
]
# Side alleys that stay open: side, x0, x1, words over the way out
ALLEYS = [('S', -702.4, -705.4, '통인시장 남2문'), ('S', -750.6, -757.6, '통인시장 남1문'), ('N', -752.2, -758, '통인시장 북1문'), ('S', -789, -791, ''), ('N', -800.6, -804.4, '통인시장 북2문')]
# upright lit boxes in the street: side, x, words, ground, ink (they stand out from the post, read from both ways)
UPRIGHTS = [('N', -681.2, '손김밥', '#d8352a', '#fff6dc', 'boxes'), ('S', -674.6, '기름떡볶이', '#c8201c', '#fff4e4', 'panel'), ('S', -702.2, '옛날떡볶이', '#d9482a', '#fff6e0', 'panel'), ('S', -661.2, '김밥', '#f2cd3a', '#26221c', 'panel'), ('N', -718.8, '손맛김밥', '#f7f3e6', '#c03028', 'panel'),
            ('N', -795.2, '금김밥', '#e8662c', '#fff6dc', 'boxes'), ('S', -718.2, '손만두', '#b5222a', '#ffffff', 'panel'), ('N', -672.6, '백반', '#d8322c', '#ffffff', 'panel'), ('S', -741.6, '젓갈 콩국 식혜', '#f0c62e', '#b3262b', 'panel'), ('N', -636.4, '순두부', '#e8582a', '#fff2d8', 'panel')]
MENUS = ['김치찌개 된장찌개 순두부', '잔치국수 칼국수 수제비', '제육볶음 오징어볶음', '떡국 만둣국 비빔밥']
