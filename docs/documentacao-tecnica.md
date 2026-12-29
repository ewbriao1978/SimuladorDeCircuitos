# Documentação técnica

Autor: Prof. Dr. Eduardo Wenzel Brião — IFRS Campus Rio Grande

HTML, CSS e JavaScript puros, sem dependências, sem servidor e sem requisições externas.

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/nucleo/` | simulação, sem interface: portas (`logica.js`), circuitos (`netlist.js`), transistores (`chaves.js`), circuitos com memória (`sessao.js`), memória endereçada (`memoria.js`) e células SRAM e DRAM (`celulas.js`) |
| `src/componentes/` | uma ficha por componente, reunidas em `catalogo.js`, `catalogo-sequencial.js` e `catalogo-memoria.js`; transistores em `cmos.js` |
| `src/ui/` | aparência, apresentação e desenho em SVG |
| `src/<página>/main.js` | entrada de cada página |
| `estilos/`, `paginas/` | CSS e modelos HTML |
| `tests/` | testes em Node |
| `tools/` | compilação e verificação no Chrome |
| `site/` | resultado gerado, pronto para publicar |

`tools/build.mjs` reúne os módulos de cada página em um script clássico, por isso o site abre até por `file://`. Ele aceita apenas `import { a } from './x.js';` e `export const`, `export function` ou `export class`.

## Modelo de simulação

- **Portas:** valores 0, 1 e X (indeterminado). Cada porta tem atraso de uma unidade; a simulação avança até estabilizar. Se os valores se repetem sem estabilizar, os fios que oscilam viram X.
- **Hierarquia:** um elemento `BLOCO` contém outro circuito e é expandido em portas antes da simulação.
- **Memória:** não há flip-flop pronto no simulador. Latches, flip-flops, registradores e contadores são portas com realimentação; cada simulação parte dos valores da anterior. `memoria: [{ q, nq }]` indica os pares realimentados, usados por `estadoInicial` para começar com um valor guardado.
- **Clock:** `criarSessao` avança por acontecimento (uma borda ou uma mudança de entrada) e guarda as amostras do diagrama temporal. O tempo real só existe na página, no botão Iniciar.
- **Indeterminado:** soltar as duas entradas de um latch ao mesmo tempo faz as portas oscilarem, e o resultado é X.
- **CMOS:** cada transistor é uma chave. A saída é **deduzida** dos caminhos fechados até o VDD e o GND, nunca copiada da tabela-verdade. Assim, curto-circuito e saída flutuante podem ser detectados.

- **Memória endereçada:** é um modelo de comportamento, e não portas: 256 × 16 células seriam lentas e ilegíveis. `quadrosDe` devolve o estado antes da operação e depois de cada um dos cinco passos; avançar e voltar é trocar de quadro. Uma operação interrompida não muda nada. Só a célula de 1 bit é simulada porta a porta; o buffer de saída, que tem o estado Z, é calculado à parte.
- **Conteúdo da memória:** fica em `sessionStorage` (`lad.memoria`), para sobreviver à troca de página na mesma aba.

## Trilha "Aprenda experimentando"

`src/aprender/trilha.js` lista as missões. Uma missão de laboratório aponta para a tarefa `etapa` do desafio de uma ficha e pode trazer `erro(v)`, a explicação da tentativa atual; o endereço leva `?missao=<id>`. As duas atividades próprias ficam em `atividades.js`. Para criar uma missão, acrescente-a à lista e, em `tools/verificar-site.mjs`, uma tentativa errada e a solução: a verificação percorre a trilha inteira. O progresso fica em `localStorage`, na chave `lad.trilha`.

## Desenho

- `desenho-matriz.js` desenha a memória por fora e por dentro, com uma geometria para telas estreitas e outra para largas, sempre com 8 linhas em volta do endereço escolhido; `desenho-celulas.js`, as células.

- `disposicao.js` desenha qualquer circuito sem realimentação: distribui as portas em colunas e reduz cruzamentos.
- `cadeia.js` desenha células de n bits e os dois somadores ligados.
- `desenho-memoria.js` traz os desenhos com realimentação, registradores e contadores; `tempo.js`, o diagrama temporal.
- `zoom.js` controla o tamanho das imagens; o quadro do circuito vira uma janela com rolagem acima de 100%.
- Os desenhos em transistores são feitos à mão, em `cmos.js`.

