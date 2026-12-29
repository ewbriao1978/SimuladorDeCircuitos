# Laboratório de Arquitetura Digital

**Simuladores de circuitos digitais para o ensino de Organização de Computadores.**
Desenvolvido para fins educacionais pelo **Prof. Dr. Eduardo Wenzel Brião** — IFRS Campus Rio Grande.

O aluno muda uma entrada e vê o sinal percorrer o circuito, da porta lógica até os transistores. Tudo roda no navegador, no computador, no celular ou na TV da sala, sem instalação e sem internet.

**Use online:** https://ewbriao1978.github.io/SimuladorDeCircuitos/

![Somador de 4 bits com os vai-uns e o overflow visíveis](docs/imagens/somador-4-bits.png)

## Os três simuladores

| Simulador | Conteúdo | Situação |
| --- | --- | --- |
| **Circuitos combinacionais** | portas lógicas, transistores CMOS, somadores, comparadores, multiplexadores, codificação e circuitos do dia a dia | pronto |
| **Circuitos sequenciais** | latches, flip-flops por dentro, clock, diagrama temporal, registradores e contadores | pronto |
| **Memória digital** | leitura e escrita passo a passo, decodificador, matriz de células, SRAM e DRAM | pronto |

## Aprenda experimentando

Uma trilha de 13 missões curtas, da porta AND à memória, pensada para o primeiro contato com a disciplina. Cada missão abre o circuito preparado, corrige na hora e explica o erro. O progresso fica guardado no navegador do aluno.

![Trilha de missões](docs/imagens/trilha.png)

## Usar

Abra o [endereço online](https://ewbriao1978.github.io/SimuladorDeCircuitos/). Para usar sem internet, baixe o repositório (**Code → Download ZIP**), extraia e abra **`site/index.html`** com dois cliques.

- Clique nas entradas para alternar entre 0 e 1.
- Laranja e traço grosso indicam nível 1; azul e traço fino, nível 0.
- **Por dentro** mostra os transistores de uma porta ou as partes de um flip-flop; clicar em um bloco abre o que há dentro dele.
- O **slider** junto ao circuito diminui ou amplia a imagem, de 50% a 300%; arraste para percorrê-la.
- **Apresentar** (tecla P) amplia o circuito para projetor ou TV.
- O tamanho da fonte e o tema (claro, escuro ou alto contraste) ficam no cabeçalho.

## Circuitos combinacionais

| Grupo | Componentes |
| --- | --- |
| Portas lógicas | NOT, AND, OR, NAND, NOR, XOR (as seis também em transistores), XNOR e buffer |
| Aritmética | meio somador, somador completo, somador de 4 bits com carry e overflow, dois somadores ligados por Cout → Cin, subtrator e incremento |
| Comparadores | igualdade e magnitude com 1, 2, 4 ou 8 bits, e a célula de cada um |
| Multiplexadores | MUX 2:1, 4:1 e 8:1; DEMUX 1:2 e 1:4 |
| Codificação | decodificador 2:4 e codificador 4:2 com prioridade |
| Circuitos prontos | XOR só com NANDs, votação por maioria, alarme residencial, display de 7 segmentos e bit de paridade |

Cada um traz tabela-verdade, explicação da situação atual, textos didáticos, exemplo prático, exercício e desafios corrigidos na hora.

| Por dentro da XOR | Display de 7 segmentos |
| --- | --- |
| ![Transistores CMOS da porta XOR](docs/imagens/xor-transistores.png) | ![Circuito do display de 7 segmentos](docs/imagens/display-7-segmentos.png) |

## Circuitos sequenciais

| Grupo | Componentes |
| --- | --- |
| Latches | SR com NOR, SR com NAND, SR com clock e D |
| Flip-flops | D, D com Limpa, SR, JK e T, com a visão interna mestre-escravo; comparação entre nível, subida e descida |
| Registradores | registrador com carga e limpeza e registrador de deslocamento, com 4 ou 8 bits |
| Contadores | crescente, decrescente e de módulo 2 a 16 |

O clock avança sozinho (0,5 a 4 Hz), por borda ou por pulso. O diagrama temporal acompanha cada mudança, e cada flip-flop traz a tabela característica e a de excitação.

| Flip-flop JK por dentro | Contador e diagrama temporal |
| --- | --- |
| ![Flip-flop JK mestre-escravo](docs/imagens/flip-flop-jk.png) | ![Contador crescente com diagrama temporal](docs/imagens/contador.png) |

## Memória digital

| Tópico | O que o aluno faz |
| --- | --- |
| Ler e escrever | escolhe endereço e dado e acompanha a operação em cinco passos, que também podem ser desfeitos |
| Por dentro | vê o decodificador ligar uma linha e os bits percorrerem as colunas da matriz |
| Célula de 1 bit | grava, lê e desliga a célula da coluna |
| SRAM × DRAM | deixa o tempo passar, perde o bit da DRAM e o salva com o refresh |

A memória tem de 2 a 256 posições, de 1 a 16 bits cada, e pode ser vista em binário, decimal ou hexadecimal. Há quatro conteúdos prontos: mensagem em ASCII, programa do Neander, desenho e tabela de quadrados.

| Memória por dentro | SRAM × DRAM |
| --- | --- |
| ![Leitura de uma posição, com o decodificador e a matriz de células](docs/imagens/memoria-por-dentro.png) | ![Células SRAM e DRAM lado a lado](docs/imagens/sram-dram.png) |

## Documentação

- [Guia do estudante](docs/guia-do-estudante.md): como usar e por onde começar.
- [Guia do professor](docs/guia-do-professor.md): roteiros de aula com links que abrem cada situação pronta.
- [Documentação técnica](docs/documentacao-tecnica.md): organização do código, modelo de simulação e como criar componentes.

## Desenvolver

Requer apenas Node.js 22 ou mais recente. A verificação de layout usa também o Google Chrome.

```bash
node tools/build.mjs           # gera site/ a partir de src/, estilos/ e paginas/
node --test tests/*.test.js    # lógica, transistores, desenhos, textos e contraste
sh tools/conferir.sh           # compila e roda os testes e a verificação no Chrome
```

`site/` é gerado; não edite os arquivos dessa pasta.

## Créditos

**Laboratório de Arquitetura Digital**
Desenvolvido para fins educacionais.
**Professor Dr. Eduardo Wenzel Brião — IFRS Campus Rio Grande**

## Licença

[MIT](LICENSE): uso, cópia e adaptação livres, inclusive em outras disciplinas e instituições, mantendo o aviso de autoria.
