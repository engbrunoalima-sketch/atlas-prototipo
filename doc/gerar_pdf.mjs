// gerar_pdf.mjs: gera prototipo_atlas.pdf (A4 deitado) com o desenho do Atlas, a montagem no estilo
// Tinkercad, as tabelas de ligação, uma captura do simulador e o código do ESP.
// Rode dentro de prototipo/doc:  node gerar_pdf.mjs   (precisa do Google Chrome instalado)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const D = require('../simulacao/desenhos.js');
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!CHROME) throw new Error('Chrome ou Edge não encontrado');
const chrome = (...args) => execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', ...args], { stdio: 'ignore' });

// 1) captura do simulador, com os braços já andando
const sim = readFileSync('../simulacao/simulacao.html', 'utf8').replace('</body>',
  '<script>setTimeout(()=>dispatchEvent(new KeyboardEvent("keydown",{key:"b"})),200);setTimeout(()=>dispatchEvent(new KeyboardEvent("keydown",{key:"t"})),400);</script></body>');
writeFileSync('_sim.html', sim);
chrome('--window-size=1280,1150', '--virtual-time-budget=3500', `--screenshot=${resolve('simulador.png')}`, pathToFileURL(resolve('_sim.html')).href);

// 2) estado dos desenhos para o papel
const estado = { a: 0.62, b: 0.55, t: 0.7, K1: true, K2: false, K3: true, K4: false, K5: false, K6: false,
  swuA: false, swdA: false, swuB: false, swdB: false, btnBraco: false, btnTela: false };

// 3) código com realce
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const KW = new Set('if else for while return const constexpr static struct enum namespace using void bool int uint8_t uint16_t uint32_t unsigned long true false break case switch default auto'.split(' '));
function realcar(src) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(^[ \t]*#\w+)|\b(\d+(?:\.\d+)?[uUlLfF]*)\b|\b([A-Za-z_]\w*)\b/gm;
  let out = '', i = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(i, m.index));
    const [t] = m;
    if (m[1]) out += `<span class="c">${esc(t)}</span>`;
    else if (m[2]) out += `<span class="s">${esc(t)}</span>`;
    else if (m[3] || KW.has(t)) out += `<span class="k">${esc(t)}</span>`;
    else if (m[4] || /^(HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|WIFI_OFF|A0)$/.test(t)) out += `<span class="n">${t}</span>`;
    else out += t;
    i = m.index + t.length;
  }
  return out + esc(src.slice(i));
}
const fonte = (f) => readFileSync(`../firmware/atlas_proto/${f}`, 'utf8').replace(/\r\n/g, '\n');
const numerar = (src) => realcar(src).split('\n').map((l, i) => `<span class="ln">${String(i + 1).padStart(3)}</span>${l}`).join('\n');

