# Guia do professor

Autor: Prof. Dr. Eduardo Wenzel Brião — IFRS Campus Rio Grande

## Em sala

- **Projetor ou TV:** a tecla `P` esconde menus e textos e amplia o circuito e a tabela. `Esc` volta.
- **Visibilidade:** use `A+` para aumentar a fonte e o tema de alto contraste em salas claras.
- **Detalhes:** o slider amplia o circuito até 300%, também na apresentação. Com o mouse, arraste ou use `Ctrl` + roda.
- **Previsão antes do clique:** peça à turma o valor da saída e só então mude a entrada.
- **Sem internet:** a pasta `site/` funciona a partir de um pendrive.

## Links que abrem a situação pronta

O endereço da página acompanha o que está na tela: copie-o para guardar uma situação. Os endereços abaixo são relativos à pasta `site/`; online, comece por `https://ewbriao1978.github.io/SimuladorDeCircuitos/site/`.

| Para mostrar | Endereço |
| --- | --- |
| O único caso em que a NAND dá 0, nos transistores | `combinacionais/index.html#/nand/transistores?A=1&B=1` |
| Os dois caminhos da XOR | `combinacionais/index.html#/xor/transistores?A=1&B=0` |
| 1 + 1 gera vai-um | `combinacionais/index.html#/meio-somador?A=1&B=1` |
| 5 + 3: overflow com sinal, sem vai-um | `combinacionais/index.html#/somador-4?A2=1&A0=1&B1=1&B0=1` |
| 15 + 1: vai-um, sem overflow com sinal | `combinacionais/index.html#/somador-4?A3=1&A2=1&A1=1&A0=1&B0=1` |
| Cin atravessando dois somadores | `combinacionais/index.html#/somador-8?A3=1&A2=1&A1=1&A0=1&Cin=1` |
| 3 − 7: resultado em complemento de dois | `combinacionais/index.html#/subtrator-4?A1=1&A0=1&B2=1&B1=1&B0=1` |
| 0111 e 1000: o bit mais significativo decide | `combinacionais/index.html#/magnitude?bits=4&A2=1&A1=1&A0=1&B3=1` |
| O MUX 8:1 selecionando D5 | `combinacionais/index.html#/mux-8?D5=1&S2=1&S0=1` |
| O algarismo 2 no display | `combinacionais/index.html#/display?A1=1` |
| Ruído detectado pela paridade | `combinacionais/index.html#/paridade?D2=1&D0=1&N=1` |

| Para mostrar, nos sequenciais | Endereço |
| --- | --- |
| Latch guardando 1 com as entradas em 0 | `sequenciais/index.html#/latch-sr-nor?S=0&R=0&Q=1` |
| Erro lógico: depois, use “Soltar S e R juntas” | `sequenciais/index.html#/latch-sr-nor?S=1&R=1` |
| Latch D transparente | `sequenciais/index.html#/latch-d/dentro?D=1&CK=1` |
| Latch e flip-flops com o mesmo D e o mesmo clock | `sequenciais/index.html#/nivel-borda?D=0&CK=1` |
| Mestre com o novo valor, escravo com o antigo | `sequenciais/index.html#/ff-d/dentro?D=1&CK=0&Q=0` |
| JK pronto para inverter na descida | `sequenciais/index.html#/ff-jk/dentro?J=1&K=1&CK=1&Q=0` |
| Registrador de 8 bits prestes a carregar 75 | `sequenciais/index.html#/registrador?bits=8&D6=1&D3=1&D1=1&D0=1&Carga=1&CK=0&CL=1` |
| Um bit atravessando o deslocador | `sequenciais/index.html#/deslocamento?E=0&CK=0&Q=8` |
| Contador a um pulso de voltar a 0 | `sequenciais/index.html#/contador-crescente?CK=0&Q=15` |
| Dezenas de segundos: módulo 6 | `sequenciais/index.html#/contador-modulo?mod=6&CK=0&Q=4` |

