# Guia do estudante

Autor: Prof. Dr. Eduardo Wenzel Brião — IFRS Campus Rio Grande

## Primeiros passos

1. Abra https://ewbriao1978.github.io/SimuladorDeCircuitos/ (ou `site/index.html`, se baixou os arquivos) e escolha um laboratório. Comece por **Circuitos combinacionais**.
2. Escolha um componente no menu. No celular, use a lista no alto da página.
3. Clique ou toque nos quadrados: são as **entradas**. Os círculos são as **saídas**.
4. Leia a frase abaixo do desenho. Ela explica a situação atual e muda a cada clique.

## A trilha: comece por aqui

Na página inicial, **Aprenda experimentando** leva a 13 missões curtas, em quatro etapas: decidir, calcular e escolher, lembrar, guardar e buscar.

- A tarefa aparece acima do circuito. Ao acertar, **Próxima missão** leva adiante.
- Se errar, leia a explicação: ela descreve o que o seu circuito fez agora.
- Você pode parar e continuar depois, no mesmo navegador, ou escolher qualquer missão.

## Depois da memória: o Neander

Quando terminar, siga para o Neander-IFRS, um processador que busca e executa instruções guardadas na memória. A página da memória mostra o caminho em três passos.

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

## Circuitos sequenciais: o circuito lembra

A saída depende também do que aconteceu antes.

- **Uma borda** muda o clock uma vez; **Um pulso** faz a subida e a descida; **Iniciar** faz o clock bater sozinho.
- **Estado armazenado** mostra o valor antes e depois do último acontecimento.
- No **diagrama temporal**, o tempo corre para a direita. A linha tracejada marca a borda em que o flip-flop captura; o fundo sombreado marca o latch aberto.
- **Latch** acompanha a entrada enquanto CK = 1. **Flip-flop** olha a entrada só na borda.
- **X** quer dizer que não dá para saber se o valor é 0 ou 1.

Ordem sugerida: latch SR com NOR → latch D → flip-flop D (símbolo e por dentro) → Nível × borda → JK → T → registrador → deslocamento → contadores.

## Memória digital: guardar e buscar

1. Em **Ler e escrever**, escolha **Escrever**, um endereço e um dado. Digite o número ou clique nos bits.
2. **▶ Escrever** mostra a operação inteira. **Passo a passo** avança quando você quiser; **Voltar** desfaz até a gravação.
3. Escolha **Ler** e busque o valor de volta. A leitura copia: a posição continua igual.
4. Abra **Por dentro** e repita. O conteúdo é o mesmo nos dois tópicos.

- **MAR** guarda o endereço; **MDR**, o dado que entra ou sai. No Neander, são o REM e o RDM.
- **Linha** (*word line*) escolhe a posição; **coluna** (*bit line*) leva cada bit.
- Com *n* bits de endereço, a memória tem 2ⁿ posições.
- Trocar o tamanho preserva o que couber, com aviso antes de perder dados. **Limpar** e **Carregar** podem ser desfeitos logo em seguida.
- O conteúdo dura enquanto a aba estiver aberta.

Ordem sugerida: Ler e escrever → Por dentro → Célula de 1 bit → SRAM × DRAM.

## Aumentar e diminuir a imagem

Use o slider, os botões − e + ou, no celular, a pinça com dois dedos. Com a imagem ampliada, arraste para ver o resto. Clicar na porcentagem volta ao tamanho ajustado à tela. O diagrama temporal tem o seu próprio slider: menor, ele mostra mais história.

## Desafios

Clique em **Começar** no quadro Desafio. O circuito vai para uma situação inicial, e a resposta aparece assim que você mexe nas entradas. A tarefa e o retorno ficam acima do circuito até você clicar em **Encerrar**. Tente prever o resultado antes de clicar.

No fim da página, **Anterior** e **Próximo** seguem a ordem do menu.

## Teclado

`Tab` percorre entradas e blocos; `Enter` ou espaço aciona. Entradas de uma letra, como A e B, também respondem à própria tecla. Nos sequenciais, `C` muda o clock. Na memória, as setas para a direita e para a esquerda avançam e voltam um passo da operação em andamento. `+` e `-` mudam o zoom, e `0` volta a 100%. `P` abre a apresentação e `Esc` sai.
