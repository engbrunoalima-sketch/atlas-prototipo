// AtlasLogic.h: logica do protótipo Atlas (sem Arduino; só tempo, entradas e saídas lógicas).
// A simulação (../../simulacao/logica.js) é uma cópia desta lógica, com os mesmos nomes e a mesma ordem.
// Mudou aqui? Mude lá também e rode `node teste.mjs` na pasta simulacao.
#pragma once
#include <stdint.h>

namespace atlas {

const uint32_t TEMPO_MORTO_MS = 400;    // relés de um motor desligados por este tempo antes de inverter
const uint32_t TIMEOUT_MS = 10000;      // nenhum movimento passa disto
const uint32_t DEBOUNCE_MS = 30;

enum Fase : uint8_t { PARADO, ESPERA, ANDANDO };
enum Motivo : uint8_t { NENHUM, COMANDO, FIM_DE_CURSO, TEMPO };

// Entrada com debounce. ativa() já considera a polaridade (botão: LOW = apertado; fim de curso NF: HIGH = no fim).
struct Entrada {
  bool ativaEmAlto;
  bool bruto, estavel;
  uint32_t tMudou;
  bool borda;  // true no ciclo em que ficou ativa
  explicit Entrada(bool ativaEmAlto_) : ativaEmAlto(ativaEmAlto_), bruto(!ativaEmAlto_), estavel(!ativaEmAlto_), tMudou(0), borda(false) {}
  void atualizar(bool nivel, uint32_t agora) {
    borda = false;
    if (nivel != bruto) { bruto = nivel; tMudou = agora; }
    if ((uint32_t)(agora - tMudou) >= DEBOUNCE_MS && estavel != bruto) {
      estavel = bruto;
      if (ativa()) borda = true;
    }
  }
  bool ativa() const { return estavel == ativaEmAlto; }
};

// Um motor numa ponte H de 2 relés SPDT. dir +1 = relé "sobe/A", -1 = relé "desce/B".
struct Motor {
  bool temFins;
  bool releSobe = false, releDesce = false;
  int8_t dir = 0;
  Fase fase = PARADO;
  Motivo motivo = NENHUM;
  uint32_t tDesligou = 0;  // boot conta como desligado em t = 0
  uint32_t tPartiu = 0;
  explicit Motor(bool temFins_) : temFins(temFins_) {}

  bool noFim(int8_t d, bool fimSobe, bool fimDesce) const {
    if (!temFins) return false;
    return d > 0 ? fimSobe : (d < 0 ? fimDesce : false);
  }
  void desligarReles(uint32_t agora) {
    if (releSobe || releDesce) { releSobe = false; releDesce = false; tDesligou = agora; }
  }
  void parar(uint32_t agora, Motivo m) {
    desligarReles(agora);
    if (fase != PARADO) motivo = m;
    fase = PARADO;
    dir = 0;
  }
  // Retorna false se recusou (já está no fim de curso daquele sentido).
  bool comandar(int8_t d, uint32_t agora, bool fimSobe, bool fimDesce) {
    if (d == 0) { parar(agora, COMANDO); return true; }
    if (noFim(d, fimSobe, fimDesce)) { parar(agora, FIM_DE_CURSO); return false; }
    if (d == dir && fase != PARADO) return true;
    desligarReles(agora);
    dir = d;
    fase = ESPERA;
    motivo = NENHUM;
    return true;
  }
  void atualizar(uint32_t agora, bool fimSobe, bool fimDesce) {
    if (fase == ESPERA) {
      if (noFim(dir, fimSobe, fimDesce)) { parar(agora, FIM_DE_CURSO); return; }
      if ((uint32_t)(agora - tDesligou) >= TEMPO_MORTO_MS) {
        releSobe = dir > 0;
        releDesce = dir < 0;
        fase = ANDANDO;
        tPartiu = agora;
      }
    } else if (fase == ANDANDO) {
      if (noFim(dir, fimSobe, fimDesce)) parar(agora, FIM_DE_CURSO);
      else if ((uint32_t)(agora - tPartiu) >= TIMEOUT_MS) parar(agora, TEMPO);
    }
  }
};

// Grupo de motores comandados por um botão: PARA -> SOBE -> PARA -> DESCE -> PARA ...
// passo 0 = parado (próximo: sobe), 1 = subindo, 2 = parado (próximo: desce), 3 = descendo.
struct Grupo {
  Motor* motores[2];
  uint8_t n;
  uint8_t passo = 0;
  Grupo(Motor* a, Motor* b) : n(b ? 2 : 1) { motores[0] = a; motores[1] = b; }

  static int8_t sentido(uint8_t p) { return p == 1 ? 1 : (p == 3 ? -1 : 0); }

  // fins[i][0] = fim de cima do motor i, fins[i][1] = fim de baixo
  void aplicar(uint32_t agora, const bool fins[][2]) {
    int8_t d = sentido(passo);
    bool algumAceitou = false;
    for (uint8_t i = 0; i < n; i++)
      if (motores[i]->comandar(d, agora, fins[i][0], fins[i][1])) algumAceitou = true;
    if (d != 0 && !algumAceitou) {  // todos já no fim deste sentido: vai direto para o sentido contrário
      passo = (uint8_t)((passo + 2) % 4);
      d = sentido(passo);
      for (uint8_t i = 0; i < n; i++) motores[i]->comandar(d, agora, fins[i][0], fins[i][1]);
    }
  }
  void apertou(uint32_t agora, const bool fins[][2]) {
    passo = (uint8_t)((passo + 1) % 4);
    aplicar(agora, fins);
  }
  void atualizar(uint32_t agora, const bool fins[][2]) {
    for (uint8_t i = 0; i < n; i++) motores[i]->atualizar(agora, fins[i][0], fins[i][1]);
    if (sentido(passo) != 0) {
      bool todosParados = true;
      for (uint8_t i = 0; i < n; i++) if (motores[i]->fase != PARADO) todosParados = false;
      if (todosParados) passo = (uint8_t)((passo + 1) % 4);  // pararam sozinhos: próximo aperto inverte
    }
  }
};

// O sistema inteiro: braço A + braço B (juntos, botão BRAÇO) e tela (botão TELA, sem fins de curso).
struct Sistema {
  Motor bracoA{true}, bracoB{true}, tela{false};
  Grupo bracos{&bracoA, &bracoB};
  Grupo grupoTela{&tela, nullptr};
  Entrada btnBraco{false}, btnTela{false};                  // botões: LOW = apertado
  Entrada swuA{true}, swdA{true}, swuB{true}, swdB{true};   // fins NF para GND: HIGH = no fim (ou fio rompido)

  // níveis lidos dos pinos (true = HIGH)
  void passo(uint32_t agora, bool nBtnBraco, bool nBtnTela, bool nSwuA, bool nSwdA, bool nSwuB, bool nSwdB) {
    btnBraco.atualizar(nBtnBraco, agora);
    btnTela.atualizar(nBtnTela, agora);
    swuA.atualizar(nSwuA, agora);
    swdA.atualizar(nSwdA, agora);
    swuB.atualizar(nSwuB, agora);
    swdB.atualizar(nSwdB, agora);
    const bool finsBracos[2][2] = {{swuA.ativa(), swdA.ativa()}, {swuB.ativa(), swdB.ativa()}};
    const bool finsTela[1][2] = {{false, false}};
    if (btnBraco.borda) bracos.apertou(agora, finsBracos);
    if (btnTela.borda) grupoTela.apertou(agora, finsTela);
    bracos.atualizar(agora, finsBracos);
    grupoTela.atualizar(agora, finsTela);
  }
};

}  // namespace atlas
