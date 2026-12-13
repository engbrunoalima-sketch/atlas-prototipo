// planta.js: bancada virtual do protótipo (motores, braços, tela, fins de curso, botões).
// Gera os níveis dos pinos que o firmware leria e confere as regras de segurança dos relés.
(function (raiz) {
  class Eixo {
    // pos 0 = embaixo / posição B, 1 = em cima / posição A. tempoCurso em ms, de ponta a ponta.
    constructor(nome, tempoCurso, pos) {
      this.nome = nome; this.tempoCurso = tempoCurso; this.pos = pos;
      this.velocidade = 0; this.travado = false; this.emperrado = false;
      this.fioSwuRompido = false; this.fioSwdRompido = false;
    }
    mover(releSobe, releDesce, dt) {
      const v = releSobe && !releDesce ? 1 : (releDesce && !releSobe ? -1 : 0);
      this.velocidade = v;
      const fim = v > 0 ? this.pos >= 1 : (v < 0 ? this.pos <= 0 : false);
      this.travado = v !== 0 && (fim || this.emperrado);
      if (v !== 0 && !this.emperrado) this.pos = Math.min(1, Math.max(0, this.pos + v * dt / this.tempoCurso));
    }
    // fim de curso NF para GND: aberto (HIGH) no fim ou com o fio rompido
    nivelSwu() { return this.pos >= 0.995 || this.fioSwuRompido; }
    nivelSwd() { return this.pos <= 0.005 || this.fioSwdRompido; }
  }

  class Bancada {
    constructor(Atlas) {
      this.Atlas = Atlas;
      this.sis = new Atlas.Sistema();
      this.t = 0;
      this.bracoA = new Eixo('Braço A', 6000, 0);
      this.bracoB = new Eixo('Braço B', 7000, 0);
      this.tela = new Eixo('Tela', 8000, 0);
      this.btnBracoAte = -1; this.btnTelaAte = -1;  // botão apertado até este instante
      this.eventos = [];
      this.violacoes = [];
      this.ultimo = this.reles();
      this.desligadoDesde = { bracoA: 0, bracoB: 0, tela: 0 };
    }
    reles() {
      const s = this.sis;
      return { K1: s.bracoA.releSobe, K2: s.bracoA.releDesce, K3: s.bracoB.releSobe, K4: s.bracoB.releDesce,
               K5: s.tela.releSobe, K6: s.tela.releDesce };
    }
    apertar(qual, duracao = 150) {
      if (qual === 'BRACO') this.btnBracoAte = this.t + duracao; else this.btnTelaAte = this.t + duracao;
      this.log(`botão ${qual === 'BRACO' ? 'BRAÇO' : 'TELA'} apertado`);
    }
    log(txt) { this.eventos.push({ t: this.t, txt }); }
    // avança dt ms em passos de 1 ms (o firmware roda ~400 vezes por segundo; 1 ms é mais rigoroso)
    avancar(dt, nivelBtnBraco, nivelBtnTela) {
      for (let i = 0; i < dt; i++) {
        this.t += 1;
        const bB = nivelBtnBraco !== undefined ? nivelBtnBraco : !(this.t <= this.btnBracoAte);
        const bT = nivelBtnTela !== undefined ? nivelBtnTela : !(this.t <= this.btnTelaAte);
        this.sis.passo(this.t, bB, bT, this.bracoA.nivelSwu(), this.bracoA.nivelSwd(),
                       this.bracoB.nivelSwu(), this.bracoB.nivelSwd());
        this.conferir();
        const s = this.sis;
        this.bracoA.mover(s.bracoA.releSobe, s.bracoA.releDesce, 1);
        this.bracoB.mover(s.bracoB.releSobe, s.bracoB.releDesce, 1);
        this.tela.mover(s.tela.releSobe, s.tela.releDesce, 1);
      }
    }
    conferir() {
      const r = this.reles();
      const pares = [['bracoA', 'K1', 'K2'], ['bracoB', 'K3', 'K4'], ['tela', 'K5', 'K6']];
      for (const [m, a, b] of pares) {
        const antes = this.ultimo[a] || this.ultimo[b];
        const agora = r[a] || r[b];
        if (r[a] && r[b]) this.violacoes.push(`${this.t} ms: ${a} e ${b} ligados juntos`);
        if (antes && !agora) this.desligadoDesde[m] = this.t;
        if (!antes && agora && this.t - this.desligadoDesde[m] < this.Atlas.TEMPO_MORTO_MS)
          this.violacoes.push(`${this.t} ms: ${m} partiu ${this.t - this.desligadoDesde[m]} ms depois de desligar`);
        if (this.ultimo[a] && r[b] || this.ultimo[b] && r[a])
          this.violacoes.push(`${this.t} ms: ${m} inverteu sem tempo morto`);
      }
      for (const k of Object.keys(r)) if (r[k] !== this.ultimo[k]) this.log(`${k} ${r[k] ? 'LIGA' : 'desliga'}`);
      const s = this.sis;
      for (const [nome, m] of [['braço A', s.bracoA], ['braço B', s.bracoB], ['tela', s.tela]]) {
        if (m._fase !== m.fase) {
          if (m.fase === 'PARADO' && m.motivo) this.log(`${nome} parou: ${m.motivo}`);
          m._fase = m.fase;
        }
      }
      this.ultimo = r;
    }
  }

  const api = { Eixo, Bancada };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.AtlasPlanta = api;
})(typeof window !== 'undefined' ? window : globalThis);
