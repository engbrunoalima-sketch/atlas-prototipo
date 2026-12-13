// Atlas: protótipo com ESP8266 LOLIN (NodeMCU v3) + módulo de 6 relés com bobina de 12 V.
// Braço A e braço B andam juntos (botão BRAÇO), cada um para no seu próprio fim de curso.
// Tela: botão TELA, sem fim de curso, para por tempo (10 s).
// Ciclo de cada botão: SOBE -> PARA -> DESCE -> PARA. Tempo morto de 400 ms antes de qualquer partida.
//
// ATENÇÃO: o módulo de relés tem de estar em acionamento por nível ALTO (jumper H/High) e com a entrada
// alimentada em 3,3 V. Leia ../../LIGACOES.md antes de ligar.
//
// Placa na IDE Arduino: "NodeMCU 1.0 (ESP-12E Module)" (é a LOLIN NodeMCU v3).
// Para gravar: desligue as fontes dos motores (24 V e 12 V) e solte os fins de curso de RX/TX (ou deixe-os fechados).

#include <ESP8266WiFi.h>
#include "AtlasLogic.h"

// --- Saídas: relés (nível ALTO = relé ligado). Todos estes pinos ficam em nível baixo ou soltos no boot.
const uint8_t PIN_K1_BRACO_A_SOBE = 5;    // D1
const uint8_t PIN_K2_BRACO_A_DESCE = 4;   // D2
const uint8_t PIN_K3_BRACO_B_SOBE = 14;   // D5
const uint8_t PIN_K4_BRACO_B_DESCE = 12;  // D6
const uint8_t PIN_K5_TELA_A = 13;         // D7
const uint8_t PIN_K6_TELA_B = 15;         // D8 (tem pull-down na placa: relé desligado no boot)

// --- Entradas
const uint8_t PIN_BTN_BRACO = 0;   // D3 = botão FLASH da placa. Botão NA para GND. Não segure no boot.
const uint8_t PIN_BTN_TELA = 2;    // D4. Botão NA para GND. Não segure no boot.
const uint8_t PIN_SWU_A = 16;      // D0. Fim de curso NF para GND + pull-up EXTERNO de 10k para 3V3.
const uint8_t PIN_SWD_A = 3;       // RX. Fim de curso NF para GND.
const uint8_t PIN_SWU_B = 1;       // TX. Fim de curso NF para GND, com resistor de 1k em série.
// SWD_B no A0: fim de curso NF para GND + pull-up de 10k para 3V3 (lido como analógico).
const int LIMIAR_A0 = 512;         // 0..1023: acima = HIGH

atlas::Sistema sistema;

void escreverReles() {
  digitalWrite(PIN_K1_BRACO_A_SOBE, sistema.bracoA.releSobe ? HIGH : LOW);
  digitalWrite(PIN_K2_BRACO_A_DESCE, sistema.bracoA.releDesce ? HIGH : LOW);
  digitalWrite(PIN_K3_BRACO_B_SOBE, sistema.bracoB.releSobe ? HIGH : LOW);
  digitalWrite(PIN_K4_BRACO_B_DESCE, sistema.bracoB.releDesce ? HIGH : LOW);
  digitalWrite(PIN_K5_TELA_A, sistema.tela.releSobe ? HIGH : LOW);
  digitalWrite(PIN_K6_TELA_B, sistema.tela.releDesce ? HIGH : LOW);
}

void setup() {
  const uint8_t reles[] = {PIN_K1_BRACO_A_SOBE, PIN_K2_BRACO_A_DESCE, PIN_K3_BRACO_B_SOBE,
                           PIN_K4_BRACO_B_DESCE, PIN_K5_TELA_A, PIN_K6_TELA_B};
  for (uint8_t p : reles) {
    digitalWrite(p, LOW);  // nível antes do modo: sem pulso no relé
    pinMode(p, OUTPUT);
  }
  WiFi.mode(WIFI_OFF);     // protótipo sem rede
  // Sem Serial: RX e TX são entradas de fim de curso.
  pinMode(PIN_BTN_BRACO, INPUT_PULLUP);
  pinMode(PIN_BTN_TELA, INPUT_PULLUP);
  pinMode(PIN_SWU_A, INPUT);  // GPIO16 não tem pull-up interno
  pinMode(PIN_SWD_A, INPUT_PULLUP);
  pinMode(PIN_SWU_B, INPUT_PULLUP);
}

void loop() {
  const uint32_t agora = millis();
  sistema.passo(agora,
                digitalRead(PIN_BTN_BRACO) == HIGH,
                digitalRead(PIN_BTN_TELA) == HIGH,
                digitalRead(PIN_SWU_A) == HIGH,
                digitalRead(PIN_SWD_A) == HIGH,
                digitalRead(PIN_SWU_B) == HIGH,
                analogRead(A0) > LIMIAR_A0);
  escreverReles();
  delay(2);  // cerca de 400 ciclos por segundo: folga de sobra para o debounce de 30 ms
}
