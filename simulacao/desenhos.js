// desenhos.js: desenhos do protótipo Atlas em SVG, usados pelo simulador e pelo PDF.
//   AtlasDesenhos.atlas()          -> SVG do cockpit, animado com a arte dourada (atlas_img.js)
//   AtlasDesenhos.ligacoes()       -> SVG da montagem, no estilo Tinkercad
//   AtlasDesenhos.atualizar(raiz, estado) -> anima os dois desenhos já inseridos na página
// estado = { a, b, t (posições 0..1), K1..K6 (relés), swuA, swdA, swuB, swdB, btnBraco, btnTela }
(function (raiz) {
  const r1 = (n) => Math.round(n * 10) / 10;

  // ---------------------------------------------------------------- ATLAS (cockpit)
  // Animação feita com a arte dourada do Atlas (atlas_dourado.webp: fundo transparente, coordenadas 1536×1024).
  // A arte é cortada em camadas: parte fixa (base, torre, banco), arco (os dois braços e a cabeça) e monitor.
  // Braço: pos 0 = arco baixado (como na arte), 1 = levantado. Tela: pos 0 = monitor aberto (como na arte), 1 = recolhido.
  const PIVO = [322, 437];      // eixo do arco, no alto da torre
  const DOBRA = [1265, 200];    // articulação do monitor, na cabeça
  const ANG_MAX = 10;           // graus de subida do arco
  const ANG_TELA = 75;          // graus que o monitor dobra para recolher
  const C = { laranja: '#ffb52e', texto: '#eadcb4', apagado: '#3b352b', fundo: '#2a2418' };
  // contorno do arco (inclui a área do monitor, que vira furo) e do monitor
  const ARCO = [[236, 415], [262, 345], [300, 300], [360, 282], [420, 240], [640, 88], [1180, 20], [1305, 22], [1365, 48],
    [1428, 125], [1408, 255], [1385, 462], [1066, 476], [1066, 268], [1000, 246], [830, 264], [760, 300], [725, 380],
    [700, 368], [640, 360], [585, 360], [555, 370], [530, 395], [512, 420], [455, 420], [420, 404], [380, 414], [340, 425]];
  const MONITOR = [[1074, 298], [1100, 274], [1150, 232], [1250, 222], [1260, 290], [1257, 425], [1242, 449], [1092, 466], [1073, 444]];
  const caminho = (l) => 'M' + l.map((p) => p.join(',')).join(' L') + ' Z';

  function imagemAtlas() {
    if (raiz.ATLAS_IMG) return raiz.ATLAS_IMG;
    if (typeof require === 'function') { try { return require('./atlas_img.js'); } catch (e) { /* sem a arte embutida */ } }
    return 'atlas_dourado.webp';
  }

  function atlas() {
    const [px, py] = PIVO, [dx, dy] = DOBRA;
    const IMG = imagemAtlas();
    const im = (clip) => `<image href="${IMG}" x="0" y="0" width="1536" height="1024" preserveAspectRatio="none" clip-path="url(#${clip})"/>`;
    const t = (x, y, s, txt, cor, peso, extra) => `<text x="${x}" y="${y}" font-size="${s}" font-family="Inter,Arial,sans-serif" font-weight="${peso || 400}" fill="${cor}" ${extra || ''}>${txt}</text>`;
    const chave = (id, x, y, nome) => `<rect id="${id}" x="${x}" y="${y}" width="46" height="24" rx="5" fill="${C.apagado}" stroke="#7a6a45" stroke-width="2.5"/>${t(x + 23, y + 52, 22, nome, C.texto, 600, 'text-anchor="middle"')}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -170 1536 1160" role="img" aria-label="Cockpit Atlas: o arco com os braços e o monitor, animados">
  <defs>
    <radialGradient id="aFundo" cx=".42" cy=".42" r=".8"><stop offset="0" stop-color="#4d3b12"/><stop offset=".5" stop-color="#1c170e"/><stop offset="1" stop-color="#070605"/></radialGradient>
    <filter id="aBrilho" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="aHalo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"/></filter>
    <clipPath id="aFixa"><path clip-rule="evenodd" d="M-10,-10 H1546 V1034 H-10 Z ${caminho(ARCO)}"/></clipPath>
    <clipPath id="aArco"><path clip-rule="evenodd" d="${caminho(ARCO)} ${caminho(MONITOR)}"/></clipPath>
    <clipPath id="aMon"><path d="${caminho(MONITOR)}"/></clipPath>
    <clipPath id="aCubo"><circle cx="${px}" cy="${py}" r="45"/></clipPath>
  </defs>
  <rect x="0" y="-170" width="1536" height="1160" rx="24" fill="url(#aFundo)"/>
  <ellipse cx="640" cy="470" rx="520" ry="330" fill="#d79a26" opacity=".16" filter="url(#aHalo)"/>
  <ellipse cx="760" cy="955" rx="680" ry="34" fill="${C.laranja}" opacity=".45" filter="url(#aHalo)"/>
  <!-- arco (braços A e B e a cabeça) com o monitor -->
  <g id="atlasA"><g data-gira transform="rotate(0 ${px} ${py})">
    ${im('aArco')}
    <g id="atlasTela" transform="rotate(0 ${dx} ${dy})">${im('aMon')}</g>
    <circle id="atlasTelaMotor" cx="${dx}" cy="${dy}" r="34" fill="none" stroke="${C.laranja}" stroke-width="7" opacity="0"/>
  </g>
  <!-- parte fixa por cima: torre, banco e base -->
  ${im('aFixa')}
  ${im('aCubo')}
  <circle data-motor cx="${px}" cy="${py}" r="50" fill="none" stroke="${C.laranja}" stroke-width="8" opacity="0"/></g>
  <!-- fins de curso do arco -->
  ${chave('atlasSwuA', 120, 250, 'SWU')}${chave('atlasSwdA', 120, 390, 'SWD')}
  ${t(36, -118, 30, 'Atlas: vista lateral · arco com os braços A e B · monitor na cabeça', C.texto)}
  <text id="atlasInfo" x="36" y="-72" font-size="30" font-family="Inter,Arial,sans-serif" fill="${C.laranja}" font-weight="700"></text>
</svg>`;
  }

  // O arco é um conjunto só: gira pela média dos braços A e B (a diferença entre eles aparece no aviso do simulador).
  function atualizarAtlas(svg, e) {
    const q = (s) => svg.querySelector(s);
    const [px, py] = PIVO, [dx, dy] = DOBRA;
    q('#atlasA [data-gira]').setAttribute('transform', `rotate(${r1(-((e.a + e.b) / 2) * ANG_MAX)} ${px} ${py})`);
    q('#atlasTela').setAttribute('transform', `rotate(${r1(e.t * ANG_TELA)} ${dx} ${dy})`);
    const bracoAnda = e.K1 || e.K2 || e.K3 || e.K4;
    q('#atlasA [data-motor]').setAttribute('opacity', bracoAnda ? '.9' : '0');
    q('#atlasA [data-motor]').setAttribute('filter', bracoAnda ? 'url(#aBrilho)' : '');
    q('#atlasTelaMotor').setAttribute('opacity', e.K5 || e.K6 ? '.9' : '0');
    q('#atlasTelaMotor').setAttribute('filter', e.K5 || e.K6 ? 'url(#aBrilho)' : '');
    q('#atlasSwuA').setAttribute('fill', e.swuA ? C.laranja : C.apagado);
    q('#atlasSwdA').setAttribute('fill', e.swdA ? C.laranja : C.apagado);
    const mov = [];
    if (e.K1 || e.K2) mov.push(`braço A ${e.K1 ? 'subindo' : 'descendo'}`);
    if (e.K3 || e.K4) mov.push(`braço B ${e.K3 ? 'subindo' : 'descendo'}`);
    if (e.K5 || e.K6) mov.push(`tela ${e.K5 ? 'recolhendo' : 'abrindo'}`);
    q('#atlasInfo').textContent = mov.join(' · ');
  }

  // ---------------------------------------------------------------- LIGAÇÕES (estilo Tinkercad)
  const COR = { verm: '#e53935', preto: '#263238', lar: '#fb8c00', amar: '#fdd835', verde: '#43a047', azul: '#1e88e5',
    roxo: '#8e24aa', branco: '#f5f5f5', marrom: '#795548', ciano: '#00acc1', rosa: '#ec407a', cinza: '#90a4ae', lima: '#9ccc65' };
  const escurecer = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * f));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  const T = (x, y, s, txt, cor, extra) => `<text x="${x}" y="${y}" font-size="${s}" fill="${cor || '#37474f'}" font-family="Inter,Arial,sans-serif" ${extra || ''}>${txt}</text>`;

  // fio com cantos arredondados, contorno escuro e pontas
  function fio(pts, cor, id) {
    const R = 9;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
      const r = Math.min(R, l1 / 2, l2 / 2);
      d += ` L ${r1(x1 - (x1 - x0) * r / l1)} ${r1(y1 - (y1 - y0) * r / l1)} Q ${x1} ${y1} ${r1(x1 + (x2 - x1) * r / l2)} ${r1(y1 + (y2 - y1) * r / l2)}`;
    }
    const f = pts[pts.length - 1];
    d += ` L ${f[0]} ${f[1]}`;
    const borda = escurecer(cor, 0.62);
    return `<g ${id ? `id="${id}"` : ''} fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${d}" stroke="${borda}" stroke-width="6.5"/><path d="${d}" stroke="${cor}" stroke-width="4" data-fio/>
      <circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="3.6" fill="${borda}" stroke="none"/><circle cx="${f[0]}" cy="${f[1]}" r="3.6" fill="${borda}" stroke="none"/></g>`;
  }
  const emenda = (x, y, cor) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${cor}" stroke="${escurecer(cor, 0.55)}" stroke-width="2"/>`;
  const parafuso = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#cfd8dc" stroke="#78909c" stroke-width="1.5"/><line x1="${x - 4}" y1="${y + 4}" x2="${x + 4}" y2="${y - 4}" stroke="#607d8b" stroke-width="1.8"/>`;

  function fonte(x, y, w, h, titulo, sub, bornes) {
    // bornes: [[rotulo, x relativo]] na borda de baixo
    let s = `<g transform="translate(${x},${y})">
      <rect width="${w}" height="${h}" rx="6" fill="url(#gMetal)" stroke="#78909c" stroke-width="1.5"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${12 + i * 10}" y="12" width="5" height="${h - 52}" rx="2" fill="#90a4ae"/>`;
    s += `<rect x="${w - 120}" y="12" width="108" height="46" rx="4" fill="#eceff1" stroke="#b0bec5"/>
      ${T(w - 112, 32, 13, titulo, '#263238', 'font-weight="700"')}${T(w - 112, 50, 11, sub, '#546e7a')}
      <rect x="0" y="${h - 32}" width="${w}" height="32" rx="4" fill="#37474f"/>`;
    for (const [rot, bx] of bornes) s += parafuso(bx, h - 20) + T(bx, h - 37, 10, rot, '#263238', 'text-anchor="middle" font-weight="700"');
    return s + '</g>';
  }

  function nodemcu(x, y) {
    const E = ['A0', 'RSV', 'RSV', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND', '3V3', 'EN', 'RST', 'GND', 'Vin'];
    const D = ['D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND', 'D5', 'D6', 'D7', 'D8', 'RX', 'TX', 'GND', '3V3'];
    let s = `<g transform="translate(${x},${y})">
      <rect width="160" height="500" rx="10" fill="#1f2326" stroke="#000" stroke-width="1.5"/>
      <rect x="34" y="8" width="92" height="40" rx="2" fill="#1d4f91"/>
      <path d="M 40 40 h 14 v -24 h 10 v 24 h 10 v -24 h 10 v 24 h 10 v -24 h 10 v 24 h 10" fill="none" stroke="#d4af37" stroke-width="2.5"/>
      <rect x="50" y="48" width="60" height="120" rx="3" fill="url(#gLata)" stroke="#90a4ae"/>
      ${T(80, 96, 8.5, 'ESP8266MOD', '#455a64', 'text-anchor="middle" font-weight="700"')}${T(80, 114, 8, 'AI-THINKER', '#607d8b', 'text-anchor="middle"')}
      ${T(80, 132, 8, 'ESP-12E', '#607d8b', 'text-anchor="middle"')}
      ${T(80, 222, 15, 'LoLin', '#fff', 'text-anchor="middle" font-weight="700"')}${T(80, 252, 8.5, 'NodeMCU V3', '#cfd8dc', 'text-anchor="middle"')}
      <rect x="58" y="300" width="44" height="44" rx="2" fill="#111"/>${T(80, 326, 9, 'CH340G', '#9e9e9e', 'text-anchor="middle"')}
      <rect x="38" y="428" width="22" height="14" rx="2" fill="#263238"/><rect x="100" y="428" width="22" height="14" rx="2" fill="#263238"/>
      <circle cx="49" cy="435" r="4" fill="#cfd8dc"/><circle cx="111" cy="435" r="4" fill="#cfd8dc"/>
      ${T(49, 456, 9, 'RST', '#cfd8dc', 'text-anchor="middle"')}${T(111, 456, 9, 'FLASH', '#cfd8dc', 'text-anchor="middle"')}
      <rect x="62" y="470" width="36" height="36" rx="3" fill="url(#gLata)" stroke="#78909c"/>`;
    E.forEach((n, i) => { const py = 60 + i * 25; s += `<rect x="7" y="${py - 7}" width="14" height="14" fill="#111"/><rect x="10" y="${py - 4}" width="8" height="8" fill="#d4af37"/>${T(26, py + 4, 10, n, '#fff')}`; });
    D.forEach((n, i) => { const py = 60 + i * 25; s += `<rect x="139" y="${py - 7}" width="14" height="14" fill="#111"/><rect x="142" y="${py - 4}" width="8" height="8" fill="#d4af37"/>${T(134, py + 4, 10, n, '#fff', 'text-anchor="end"')}`; });
    return s + '</g>';
  }

  // centros dos relés no módulo
  const RX = [975, 1093, 1211, 1329, 1447, 1565];
  const MOD = { x: 830, y: 380, w: 790, h: 260 };
  const HDR = { x: 850, DCp: 425, DCm: 450, IN: [475, 500, 525, 550, 575, 600] };
  const TB_Y = 397; // parafusos dos bornes dos relés

  function moduloReles() {
    let s = `<g>
      <rect x="${MOD.x}" y="${MOD.y}" width="${MOD.w}" height="${MOD.h}" rx="8" fill="#1d5fbf" stroke="#0d3c80" stroke-width="2"/>
      <circle cx="${MOD.x + 12}" cy="${MOD.y + 12}" r="6" fill="#0d3c80"/><circle cx="${MOD.x + MOD.w - 12}" cy="${MOD.y + 12}" r="6" fill="#0d3c80"/>
      <circle cx="${MOD.x + 12}" cy="${MOD.y + MOD.h - 12}" r="6" fill="#0d3c80"/><circle cx="${MOD.x + MOD.w - 12}" cy="${MOD.y + MOD.h - 12}" r="6" fill="#0d3c80"/>
      ${T(MOD.x + 60, MOD.y + MOD.h - 14, 13, 'MÓDULO 6 RELÉS · 12 V · jumpers em H (aciona com nível ALTO)', '#e3f2fd', 'font-weight="700"')}
      <rect x="${HDR.x - 12}" y="${HDR.DCp - 14}" width="24" height="${HDR.IN[5] - HDR.DCp + 28}" rx="3" fill="#111"/>`;
    const rot = [['DC+', HDR.DCp], ['DC−', HDR.DCm], ...HDR.IN.map((y, i) => [`IN${i + 1}`, y])];
    for (const [n, y] of rot) s += `<rect x="${HDR.x - 4}" y="${y - 4}" width="8" height="8" fill="#d4af37"/>${T(HDR.x + 18, y + 4, 11, n, '#fff', 'font-weight="700"')}`;
    RX.forEach((cx, i) => {
      s += `<rect x="${cx - 52}" y="${TB_Y - 15}" width="104" height="30" rx="3" fill="#2e7d32" stroke="#1b5e20"/>`;
      [['NA', -26], ['COM', 0], ['NF', 26]].forEach(([n, d]) => { s += parafuso(cx + d, TB_Y) + T(cx + d, TB_Y + 28, 9, n, '#e3f2fd', 'text-anchor="middle" font-weight="700"'); });
      s += `<rect x="${cx - 48}" y="${TB_Y + 36}" width="96" height="96" rx="4" fill="#1e88e5" stroke="#0d47a1" stroke-width="1.5"/>
        <rect x="${cx - 42}" y="${TB_Y + 42}" width="84" height="84" rx="3" fill="#2196f3"/>
        ${T(cx, TB_Y + 66, 11, 'SONGLE', '#e3f2fd', 'text-anchor="middle" font-weight="700"')}
        ${T(cx, TB_Y + 82, 8.5, 'SRD-12VDC-SL-C', '#e3f2fd', 'text-anchor="middle"')}
        ${T(cx, TB_Y + 96, 8.5, '10A 250VAC', '#e3f2fd', 'text-anchor="middle"')}
        ${T(cx, TB_Y + 118, 18, `K${i + 1}`, '#fff', 'text-anchor="middle" font-weight="700"')}
        <rect x="${cx - 30}" y="${TB_Y + 146}" width="22" height="14" rx="1" fill="#111"/>
        <circle id="led${i + 1}" cx="${cx + 22}" cy="${TB_Y + 153}" r="6" fill="#5d1a1a" stroke="#311"/>
        <rect x="${cx - 2}" y="${TB_Y + 168}" width="20" height="10" rx="2" fill="#fdd835"/>${T(cx + 24, TB_Y + 177, 9, 'H', '#fff', 'font-weight="700"')}`;
    });
    return s + '</g>';
  }

  function motor(cx, cy, nome, id, tensao) {
    return `<g id="${id}">
      <rect x="${cx - 50}" y="${cy - 28}" width="100" height="56" rx="10" fill="url(#gMotor)" stroke="#455a64" stroke-width="1.5"/>
      <rect x="${cx + 50}" y="${cy - 16}" width="12" height="32" rx="3" fill="#78909c" stroke="#455a64"/>
      <rect x="${cx + 62}" y="${cy - 4}" width="12" height="8" rx="2" fill="#b0bec5"/>
      ${T(cx - 4, cy + 4, 11, `M ${tensao}`, '#eceff1', 'text-anchor="middle" font-weight="700"')}
      <rect x="${cx - 21}" y="${cy + 26}" width="12" height="10" fill="#c62828"/><rect x="${cx + 9}" y="${cy + 26}" width="12" height="10" fill="#37474f"/>
      <text data-seta x="${cx - 4}" y="${cy - 54}" font-size="20" font-weight="700" fill="#e53935" text-anchor="middle" font-family="Inter,Arial,sans-serif"></text>
      ${T(cx - 4, cy - 36, 12, nome, '#263238', 'text-anchor="middle" font-weight="700"')}</g>`;
  }

  function fusivel(x, y1, y2) {
    const m = (y1 + y2) / 2;
    return `<rect x="${x - 9}" y="${y1}" width="18" height="${y2 - y1}" rx="7" fill="#212121"/>
      <rect x="${x - 6}" y="${m - 14}" width="12" height="28" rx="3" fill="#e0f2f1" stroke="#90a4ae"/>
      <line x1="${x}" y1="${m - 12}" x2="${x}" y2="${m + 12}" stroke="#78909c" stroke-width="1.2"/>
      ${T(x - 13, m + 4, 10, '10 A', '#263238', 'font-weight="700" text-anchor="end"')}`;
  }

  function botaoPainel(cx, cy, cor, nome, id) {
    return `<g id="${id}">
      <circle cx="${cx}" cy="${cy}" r="26" fill="#cfd8dc" stroke="#78909c" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="19" fill="${escurecer(cor, 0.7)}"/>
      <circle data-tampa cx="${cx}" cy="${cy}" r="16" fill="${cor}"/>
      <rect x="${cx - 18}" y="${cy + 28}" width="8" height="12" fill="#b0bec5"/><rect x="${cx + 10}" y="${cy + 28}" width="8" height="12" fill="#b0bec5"/>
      ${T(cx, cy - 34, 12, nome, '#263238', 'text-anchor="middle" font-weight="700"')}</g>`;
  }

  function fimDeCurso(cx, cy, nome, sub, id) {
    // terminais em cima: COM (esq), NA (meio), NF (dir); alavanca embaixo
    return `<g id="${id}">
      <rect x="${cx - 44}" y="${cy}" width="88" height="44" rx="4" fill="#212121"/>
      <circle cx="${cx - 30}" cy="${cy + 22}" r="4" fill="#424242"/><circle cx="${cx + 30}" cy="${cy + 22}" r="4" fill="#424242"/>
      <rect x="${cx - 34}" y="${cy - 12}" width="8" height="12" fill="#cfd8dc"/><rect x="${cx - 4}" y="${cy - 12}" width="8" height="12" fill="#cfd8dc"/><rect x="${cx + 26}" y="${cy - 12}" width="8" height="12" fill="#cfd8dc"/>
      ${T(cx - 30, cy + 40, 8, 'COM', '#bdbdbd', 'text-anchor="middle"')}${T(cx, cy + 40, 8, 'NA', '#bdbdbd', 'text-anchor="middle"')}${T(cx + 30, cy + 40, 8, 'NF', '#bdbdbd', 'text-anchor="middle"')}
      <g data-alav><line x1="${cx - 36}" y1="${cy + 46}" x2="${cx + 34}" y2="${cy + 58}" stroke="#b0bec5" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${cx + 38}" cy="${cy + 59}" r="6" fill="#eceff1" stroke="#90a4ae"/></g>
      <text data-est x="${cx}" y="${cy + 112}" font-size="10" fill="#e53935" text-anchor="middle" font-weight="700" font-family="Inter,Arial,sans-serif"></text>
      ${T(cx + 54, cy + 18, 12, nome, '#263238', 'font-weight="700"')}${T(cx + 54, cy + 34, 10, sub, '#546e7a')}</g>`;
  }

  function resistor(x1, y1, x2, y2, faixas, rot) {
    // resistor reto entre dois pontos, com pernas
    const L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const corpo = 34;
    let s = `<g transform="translate(${x1},${y1}) rotate(${r1(ang)})">
      <line x1="0" y1="0" x2="${r1(L)}" y2="0" stroke="#9e9e9e" stroke-width="2.5"/>
      <rect x="${r1(L / 2 - corpo / 2)}" y="-7" width="${corpo}" height="14" rx="6" fill="#e8d5a9" stroke="#b49a63"/>`;
    faixas.forEach((c, i) => { s += `<rect x="${r1(L / 2 - corpo / 2 + 6 + i * 6)}" y="-7" width="3.5" height="14" fill="${c}"/>`; });
    s += '</g>';
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return s + T(r1(mx + 14), r1(my + 4), 11, rot, '#263238', 'font-weight="700"');
  }
  const R10K = ['#795548', '#212121', '#fb8c00', '#c9a227'];
  const R1K = ['#795548', '#212121', '#e53935', '#c9a227'];

  function emergencia(cx, cy) {
    return `<g><rect x="${cx - 42}" y="${cy - 42}" width="84" height="84" rx="10" fill="#fdd835" stroke="#c49000" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="30" fill="#b71c1c"/><circle cx="${cx - 6}" cy="${cy - 6}" r="22" fill="#e53935"/>
      <rect x="${cx - 28}" y="${cy + 42}" width="8" height="12" fill="#b0bec5"/><rect x="${cx + 20}" y="${cy + 42}" width="8" height="12" fill="#b0bec5"/>
      ${T(cx, cy - 52, 12, 'EMERGÊNCIA (NF)', '#263238', 'text-anchor="middle" font-weight="700"')}</g>`;
  }

  function buck(x, y) {
    return `<g transform="translate(${x},${y})">
      <rect width="210" height="100" rx="5" fill="#1565c0" stroke="#0d47a1" stroke-width="1.5"/>
      <rect x="70" y="18" width="62" height="62" rx="6" fill="#37474f"/><circle cx="101" cy="49" r="22" fill="#263238" stroke="#b0bec5" stroke-width="3"/>
      ${T(101, 53, 11, '330', '#cfd8dc', 'text-anchor="middle" font-weight="700"')}
      <circle cx="40" cy="70" r="15" fill="#212121" stroke="#9e9e9e"/><circle cx="170" cy="70" r="15" fill="#212121" stroke="#9e9e9e"/>
      <rect x="142" y="14" width="26" height="26" rx="2" fill="#1e88e5" stroke="#0d47a1"/><circle cx="155" cy="27" r="7" fill="#d4af37"/>
      <rect x="28" y="26" width="30" height="20" rx="2" fill="#111"/>
      <rect x="2" y="8" width="26" height="20" fill="#cfd8dc"/><rect x="2" y="72" width="26" height="20" fill="#cfd8dc"/>
      <rect x="182" y="8" width="26" height="20" fill="#cfd8dc"/><rect x="182" y="72" width="26" height="20" fill="#cfd8dc"/>
      ${T(34, 16, 10, 'IN+', '#fff', 'font-weight="700"')}${T(34, 92, 10, 'IN−', '#fff', 'font-weight="700"')}
      ${T(150, 58, 10, 'OUT+', '#fff', 'font-weight="700"')}${T(140, 96, 10, 'OUT−', '#fff', 'font-weight="700"')}
      ${T(105, 120, 13, 'Buck LM2596: 12 V → 3,3 V', '#263238', 'text-anchor="middle" font-weight="700"')}
      ${T(105, 136, 11, 'ajuste 3,3 V ANTES de ligar no ESP', '#c62828', 'text-anchor="middle"')}</g>`;
  }

  function ligacoes() {
    const W = 1700, H = 1240;
    const fios = [], comps = [];
    // --- alimentação 12 V
    comps.push(fonte(40, 40, 250, 130, 'FONTE 12 V', '≥ 1 A · lógica', [['L', 30], ['N', 65], ['⏚', 100], ['V−', 170], ['V+', 210]]));
    comps.push(T(40, 30, 11, 'rede 127/220 V nos bornes L e N', '#546e7a'));
    const V12p = [250, 150], V12m = [210, 150];
    comps.push(emergencia(420, 100));
    const EST1 = [396, 150], EST2 = [444, 150];
    comps.push(buck(40, 300));
    const BKip = [55, 318], BKim = [55, 382], BKop = [235, 318], BKom = [235, 382];
    // barramento de GND da lógica (emenda)
    const GNDj = [560, 240], GNDj2 = [740, 240];
    fios.push(fio([V12p, [250, 195], [EST1[0], 195], EST1], COR.verm));
    fios.push(fio([EST2, [444, 205], [815, 205], [815, HDR.DCp], [HDR.x, HDR.DCp]], COR.verm));
    fios.push(fio([V12p, [250, 270], [20, 270], [20, BKip[1]], BKip], COR.verm));
    fios.push(fio([V12m, [210, 250], [8, 250], [8, BKim[1]], BKim], COR.preto));
    fios.push(fio([V12m, [210, 240], GNDj], COR.preto));
    fios.push(fio([GNDj, GNDj2], COR.preto));
    fios.push(fio([GNDj2, [800, 240], [800, HDR.DCm], [HDR.x, HDR.DCm]], COR.preto));
    // --- ESP
    const ESP = { x: 480, y: 390 };
    const pe = (i) => [ESP.x + 14, ESP.y + 60 + i * 25];   // coluna esquerda
    const pd = (i) => [ESP.x + 146, ESP.y + 60 + i * 25];  // coluna direita
    comps.push(nodemcu(ESP.x, ESP.y));
    comps.push(T(60, 560, 13, 'ESP8266 LOLIN (NodeMCU v3)', '#263238', 'font-weight="700"'));
    comps.push(T(60, 576, 11, 'alimentado pelo buck no pino 3V3;', '#546e7a'));
    comps.push(T(60, 590, 11, 'sem USB e buck ao mesmo tempo', '#c62828'));
    // buck -> 3V3 e GND da coluna esquerda
    const J3 = [380, pe(10)[1]];
    fios.push(fio([BKop, [380, BKop[1]], J3], COR.lar));
    fios.push(fio([J3, pe(10)], COR.lar));
    fios.push(fio([BKom, [400, BKom[1]], [400, pe(9)[1]], pe(9)], COR.preto));
    // --- relés
    comps.push(moduloReles());
    const corIN = [COR.amar, COR.verde, COR.azul, COR.roxo, COR.branco, COR.marrom];
    fios.push(fio([pd(1), [HDR.x, HDR.IN[0]]], corIN[0]));
    fios.push(fio([pd(2), [HDR.x, HDR.IN[1]]], corIN[1]));
    [[7, 2, 740], [8, 3, 760], [9, 4, 780], [10, 5, 800]].forEach(([pino, k, lane]) => {
      fios.push(fio([pd(pino), [lane, pd(pino)[1]], [lane, HDR.IN[k]], [HDR.x, HDR.IN[k]]], corIN[k]));
    });
    // --- motores: uma fonte por motor (braços 24 V, tela 12 V), fusível, ponte H com 2 relés
    const nomes = [['braço A', 'Motor braço A', 'motA'], ['braço B', 'Motor braço B', 'motB'], ['tela', 'Motor da tela', 'motT']];
    const tensoes = ['24 V', '24 V', '12 V'];
    for (let p = 0; p < 3; p++) {
      const a = RX[2 * p], b = RX[2 * p + 1], m = (a + b) / 2;
      comps.push(fonte(m - 100, 14, 200, 110, `FONTE ${tensoes[p]}`, p === 2 ? 'tela (só do motor)' : nomes[p][0], [['V+', 30], ['V−', 160]]));
      const Vp = [m - 70, 104], Vm = [m + 60, 104];
      comps.push(motor(m, 250, nomes[p][1], nomes[p][2], tensoes[p]));
      fios.push(fio([Vp, [m - 70, 150]], COR.verm));
      comps.push(fusivel(m - 70, 150, 205));
      fios.push(fio([[m - 70, 205], [m - 70, 330], [a - 29, 330], [a - 29, TB_Y]], COR.verm));
      fios.push(fio([[a - 23, TB_Y], [a - 23, 372], [b - 26, 372], [b - 26, TB_Y]], COR.verm));
      fios.push(fio([Vm, [m + 60, 150], [b + 29, 150], [b + 29, TB_Y]], COR.preto));
      fios.push(fio([[a + 26, TB_Y], [a + 26, 360], [b + 23, 360], [b + 23, TB_Y]], COR.preto));
      fios.push(fio([[a, TB_Y], [a, 300], [m - 15, 300], [m - 15, 286]], COR.azul, `fio${p}a`));
      fios.push(fio([[b, TB_Y], [b, 300], [m + 15, 300], [m + 15, 286]], COR.marrom, `fio${p}b`));
    }
    // --- botões (em cima, entre o ESP e os relés)
    comps.push(botaoPainel(600, 300, '#43a047', 'BRAÇO', 'btnBraco'));
    comps.push(botaoPainel(700, 300, '#1e88e5', 'TELA', 'btnTela'));
    // D3 -> botão BRAÇO; D4 -> botão TELA; outro terminal de cada botão -> GND
    fios.push(fio([pd(3), [652, pd(3)[1]], [652, 352], [614, 352], [614, 338]], COR.ciano));
    fios.push(fio([pd(4), [670, pd(4)[1]], [670, 352], [686, 352], [686, 338]], COR.rosa));
    fios.push(fio([[586, 338], [586, 352], [560, 352], GNDj], COR.preto));
    fios.push(fio([[714, 338], [714, 360], [740, 360], GNDj2], COR.preto));
    // --- fins de curso (embaixo)
    const Ysw = 1110, Ybus = 1040;
    const SW = [[250, 'SWU A', 'braço A, em cima', 'swuA'], [430, 'SWD B', 'braço B, embaixo', 'swdB'],
                [880, 'SWU B', 'braço B, em cima', 'swuB'], [1080, 'SWD A', 'braço A, embaixo', 'swdA']];
    SW.forEach(([cx, n, s, id]) => comps.push(fimDeCurso(cx, Ysw, n, s, id)));
    const NF = (cx) => [cx + 30, Ysw - 10], COMt = (cx) => [cx - 30, Ysw - 10];
    // D0 (sobe e dá a volta pela esquerda) -> SWU A NF, com 10 k para 3V3
    fios.push(fio([pd(0), [645, pd(0)[1]], [645, 372], [450, 372], [450, 900], [280, 900], NF(250)], COR.verde));
    // A0 -> SWD B NF, com 10 k para 3V3
    fios.push(fio([pe(0), [465, pe(0)[1]], [465, 920], [460, 920], NF(430)], COR.amar));
    // 3V3 (coluna esquerda) -> pull-ups
    fios.push(fio([J3, [380, 870], [350, 870], [350, 960]], COR.lar));
    comps.push(resistor(350, 960, 280, 960, R10K, ''));
    comps.push(T(296, 986, 11, '10 kΩ', '#263238', 'font-weight="700"'));
    comps.push(resistor(350, 960, 460, 960, R10K, ''));
    comps.push(T(386, 986, 11, '10 kΩ', '#263238', 'font-weight="700"'));
    // RX -> SWD A NF ; TX -> 1 k -> SWU B NF
    fios.push(fio([pd(11), [690, pd(11)[1]], [690, 980], [NF(1080)[0], 980], NF(1080)], COR.azul));
    fios.push(fio([pd(12), [672, pd(12)[1]], [672, 880]], COR.roxo));
    comps.push(resistor(672, 880, 672, 950, R1K, ''));
    comps.push(T(700, 920, 11, '1 kΩ', '#263238', 'font-weight="700"'));
    fios.push(fio([[672, 950], [672, 1000], [NF(880)[0], 1000], NF(880)], COR.roxo));
    // GND (coluna direita) -> barramento dos COM
    fios.push(fio([pd(13), [640, pd(13)[1]], [640, Ybus]], COR.preto));
    fios.push(fio([[COMt(250)[0], Ybus], [COMt(1080)[0], Ybus]], COR.preto));
    SW.forEach(([cx]) => fios.push(fio([[COMt(cx)[0], Ybus], COMt(cx)], COR.preto)));
    const emendas = [emenda(GNDj[0], GNDj[1], COR.preto), emenda(GNDj2[0], GNDj2[1], COR.preto), emenda(J3[0], J3[1], COR.lar), emenda(280, 960, COR.verde), emenda(460, 960, COR.amar),
      emenda(350, 960, COR.lar), emenda(640, Ybus, COR.preto), ...SW.map(([cx]) => emenda(COMt(cx)[0], Ybus, COR.preto))];
    // legenda
    const leg = [[COR.verm, '+12 V / +24 V'], [COR.preto, 'GND / − das fontes'], [COR.lar, '3,3 V'], [COR.azul, 'motor fio A'], [COR.marrom, 'motor fio B']];
    let legenda = `<g transform="translate(1180,700)"><rect width="440" height="${70 + leg.length * 0}" rx="8" fill="#ffffff" stroke="#cfd8dc"/>
      ${T(16, 24, 13, 'Legenda', '#263238', 'font-weight="700"')}`;
    leg.forEach(([c, n], i) => { const x = 16 + (i % 3) * 140, y = 42 + Math.floor(i / 3) * 20; legenda += `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>${T(x + 30, y + 4, 11, n, '#37474f')}`; });
    legenda += '</g>';
    const notas = `<g transform="translate(1180,790)"><rect width="440" height="200" rx="8" fill="#fff8e1" stroke="#ffe082"/>
      ${T(16, 24, 13, 'Antes de ligar', '#263238', 'font-weight="700"')}
      ${T(16, 48, 11.5, '1. Buck ajustado em 3,3 V com o multímetro.', '#37474f')}
      ${T(16, 70, 11.5, '2. Jumpers do módulo em H; pino IN solto deve medir ~0 V.', '#37474f')}
      ${T(16, 92, 11.5, '3. As fontes dos motores não ligam no GND da lógica.', '#37474f')}
      ${T(16, 114, 11.5, '4. Fins de curso pelo contato NF (COM + NF).', '#37474f')}
      ${T(16, 136, 11.5, '5. Não segure BRAÇO nem TELA ao ligar (pinos de boot).', '#37474f')}
      ${T(16, 158, 11.5, '6. Para gravar: solte o 3,3 V do buck; RX/TX livres.', '#37474f')}
      ${T(16, 180, 11.5, 'Os dois relés de um motor desligados = motor freado.', '#37474f')}</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Montagem do protótipo no estilo Tinkercad: fontes, buck, ESP8266, módulo de 6 relés, motores, botões e fins de curso">
  <defs>
    <pattern id="gGrade" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#d5dbe0"/></pattern>
    <linearGradient id="gMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eceff1"/><stop offset="1" stop-color="#b0bec5"/></linearGradient>
    <linearGradient id="gLata" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceff1"/><stop offset="1" stop-color="#a7b4bb"/></linearGradient>
    <linearGradient id="gMotor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#90a4ae"/><stop offset=".45" stop-color="#cfd8dc"/><stop offset="1" stop-color="#607d8b"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#f4f6f8"/><rect width="${W}" height="${H}" fill="url(#gGrade)"/>
  ${comps.join('\n')}
  ${fios.join('\n')}
  ${emendas.join('\n')}
  ${legenda}${notas}
</svg>`;
  }

  function atualizarLigacoes(svg, e) {
    const q = (s) => svg.querySelector(s);
    for (let i = 1; i <= 6; i++) { const l = q('#led' + i); if (l) l.setAttribute('fill', e['K' + i] ? '#ff1744' : '#5d1a1a'); }
    [['#motA', e.K1, e.K2], ['#motB', e.K3, e.K4], ['#motT', e.K5, e.K6]].forEach(([id, s, d]) => {
      q(id + ' [data-seta]').textContent = s ? '↻ sobe' : (d ? '↺ desce' : '');
    });
    [['#btnBraco', e.btnBraco, '#43a047'], ['#btnTela', e.btnTela, '#1e88e5']].forEach(([id, ap, c]) => {
      q(id + ' [data-tampa]').setAttribute('fill', ap ? escurecer(c, 0.55) : c);
    });
    [['#swuA', e.swuA], ['#swdA', e.swdA], ['#swuB', e.swuB], ['#swdB', e.swdB]].forEach(([id, ab]) => {
      q(id + ' [data-est]').textContent = ab ? 'ABERTO (fim ou fio rompido)' : '';
    });
  }

  function atualizar(raizEl, e) {
    const a = raizEl.querySelector('#atlasA') && raizEl.querySelector('#atlasA').ownerSVGElement;
    if (a) atualizarAtlas(a, e);
    const l = raizEl.querySelector('#led1') && raizEl.querySelector('#led1').ownerSVGElement;
    if (l) atualizarLigacoes(l, e);
  }

  const api = { atlas, ligacoes, atualizar, atualizarAtlas, atualizarLigacoes, _geo: { ARCO, MONITOR } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.AtlasDesenhos = api;
})(typeof window !== 'undefined' ? window : globalThis);
