// montar.mjs: gera simulacao.html (arquivo único) a partir de simulacao_fonte.html,
// dos scripts logica.js, planta.js, atlas_img.js (a arte do Atlas) e desenhos.js e do código do firmware.
// Rode: node montar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
let html = readFileSync('simulacao_fonte.html', 'utf8');
for (const f of ['logica.js', 'planta.js', 'atlas_img.js', 'desenhos.js']) {
  const tag = `<script src="${f}"></script>`;
  if (!html.includes(tag)) throw new Error(`falta ${tag}`);
  html = html.replace(tag, () => `<script>\n${readFileSync(f, 'utf8')}</script>`);
}
const fontes = {};
for (const f of ['atlas_proto.ino', 'AtlasLogic.h']) fontes[f] = readFileSync(`../firmware/atlas_proto/${f}`, 'utf8').replace(/\r\n/g, '\n');
const json = JSON.stringify(fontes).replace(/</g, '\\u003c');
const vazio = '<script type="application/json" id="fontes">{}</script>';
if (!html.includes(vazio)) throw new Error('falta o bloco de fontes');
html = html.replace(vazio, () => `<script type="application/json" id="fontes">${json}</script>`);
writeFileSync('simulacao.html', html);
console.log('simulacao.html', html.length, 'bytes');
