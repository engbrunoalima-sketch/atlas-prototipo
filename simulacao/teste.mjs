// teste.mjs: cenários da lógica do protótipo na bancada virtual. Rode: node teste.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Atlas = require('./logica.js');
const { Bancada } = require('./planta.js');

let falhas = 0;
function confere(cond, txt) {
  console.log(`  ${cond ? 'ok  ' : 'FALHOU'}  ${txt}`);
  if (!cond) falhas++;
}
function cenario(nome, fn) {
  console.log(`\n${nome}`);
  const b = new Bancada(Atlas);
  fn(b);
  confere(b.violacoes.length === 0, `regras dos relés respeitadas${b.violacoes.length ? ': ' + b.violacoes.slice(0, 3).join('; ') : ''}`);
}
const nenhumRele = (b) => Object.values(b.reles()).every((v) => !v);
const pct = (x) => `${Math.round(x * 100)}%`;

cenario('1. Ligar: nenhum relé aciona sozinho', (b) => {
  b.avancar(2000);
  confere(nenhumRele(b), 'relés desligados após 2 s');
});

cenario('2. BRAÇO sobe: os dois braços sobem juntos e cada um para no seu fim de curso', (b) => {
  b.avancar(500);
  b.apertar('BRACO');
  b.avancar(20);
  confere(nenhumRele(b), 'nada liga antes dos 30 ms de debounce');
  b.avancar(30);
  confere(b.reles().K1 && b.reles().K3, 'liga logo após o debounce: os relés já estavam desligados havia mais de 400 ms');
  b.avancar(550);
  confere(b.reles().K1 && b.reles().K3, 'K1 (braço A sobe) e K3 (braço B sobe) ligados');
  b.avancar(6000);
  confere(b.sis.bracoA.fase === 'PARADO' && b.sis.bracoA.motivo === 'FIM DE CURSO' && b.reles().K3,
          `braço A parou no fim de curso (${pct(b.bracoA.pos)}); braço B ainda sobe (${pct(b.bracoB.pos)})`);
  b.avancar(1500);
  confere(nenhumRele(b) && b.bracoB.pos >= 0.99, `braço B também parou no fim (${pct(b.bracoB.pos)})`);
  confere(b.sis.bracos.passo === 2, 'ciclo foi para PARA: o próximo aperto desce');
  b.apertar('BRACO');
  b.avancar(8000);
  confere(nenhumRele(b) && b.bracoA.pos <= 0.01 && b.bracoB.pos <= 0.01, 'segundo aperto: os dois desceram até o fim');
});

cenario('3. BRAÇO aperta no meio do movimento: para na hora', (b) => {
  b.apertar('BRACO');
  b.avancar(2000);
  const p = b.bracoA.pos;
  b.apertar('BRACO');
  b.avancar(200);
  confere(nenhumRele(b), `parou com o braço A em ${pct(p)}`);
  b.apertar('BRACO');
  b.avancar(150);
  confere(nenhumRele(b), 'terceiro aperto (DESCE) 200 ms depois de parar: ainda no tempo morto');
  b.avancar(300);
  confere(b.reles().K2 && b.reles().K4, 'depois de 400 ms: K2 e K4 (descer) ligados');
});

cenario('4. TELA sem fim de curso: para pelo limite de 10 s', (b) => {
  b.apertar('TELA');
  b.avancar(9000);
  confere(b.reles().K5 && b.tela.travado, 'aos 9 s a tela já chegou ao fim (8 s de curso) e o motor está travado');
  b.avancar(1600);
  confere(nenhumRele(b) && b.sis.tela.motivo === 'TEMPO', 'parou por tempo aos 10 s de relé ligado');
});

cenario('5. Fio do fim de curso de cima do braço A rompido', (b) => {
  b.bracoA.fioSwuRompido = true;
  b.avancar(100);
  b.apertar('BRACO');
  b.avancar(1000);
  confere(!b.reles().K1 && b.reles().K3, 'braço A recusa subir (fio rompido = fim); braço B sobe');
});

cenario('6. Braços já em cima e o ciclo pede SOBE: vai direto para DESCE', (b) => {
  b.bracoA.pos = 1; b.bracoB.pos = 1;
  b.avancar(100);
  b.apertar('BRACO');
  b.avancar(1000);
  confere(b.reles().K2 && b.reles().K4, 'K2 e K4 (descer) ligados no primeiro aperto');
});

cenario('7. Braço B emperrado (não anda): para pelo limite de 10 s, o A segue normal', (b) => {
  b.bracoB.emperrado = true;
  b.apertar('BRACO');
  b.avancar(7000);
  confere(b.sis.bracoA.motivo === 'FIM DE CURSO' && b.reles().K3, 'braço A parou no fim; braço B ainda tentando');
  b.avancar(4000);
  confere(nenhumRele(b) && b.sis.bracoB.motivo === 'TEMPO', 'braço B parou por tempo');
});

cenario('8. Botão com ruído (rebote de 3 pulsos em 10 ms) conta uma vez só', (b) => {
  for (const nivel of [false, true, false, true, false]) b.avancar(2, true, nivel);
  b.avancar(200, true, false);
  b.avancar(600, true, true);
  confere(b.reles().K5 && b.sis.grupoTela.passo === 1, 'um aperto só: tela andando no sentido A');
});

cenario('9. Inverter rápido (SOBE, PARA, DESCE em 300 ms) respeita o tempo morto', (b) => {
  b.apertar('BRACO', 60); b.avancar(1000);
  b.apertar('BRACO', 60); b.avancar(150);
  b.apertar('BRACO', 60); b.avancar(150);
  confere(nenhumRele(b), 'DESCE pedido 150 ms depois de parar: relés ainda desligados');
  b.avancar(400);
  confere(b.reles().K2 && b.reles().K4, 'desceu só depois dos 400 ms');
});

console.log(falhas ? `\n${falhas} verificação(ões) falharam` : '\nTodos os cenários passaram');
process.exit(falhas ? 1 : 0);
