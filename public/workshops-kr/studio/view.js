import { collect, fit, hallFor, halls, initial, limits, patterns, pieceAt, schedule, tools, turn } from './lesson.js';
import { paint } from './paint.js';

export function startStudio(K, place, valid, words) {
  const hall = hallFor(place);
  if (!hall || !valid()) return;
  const { L, kept } = K;
  const d = document.createElement('dialog');
  d.style.cssText = 'box-sizing:border-box;width:min(94vw,440px);max-height:90dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#faf4e7;color:#202f32;border:0;border-radius:16px;padding:16px;font:15px/1.45 system-ui;pointer-events:auto;overflow-wrap:anywhere';
  const el = (parent, tag, text, css = '') => {
    const n = document.createElement(tag);
    n.textContent = text;
    n.style.cssText = css;
    parent.append(n);
    return n;
  };
  const row = parent => el(parent, 'div', '', 'display:flex;gap:6px;align-items:center;justify-content:space-between');
  const header = row(d);
  const body = el(d, 'section', '');
  const active = () => d.open && valid() && K.kept === kept;
  const button = (parent, text, fn, main = false) => {
    const b = el(parent, 'button', text, 'font:inherit;cursor:pointer;min-height:44px;border:0;padding:7px 10px;border-radius:9px;white-space:normal;overflow-wrap:anywhere;' +
      (main ? 'background:#17554d;color:white;width:100%;margin-top:8px' : 'background:#e8dfcc;color:#253337'));
    b.type = 'button';
    b.onclick = () => active() ? fn() : d.close();
    return b;
  };
  const note = text => el(body, 'p', text, 'margin:8px 0;word-break:keep-all');
  const preview = (parent, h, piece, small = false) => {
    const canvas = el(parent, 'canvas', '', 'display:block;margin:auto;width:' + (small ? '76px' : 'min(100%,224px)'));
    canvas.setAttribute('aria-label', L(h.title));
    paint(canvas, h, piece.shape, piece.pattern);
    return canvas;
  };
  const reset = title => {
    body.replaceChildren();
    el(body, 'h2', title, 'font:600 19px/1.3 system-ui;margin:10px 0');
    d.scrollTop = 0;
    body.focus({ preventScroll: true });
  };
  body.tabIndex = -1;
  body.style.outline = 'none';
  el(header, 'strong', L(hall.name));
  button(header, L('닫기'), () => d.close());
  d.setAttribute('aria-label', L('도자기 공방'));
  const home = () => {
    reset(L(hall.title));
    preview(body, hall, pieceAt(kept, hall) || { shape: hall.shape, pattern: 0 });
    note(L(words));
    note(L('연습 가마에서는 시간을 줄여 그릇 빚기와 불 조절을 체험해요.'));
    button(body, L('그릇 빚기'), shapePot, true);
    button(body, L('다섯 고장 작품장'), gallery, true);
  };
  const gallery = () => {
    const count = halls.filter(h => pieceAt(kept, h)).length;
    reset(L('다섯 고장 작품장') + '  ' + count + '/5');
    if (count === halls.length) note(L('다섯 고장의 그릇이 한 상에 모였어요.'));
    for (const h of halls) {
      const piece = pieceAt(kept, h);
      const line = row(body);
      line.style.cssText += ';min-height:61px;border-top:1px solid #d7cbb6';
      const details = el(line, 'div', '', 'flex:1');
      el(details, 'strong', L(h.title));
      el(details, 'div', L(h.name), 'font-size:13px');
      if (piece) {
        el(details, 'small', L(patterns[piece.pattern]) + (piece.clean === true ? ' / ' + L('한 번에 성공') : ''));
        preview(line, h, piece, true);
      } else el(line, 'small', L('미완성'));
    }
    button(body, L('공방으로'), home, true);
  };

  let shape, pattern, clean;
  function shapePot() {
    shape = initial();
    pattern = 0;
    clean = true;
    reset(L('점선에 맞춰 그릇을 빚으세요.'));
    const canvas = preview(body, hall, { shape, pattern });
    const hint = note('');
    hint.setAttribute('aria-live', 'polite');
    const sliders = tools.map((name, i) => {
      const label = el(body, 'label', L(name), 'display:grid;grid-template-columns:32% 1fr 28px;align-items:center;gap:6px;min-height:42px');
      const input = el(label, 'input', '', 'accent-color:#17554d;min-width:0;width:100%;height:32px;touch-action:pan-y');
      input.type = 'range';
      [input.min, input.max] = limits[i];
      input.value = shape[i];
      const value = el(label, 'span', shape[i]);
      input.oninput = () => {
        shape[i] = input.valueAsNumber;
        value.textContent = shape[i];
        update();
      };
      return input;
    });
    const next = button(body, L('무늬 고르기'), decorate, true);
    function update() {
      paint(canvas, hall, shape, pattern, true);
      const { ready, high, worst } = fit(hall, shape);
      hint.textContent = ready ? L('모양이 잘 맞아요.') : L(tools[worst]) + ' / ' + L(high ? '조금 줄이세요.' : '조금 늘리세요.');
      next.disabled = !ready;
      next.style.opacity = ready ? 1 : .48;
      sliders.forEach((s, i) => s.style.accentColor = !ready && worst === i ? '#a33e1c' : '#17554d');
    }
    update();
  }
  function decorate() {
    reset(L('무늬 고르기'));
    const canvas = preview(body, hall, { shape, pattern });
    const grid = el(body, 'div', '', 'display:grid;grid-template-columns:1fr 1fr;gap:6px');
    const choices = patterns.map((name, i) => button(grid, L(name), () => choose(i)));
    function choose(i) {
      pattern = i;
      paint(canvas, hall, shape, pattern);
      choices.forEach((b, j) => {
        b.setAttribute('aria-pressed', String(i === j));
        b.style.boxShadow = i === j ? 'inset 0 0 0 2px #17554d' : '';
      });
    }
    choose(pattern);
    note(L('그늘에서 말린 그릇을 연습 가마에 넣어요.'));
    button(body, L('불 때기'), () => fire(0), true);
  }
  function fire(step) {
    const { hour, end, start, goal, options } = turn(hall, step);
    reset(L('불 때기') + '  ' + (step + 1) + '/' + (schedule(hall).length - 1));
    preview(body, hall, { shape, pattern });
    note(L('{h}시간째 {t}°C', { h: hour, t: start }) + ' → ' + L('{h}시간째 {t}°C', { h: end, t: goal }));
    const hint = note(L('목표 온도까지 몇 도 올릴까요?'));
    hint.setAttribute('aria-live', 'polite');
    const choices = row(body);
    for (const delta of options) {
      const b = button(choices, '+' + delta + '°C', () => {
        if (start + delta !== goal) {
          clean = false;
          hint.textContent = (start + delta) + '°C / ' + L(start + delta > goal ? '불이 너무 세요. 다시 골라 보세요.' : '화력이 부족해요. 다시 골라 보세요.');
          b.disabled = true;
          b.style.opacity = .5;
        } else if (step + 2 === schedule(hall).length) finish();
        else fire(step + 1);
      });
      b.style.flex = '1';
    }
  }
  function finish() {
    reset(L('가마를 식히고 그릇을 꺼냈어요.'));
    preview(body, hall, { shape, pattern });
    note(L(hall.title) + ' / ' + L(patterns[pattern]));
    if (clean) note(L('한 번에 성공'));
    const replace = pieceAt(kept, hall);
    if (replace) note(L('이 공방에 보관한 이전 작품을 바꿀 수 있어요.'));
    button(body, L(replace ? '이전 작품 교체' : '작품장에 보관'), () => {
      if (collect(kept, hall, shape, pattern, clean)) {
        K.save();
        gallery();
      }
    }, true);
    button(body, L('저장하지 않고 돌아가기'), home, true);
  }
  for (const event of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) d.addEventListener(event, e => e.stopPropagation());
  d.onclose = () => d.remove();
  document.exitPointerLock?.();
  document.body.append(d);
  d.showModal();
  home();
  return { active, close: () => d.close() };
}
