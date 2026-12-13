# Protótipo Atlas: ligações

ESP8266 LOLIN (NodeMCU v3), módulo de 6 relés com bobina de 12 V, uma fonte por motor (24 V nos braços, 12 V na tela) e um
conversor buck de 12 V para 3,3 V alimentando o ESP.

## 1. Alimentação

```
Fonte 12 V (≥ 1 A) ──┬── módulo de relés: DC+ / JD-VCC
                     └── buck 12 V → 3,3 V ── LOLIN pino 3V3
GND da fonte 12 V ───┬── módulo de relés: DC− / GND
                     ├── buck: GND
                     └── LOLIN pino G
```

- **Ajuste o buck para 3,3 V com o multímetro antes de ligar no ESP.** Acima de 3,6 V o ESP8266 queima.
- Consumo: 6 bobinas × 30 mA = 180 mA a 12 V, mais o ESP, com até cerca de 300 mA em pico a 3,3 V.
- Para gravar o firmware pelo USB, solte o fio de 3,3 V do buck (ou desligue a fonte de 12 V).
  Assim, o regulador da placa e o buck não ficam ligados em paralelo.
- As três fontes dos motores (24 V, 24 V e 12 V) **não** se ligam ao GND da lógica. Elas só chegam aos contatos dos relés.
- O motor da tela é de 12 V, mas tem **fonte de 12 V própria**: não use a fonte de 12 V da lógica, para o ruído e os picos
  do motor não chegarem às bobinas e ao ESP.

### Parada de emergência (recomendado)
Ligue um botão de emergência **NF** em série com o +12 V do módulo de relés (DC+/JD-VCC).
Apertado, ele desliga as bobinas, e todos os motores ficam freados (os dois fios de cada motor vão para o − da sua fonte).

## 2. Módulo de relés: configuração

1. Coloque todos os jumpers de acionamento em **H (High)**. O firmware liga o relé com nível ALTO.
   Os pinos escolhidos ficam em nível baixo durante o boot do ESP8266, então nenhum relé pulsa ao ligar.
2. Teste antes de ligar no ESP:
   - Com o módulo alimentado, meça a tensão num pino IN solto. Precisa dar cerca de 0 V.
     **Se der perto de 12 V, não ligue no ESP**: esse módulo puxa a entrada para 12 V e queimaria o pino.
   - Encoste IN1 no 3,3 V do buck: o relé 1 tem de armar. Encoste no GND: ele desarma.
     Se não armar com 3,3 V, o módulo precisa de 5 V na entrada, e cada IN pede um transistor.
3. Se o seu módulo tiver os pinos VCC e JD-VCC separados, ligue VCC no 3,3 V e JD-VCC no 12 V
   e tire o jumper entre os dois.

## 3. ESP8266 → módulo de relés

| Pino LOLIN | GPIO | Relé | Função |
|---|---|---|---|
| D1 | 5 | IN1 (K1) | braço A, SOBE |
| D2 | 4 | IN2 (K2) | braço A, DESCE |
| D5 | 14 | IN3 (K3) | braço B, SOBE |
| D6 | 12 | IN4 (K4) | braço B, DESCE |
| D7 | 13 | IN5 (K5) | tela, sentido A |
| D8 | 15 | IN6 (K6) | tela, sentido B |

## 4. Contatos dos relés → motores (ponte H com 2 relés por motor)

Cada motor usa a sua fonte: **24 V** nos braços A e B, **12 V** na tela. Coloque um fusível de 10 A no + de cada fonte
(ou menor, de acordo com a corrente do motor).

| Motor (fonte) | Relé "sobe" | Relé "desce" |
|---|---|---|
| Braço A (fonte 1, 24 V) | K1: COM → fio A do motor | K2: COM → fio B do motor |
| Braço B (fonte 2, 24 V) | K3: COM → fio A do motor | K4: COM → fio B do motor |
| Tela (fonte 3, 12 V) | K5: COM → fio A do motor | K6: COM → fio B do motor |

Nos dois relés de cada motor: **NA (NO) → +** da fonte daquele motor, **NF (NC) → −** da mesma fonte.

- Os dois relés desligados deixam os dois fios no − da fonte: o motor fica parado e freado.
- Com o relé "sobe" ligado, o fio A vai ao + da fonte (24 V nos braços, 12 V na tela) e o motor gira num sentido. Com o "desce", gira no outro.
- Não existe combinação que faça curto na fonte.
- Se o braço girar ao contrário, inverta os dois fios do motor.
- Opcional, para os contatos durarem mais: um TVS bidirecional (33 V nos motores de 24 V, 18 V no de 12 V) ou um RC (47 Ω + 100 nF / 100 V)
  ligado direto nos fios de cada motor.

## 5. Botões e fins de curso

| Pino LOLIN | GPIO | Liga em | Contato | Observação |
|---|---|---|---|---|
| D3 | 0 | botão BRAÇO | NA, para o GND | é o botão FLASH da placa; não segure ao ligar |
| D4 | 2 | botão TELA | NA, para o GND | não segure ao ligar |
| D0 | 16 | fim de cima, braço A | **NF**, para o GND | pull-up externo de **10 kΩ do D0 para o 3V3** |
| RX | 3 | fim de baixo, braço A | **NF**, para o GND | |
| TX | 1 | fim de cima, braço B | **NF**, para o GND | **resistor de 1 kΩ em série** entre o TX e a chave |
| A0 | — | fim de baixo, braço B | **NF**, para o GND | pull-up externo de **10 kΩ do A0 para o 3V3** |

- Use os terminais **COM e NF** de cada microchave de fim de curso. O contato fica fechado no curso normal
  e abre quando o braço chega ao fim. Um fio rompido vira "fim", e o braço não anda para aquele lado (falha segura).
- Sem Serial: RX e TX viraram entradas. Para gravar, deixe os fins de curso de RX e TX fechados
  (braço fora dos fins) ou desconecte-os.
- Por que esses pinos: o ESP8266 tem poucos pinos livres. Os relés ficaram com os que não mudam no boot.
  As entradas ficaram com os que sobraram, inclusive os de boot (D3, D4) e a serial.

## 6. Comportamento

- **BRAÇO**: cada aperto avança o ciclo SOBE → PARA → DESCE → PARA. Os dois braços andam juntos.
  Cada braço para sozinho no seu fim de curso. Quando os dois param, o próximo aperto já inverte.
- **TELA**: mesmo ciclo, sem fins de curso. Ela para pelo limite de 10 s.
  Ajuste o tempo de curso real da tela para menos de 10 s; no fim mecânico, o motor fica travado até o limite.
- Antes de qualquer partida, os relés daquele motor ficam pelo menos 400 ms desligados (tempo morto).
- Nenhum movimento passa de 10 s.
- Os contatos do módulo são de 10 A. Um motor travado puxa bem mais que isso: não deixe o braço travar no fim
  mecânico; o fim de curso tem de atuar antes.
