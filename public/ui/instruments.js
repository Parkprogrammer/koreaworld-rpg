function meter(ic, key, title) {
  return `<div class="meter">${ic(key,17)}<span>${title}</span><i></i><strong></strong></div>`;
}
function updateMeter(row, percent, low) {
  if (row.hidden !== (percent == null)) row.hidden = percent == null;
  if (percent == null || row.dataset.value === String(percent)) return;
  row.dataset.value = percent;
  row.classList.toggle('low', low);
  row.style.setProperty('--amount', percent + '%');
  row.lastChild.textContent = percent + '%';
}

// Aircraft still use the original compact speed indicator.
export function instruments(game, ic) {
  const host = document.getElementById('speed');
  const unit = document.createElement('div');
  unit.className = 'instruments';
  unit.innerHTML = '<div class="steps">' + '<i></i>'.repeat(28) + '</div>' + meter(ic, 'fuel', '연료') + meter(ic, 'fix', '내구도');
  const [face, fuel, hp] = unit.children;
  host.append(unit);
  let level, driving = false;
  return () => {
    const active = game.st.mode === 'drive' && !game.fleet?.isAircraft;
    if (active !== driving) {
      document.body.classList.toggle('road-drive', active);
      driving = active;
    }
    if (!active) return;
    const car = game.st.car;
    const range = 20 * Math.ceil((game.fleet?.currentSpec?.boostSpeed || 50) * 3.6 / 20);
    const v = Math.abs(Math.round(car.speed * 3.6));
    const next = Math.min(28, Math.round(28 * v / range));
    if (next !== level) {
      level = next;
      for (let i = 0; i < 28; i++) face.children[i].classList.toggle('hit', i < level);
    }
    const fg = document.getElementById('spd-fuel');
    const value = fg && fg.style.display !== 'none' ? fg._p : null;
    updateMeter(fuel, value, value <= 10);
    updateMeter(hp, Math.round(car.hp ?? 100), car.hp < 35);
  };
}
