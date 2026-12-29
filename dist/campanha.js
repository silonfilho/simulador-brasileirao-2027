// Etiquetas "Campeão" e "Rebaixado" quando o resultado já é matemático.
(() => {
'use strict';
const relegationLine = zones.find(([, color]) => color === 'drop')[0] - 4; // 16

// Ícones usados no lugar do texto das etiquetas em telas estreitas.
const trophy = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.5h6v3.2a3 3 0 0 1-6 0zM5 3.5H3a2 2 0 0 0 2 2.6M11 3.5h2a2 2 0 0 1-2 2.6M8 8.7v2.3M5.5 13.5h5M6.5 11h3"/></svg>';
const down = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M4.5 9 8 12.5 11.5 9"/></svg>';

// Jogos que faltam para cada clube.
function remainingGames() {
  const left = clubs.map(() => 0);
  schedule.forEach((round, r) => round.forEach(([home, away], m) => {
    if (completeScore(state.results[r]?.[m])) return;
    left[home]++;
    left[away]++;
  }));
  return left;
}

// Campeão: ninguém mais alcança o líder. Rebaixado: pelo menos 16 clubes já estão fora
// do alcance dele. Com o campeonato todo preenchido, vale a classificação final.
function clinched(rows) {
  const left = remainingGames();
  const done = left.every(n => n === 0);
  const tags = new Map();
  if (!rows[0].j) return tags;
  const leader = rows[0];
  if (done || rows.slice(1).every(row => row.p + 3 * left[row.id] < leader.p)) tags.set(leader.id, 'champion');
  rows.forEach((row, index) => {
    const best = row.p + 3 * left[row.id];
    const ahead = done ? index : rows.filter(other => other !== row && other.p > best).length;
    if (ahead >= relegationLine) tags.set(row.id, 'relegated');
  });
  return tags;
}

afterDraw.push(rows => {
  const tags = clinched(rows);
  $('table').querySelectorAll('tr[data-id]').forEach(tr => {
    const tag = tags.get(Number(tr.dataset.id));
    tr.querySelector('.team-name').insertAdjacentHTML('beforeend', tag === 'champion' ?
      '<span class="clinch is-champion" title="Campeão matemático">' + trophy + '<b>Campeão</b></span>' : tag === 'relegated' ?
      '<span class="clinch is-relegated" title="Rebaixado matematicamente">' + down + '<b>Rebaixado</b></span>' : '');
  });
});

drawTable();
})();