const tabela = (cab, linhas) => `<table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Protótipo Atlas</title>
<style>
@page{size:A4 landscape;margin:12mm}
*{box-sizing:border-box}
body{margin:0;font:10.5pt/1.45 "Segoe UI",Inter,Arial,sans-serif;color:#1f1a24}
.pg{page-break-after:always;break-after:page}
.pg:last-child{page-break-after:auto}
h1{font:300 30pt/1.05 "Segoe UI",Arial,sans-serif;margin:0 0 4mm}
h2{font:600 15pt/1.2 "Segoe UI",Arial,sans-serif;margin:0 0 3mm}
h3{font-size:11pt;margin:4mm 0 2mm}
p{margin:0 0 2mm;max-width:75ch}
.sub{color:#5d5466}
.cols{display:grid;grid-template-columns:1.2fr 1fr;gap:8mm;align-items:start}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:8mm;align-items:start}
svg{display:block;width:100%;height:auto}
.full svg{max-height:170mm}
table{width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:3mm}
th,td{text-align:left;padding:1.3mm 2mm;border-bottom:.3mm solid #ddd6e3;vertical-align:top}
th{color:#5d5466;font-weight:600}
ul{margin:0 0 2mm;padding-left:5mm}
li{margin-bottom:1mm}
.aviso{background:#fff4e5;border-left:1.2mm solid #fb8c00;padding:2.5mm 4mm;margin:2mm 0}
img{display:block;width:100%;border-radius:2mm}
pre{font:7.6pt/1.36 Consolas,"Cascadia Mono",monospace;margin:0;white-space:pre-wrap;word-break:break-word}
.ln{color:#b5adbd;user-select:none;margin-right:3mm}
.c{color:#7b6e8a;font-style:italic}.s{color:#2e7d32}.k{color:#c2185b;font-weight:600}.n{color:#e65100}
.code{column-count:2;column-gap:7mm;column-rule:.3mm solid #e6e0ea}
.rod{position:fixed;bottom:0;right:0;font-size:8pt;color:#8a8292}
</style></head><body>

<section class="pg">
  <h1>Protótipo Atlas</h1>
  <p class="sub">Controle dos braços e da tela do cockpit com ESP8266 LOLIN e módulo de 6 relés · ${new Date().toLocaleDateString('pt-BR')}</p>
  <div class="cols" style="margin-top:5mm">
    <div><div id="atlas">${D.atlas()}</div><p class="sub" style="font-size:9pt;margin-top:2mm">Arte do Atlas usada no simulador: o arco (braços A e B) gira no pivô do alto da torre traseira e o monitor dobra na articulação da cabeça.</p></div>
    <div>
      <h3>Peças</h3>
      <ul>
        <li>ESP8266 LOLIN (NodeMCU v3)</li>
        <li>Módulo de 6 relés, bobina 12 V (Songle SRD-12VDC-SL-C, 10 A), jumpers em H</li>
        <li>Fonte 12 V (≥ 1 A) para a lógica e as bobinas</li>
        <li>Buck LM2596 ajustado em 3,3 V para o ESP</li>
        <li>3 fontes, uma por motor, cada uma com fusível de 10 A: 24 V para os braços A e B, 12 V só para a tela</li>
        <li>Motores DC: braço A e braço B em 24 V, tela em 12 V</li>
        <li>Botões BRAÇO e TELA (NA), 4 fins de curso (NF), emergência (NF)</li>
        <li>Resistores: 2 × 10 kΩ (pull-up de D0 e A0), 1 × 1 kΩ (série no TX)</li>
      </ul>
      <h3>Como funciona</h3>
      <ul>
        <li>Cada aperto avança o ciclo SOBE → PARA → DESCE → PARA.</li>
        <li>Os dois braços andam juntos; cada um para no seu fim de curso.</li>
        <li>A tela não tem fim de curso: para pelo limite de 10 s.</li>
        <li>Antes de qualquer partida, os relés do motor ficam 400 ms desligados.</li>
        <li>Ponte H com 2 relés por motor: os dois desligados = motor freado, sem combinação que cause curto.</li>
      </ul>
      <p class="sub" style="font-size:9pt">No desenho: arco em 60 % do curso, subindo; tela em 70 %.</p>
    </div>
  </div>
</section>

<section class="pg full">
  <h2>Montagem (estilo Tinkercad)</h2>
  <div id="lig">${D.ligacoes()}</div>
</section>

<section class="pg">
  <h2>Tabela de ligações</h2>
  <div class="cols2">
    <div>
      <h3>ESP8266 → módulo de relés (nível ALTO liga)</h3>
      ${tabela(['Pino', 'GPIO', 'Relé', 'Função'], [['D1', '5', 'IN1 · K1', 'braço A, sobe'], ['D2', '4', 'IN2 · K2', 'braço A, desce'], ['D5', '14', 'IN3 · K3', 'braço B, sobe'], ['D6', '12', 'IN4 · K4', 'braço B, desce'], ['D7', '13', 'IN5 · K5', 'tela, sentido A'], ['D8', '15', 'IN6 · K6', 'tela, sentido B']])}
      <h3>Botões e fins de curso (para o GND)</h3>
      ${tabela(['Pino', 'GPIO', 'Liga em', 'Observação'], [['D3', '0', 'botão BRAÇO (NA)', 'não segure ao ligar'], ['D4', '2', 'botão TELA (NA)', 'não segure ao ligar'], ['D0', '16', 'SWU A (NF)', '10 kΩ do D0 para 3V3'], ['RX', '3', 'SWD A (NF)', ''], ['TX', '1', 'SWU B (NF)', '1 kΩ em série'], ['A0', '—', 'SWD B (NF)', '10 kΩ do A0 para 3V3']])}
    </div>
    <div>
      <h3>Contatos dos relés → motores</h3>
      ${tabela(['Motor (fonte)', 'Relé sobe', 'Relé desce'], [['Braço A (fonte 1)', 'K1 COM → fio A', 'K2 COM → fio B'], ['Braço B (fonte 2)', 'K3 COM → fio A', 'K4 COM → fio B'], ['Tela (fonte 3)', 'K5 COM → fio A', 'K6 COM → fio B']])}
      <p>Nos dois relés de cada motor: <b>NA → +</b> da fonte do motor (depois do fusível de 10 A) e <b>NF → −</b> da mesma fonte. Braços: 24 V; tela: 12 V, numa fonte separada da lógica.</p>
      <h3>Alimentação</h3>
      ${tabela(['De', 'Para'], [['Fonte 12 V V+', 'emergência (NF) → DC+ do módulo; buck IN+'], ['Fonte 12 V V−', 'DC− do módulo; buck IN−; GND do ESP'], ['Buck OUT+ (3,3 V)', 'pino 3V3 do ESP e os dois pull-ups'], ['Buck OUT−', 'GND do ESP']])}
      <div class="aviso"><b>Antes de ligar:</b> buck em 3,3 V medido no multímetro; jumpers do módulo em H e pino IN solto medindo cerca de 0 V (se medir 12 V, não ligue no ESP); as fontes dos motores não se ligam ao GND da lógica; para gravar pelo USB, solte o 3,3 V do buck e deixe RX/TX livres.</div>
    </div>
  </div>
</section>

<section class="pg">
  <h2>Simulador</h2>
  <p>simulacao/simulacao.html: abre em qualquer navegador, sem instalar nada. Captura com os dois braços subindo e a tela andando.</p>
  <img src="simulador.png" alt="Captura do simulador" style="max-height:160mm;object-fit:contain;object-position:left top">
</section>

<section class="pg">
  <h2>Código do ESP · atlas_proto.ino</h2>
  <div class="code"><pre>${numerar(fonte('atlas_proto.ino'))}</pre></div>
</section>

<section class="pg">
  <h2>Código do ESP · AtlasLogic.h</h2>
  <div class="code"><pre>${numerar(fonte('AtlasLogic.h'))}</pre></div>
</section>

<script>${readFileSync('../simulacao/desenhos.js', 'utf8')}</script>
<script>
  AtlasDesenhos.atualizarAtlas(document.querySelector('#atlas svg'), ${JSON.stringify(estado)});
  AtlasDesenhos.atualizarLigacoes(document.querySelector('#lig svg'), ${JSON.stringify(estado)});
</script>
</body></html>`;
writeFileSync('prototipo_atlas.html', html);
chrome('--virtual-time-budget=2000', '--no-pdf-header-footer', `--print-to-pdf=${resolve('prototipo_atlas.pdf')}`, pathToFileURL(resolve('prototipo_atlas.html')).href);
console.log('prototipo_atlas.pdf gerado');
