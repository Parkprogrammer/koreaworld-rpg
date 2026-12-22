"""Who can be built: the two reference bodies, how bodies and faces may differ, expressions, clothes and hair.

Every value is a design choice for an invented face or an estimate, never a measurement or a likeness of a real person.
"""
from figure import both, spec

FACE_F = {
    'eyebrows/eyebrows-angle|down|up': .38, 'forehead/forehead-scale-vert|decr|incr': -.35, 'forehead/forehead-trans|backward|forward': .1,
    'head/head-oval': .55, 'head/head-fat|decr|incr': -.25, 'head/head-scale-horiz|decr|incr': -.25, 'head/head-age|decr|incr': -.5,
    'chin/chin-width|decr|incr': -.55, 'chin/chin-height|decr|incr': -.25, 'chin/chin-prominent|decr|incr': .15, 'chin/chin-triangle': .35, 'chin/chin-bones|decr|incr': -.5,
    'cheek/*cheek-bones|decr|incr': -.35, 'cheek/*cheek-volume|decr|incr': .1,
    'eyes/*eye-scale|decr|incr': .16, 'eyes/*eye-height2|decr|incr': .1, 'eyes/*eye-height1|decr|incr': -.1, 'eyes/*eye-corner2|down|up': -.03, 'eyes/*eye-epicanthus|in|out': .25, 'eyes/*eye-eyefold|down|up': .3, 'eyes/*eye-bag|decr|incr': -.4,
    'nose/nose-width1|decr|incr': -.4, 'nose/nose-width2|decr|incr': -.35, 'nose/nose-width3|decr|incr': -.45, 'nose/nose-flaring|decr|incr': -.4, 'nose/nose-point-width|decr|incr': -.4, 'nose/nose-hump|decr|incr': .1, 'nose/nose-scale-vert|decr|incr': -.12, 'nose/nose-point|down|up': .25, 'nose/nose-volume|decr|incr': -.25, 'nose/nose-greek|decr|incr': .3,
    'mouth/mouth-scale-horiz|decr|incr': -.3, 'mouth/mouth-lowerlip-volume|decr|incr': -.35, 'mouth/mouth-scale-vert|decr|incr': -.25, 'mouth/mouth-upperlip-volume|decr|incr': -.1, 'mouth/mouth-cupidsbow|decr|incr': .3, 'mouth/mouth-angles|down|up': .18,
    'neck/neck-scale-horiz|decr|incr': -.25, 'torso/torso-scale-horiz|decr|incr': -.2}
FACE_M = {
    'eyebrows/eyebrows-angle|down|up': .2, 'forehead/forehead-scale-vert|decr|incr': -.3, 'mouth/mouth-scale-vert|decr|incr': -.3,
    'head/head-oval': .3, 'head/head-fat|decr|incr': -.4, 'head/head-scale-horiz|decr|incr': -.2, 'head/head-age|decr|incr': -.35,
    'chin/chin-width|decr|incr': .05, 'chin/chin-height|decr|incr': .2, 'chin/chin-prominent|decr|incr': .35, 'chin/chin-bones|decr|incr': .25, 'neck/neck-scale-horiz|decr|incr': .25,
    'cheek/*cheek-bones|decr|incr': -.2,
    'eyes/*eye-scale|decr|incr': .2, 'eyes/*eye-height1|decr|incr': -.1, 'eyes/*eye-height3|decr|incr': -.1, 'eyes/*eye-epicanthus|in|out': .2, 'eyes/*eye-eyefold|down|up': .2, 'eyes/*eye-bag|decr|incr': -.3,
    'nose/nose-width1|decr|incr': -.3, 'nose/nose-width2|decr|incr': -.3, 'nose/nose-width3|decr|incr': -.4, 'nose/nose-flaring|decr|incr': -.35, 'nose/nose-point-width|decr|incr': -.3, 'nose/nose-hump|decr|incr': .2, 'nose/nose-volume|decr|incr': -.15, 'nose/nose-greek|decr|incr': .35,
    'mouth/mouth-lowerlip-volume|decr|incr': .1, 'mouth/mouth-angles|down|up': .2, 'mouth/mouth-scale-horiz|decr|incr': -.05,
    'torso/torso-scale-horiz|decr|incr': -.3, 'torso/torso-vshape|decr|incr': -.2}
# about 1.62 m and 1.74 m tall (estimates close to the national averages of young adults)
REF = {'f': dict(sex='female', ages={'young': 1}, muscle=.42, weight=.36, height=.59, ideal=.6, detail=both(FACE_F)),
       'm': dict(sex='male', ages={'young': 1}, muscle=.5, weight=.42, height=.58, ideal=.5, detail=both(FACE_M))}
BROW = {'f': dict(up=.0065, inner=.003), 'm': dict(up=.004, inner=.001)}

# whole body, one full step each. The game adds a share of them.
SHAPES = {'heavy': lambda r: spec(r, weight=.86), 'light': lambda r: spec(r, weight=.12), 'tall': lambda r: spec(r, height=r['height'] + .2), 'short': lambda r: spec(r, height=r['height'] - .2),
          'strong': lambda r: spec(r, muscle=.85), 'old': lambda r: spec(r, ages={'old': 1}), 'mid': lambda r: spec(r, ages={'old': .45, 'young': .55}), 'child': lambda r: spec(r, ages={'child': 1}), 'teen': lambda r: spec(r, ages={'child': .4, 'young': .6})}