`Q` é o valor guardado, em decimal.

Para inserir em outra página por `iframe`, use `combinacionais/index.html?embed=1#/nand`: o cabeçalho e o rodapé ficam ocultos.

## Cinco roteiros

### 1. Da porta ao transistor
1. NOT por dentro: um P, um N, e só um conduz.
2. NAND: P em paralelo, N em série. Percorra as quatro linhas da tabela.
3. NOR: o que trocou de lugar?
4. AND: por que ela precisa de um inversor a mais?
5. Circuito pronto **XOR só com NAND**: a NAND como porta universal.

### 2. Soma, carry e overflow
1. Meio somador: por que falta uma entrada?
2. Somador completo: as oito linhas da tabela.
3. Somador de 4 bits: acompanhe C1, C2 e C3. Clique em um bloco para abri-lo com o carry recebido.
4. Compare 5 + 3 com 15 + 1 e separe Cout de V.
5. Dois somadores ligados: envie um vem-um pelo Cin e siga-o até C4.

### 3. Escolher e reconhecer
1. MUX 2:1: as ANDs como portões.
2. MUX 8:1: circuito grande feito de circuitos menores.
3. Decodificador 2:4: prepara o endereçamento de memória.
4. Comparador de magnitude: por que começar pelo bit mais significativo?
5. Display de 7 segmentos: uma função lógica por segmento.

### 4. Guardar um bit
1. Latch SR com NOR: grave 1, solte S e clique em **Ver realimentação**.
2. S = R = 1 e “Soltar S e R juntas”: de onde vem o X?
3. Latch D: a combinação proibida desaparece.
4. **Nível × borda**: mude D com CK = 1 e compare os três circuitos.
5. Flip-flop D por dentro: acompanhe Qm e Q em cada borda.

### 5. Do flip-flop ao contador
1. JK com J = K = 1; depois, o flip-flop T.
2. Registrador de 4 bits: um pulso com Carga = 1 e outro com Carga = 0.
3. Deslocamento: por que o bit anda só uma casa por pulso?
4. Contador crescente: compare as frequências de Q0 a Q3 no diagrama temporal.
5. Módulo 10 e módulo 6: os dígitos de um relógio.

## Convenções

- Símbolos de porta no formato distintivo (ANSI). `A'` indica A negado.
- `Cin` e `Cout` correspondem a `Ve` (vem-um) e `Va` (vai-um).
- O bit mais significativo fica à esquerda.
- `Qa` é o valor atual e `Qf`, o futuro. `*` indica erro lógico; `–`, tanto faz; `X`, valor indeterminado.
- **Latch** é sensível a nível; **flip-flop**, a borda, como nas notas de aula. Os slides de circuitos sequenciais chamam de flip-flop alguns circuitos sensíveis a nível.
- D, registradores e contadores capturam na **subida**. SR, JK e T são mestre-escravo com o inversor no escravo e mudam na **descida**, como nas notas.
- `Limpa` é ativa em 0 e não espera o clock.
- No deslocador, o bit entra à esquerda, no mais significativo, e sai em Q0. Os slides trazem os dois sentidos: a figura mostra o deslocamento para a direita, e o texto fala em entrar pela posição menos significativa.
- As tabelas de excitação não estão nos slides nem nas notas; foram acrescentadas aqui.
- No subtrator, `Cout = 1` significa que **não** houve empréstimo.

## Simplificações a comentar com a turma

Nos sequenciais, a simulação começa com Q = 0; no circuito real, o valor ao ligar é imprevisível. Não há tempos de preparação e de retenção. SR, JK e T capturam mudanças feitas com CK = 1: isso é próprio do mestre-escravo, e o segundo desafio do JK explora o efeito.

O simulador mostra valores lógicos. Os transistores são chaves ideais: não há tensões, correntes nem consumo, e a animação não representa tempo real. O segmento `b` do display fica ligado direto porque o exemplo vai só até 3.
