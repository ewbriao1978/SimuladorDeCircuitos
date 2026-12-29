# Guia do estudante

Autor: Prof. Dr. Eduardo Wenzel Brião — IFRS Campus Rio Grande

## Primeiros passos

1. Abra https://ewbriao1978.github.io/SimuladorDeCircuitos/ (ou `site/index.html`, se baixou os arquivos) e escolha **Circuitos combinacionais**.
2. Escolha um componente no menu. No celular, use a lista no alto da página.
3. Clique ou toque nos quadrados: são as **entradas**. Os círculos são as **saídas**.
4. Leia a frase abaixo do desenho. Ela explica a situação atual e muda a cada clique.

## O que cada parte mostra

| Na tela | Significado |
| --- | --- |
| Fio laranja, grosso | nível 1 |
| Fio azul, fino | nível 0 |
| Pulso correndo no fio | aquele sinal acabou de mudar |
| Ponto em um cruzamento | os fios estão ligados; sem ponto, só se cruzam |
| Linha escura na tabela | a combinação que está no circuito |

Clique em uma linha da tabela para levar essa combinação ao circuito. Com mais de 6 entradas, a tabela mostra a situação atual e alguns casos escolhidos.

## Por dentro do circuito

Em seis portas, o botão **Por dentro do circuito** mostra os transistores:

- o transistor **P** conduz quando recebe **0** e liga a saída ao VDD (nível 1);
- o transistor **N** conduz quando recebe **1** e liga a saída ao GND (nível 0).

Procure sempre o caminho fechado: é ele que define a saída.

## Carry e overflow não são a mesma coisa

- **Cout = 1**: a soma **sem sinal** não coube nos bits disponíveis.
- **V = 1**: a soma **com sinal** (complemento de dois) deu um resultado fora da faixa.

Em 4 bits, 5 + 3 tem V = 1 e Cout = 0. Já 15 + 1 tem Cout = 1 e V = 0. Experimente as duas no **Somador de 4 bits**.

## Ordem sugerida

NOT → AND → OR → NAND e NOR (com transistores) → XOR → meio somador → somador completo → somador de 4 bits → dois somadores ligados → comparadores → multiplexadores → decodificador → circuitos prontos.

## Desafios

Clique em **Começar** no quadro Desafio. O circuito vai para uma situação inicial, e a resposta aparece assim que você mexe nas entradas. Tente prever o resultado antes de clicar.

## Teclado

`Tab` percorre entradas e blocos; `Enter` ou espaço aciona. Entradas de uma letra, como A e B, também respondem à própria tecla. `P` abre a apresentação e `Esc` sai.
