# Safra Garantida

**Seguro contra seca para o produtor rural brasileiro, que paga automaticamente, financiado por quem quiser apoiar a safra.**

[English](README.md) · **Demo:** https://edu-porto.github.io/safra-garantida/ · **Pitch:** [slides](pitch/slides.md) ([PDF](pitch/slides.pdf)) · [roteiro](pitch/script.md)

[![CI](https://github.com/edu-porto/safra-garantida/actions/workflows/ci.yml/badge.svg)](https://github.com/edu-porto/safra-garantida/actions/workflows/ci.yml)

![Tela de pools: cada pool de seguro, seu histórico de secas e seus retornos](docs/img/pools.png)

> O app e o pitch estão em inglês; este README é a versão em português.

---

## Sumário

1. [A ideia em um minuto](#a-ideia-em-um-minuto)
2. [O problema](#o-problema)
3. [Como funciona](#como-funciona)
4. [A plataforma: duas telas](#a-plataforma-duas-telas)
5. [Modelo de negócio](#modelo-de-negócio)
6. [Funciona? As evidências](#funciona-as-evidências)
7. [O que é real e o que é premissa](#o-que-é-real-e-o-que-é-premissa)
8. [Objeções, respondidas](#objeções-respondidas)
9. [Limitações](#limitações)
10. [Por dentro](#por-dentro)
11. [Como rodar](#como-rodar)
12. [Próximos passos](#próximos-passos)
13. [Fontes e licença](#fontes-e-licença)

---

## A ideia em um minuto

Até 2035 o mundo vai precisar de mais comida, vinda de um clima que produz menos. No Brasil, quem planta essa comida carrega quase todo o risco climático sozinho: só cerca de 3% da área plantada tem seguro.

A Safra Garantida conecta três lados:

| Quem | O que recebe |
|---|---|
| **Produtor** | Cobertura contra seca que paga **automaticamente** quando a chuva no município fica abaixo de um gatilho publicado. Não tem sinistro nem vistoria, e o dinheiro chega em dias. Quem adota práticas de adaptação paga **até 25% menos**. |
| **Investidor** | Uma forma de aplicar, a partir de R$100, em **pools diversificados de contratos**, nunca numa fazenda só. Ganha os prêmios nas safras normais e paga os produtores nas secas. |
| **A plataforma** | **7% de cada prêmio**, faça chuva ou faça sol. O risco da seca fica com os investidores e com um ressegurador. |

O protótipo prova a ideia central com **35 safras de chuva real da NASA**. A regra teria pago os produtores em todos os municípios testados em cada uma das três grandes secas do Rio Grande do Sul (2019/20, 2021/22 e 2022/23). Ele também mostra que espalhar o pool por quatro estados reduz em 28% a volatilidade dos pagamentos.

---

## O problema

| Fato | Fonte |
|---|---|
| Cada +1 °C de aquecimento reduz a produção de alimentos em ~120 kcal por pessoa por dia (~4,4%). A produtividade global será ~8% menor em 2050, independentemente das emissões futuras. | Hultgren et al., *Nature* (2025) |
| O consumo global de commodities agrícolas e pescado cresce ~13% até 2034, quase todo em países de renda baixa e média. | OCDE-FAO Agricultural Outlook 2025–2034 |
| O Brasil ajuda a alimentar cerca de 10% do mundo (~800 milhões de pessoas). | Embrapa |
| A área segurada no Brasil caiu de 13,45 milhões de ha (2021) para 3,2 milhões de ha (2025), cerca de **3% da área plantada**. Os prêmios de seguro rural caíram 8,8% em 2025, para R$12,9 bi, com o corte da subvenção federal (PSR). | CNseg / FGV |
| A seca de 2021/22 no Rio Grande do Sul causou perdas estimadas em **R$36,14 bi** em soja e milho. Oito das últimas dez safras de soja do estado ficaram abaixo do esperado por causa do clima. | FecoAgro/RS; Embrapa |

O mundo precisa de mais comida de um clima menos confiável, e a rede de proteção de quem produz está encolhendo.

O seguro rural tradicional não fecha essa conta. É lento: aviso de sinistro, vistoria depois da colheita e pagamento meses depois. Depende de subsídio para ser acessível. E tem capacidade limitada, porque só seguradoras e resseguradoras carregam o risco.

---

## Como funciona

```mermaid
flowchart LR
    F[Produtor] -- prêmio --> P[(Pool da safra)]
    I[Investidores<br/>sênior e júnior] -- depósitos --> P
    P -- pagamento automático<br/>se chover abaixo do gatilho --> F
    P -- 7% dos prêmios --> S[Safra Garantida]
    P -- 5% dos prêmios --> INS[Seguradora licenciada<br/>emite as apólices]
    P -- prêmio de resseguro --> R[Ressegurador]
    R -- paga perdas acima<br/>de 30% da cobertura --> P
    P -- o que sobra<br/>no fim da safra --> I
```

### 1. O produtor contrata a cobertura

O produtor escolhe o município, a área plantada, o valor de cobertura por hectare e o nível de cobertura. Antes de pagar, ele vê a regra em linguagem simples. Por exemplo: *"Se chover menos de 307 mm em Passo Fundo entre 1º de dezembro e 28 de fevereiro, você recebe."*

O gatilho é **paramétrico**: depende só de dados objetivos, não de avaliar a lavoura.

- **Janela crítica.** A soja é mais sensível à seca na floração e no enchimento de grãos. Isso vai de 1/dez a 28/fev no Sul (RS, PR) e de 1/nov a 31/jan no Centro-Oeste (GO, MT).
- **Índice.** A chuva total nessa janela, na célula da grade da NASA POWER que cobre o município.
- **Limites tirados do histórico.** Usam só as safras de 1991/92 a 2019/20. O *strike* é um percentil baixo da chuva histórica, e abaixo dele o pagamento começa. O *exit* é um percentil ainda mais baixo, e nele ou abaixo dele paga-se 100% da cobertura. Entre os dois, o pagamento é linear:

  ```
  pagamento = (strike − chuva) / (strike − exit),  limitado entre 0 e 100%
  ```

| Nível | Strike / exit | Gatilho em Passo Fundo | Taxa de prêmio* | Pago em 2021/22 |
|---|---|---|---|---|
| Essencial | P10 / P2 | 262 mm | 12,6% da cobertura | 21% |
| Padrão | P15 / P3 | 307 mm | 21,9% da cobertura | 60% |
| Plus | P20 / P5 | 332 mm | 28,6% da cobertura | 79% |

\*Prêmio = pagamento médio histórico × (1 + 50% de carregamento), antes dos descontos de adaptação.

**Descontos por adaptação.** Os descontos se somam até um teto de 25%:

| Prática | Desconto |
|---|---|
| Plantio direto com cobertura permanente do solo | 8% |
| Plantas de cobertura | 6% |
| Rotação de culturas | 5% |
| Plantio escalonado | 4% |
| Irrigação eficiente | 4% |
| CAR regular | 3% |

Cada prática pode ser verificada por satélite ou por registro público. O Brasil já usa a mesma lógica no crédito: o Plano Safra 2026/27 reduz os juros para quem tem CAR regular.

### 2. Investidores financiam os pools

Cada pool cobre contratos de um conjunto de municípios. O investidor escolhe uma **cota**:

- **Sênior** recebe primeiro, até 7% de retorno por safra. Só perde dinheiro depois que a cota júnior acaba.
- **Júnior** absorve a primeira perda. Em troca, fica com tudo o que passar da meta da sênior, e pode perder tudo numa seca severa.

Um **ressegurador** paga toda perda acima de 30% da cobertura total do pool, então os investidores nunca arriscam mais do que essa faixa. Esse também é o capital que um pool precisa: **30% da cobertura vendida**. Cada pool mostra uma barra de captação com o progresso.

Um exemplo: um pool tem R$1.000.000 de capital, metade sênior e metade júnior.

| Safra | Resultado do pool após prêmios, taxas e indenizações | Sênior | Júnior |
|---|---|---|---|
| Boa | +R$120.000 | +7% (R$35.000) | +17% (R$85.000) |
| Ruim | −R$300.000 | +7%, ainda recebe primeiro | −67% |
| Extrema | −R$700.000 | −40% | −100% |

### 3. A safra se liquida sozinha

Quando a janela fecha, a chuva é publicada, a regra calcula os pagamentos e eles vão por Pix, com meta de 7 dias. Os prêmios, descontadas indenizações, taxas e resseguro, voltam aos investidores pela cascata sênior/júnior.

O replay da seca também calcula a data em que a seca ficou **"garantida"**: o primeiro dia em que nem um fim de safra chuvoso conseguiria mais levar a chuva acima do gatilho. Em Passo Fundo, em 2021/22, isso aconteceu em **9 de fevereiro de 2022**, o que permite um pagamento antecipado.

---

## A plataforma: duas telas

O produto é definido por duas telas. Todo o resto do repositório existe para dar suporte a elas.

### Pools: ver os produtos e depositar

![Diálogo de depósito](docs/img/deposit.png)

A página inicial lista todos os pools disponíveis:

| Pool | Onde | Sênior, média por safra | Júnior, média por safra |
|---|---|---|---|
| **Brazil Soy Multi-Region** | RS, PR, GO, MT (8 municípios) | **+4,2%**, perdeu em 17% das safras | +18,2%, perdeu em 31% |
| **Centre-West Soy** | Rio Verde (GO), Sorriso (MT) | +2,9%, perdeu em 29% | +20,4%, perdeu em 37% |
| **Rio Grande do Sul Soy** | 5 municípios vizinhos do RS | **−1,3%**, perdeu em 14% | +13,9%, perdeu em 23% |
| Brazil Safrinha Corn | MT, PR, MS | abre em 2027 | |

Os retornos vêm do backtest com 35 safras de chuva real.

Cada card mostra:

- o **histórico de secas** do pool: uma barra por safra desde 1991/92, com as secas em vermelho;
- os retornos das duas cotas no backtest;
- a carteira desta safra: contratos, hectares e cobertura;
- quanto capital ainda falta captar.

O pool só do RS traz um alerta, porque os dados mostram que uma única seca atinge todas as fazendas dele ao mesmo tempo.

O botão **Deposit** abre um diálogo com estes passos:

1. Escolher a cota.
2. Escolher o valor.
3. Ver quanto o depósito valeria depois de uma safra normal, ruim e extrema, com base no histórico real.
4. Confirmar que entende o risco.
5. Confirmar o depósito.

Depois, uma linha do tempo mostra o que acontece em seguida: Pix, fundo Fiagro, a safra, o retorno. O depósito aparece em **My positions**.

### Admin: todos os contratos, todos os depósitos e o lucro por pool

![Admin reproduzindo a safra 2021/22](docs/img/admin.png)

- **Números principais.** Receita da plataforma, prêmios emitidos, capital depositado, cobertura vendida, indenizações e resultado dos investidores.
- **Tabela e gráfico por pool.** Para cada pool: contratos, hectares, cobertura, prêmios, **nossa receita**, indenizações, quanto o ressegurador paga, capital sênior/júnior, % captado, resultado dos investidores e retorno de cada cota.
- **Tabela de contratos.** Cada fazenda e produtor, com filtro por pool, município ou nome, além do prêmio e do pagamento que cada contrato receberia.
- **Tabela de depósitos.** Cada investidor, com o resultado do depósito nesta safra.
- **Seletor de safra.** Aplica a carteira inteira a **qualquer safra desde 1991/92**, com a chuva real daquela safra, ou à safra média esperada. Escolha 2021/22: as indenizações disparam, os investidores absorvem e a nossa receita não muda.
- **Alerta de subcapitalização.** Se as indenizações de uma safra passarem do capital depositado, o Admin mostra o déficit. É o sinal para captar mais ou parar de vender cobertura.

**As duas telas compartilham a mesma carteira.** Um depósito feito em Pools, ou um contrato comprado em **Get covered** (o fluxo do produtor), aparece no Admin na hora, marcado como *New*. O resto da carteira é uma amostra gerada: 54 fazendas fictícias com seus produtores, além de investidores fictícios. Todos os preços e pagamentos dessa amostra saem do motor real, com chuva real.

### Páginas de apoio

| Página | O que faz |
|---|---|
| **Get covered** | Fluxo do produtor em 5 passos: fazenda → cobertura → adaptação → revisão → protegido. O preço atualiza ao vivo, marcar uma prática reduz o prêmio na hora, e a revisão mostra quanto cada safra passada teria pago com a regra escolhida. Ao confirmar, o contrato entra na carteira. |
| **Drought replay** | A chuva dia a dia em Passo Fundo durante a seca de 2021/22, contra o gatilho: quando a seca ficou garantida e quando o produtor teria recebido, comparado com um sinistro tradicional. |
| **About / Impact 2035** | A tese, os dados com fonte, as metas para 2035 e o roadmap. |

<p>
  <img src="docs/img/farmer.png" alt="Fluxo do produtor" width="49%">
  <img src="docs/img/replay.png" alt="Replay da seca" width="49%">
</p>

---

## Modelo de negócio

A Safra Garantida é a **camada de tecnologia e distribuição**. Ela não carrega risco climático:

- uma **seguradora licenciada** emite cada apólice (fronting);
- o dinheiro dos investidores fica num **veículo regulado**, como um fundo **Fiagro**;
- um **ressegurador** fica com a cauda extrema.

| De cada R$100 de prêmio | Vai para |
|---|---|
| R$7 | **Safra Garantida**: precificação, dados, distribuição, plataforma |
| R$5 | A seguradora licenciada que emite a apólice |
| uma parte, conforme o risco do pool | Resseguro (1,3 × a perda esperada acima de 30% da cobertura) |
| o restante | O pool: paga as indenizações e depois volta aos investidores |

A receita cresce com os prêmios vendidos, não com a sorte. A divisão das taxas é uma premissa do protótipo e fica numa única constante ([`engine/src/config.ts`](engine/src/config.ts)).

---

## Funciona? As evidências

### O gatilho pega as secas reais

Os 8 municípios, 35 safras completas cada (1991/92–2025/26), desenho Plus (P20/P5):

| Município | UF | Chuva mediana (mm) | Gatilho (mm) | Safras que pagaram | Média da cobertura paga | Pagou desde 2020/21 |
|---|---|---|---|---|---|---|
| Passo Fundo | RS | 432 | 332 | 29% | 19,0% | 4 de 6 |
| Cruz Alta | RS | 460 | 304 | 26% | 14,4% | 3 de 6 |
| Santo Ângelo | RS | 459 | 305 | 26% | 15,0% | 3 de 6 |
| São Luiz Gonzaga | RS | 461 | 286 | 23% | 14,7% | 2 de 6 |
| Santa Rosa | RS | 490 | 295 | 23% | 13,0% | 2 de 6 |
| Londrina | PR | 538 | 467 | 34% | 25,1% | 6 de 6 |
| Rio Verde | GO | 635 | 564 | 31% | 24,4% | 5 de 6 |
| Sorriso | MT | 790 | 576 | 29% | 16,8% | 4 de 6 |

- **2019/20, 2021/22, 2022/23:** os cinco municípios do RS dispararam nas três secas. O pool do RS pagou 50%, 96% e 100% da cobertura.
- **Passo Fundo 2021/22:** 250 mm contra um gatilho de 332 mm → **79% da cobertura paga**. A seca ficou garantida em 9/fev e o dinheiro teria chegado em **7 de março de 2022**. Um sinistro tradicional espera a vistoria depois da colheita.

![Chuva por safra contra o gatilho, 1991/92–2025/26](docs/img/backtest.png)

### A diversificação é o que torna o produto investível

| Pool | Correlação média entre os membros | Redução da volatilidade | Cota sênior | Cota júnior |
|---|---|---|---|---|
| Só Rio Grande do Sul | 0,92 | 3% | **−1,3%** por safra | +13,9% |
| Multirregião (RS+PR+GO+MT) | 0,46 | **28%** | **+4,2%** por safra | +18,2% |

Dentro de um estado, a seca atinge todo mundo ao mesmo tempo, e até a cota "segura" perde dinheiro. Em quatro estados, não. Por isso o produto recomendado é o pool multirregião, e o pool do RS vem com alerta.

---

## O que é real e o que é premissa

| Real (calculado com dados, reproduzível no CI) | Premissa (escolhas de produto do protótipo) |
|---|---|
| Chuva diária de 8 municípios, 1991–2026 (NASA POWER) | Carregamento de 50% no prêmio |
| Gatilhos, pagamentos, custo médio, correlações | Divisão das taxas: 7% plataforma, 5% seguradora |
| O replay dia a dia de 2021/22 e a data em que a seca ficou garantida | Resseguro a 1,3× a perda esperada acima de 30% da cobertura |
| Retornos das cotas no backtest, dada a estrutura descrita | Divisão 50/50 entre sênior e júnior, meta de 7% da sênior |
| Preços e pagamentos de cada contrato da carteira | Os clientes da amostra (pessoas e fazendas fictícias) |
| Estatísticas do problema, citadas das fontes abaixo | Meta de liquidação em 7 dias; a linha do tempo do sinistro tradicional no replay |

---

## Objeções, respondidas

| Objeção | Resposta |
|---|---|
| **"A seca atinge todo mundo ao mesmo tempo."** | Dentro de um estado, sim, e os dados mostram isso (correlação de 0,92 no RS). Por isso o produto principal é **multirregião**: correlação de 0,46 e volatilidade 28% menor. Ele também usa **cotas** e **resseguro** acima de 30% da cobertura. O investidor nunca banca uma fazenda só. |
| **"Isso é regulado."** | Sim. Uma seguradora licenciada emite cada apólice e o dinheiro do investidor passa por um veículo regulado, como um fundo Fiagro. As regras da SUSEP e da CVM definem a estrutura final. |
| **"O produtor não contrata seguro hoje."** | Porque é lento, burocrático e está ficando mais caro com o corte do PSR. Este paga em dias, dispensa sinistro e fica mais barato quando o produtor se adapta. |
| **"O índice não vai bater com a minha lavoura."** | É o risco de base, a fraqueza central de qualquer produto paramétrico, e a gente assume isso. As mitigações: dados mais finos (estações e chuva por satélite de 5 km, não uma célula de 50 km), um segundo gatilho com a saúde da lavoura por satélite e transparência total, já que o produtor vê a regra exata e todas as safras passadas antes de contratar. |
| **"Por que alguém investiria?"** | O clima não segue a bolsa, e cada real investido protege uma safra. No pool diversificado, a cota sênior não perdeu dinheiro em 83% das safras passadas. |
| **"Por que dar desconto por adaptação se o índice ignora a fazenda?"** | Num índice puro de chuva, o desconto é um incentivo pago por um orçamento de adaptação: investidores de impacto, subsídio redirecionado ou bancos. Eles pagam porque fazendas adaptadas perdem menos, inadimplem menos e têm menos risco de base. É a mesma lógica da redução de juros do Plano Safra. |

---

## Limitações

- **Risco de base.** A NASA POWER usa uma grade de ~0,5° × 0,625° (~50 km). Ijuí saiu da análise porque cai na mesma célula de Cruz Alta. Um produto real precisa de estações do INMET, CHIRPS (~5 km) e índices de vegetação por satélite.
- **Só chuva.** As perdas reais também dependem de calor, água no solo, data de plantio e do momento dentro da janela. Excesso de chuva e granizo não estão cobertos.
- **Uma cultura.** Só a soja tem backtest; milho e trigo precisam das próprias janelas.
- **As safras recentes disparam muito mais do que o previsto.** 60% das safras desde 2020/21 dispararam, contra ~20% esperados. Pode ser mudança climática, mudança nos dados de satélite por trás do histórico recente da NASA, ou as duas coisas. Seis safras é pouco para concluir, mas mostra que **precificar pelo passado pode subprecificar o futuro**. Um produto real precisa de precificação com tendência.
- **Desenho dentro da amostra.** Os limites vêm de 1991–2020 e o custo médio usa todas as safras. A única checagem fora da amostra é 2020/21–2025/26.
- **Finanças simplificadas.** Não há modelo de capital, impostos nem valor do dinheiro no tempo, e os parâmetros da estrutura são premissas, não cotações.
- **Software de protótipo.** Não há login, pagamentos nem back-end. A carteira fica no navegador.

---

## Por dentro

```mermaid
flowchart LR
    NASA[(NASA POWER<br/>chuva diária)] --> BT[backtest/<br/>Python]
    BT --> JSON[(backtest.json)]
    JSON --> ENG[engine/<br/>TypeScript, funções puras]
    ENG --> APP[app/<br/>React + Vite]
    JSON --> APP
    JSON -. teste de paridade .-> ENG
```

| Parte | O que faz |
|---|---|
| [`backtest/`](backtest) | **Python.** Baixa e guarda a chuva, calcula gatilhos, pagamentos, estatísticas dos pools e o replay da seca, e exporta um único JSON. O CI roda de novo e falha se o resultado mudar. |
| [`engine/`](engine) | **TypeScript, sem interface e sem I/O.** Os módulos: `trigger` (limites e pagamentos), `pricing` (cotações), `adaptation` (descontos), `pools` (economia do pool, cascata das cotas, cenários) e `book` (contratos, depósitos e o livro por pool que alimenta o Admin). Todo parâmetro fica em `config.ts`. Um **teste de paridade** prova que o motor em TypeScript reproduz exatamente o backtest em Python. |
| [`app/`](app) | Site estático em **React 19 + Vite 7**, sem servidor. As partes: `pages/pools`, `pages/admin`, `pages/farmer`, replay e about; `state/` (a carteira compartilhada no `localStorage`); `data/` (produtos e a carteira de amostra). |
| [`e2e/`](e2e) | Jornadas no **Playwright**, em desktop e celular. Cobrem depósitos, filtros e replay de safra no Admin, o fluxo do produtor, uso só com teclado, varredura de acessibilidade com **axe** e erros no console. |
| [`pitch/`](pitch) | Slides (Marp) e o roteiro da apresentação. |

```
safra-garantida/
├── backtest/          fetch.py, trigger.py, run_backtest.py, plot.py, tests/
├── engine/            src/{config,trigger,pricing,adaptation,pools,book,stats}.ts, tests/
├── app/               src/{pages,components,state,data,hooks,lib}/
├── e2e/               jornadas no navegador + acessibilidade
├── data/raw/          chuva da NASA POWER em cache (8 CSVs)
├── data/results/      backtest.json
├── docs/              architecture.md, screenshots
├── pitch/             slides.md, slides.pdf, script.md
└── .github/workflows/ ci.yml (checagens), deploy.yml (GitHub Pages)
```

**Checagens no CI:**

- TypeScript em modo estrito (`noUncheckedIndexedAccess`), ESLint e Prettier;
- **74 testes unitários** (Vitest), **40 testes de navegador** (Playwright, desktop + celular) e **12 testes em Python** (pytest), mais Ruff;
- build de produção;
- verificação de que o backtest se reproduz byte a byte.

Mais detalhes: [`docs/architecture.md`](docs/architecture.md).

---

## Como rodar

Você precisa de **Node 20+**. Python 3.12 só é necessário para refazer o backtest.

```bash
npm install
npm run dev          # http://localhost:5173
```

Rodar as checagens:

```bash
npm test             # testes unitários: motor + lógica do app
npm run lint && npm run typecheck
npm run test:e2e     # gera o build e usa o app num navegador de verdade
```

Refazer o backtest a partir dos dados da NASA:

```bash
pip install -r backtest/requirements.txt
python -m backtest.fetch          # usa os CSVs em cache; --force baixa de novo
python -m backtest.run_backtest   # gera data/results/backtest.json
python -m backtest.plot           # gera docs/img/backtest.png
pytest
```

### Publicar a demo no GitHub Pages

1. Suba o repositório para o GitHub (branch `main`).
2. Em **Settings → Pages**, defina **Source** como **GitHub Actions**.
3. O [`deploy.yml`](.github/workflows/deploy.yml) gera e publica o app a cada push na `main`.

---

## Próximos passos

1. **Dados:** estações do INMET e CHIRPS (~5 km) para reduzir o risco de base; NDVI por satélite como segundo gatilho; cobertura para excesso de chuva.
2. **Produto:** janelas para milho e trigo; precificação com tendência; pagamento antecipado na data em que a seca fica garantida.
3. **Parceiros:** uma seguradora licenciada para um piloto com uma cooperativa do RS, um ressegurador e um fundo Fiagro para o capital dos investidores.
4. **Verificação:** integração com o SICAR para o status do CAR; detecção por satélite de cobertura do solo, rotação e data de plantio.
5. **Plataforma:** contas e login, Pix de entrada e saída, registro auditável de cada leitura de dados por trás de cada pagamento.

---

## Fontes e licença

| Dado | Fonte |
|---|---|
| Precipitação diária, 1991 → hoje | [NASA POWER](https://power.larc.nasa.gov/), API diária por ponto, parâmetro `PRECTOTCORR`, comunidade `AG` (gratuita, sem chave) |
| Estatísticas do problema e contexto | OCDE-FAO Agricultural Outlook 2025–2034; Hultgren et al., *Nature* (2025); Embrapa; CNseg/FGV; FecoAgro/RS; Plano Safra 2026/27 |
| Precedentes de pagamento automático | Seguro paramétrico de calor da SEWA (Índia, mais de 46 mil mulheres pagas após as ondas de calor de maio de 2024); Etherisc (Quênia) |

[Licença MIT](LICENSE). A Safra Garantida é um protótipo, não uma oferta de seguro ou investimento.
