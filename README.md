# Protótipo Atlas (ESP8266 + módulo de 6 relés)

Controle de três motores (braços em 24 V, tela em 12 V) para a bancada de testes: braço A e braço B (andam juntos, botão BRAÇO,
cada um com os seus fins de curso) e tela (botão TELA, sem fim de curso). Seis relés, dois por motor, em ponte H.

| Pasta / arquivo | O que é |
|---|---|
| `LIGACOES.md` | ligação completa: alimentação, módulo de relés, motores, botões, fins de curso |
| `firmware/atlas_proto/atlas_proto.ino` | firmware para a IDE Arduino (pinos e leitura das entradas) |
| `firmware/atlas_proto/AtlasLogic.h` | a lógica: ciclo dos botões, tempo morto, fins de curso, limite de 10 s |
| `simulacao/simulacao.html` | simulação interativa (abra no navegador; arquivo único) |
| `simulacao/logica.js` | cópia da lógica em JavaScript, usada pela simulação e pelos testes |
| `simulacao/planta.js` | bancada virtual: motores, braços, tela, fins de curso, verificação dos relés |
| `simulacao/teste.mjs` | 9 cenários automáticos (`node teste.mjs`) |
| `simulacao/desenhos.js` | desenhos em SVG: o cockpit Atlas animado com a arte dourada e a montagem no estilo Tinkercad (simulação e PDF) |
| `simulacao/atlas_dourado.webp` | arte do Atlas com fundo transparente, cortada em camadas (parte fixa, arco, monitor) para a animação |
| `simulacao/atlas_img.js` | a mesma arte embutida em base64, para o simulador abrir sem servidor (gerado a partir do .webp) |
| `simulacao/montar.mjs` | gera `simulacao.html` a partir de `simulacao_fonte.html`, com o código do firmware embutido (`node montar.mjs`) |
| `doc/prototipo_atlas.pdf` | PDF: desenho do Atlas, montagem, tabelas de ligação, captura do simulador e código |
| `doc/gerar_pdf.mjs` | gera o PDF de novo (`cd doc && node gerar_pdf.mjs`; precisa do Chrome); rode `montar.mjs` antes |

## Gravar o firmware

1. IDE Arduino → Preferências → URL de placas adicionais:
   `https://arduino.esp8266.com/stable/package_esp8266com_index.json`. Depois instale "esp8266" no gerenciador de placas.
2. Placa: **NodeMCU 1.0 (ESP-12E Module)**. Abra `firmware/atlas_proto/atlas_proto.ino`.
3. Antes de gravar: desligue as fontes dos motores e solte o fio de 3,3 V do buck (ver `LIGACOES.md`).

## Simulação e testes

- `simulacao/simulacao.html`: aperte BRAÇO e TELA (ou as teclas B e T), mude a velocidade e
  ligue os defeitos (fio de fim de curso rompido, braço emperrado) para ver a reação.
- `cd simulacao && node teste.mjs`: roda os 9 cenários. Todos passam:
  ligar sem acionar nada; braços sobem juntos e param cada um no seu fim; parada no meio; tela parando por tempo;
  fio rompido; ciclo pulando para DESCE quando já está em cima; braço emperrado; rebote do botão;
  inversão rápida respeitando os 400 ms.
- Se mudar `AtlasLogic.h`, faça a mesma mudança em `logica.js` e rode os testes de novo.

## Limitações deste protótipo

- O firmware **não foi compilado aqui** (não há IDE Arduino nesta máquina). A lógica foi testada pela cópia em JavaScript.
- O ESP8266 tem poucos pinos. As entradas usam pinos de boot (D3, D4) e a serial (RX, TX), então:
  não segure os botões ao ligar e não há saída Serial para depuração.
- Sem medição de corrente: um motor travado só é desligado pelo fim de curso ou pelo limite de 10 s.
  Os contatos do módulo são de 10 A.
- Na placa definitiva, um ESP32 (ou um expansor PCF8574) resolve a falta de pinos e permite medir a corrente.