# face features, one full step to each side ('+' and '-'), shared by both sexes
FEATURES = {
    'eyeSize': {'eyes/*eye-scale|decr|incr': .45}, 'eyeOpen': {'eyes/*eye-height2|decr|incr': .55, 'eyes/*eye-height1|decr|incr': .3, 'eyes/*eye-height3|decr|incr': .3}, 'eyeTilt': {'eyes/*eye-corner2|down|up': .4, 'eyes/*eye-corner1|down|up': -.2},
    'eyeFold': {'eyes/*eye-eyefold|down|up': .7}, 'eyeApart': {'eyes/*eye-trans|in|out': .45}, 'eyeInner': {'eyes/*eye-epicanthus|in|out': .7}, 'eyeBag': {'eyes/*eye-bag|decr|incr': .8},
    'noseWidth': {'nose/nose-width1|decr|incr': .35, 'nose/nose-width2|decr|incr': .45, 'nose/nose-width3|decr|incr': .5, 'nose/nose-flaring|decr|incr': .3}, 'noseLength': {'nose/nose-scale-vert|decr|incr': .45}, 'noseBridge': {'nose/nose-greek|decr|incr': .5, 'nose/nose-hump|decr|incr': .35}, 'noseTip': {'nose/nose-point|down|up': .55}, 'noseVolume': {'nose/nose-volume|decr|incr': .5, 'nose/nose-point-width|decr|incr': .4},
    'mouthWidth': {'mouth/mouth-scale-horiz|decr|incr': .45}, 'lipUpper': {'mouth/mouth-upperlip-volume|decr|incr': .55, 'mouth/mouth-upperlip-height|decr|incr': .3}, 'lipLower': {'mouth/mouth-lowerlip-volume|decr|incr': .55, 'mouth/mouth-lowerlip-height|decr|incr': .3}, 'mouthTilt': {'mouth/mouth-angles|down|up': .45}, 'mouthHeight': {'mouth/mouth-trans|down|up': .4},
    'jawWidth': {'chin/chin-width|decr|incr': .5, 'chin/chin-bones|decr|incr': .5}, 'chinHeight': {'chin/chin-height|decr|incr': .45}, 'chinForward': {'chin/chin-prominent|decr|incr': .5}, 'cheekBone': {'cheek/*cheek-bones|decr|incr': .55}, 'cheekFull': {'cheek/*cheek-volume|decr|incr': .7, 'cheek/*cheek-inner|decr|incr': .3},
    'headWidth': {'head/head-scale-horiz|decr|incr': .45}, 'headLength': {'head/head-scale-vert|decr|incr': .4}, 'faceFull': {'head/head-fat|decr|incr': .55}, 'browHeight': {'eyebrows/eyebrows-trans|down|up': .15}, 'browTilt': {'eyebrows/eyebrows-angle|down|up': .5}, 'forehead': {'forehead/forehead-scale-vert|decr|incr': .5}, 'earSize': {'ears/*ear-scale|decr|incr': .5}}
FORMS = {'round': {'head/head-round': .8}, 'square': {'head/head-square': .7}, 'long': {'head/head-rectangular': .8}, 'heart': {'head/head-invertedtriangular': .7}, 'diamond': {'head/head-diamond': .7}}

U = 'expression/units/asian/'
EXPRESSIONS = {'blink': {U + 'eye-left-closure': 1, U + 'eye-right-closure': 1}, 'smile': {U + 'mouth-corner-puller': .8, U + 'eye-left-slit': .25, U + 'eye-right-slit': .25, U + 'mouth-retraction': .15}, 'open': {U + 'mouth-open': .7}, 'round': {U + 'mouth-pursing': .7, U + 'mouth-open': .2},
               'brows': {U + 'eyebrows-left-up': .8, U + 'eyebrows-right-up': .8, U + 'eye-left-opened-up': .4, U + 'eye-right-opened-up': .4}, 'frown': {U + 'eyebrows-left-down': .8, U + 'eyebrows-right-down': .8, U + 'mouth-compression': .3}, 'sad': {U + 'eyebrows-left-inner-up': .9, U + 'eyebrows-right-inner-up': .9, U + 'mouth-depression': .6}}

# clothes: how the piece is sewn, what it is worn over while it is draped, how it is painted, and the colours it comes in (tints of the painted cloth)
FIT = dict(chestEase=.16, hipsEase=.12, bicepsEase=.22, lengthBonus=.08)
WARDROBE = {
    'jeans': dict(kind='trousers', layer=1, paint='jeans', sew={'f': dict(lengthBonus=-.045, narrow=(.9, .86)), 'm': dict(lengthBonus=-.045)}, look=dict(wash=(.14, .21, .33), pale=(.36, .46, .6))),
    'jeans-dark': dict(like='jeans', paint='jeans', look=dict(wash=(.045, .047, .055), pale=(.10, .10, .11), thread=(.05, .05, .055), fade=.2)),
    'sweater': dict(kind='sweater', layer=2, over=['jeans'], paint='knit', sew={'f': {**FIT, 'sleeveLengthBonus': -.06}, 'm': {**FIT, 'sleeveLengthBonus': -.03}}, look=dict(colour=(.62, .60, .57))),
    'puffer': dict(kind='puffer', layer=4, over=['jeans', 'sweater'], paint='quilted', sew={}, look=dict(colour=(.62, .61, .59), zip_=(.5, .49, .47))),
    'coat': dict(kind='coat', layer=4, over=['jeans', 'sweater'], paint='woollen', sew={}, look=dict(colour=(.62, .60, .56))),
}
SHOES = {'sneakers': dict(paint='leather', look={})}
HAIR = {'f': ['bob', 'bangs', 'long', 'mid'], 'm': ['dandy', 'part']}
