// Celular: a barra do próximo jogo abre o simulador em tela cheia, um jogo por vez, com
// a posição dos dois clubes em cima.
(() => {
'use strict';
const sheet = $('sheet'), openButton = $('sheet-open');
const mobile = matchMedia('(max-width: 700px)');
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
let current = 0; // posição do jogo selecionado na ordem da rodada
let gameKey = '';
const arrowLeft = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M9 1 L2 8 L9 15"/></svg>';
const arrowRight = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M3 1 L10 8 L3 15"/></svg>';

const order = () => fixtureOrder[state.round];
const matchAt = position => order()[position];
const pairOf = match => roundValues()[match];
const shortDate = datetime => {
  const date = datetime.slice(0, 10);
  const weekday = weekdayNames[new Date(date).getUTCDay()];
  return weekday[0].toUpperCase() + weekday.slice(1) + ' ' + date.slice(8, 10) + '/' + date.slice(5, 7) +
    ' · ' + (datetime.length > 10 ? datetime.slice(11, 16) : 'horário a definir');
};

function setScore(match, pair) {
  const values = roundValues();
  values[match] = pair;
  state.results[state.round] = values;
  drawTable();
}

// ---------- Desenho ----------
function drawRound() {
  const round = state.round;
  $('sheet-round').innerHTML =
    '<button type="button" data-go="-1" aria-label="Rodada anterior"' + (round === 0 ? ' disabled' : '') + '>' + arrowLeft + '</button>' +
    '<span aria-current="true">' + (round + 1) + 'ª rodada</span><span class="sheet-game-count">&nbsp;· jogo ' + (current + 1) + ' de ' + order().length + '</span>' +
    '<button type="button" data-go="1" aria-label="Próxima rodada"' + (round === schedule.length - 1 ? ' disabled' : '') + '>' + arrowRight + '</button>';
}
let chipsRound = null;
function drawChips() {
  const values = roundValues();
  const turned = chipsRound !== null && chipsRound !== state.round ? Math.sign(state.round - chipsRound) : 0;
  chipsRound = state.round;
  $('sheet-chips').innerHTML = order().map((match, position) => {
    const [home, away] = schedule[state.round][match];
    const pair = values[match];
    const done = completeScore(pair);
    return '<button type="button" role="tab" class="sheet-dot' + (done ? ' is-done' : '') + '" data-pos="' + position + '" aria-selected="' +
      (position === current) + '" aria-label="' + clubs[home][0] + ' x ' + clubs[away][0] + (done ? ', ' + pair[0] + ' a ' + pair[1] : '') + '"></button>';
  }).join('');
  // Nova rodada: a faixa de jogos e o título entram deslizando.
  if (turned && motion()) {
    const slide = [{opacity: 0, transform: 'translateX(' + (turned * 40) + 'px)'}, {opacity: 1, transform: 'none'}];
    $('sheet-chips').animate(slide, {duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)'});
    $('sheet-round').querySelector('[aria-current]').animate(slide, {duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)'});
  }
}
function side(id, slot, match, value) {
  return '<div class="sheet-team">' +
    '<button type="button" class="sheet-step" data-side="' + slot + '" data-delta="1" aria-label="Mais um gol do ' + clubs[id][0] + '">+</button>' +
    '<input class="goal sheet-goal" type="text" inputmode="numeric" pattern="[0-9]+" autocomplete="off" data-match="' + match + '" data-side="' + slot +
    '" enterkeyhint="next" placeholder="–" value="' + value + '" aria-label="Gols do ' + clubs[id][0] + '">' +
    '<button type="button" class="sheet-step" data-side="' + slot + '" data-delta="-1" aria-label="Menos um gol do ' + clubs[id][0] + '">−</button></div>';
}
function drawGame() {
  const match = matchAt(current);
  const [home, away] = schedule[state.round][match];
  const pair = pairOf(match);
  const key = state.round + ':' + match;
  if (key !== gameKey) {
    gameKey = key;
    const club = id => '<div class="sheet-club"><img src="' + crests[id] + '" alt=""><span>' + (clubs[id][2] ?? clubs[id][0]) + '</span></div>';
    $('sheet-game').innerHTML =
      '<p class="sheet-date">' + shortDate(dates[state.round][match].datetime) + '</p>' +
      '<div class="sheet-clubs">' + club(home) + '<span class="sheet-x" aria-hidden="true">×</span>' + club(away) + '</div>' +
      '<div class="sheet-match">' + side(home, 0, match, pair[0]) + '<span class="sheet-x" aria-hidden="true">×</span>' + side(away, 1, match, pair[1]) + '</div>';
    if (motion() && enterFrom) $('sheet-game').animate(
      [{opacity: 0, transform: 'translateX(' + (enterFrom * 36) + 'px)'}, {opacity: 1, transform: 'none'}], {duration: 260, easing: 'ease-out'});
  } else {
    // Mesmo jogo: só atualiza os números, sem tirar o foco de quem está digitando.
    $('sheet-game').querySelectorAll('input.sheet-goal').forEach(field => {
      if (field !== document.activeElement) field.value = pair[field.dataset.side];
    });
  }
  const done = completeScore(pair);
  $('sheet-quick').innerHTML =
    '<button type="button" class="sheet-clear" data-quick="clear" aria-label="Limpar este jogo"' + (pair.some(v => v !== '') ? '' : ' disabled') + '>' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg></button>' +
    ['1-0', '0-0', '0-1'].map(score => '<button type="button" data-quick="' + score + '"' +
      (done && pair.join('-') === score ? ' aria-pressed="true"' : '') + '>' + score + '</button>').join('') + '<span></span>';
}
// Em cima do jogo: só as duas linhas da classificação dos clubes do jogo, na ordem em que
// estão. Quando a posição de um deles muda, o número pisca (verde se subiu, vermelho se caiu).
let lastPositions = new Map();
function miniTable() {
  if (sheet.hidden) { lastPositions = new Map(); return; }
  const rows = standings();
  const teams = schedule[state.round][matchAt(current)];
  const found = teams.map(id => rows.findIndex(row => row.id === id)).sort((a, b) => a - b);
  const line = index => {
    const row = rows[index];
    return '<tr data-id="' + row.id + '" style="--zone:var(--' + zone(index + 1)[1] + ')"><td class="mini-pos">' + (index + 1) + '</td>' +
      '<td class="mini-club"><span>' + clubCrest(row.id, 20, 20) + (clubs[row.id][2] ?? clubs[row.id][0]) + '</span></td>' +
      '<td class="mini-pts">' + row.p + '</td><td>' + row.j + '</td><td>' + row.v + '</td><td>' + (row.sg > 0n ? '+' : '') + row.sg + '</td></tr>';
  };
  const key = teams.join('-');
  const before = lastPositions.get(key);
  $('sheet-mini').innerHTML = '<thead><tr><th></th><th>Classificação</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr></thead><tbody>' +
    line(found[0]) + (found[1] - found[0] > 1 ? '<tr class="mini-gap" aria-hidden="true"><td colspan="6">· · ·</td></tr>' : '') + line(found[1]) + '</tbody>';
  const now = new Map(teams.map(id => [id, rows.findIndex(row => row.id === id) + 1]));
  if (before && motion()) {
    $('sheet-mini').querySelectorAll('tbody tr[data-id]').forEach(tr => {
      const id = Number(tr.dataset.id), was = before.get(id), is = now.get(id);
      if (!was || was === is) return;
      tr.querySelector('.mini-pos').animate([{color: is < was ? 'var(--accent)' : 'var(--drop)', transform: 'scale(1.4)'}, {transform: 'none'}], {duration: 650, easing: 'ease-out'});
      tr.animate([{transform: 'translateY(' + (is < was ? 14 : -14) + 'px)', opacity: .4}, {transform: 'none', opacity: 1}], {duration: 320, easing: 'ease-out'});
    });
  }
  lastPositions = new Map([[key, now]]);
}
let enterFrom = 0;
function draw() {
  if (sheet.hidden) return;
  drawRound();
  drawChips();
  drawGame();
  miniTable();
}
// Destaca os clubes do jogo na classificação, sem mexer na rolagem da página.
function markTable() {
  const [home, away] = schedule[state.round][matchAt(current)];
  highlighted = [String(home), String(away)];
  applyHighlight();
}
function select(position, direction = 0) {
  const total = order().length;
  current = Math.max(0, Math.min(total - 1, position));
  enterFrom = direction;
  draw();
  markTable();
}

// ---------- Abrir e fechar ----------
function open() {
  if (!sheet.hidden) return;
  sheet.hidden = false;
  openButton.setAttribute('aria-expanded', 'true');
  document.body.classList.add('sheet-is-open');
  gameKey = '';
  enterFrom = 0;
  // Abre no jogo que a barra mostra: o próximo sem placar (indo à rodada dele, se preciso).
  const next = nextGame();
  if (next) {
    if (next.round !== state.round) navigate(next.round);
    current = next.position;
  } else if (!opened || openedRound !== state.round) current = 0;
  opened = true;
  document.documentElement.classList.add('sheet-lock');
  draw();
  if (motion()) sheet.animate([{transform: 'translateY(100%)'}, {transform: 'none'}], {duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)'});
  requestAnimationFrame(() => {
    markTable();
  });
  $('sheet-close').focus();
}
let closing = false;
let opened = false, openedRound = 0;
function close() {
  if (sheet.hidden || closing) return;
  closing = true;
  const finish = () => {
    closing = false;
    sheet.hidden = true;
    openedRound = state.round;
    sheet.style.transform = '';
    openButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sheet-is-open');
    highlighted = [];
    applyHighlight();
    miniTable();
    document.documentElement.classList.remove('sheet-lock');
    openButton.focus();
  };
  if (!motion()) { finish(); return; }
  const from = sheet.style.transform || 'none';
  sheet.animate([{transform: from}, {transform: 'translateY(100%)'}], {duration: 240, easing: 'ease-in'}).onfinish = finish;
}
openButton.onclick = open;
$('sheet-close').onclick = close;
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !sheet.hidden) close(); });
mobile.addEventListener('change', () => { if (!mobile.matches) close(); });


// ---------- Ações ----------
// Vibração curtinha ao tocar nos botões de placar (só nos celulares que suportam, como Android).
const buzz = () => { try { navigator.vibrate?.(8); } catch {} };
// Passa ao jogo vizinho; nas pontas da rodada, vai para a rodada ao lado.
function moveGame(step) {
  if (current + step >= 0 && current + step < order().length) { select(current + step, step); return; }
  if (step > 0 ? state.round === schedule.length - 1 : state.round === 0) return;
  navigate(state.round + step);
  gameKey = '';
  select(step > 0 ? 0 : order().length - 1, step);
}
// Arrastar o jogo para o lado troca de jogo, como passar páginas.
let swipe = null;
$('sheet-game').addEventListener('touchstart', event => {
  const touch = event.touches[0];
  swipe = event.touches.length === 1 ? {x: touch.clientX, y: touch.clientY} : null;
}, {passive: true});
$('sheet-game').addEventListener('touchend', event => {
  if (!swipe) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - swipe.x, dy = touch.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) moveGame(dx < 0 ? 1 : -1);
}, {passive: true});
sheet.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.go) {
    navigate(state.round + Number(button.dataset.go));
    gameKey = '';
    select(0, Number(button.dataset.go));
  } else if (button.dataset.pos) {
    const position = Number(button.dataset.pos);
    select(position, Math.sign(position - current));
  } else if (button.dataset.move) {
    select(current + Number(button.dataset.move), Number(button.dataset.move));
  } else if (button.dataset.delta) {
    buzz();
    const match = matchAt(current);
    const pair = pairOf(match).map(value => value === '' ? 0 : Number(value));
    pair[button.dataset.side] = Math.max(0, pair[button.dataset.side] + Number(button.dataset.delta));
    setScore(match, pair.map(String));
    const field = sheet.querySelector('input.sheet-goal[data-side="' + button.dataset.side + '"]');
    if (field && motion()) field.animate(Number(button.dataset.delta) > 0 ?
      [{transform: 'none'}, {transform: 'translateY(-5px) scale(1.22)'}, {transform: 'none'}] :
      [{transform: 'none'}, {transform: 'translateY(4px) scale(.88)'}, {transform: 'none'}], {duration: 260, easing: 'ease-out'});
    if (motion()) button.animate([{transform: 'scale(.82)'}, {transform: 'none'}], {duration: 200, easing: 'ease-out'});
  } else if (button.dataset.quick) {
    buzz();
    const match = matchAt(current);
    if (button.dataset.quick === 'clear') { setScore(match, ['', '']); return; }
    setScore(match, button.dataset.quick.split('-'));
  }
});
// Enter (teclado do celular) ou setas: do mandante vai ao visitante; do visitante, ao
// próximo jogo, já com o campo do mandante pronto. No último jogo, vai para a próxima rodada.
sheet.addEventListener('keydown', event => {
  const field = event.target;
  if (event.isComposing || !field.matches('input.sheet-goal')) return;
  const forward = event.key === 'ArrowRight' || event.key === 'Enter';
  const back = event.key === 'ArrowLeft';
  if (!forward && !back) return;
  event.preventDefault();
  if (event.repeat && event.key === 'Enter') return;
  const sideNow = Number(field.dataset.side);
  const focusSide = slot => {
    const next = sheet.querySelector('input.sheet-goal[data-side="' + slot + '"]');
    next.focus();
    next.select();
  };
  if (forward && sideNow === 0) { focusSide(1); return; }
  if (back && sideNow === 1) { focusSide(0); return; }
  const step = forward ? 1 : -1;
  if (current + step >= 0 && current + step < order().length) {
    select(current + step, step);
  } else {
    if (forward ? state.round === schedule.length - 1 : state.round === 0) return;
    navigate(state.round + step);
    gameKey = '';
    select(forward ? 0 : order().length - 1, step);
  }
  focusSide(forward ? 0 : 1);
});
sheet.addEventListener('input', event => {
  const field = event.target;
  if (!field.matches('input.sheet-goal')) return;
  const pair = [...pairOf(Number(field.dataset.match))];
  if (field.value !== '' && !isGoal(field.value)) { field.value = pair[field.dataset.side]; return; }
  pair[field.dataset.side] = field.value;
  setScore(Number(field.dataset.match), pair);
});
// Barra do próximo jogo (no lugar do antigo botão "Simular"): mostra o primeiro jogo sem
// placar a partir da rodada atual; tocar nela abre a aba direto nele.
function nextGame() {
  for (let r = state.round; r < schedule.length; r++) {
    const values = roundValues(r);
    const position = fixtureOrder[r].findIndex(match => !completeScore(values[match]));
    if (position !== -1) return {round: r, position, match: fixtureOrder[r][position]};
  }
  return null;
}
function drawNextBar() {
  const next = nextGame();
  const values = roundValues();
  const done = order().filter(match => completeScore(values[match])).length;
  if (!next) {
    $('next-label').textContent = 'Campeonato completo';
    $('next-teams').textContent = 'Rever os jogos da ' + (state.round + 1) + 'ª rodada';
  } else {
    const [home, away] = schedule[next.round][next.match];
    const name = id => clubs[id][2] ?? clubs[id][0];
    $('next-label').textContent = (next.round + 1) + 'ª rodada · próximo jogo' +
      (next.round === state.round ? ' · ' + done + ' de ' + order().length + ' feitos' : '');
    $('next-teams').innerHTML = clubCrest(home, 22, 22) + '<b>' + name(home) + '</b><i>×</i><b>' + name(away) + '</b>' + clubCrest(away, 22, 22);
  }
  openButton.setAttribute('aria-label', next ? 'Simular o próximo jogo: ' + $('next-teams').textContent.replace('×', ' contra ') : 'Rever os jogos da rodada');
}
afterDraw.push(drawNextBar);
// Mantém a aba em dia quando a tabela é redesenhada (placar, rodada, limpar tudo).
afterDraw.push(() => {
  if (sheet.hidden) return;
  if (current >= order().length) current = 0;
  draw();
  applyHighlight();
});
drawNextBar();
})();
