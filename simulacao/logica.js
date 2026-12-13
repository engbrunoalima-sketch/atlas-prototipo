// logica.js: cópia em JavaScript de ../firmware/atlas_proto/AtlasLogic.h (mesmos nomes, mesma ordem).
// Usada pela simulação (simulacao.html) e pelos testes (node teste.mjs). Mudou lá? Mude aqui também.
(function (raiz) {
  const TEMPO_MORTO_MS = 400;
  const TIMEOUT_MS = 10000;
  const DEBOUNCE_MS = 30;
  const PARADO = 'PARADO', ESPERA = 'ESPERA', ANDANDO = 'ANDANDO';
  const NENHUM = '', COMANDO = 'COMANDO', FIM_DE_CURSO = 'FIM DE CURSO', TEMPO = 'TEMPO';

  class Entrada {
    constructor(ativaEmAlto) {
      this.ativaEmAlto = ativaEmAlto;
      this.bruto = !ativaEmAlto;
      this.estavel = !ativaEmAlto;
      this.tMudou = 0;
      this.borda = false;
    }
    atualizar(nivel, agora) {
      this.borda = false;
      if (nivel !== this.bruto) { this.bruto = nivel; this.tMudou = agora; }
      if (agora - this.tMudou >= DEBOUNCE_MS && this.estavel !== this.bruto) {
        this.estavel = this.bruto;
        if (this.ativa()) this.borda = true;
      }
    }
    ativa() { return this.estavel === this.ativaEmAlto; }
  }

  class Motor {
    constructor(temFins) {
      this.temFins = temFins;
      this.releSobe = false; this.releDesce = false;
      this.dir = 0;
      this.fase = PARADO;
      this.motivo = NENHUM;
      this.tDesligou = 0;
      this.tPartiu = 0;
    }
    noFim(d, fimSobe, fimDesce) {
      if (!this.temFins) return false;
      return d > 0 ? fimSobe : (d < 0 ? fimDesce : false);
    }
    desligarReles(agora) {
      if (this.releSobe || this.releDesce) { this.releSobe = false; this.releDesce = false; this.tDesligou = agora; }
    }
    parar(agora, m) {
      this.desligarReles(agora);
      if (this.fase !== PARADO) this.motivo = m;
      this.fase = PARADO;
      this.dir = 0;
    }
    comandar(d, agora, fimSobe, fimDesce) {
      if (d === 0) { this.parar(agora, COMANDO); return true; }
      if (this.noFim(d, fimSobe, fimDesce)) { this.parar(agora, FIM_DE_CURSO); return false; }
      if (d === this.dir && this.fase !== PARADO) return true;
      this.desligarReles(agora);
      this.dir = d;
      this.fase = ESPERA;
      this.motivo = NENHUM;
      return true;
    }
    atualizar(agora, fimSobe, fimDesce) {
      if (this.fase === ESPERA) {
        if (this.noFim(this.dir, fimSobe, fimDesce)) { this.parar(agora, FIM_DE_CURSO); return; }
        if (agora - this.tDesligou >= TEMPO_MORTO_MS) {
          this.releSobe = this.dir > 0;
          this.releDesce = this.dir < 0;
          this.fase = ANDANDO;
          this.tPartiu = agora;
        }
      } else if (this.fase === ANDANDO) {
        if (this.noFim(this.dir, fimSobe, fimDesce)) this.parar(agora, FIM_DE_CURSO);
        else if (agora - this.tPartiu >= TIMEOUT_MS) this.parar(agora, TEMPO);
      }
    }
  }

  class Grupo {
    constructor(a, b) { this.motores = b ? [a, b] : [a]; this.passo = 0; }
    static sentido(p) { return p === 1 ? 1 : (p === 3 ? -1 : 0); }
    aplicar(agora, fins) {
      let d = Grupo.sentido(this.passo);
      let algumAceitou = false;
      this.motores.forEach((m, i) => { if (m.comandar(d, agora, fins[i][0], fins[i][1])) algumAceitou = true; });
      if (d !== 0 && !algumAceitou) {
        this.passo = (this.passo + 2) % 4;
        d = Grupo.sentido(this.passo);
        this.motores.forEach((m, i) => m.comandar(d, agora, fins[i][0], fins[i][1]));
      }
    }
    apertou(agora, fins) { this.passo = (this.passo + 1) % 4; this.aplicar(agora, fins); }
    atualizar(agora, fins) {
      this.motores.forEach((m, i) => m.atualizar(agora, fins[i][0], fins[i][1]));
      if (Grupo.sentido(this.passo) !== 0 && this.motores.every((m) => m.fase === PARADO)) {
        this.passo = (this.passo + 1) % 4;
      }
    }
  }

  class Sistema {
    constructor() {
      this.bracoA = new Motor(true); this.bracoB = new Motor(true); this.tela = new Motor(false);
      this.bracos = new Grupo(this.bracoA, this.bracoB);
      this.grupoTela = new Grupo(this.tela, null);
      this.btnBraco = new Entrada(false); this.btnTela = new Entrada(false);
      this.swuA = new Entrada(true); this.swdA = new Entrada(true);
      this.swuB = new Entrada(true); this.swdB = new Entrada(true);
    }
    // níveis dos pinos (true = HIGH)
    passo(agora, nBtnBraco, nBtnTela, nSwuA, nSwdA, nSwuB, nSwdB) {
      this.btnBraco.atualizar(nBtnBraco, agora);
      this.btnTela.atualizar(nBtnTela, agora);
      this.swuA.atualizar(nSwuA, agora);
      this.swdA.atualizar(nSwdA, agora);
      this.swuB.atualizar(nSwuB, agora);
      this.swdB.atualizar(nSwdB, agora);
      const finsBracos = [[this.swuA.ativa(), this.swdA.ativa()], [this.swuB.ativa(), this.swdB.ativa()]];
      const finsTela = [[false, false]];
      if (this.btnBraco.borda) this.bracos.apertou(agora, finsBracos);
      if (this.btnTela.borda) this.grupoTela.apertou(agora, finsTela);
      this.bracos.atualizar(agora, finsBracos);
      this.grupoTela.atualizar(agora, finsTela);
    }
  }

  const api = { Entrada, Motor, Grupo, Sistema, TEMPO_MORTO_MS, TIMEOUT_MS, DEBOUNCE_MS,
                PARADO, ESPERA, ANDANDO, COMANDO, FIM_DE_CURSO, TEMPO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Atlas = api;
})(typeof window !== 'undefined' ? window : globalThis);