## Criar um componente

1. Escreva a ficha em `src/componentes/`. `MAIORIA`, em `prontos.js`, é um bom modelo.
2. Inclua-a em `CATALOGO`, em `catalogo.js`. Menu, desenho e tabela saem do circuito.
3. Acrescente a função esperada em `ESPERADO`, em `tests/componentes.test.js`. O teste falha se ela faltar.
4. Rode `sh tools/conferir.sh`.

| Campo da ficha | Uso |
| --- | --- |
| `id`, `menu`, `nome`, `familia` | identificação e lugar no menu |
| `circuito` | `entradas`, `saidas` e `portas` |
| `expressao`, `expressaoFalada` | expressão na tela e para leitores de tela |
| `textos` | seis textos, na ordem de `TITULOS_TEXTOS` |
| `desafio` | tarefas com `pedido`, `inicial`, `certo`, `dica` e `acerto` |
| `leitura` | frase que explica a situação atual (opcional) |
| `cmos`, `desenho`, `rotulos`, `inicial` | opcionais |
| `grupos`, `casos` | colunas e linhas da tabela, obrigatórios acima de 6 entradas |

Nos sequenciais, a ficha vai para `latches.js` ou `registradores.js` e tem também `sinais` (linhas do diagrama temporal), `borda` ou `nivel`, `tabela`, `excitacao` e `dentro` (desenho). Cada desafio traz a `solucao`, que o teste executa.

## O que os testes conferem

- Memória: 6.000 operações sorteadas contra um vetor simples, incluindo cancelar, limpar, desfazer e mudar a capacidade; uma só linha ligada por vez; gravação só com WRITE = 1.
- Sequenciais: cada circuito, porta a porta, contra um modelo de comportamento escrito à parte, em milhares de mudanças sorteadas de forma repetível. Contadores, a partir de todos os estados. Tabelas características e de excitação, linha por linha.

- Todas as combinações de entrada de cada componente com até 11 entradas. Acima disso (comparadores de 8 bits e somador de 8 bits), cerca de 1.500 casos sorteados de forma repetível.
- Transistores: saída igual à da porta, sem curto e sem flutuar.
- Desenhos: fiéis ao circuito, sem fios sobrepostos nem atravessando peças.
- Desafios: têm solução e não começam resolvidos.
- Contraste de cores nos três temas e links do guia do professor.
- No Chrome, em quatro tamanhos de tela e com fonte a 100% e 175%: cortes, área de toque, teclado, apresentação, `iframe` e `file://`.

Ainda não houve testes em Firefox, Safari nem em aparelhos reais.

## Integrar ao TeachingHub

```bash
node tools/build.mjs
node tools/publicar-teaching-hub.mjs /caminho/do/teaching-hub
```

O script copia `site/` para `docs/OC/laboratorio-arquitetura-digital/` e acrescenta, só na cópia, o botão que volta à disciplina. Ele não faz commit. Os cartões ficam em `data/disciplines.js`, no portal. As páginas são independentes: não usam CSS nem JavaScript do portal, e as chaves de armazenamento começam por `lad.`. Em outro site, use os endereços diretos ou um `iframe` com `?embed=1`.

## Limitações

- Valores lógicos, sem tensões, correntes, consumo ou tempos reais de propagação, preparação e retenção.
- Transistores como chaves ideais. A carga da DRAM cai em um ritmo ilustrativo.
- O aluno escolhe portas em uma montagem fixa (missão da XOR), mas ainda não desenha circuitos livremente.
- Progresso e preferências ficam só no navegador.

## Referências conceituais

- WEBER, Raul Fernando. *Fundamentos de arquitetura de computadores*. 4. ed. Porto Alegre: Bookman, 2012.
- TANENBAUM, Andrew S.; AUSTIN, Todd. *Organização estruturada de computadores*. 6. ed. São Paulo: Pearson Prentice Hall, 2013.
- MONTEIRO, Mário A. *Introdução à organização de computadores*. 5. ed. Rio de Janeiro: LTC, 2007.
- Notas de aula e slides de circuitos combinacionais e sequenciais da disciplina, no TeachingHub.
