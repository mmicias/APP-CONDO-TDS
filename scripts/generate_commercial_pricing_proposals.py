#!/usr/bin/env python3
from __future__ import annotations

from datetime import date
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import generate_investor_cost_report as base

OUT_DIR = ROOT / "docs" / "relatorios"
REPORT_DATE = date(2026, 3, 9)

PRODUCT_NAME = "App Condo Darly"
LICENSE_IMPLANT = "R$ 3.900,00 por condomínio"
LICENSE_UNIT_PRICE = "a partir de R$ 2,97 por unidade/mês"
LICENSE_BILLING_MODEL = "mensalidade por condomínio, conforme a faixa de unidades"
LICENSE_OVERAGE = "negociação por faixa adicional de unidades"
SALE_PRICE = "R$ 289.000,00"
SALE_FIRST_YEAR = "R$ 318.000,00"
OPS_MONTHLY = "R$ 2.402,54/mês"
OPS_YEARLY = "R$ 28.830,48/ano"
MARKET_RANGE = "R$ 1,30 a R$ 3,78 por unidade/mês"
TARGET_SCOPE = "até 10 condomínios e 3.000 unidades"
PER_CONDO_IMPLANT = "R$ 3.900,00"
PER_CONDO_TIERS = [
    ("até 80 unidades", "R$ 399,00/mês", "~R$ 4,99 por unidade"),
    ("81 a 150 unidades", "R$ 590,00/mês", "~R$ 3,93 a R$ 7,37 por unidade"),
    ("151 a 300 unidades", "R$ 890,00/mês", "~R$ 2,97 a R$ 5,89 por unidade"),
    ("301 a 500 unidades", "R$ 1.290,00/mês", "~R$ 2,58 a R$ 4,28 por unidade"),
]


def proposal_shell(title: str, subtitle: str, body: str, nav_html: str = "") -> str:
    html = base.html_shell(title, subtitle, body, nav_html=nav_html)
    html = html.replace(f"Investidor: {base.INVESTOR_NAME}", "Destinatário: proposta comercial")
    html = html.replace("Preparado para investidor", "Proposta comercial")
    return html


license_md = f"""# Proposta Comercial | Licença de Uso da Solução

## {PRODUCT_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## 1. Modelo proposto

Licenciamento da solução em modelo SaaS, com operação contínua, suporte funcional, hospedagem, manutenção corretiva e evolução leve inclusas na mensalidade.

Escopo base:
- contratação por condomínio
- operação web e app
- suporte funcional
- atualizações corretivas e melhorias incrementais
- infraestrutura e operação incluídas

## 2. Investimento

### Implantação inicial
- {LICENSE_IMPLANT}

### Licença mensal
- {LICENSE_BILLING_MODEL}
- referência comercial: {LICENSE_UNIT_PRICE}

### Faixas sugeridas por condomínio
""" + "\n".join(
    f"- {faixa}: {mensalidade} ({leitura})" for faixa, mensalidade, leitura in PER_CONDO_TIERS
) + f"""

### Excedente
- {LICENSE_OVERAGE}

## 3. Justificativa de valor

Com base em referências públicas do mercado condominial, a faixa visível de recorrência gira em torno de {MARKET_RANGE}. A proposta posiciona o {PRODUCT_NAME} como solução premium-operacional, acima de aplicativos básicos e coerente com o nível de entrega:

- multi-condomínio;
- módulos segmentados por perfil;
- notificações internas;
- zeladoria com evidência;
- operação web e mobile;
- arquitetura pronta para expansão.

## 4. Leitura comercial

Este modelo reduz barreira de entrada para o cliente, preserva a propriedade intelectual da solução e cria previsibilidade financeira para as partes.
"""


sale_md = f"""# Proposta Comercial | Venda da Solução com 12 Meses de Manutenção e Consultoria

## {PRODUCT_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## 1. Modelo proposto

Cessão/venda da solução com entrega da base tecnológica e 12 meses de manutenção corretiva, consultoria operacional e apoio de estabilização.

Escopo incluído:
- entrega da solução base;
- ambiente configurado;
- manutenção corretiva por 12 meses;
- consultoria funcional e técnica por 12 meses;
- apoio de implantação e estabilização.

## 2. Investimento

### Venda da solução
- {SALE_PRICE}

### Pacote all-in do primeiro ano
- {SALE_FIRST_YEAR}

Observação:
- o custo operacional estimado da infraestrutura pode ser tratado à parte em reembolso direto ou embutido na proposta do primeiro ano.

## 3. Custo operacional previsto

- custo operacional estimado: {OPS_MONTHLY}
- custo operacional anual estimado: {OPS_YEARLY}

## 4. Leitura comercial

Este modelo faz sentido quando o cliente deseja adquirir o ativo tecnológico com maior autonomia patrimonial, aceitando um investimento inicial mais elevado.

## 5. Posicionamento

A solução já se posiciona acima de um aplicativo simples de comunicados, porque entrega processos, governança, execução com evidência, multi-condomínio e operação segmentada por perfil.
"""


comparison_md = f"""# Comparativo Executivo de Propostas

## {PRODUCT_NAME}

Data: {REPORT_DATE.strftime('%d/%m/%Y')}

## Resumo dos modelos

| Modelo | Investimento principal | Operação | Perfil de cliente |
| --- | --- | --- | --- |
| Licença de uso | {LICENSE_IMPLANT} + {LICENSE_UNIT_PRICE} | recorrente | cliente que busca previsibilidade e menor entrada |
| Venda da solução | {SALE_PRICE} | anual/contratada | cliente que busca ativo próprio e autonomia patrimonial |

## Draft financeiro

- custo operacional previsto: {OPS_MONTHLY}
- custo operacional anual: {OPS_YEARLY}
- faixa pública de mercado usada como referência: {MARKET_RANGE}

## Recomendação

Para escala comercial, o modelo de licença tende a ser mais atraente e sustentável. Para fechamento com caixa inicial maior, a venda com 12 meses de manutenção é defensável.
"""


per_condo_md = f"""# Proposta Comercial | Valores por Condomínio

## {PRODUCT_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## 1. Estrutura

Modelo de licença de uso por condomínio, com implantação unitária e mensalidade dimensionada pela faixa de unidades.

## 2. Implantação por condomínio

- {PER_CONDO_IMPLANT}

## 3. Faixas sugeridas

| Faixa | Mensalidade sugerida | Leitura de valor |
| --- | --- | --- |
""" + "\n".join(
    f"| {faixa} | {mensalidade} | {leitura} |" for faixa, mensalidade, leitura in PER_CONDO_TIERS
) + f"""

## 4. Leitura comercial

Essa estrutura permite vender a mesma solução para condomínios de portes diferentes sem forçar a contratação de uma carteira inteira logo na entrada.

## 5. Observação comercial

Essa estrutura mantém coerência com o posicionamento premium da solução e permite negociação gradual sem descaracterizar a proposta de valor.
"""


def build_license_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Proposta Comercial | Licença de Uso",
        "Modelo SaaS recomendado para contratação do App Condo Darly com operação contínua, suporte funcional e infraestrutura inclusa.",
    )
    pdf.section("Estrutura da proposta")
    pdf.paragraph(f"Escopo base: {TARGET_SCOPE}.")
    for line in [
        "licença de uso da plataforma web e app",
        "suporte funcional e manutenção corretiva",
        "hospedagem e operação incluídas",
        "evoluções leves e ajustes incrementais",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Investimento")
    pdf.key_value_grid(
        [
            ("Implantação por condomínio", LICENSE_IMPLANT),
            ("Referência por unidade", LICENSE_UNIT_PRICE),
            ("Modelo de cobrança", LICENSE_BILLING_MODEL),
            ("Excedente", LICENSE_OVERAGE),
        ]
    )
    pdf.section("Faixas sugeridas")
    pdf.table(
        ["Faixa", "Mensalidade", "Leitura"],
        [[faixa, mensalidade, leitura] for faixa, mensalidade, leitura in PER_CONDO_TIERS],
        [120, 120, 212],
    )
    pdf.section("Justificativa")
    pdf.paragraph(
        f"A proposta se posiciona acima de um aplicativo básico de condomínio e dentro de uma faixa premium coerente com o mercado visível de {MARKET_RANGE}."
    )
    pdf.paragraph(
        "O modelo SaaS reduz barreira de entrada, preserva a propriedade intelectual e mantém a evolução do produto sob gestão técnica centralizada."
    )
    return pdf.build()


def build_sale_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Proposta Comercial | Venda da Solução",
        "Modelo de cessão/venda do App Condo Darly com 12 meses de manutenção corretiva, consultoria operacional e apoio de estabilização.",
    )
    pdf.section("Estrutura da proposta")
    for line in [
        "cessão/venda da solução base",
        "12 meses de manutenção corretiva",
        "12 meses de consultoria funcional e técnica",
        "apoio de implantação e estabilização",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Investimento")
    pdf.key_value_grid(
        [
            ("Venda da solução", SALE_PRICE),
            ("Pacote com 1 ano incluso", SALE_FIRST_YEAR),
            ("Custo operacional anual previsto", OPS_YEARLY),
            ("Escopo alvo", TARGET_SCOPE),
        ]
    )
    pdf.section("Leitura comercial")
    pdf.paragraph(
        "Esse modelo faz sentido para clientes que desejam adquirir o ativo tecnológico com um pacote inicial robusto de manutenção e consultoria."
    )
    pdf.paragraph(
        "O preço considera o estágio atual do produto, a complexidade multi-condomínio e o valor operacional já embutido na solução."
    )
    return pdf.build()


def build_comparison_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Comparativo Executivo de Propostas",
        "Visão lado a lado dos modelos de licença de uso e venda da solução, com base em custo operacional previsto e posicionamento de mercado.",
    )
    pdf.section("Resumo")
    pdf.table(
        ["Modelo", "Estrutura", "Valor principal"],
        [
            ["Licença", "Implantação + recorrência por unidade", f"{LICENSE_IMPLANT} + {LICENSE_UNIT_PRICE}"],
            ["Venda", "Ativo + 12 meses", SALE_PRICE],
            ["Venda all-in", "Ativo + 1 ano operacional", SALE_FIRST_YEAR],
        ],
        [96, 180, 176],
    )
    pdf.section("Base econômica")
    pdf.key_value_grid(
        [
            ("Faixa pública de mercado", MARKET_RANGE),
            ("Custo operacional mensal", OPS_MONTHLY),
            ("Custo operacional anual", OPS_YEARLY),
            ("Escopo base", TARGET_SCOPE),
        ]
    )
    pdf.section("Recomendação")
    pdf.paragraph(
        "Para escalar a oferta comercial, a licença de uso é o modelo mais saudável. Para fechamento com maior caixa inicial e cessão do ativo, a venda da solução também é defensável."
    )
    return pdf.build()


def build_per_condo_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Proposta Comercial | Valores por Condomínio",
        "Leitura de contratação unitária do App Condo Darly por condomínio, com implantação e recorrência organizadas por faixa de unidades.",
    )
    pdf.section("Estrutura")
    pdf.paragraph(
        "Modelo de licença de uso por condomínio, indicado para negociação individual com síndicos, administradoras ou carteiras em implantação progressiva."
    )
    pdf.section("Implantação")
    pdf.key_value_grid(
        [
            ("Implantação por condomínio", PER_CONDO_IMPLANT),
            ("Escopo de referência", TARGET_SCOPE),
            ("Modelo", "licença de uso por condomínio"),
        ]
    )
    pdf.section("Faixas sugeridas")
    pdf.table(
        ["Faixa", "Mensalidade", "Leitura"],
        [[faixa, mensalidade, leitura] for faixa, mensalidade, leitura in PER_CONDO_TIERS],
        [120, 120, 212],
    )
    pdf.section("Recomendação")
    pdf.paragraph(
        "Essa proposta é especialmente útil quando a negociação acontece condomínio a condomínio, permitindo crescimento gradual sem abrir mão do posicionamento premium da solução."
    )
    return pdf.build()


def build_license_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Modelo 1 | Licença de uso da solução</h2>
        <p>Proposta de contratação em modelo SaaS, com operação contínua, suporte funcional, manutenção corretiva, hospedagem e atualização incremental inclusos no serviço.</p>
      </article>
      <article class="card half">
        <h2>Escopo base</h2>
        <ul>
          <li>contratação por condomínio</li>
          <li>uso web e app</li>
          <li>suporte funcional</li>
          <li>infraestrutura inclusa</li>
          <li>evoluções leves inclusas</li>
        </ul>
      </article>
      <article class="card half">
        <h2>Draft financeiro</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Implantação</div><div class="value">{LICENSE_IMPLANT}</div></div>
          <div class="kpi"><div class="label">Referência</div><div class="value">{LICENSE_UNIT_PRICE}</div></div>
          <div class="kpi"><div class="label">Cobrança</div><div class="value">{LICENSE_BILLING_MODEL}</div></div>
          <div class="kpi"><div class="label">Escopo</div><div class="value">por condomínio</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Faixas sugeridas por condomínio</h2>
        <table>
          <thead><tr><th>Faixa de unidades</th><th>Mensalidade</th><th>Leitura de valor</th></tr></thead>
          <tbody>
            {''.join(f'<tr><td>{faixa}</td><td>{mensalidade}</td><td>{leitura}</td></tr>' for faixa, mensalidade, leitura in PER_CONDO_TIERS)}
          </tbody>
        </table>
      </article>
      <article class="card">
        <h2>Justificativa comercial</h2>
        <table>
          <thead><tr><th>Base</th><th>Leitura</th></tr></thead>
          <tbody>
            <tr><td>Mercado público</td><td>Faixa visível entre {MARKET_RANGE} para soluções condominiais de recorrência.</td></tr>
            <tr><td>Posicionamento do produto</td><td>Solução premium-operacional, acima de um app simples de comunicados.</td></tr>
            <tr><td>Vantagem do modelo</td><td>Menor barreira de entrada para o cliente, leitura clara por condomínio e melhor retenção de propriedade intelectual para a TechUser.</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card">
        <div class="callout">
          <strong>Recomendação</strong>
          <p>Este é o modelo comercial mais indicado para escala, previsibilidade financeira e evolução contínua do produto sem transferir o ativo tecnológico.</p>
        </div>
      </article>
    </section>
    """
    return proposal_shell(
        "Proposta Comercial | Licença de Uso",
        "Modelo de contratação recomendado para licenciamento recorrente do App Condo Darly, com base em custo operacional previsto e posicionamento premium-operacional no mercado condominial.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_sale_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Modelo 2 | Venda da solução com 12 meses de manutenção e consultoria</h2>
        <p>Proposta voltada a clientes que desejam adquirir o ativo tecnológico, com um primeiro ciclo de operação assistida, manutenção corretiva e consultoria funcional/técnica.</p>
      </article>
      <article class="card half">
        <h2>Escopo incluído</h2>
        <ul>
          <li>cessão da solução base</li>
          <li>12 meses de manutenção corretiva</li>
          <li>12 meses de consultoria operacional e técnica</li>
          <li>apoio de implantação e estabilização</li>
        </ul>
      </article>
      <article class="card half">
        <h2>Draft financeiro</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Venda</div><div class="value">{SALE_PRICE}</div></div>
          <div class="kpi"><div class="label">Pacote all-in</div><div class="value">{SALE_FIRST_YEAR}</div></div>
          <div class="kpi"><div class="label">Operação anual</div><div class="value">{OPS_YEARLY}</div></div>
          <div class="kpi"><div class="label">Escopo</div><div class="value">10 condos</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Leitura comercial</h2>
        <table>
          <thead><tr><th>Critério</th><th>Leitura</th></tr></thead>
          <tbody>
            <tr><td>Entrada financeira</td><td>Maior investimento inicial, compensado por cessão do ativo e apoio operacional por 12 meses.</td></tr>
            <tr><td>Perfil ideal</td><td>Cliente que busca autonomia patrimonial e está disposto a investir em uma base própria.</td></tr>
            <tr><td>Base de custo</td><td>O custo operacional estimado da solução continua em {OPS_MONTHLY}, com referência anual de {OPS_YEARLY}.</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card">
        <div class="callout">
          <strong>Recomendação</strong>
          <p>Este modelo é defensável para clientes que querem adquirir a solução como ativo. Comercialmente, ele funciona melhor quando o escopo inclui manutenção e consultoria do primeiro ano.</p>
        </div>
      </article>
    </section>
    """
    return proposal_shell(
        "Proposta Comercial | Venda da Solução",
        "Modelo de cessão/venda do App Condo Darly com 12 meses de manutenção e consultoria, calibrado sobre o custo operacional previsto e o estágio atual do produto.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_comparison_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Comparativo executivo dos dois modelos</h2>
        <p>Os dois modelos são comercialmente defensáveis. A escolha depende do perfil do cliente, da estratégia comercial e do equilíbrio desejado entre recorrência e caixa inicial.</p>
      </article>
      <article class="card">
        <table>
          <thead><tr><th>Modelo</th><th>Investimento</th><th>Perfil ideal</th><th>Leitura</th></tr></thead>
          <tbody>
            <tr><td>Licença de uso</td><td>{LICENSE_IMPLANT} + {LICENSE_UNIT_PRICE}</td><td>Cliente que busca previsibilidade</td><td>Melhor para retenção, escala e evolução contínua.</td></tr>
            <tr><td>Venda da solução</td><td>{SALE_PRICE}</td><td>Cliente que busca ativo próprio</td><td>Melhor para caixa inicial e cessão patrimonial.</td></tr>
            <tr><td>Venda all-in</td><td>{SALE_FIRST_YEAR}</td><td>Cliente que quer primeiro ano estabilizado</td><td>Modelo mais simples para contratação completa.</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Base econômica</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Mercado</div><div class="value">{MARKET_RANGE}</div></div>
          <div class="kpi"><div class="label">Custo mensal</div><div class="value">{OPS_MONTHLY}</div></div>
          <div class="kpi"><div class="label">Custo anual</div><div class="value">{OPS_YEARLY}</div></div>
          <div class="kpi"><div class="label">Escopo base</div><div class="value">{TARGET_SCOPE}</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Recomendação final</h2>
        <p><strong>Para produto recorrente:</strong> a licença de uso é o modelo mais saudável.</p>
        <p><strong>Para fechamento sob aquisição:</strong> a venda com 12 meses de manutenção e consultoria é um formato forte.</p>
      </article>
      <article class="card">
        <div class="actions">
          <a class="btn primary" href="proposta-licenca-uso-techuser.html">Abrir proposta de licença</a>
          <a class="btn secondary" href="proposta-venda-solucao-techuser.html">Abrir proposta de venda</a>
        </div>
      </article>
    </section>
    """
    return proposal_shell(
        "Comparativo Executivo de Propostas",
        "Comparativo comercial dos modelos de licença de uso e venda da solução, com draft financeiro e leitura estratégica para negociação com o cliente.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_per_condo_html() -> str:
    rows = "".join(
        f"<tr><td>{faixa}</td><td>{mensalidade}</td><td>{leitura}</td></tr>"
        for faixa, mensalidade, leitura in PER_CONDO_TIERS
    )
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Proposta separada por condomínio</h2>
        <p>Material comercial criado para negociação unitária por condomínio, útil quando o cliente deseja contratar a solução de forma gradual ou comparar a viabilidade por porte de empreendimento.</p>
      </article>
      <article class="card half">
        <h2>Implantação por condomínio</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Implantação</div><div class="value">{PER_CONDO_IMPLANT}</div></div>
          <div class="kpi"><div class="label">Modelo</div><div class="value">Licença unitária</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Uso recomendado</h2>
        <ul>
          <li>negociação condomínio a condomínio</li>
          <li>carteiras em implantação progressiva</li>
          <li>cliente que quer entrar com menor compromisso inicial</li>
        </ul>
      </article>
      <article class="card">
        <h2>Faixas sugeridas</h2>
        <table>
          <thead><tr><th>Faixa de unidades</th><th>Mensalidade</th><th>Leitura de valor</th></tr></thead>
          <tbody>
            {rows}
          </tbody>
        </table>
      </article>
      <article class="card">
        <div class="callout">
          <strong>Leitura comercial</strong>
          <p>Essa tabela não substitui a proposta de carteira. Ela funciona como material tático para venda unitária, simplificando a negociação conforme o porte de cada condomínio.</p>
        </div>
      </article>
    </section>
    """
    return proposal_shell(
        "Proposta Comercial | Valores por Condomínio",
        "Tabela comercial do App Condo Darly organizada por faixa de unidades, para negociação unitária por condomínio com base no custo operacional já previsto.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_index_html() -> str:
    body = """
    <section class="grid">
      <article class="card">
        <h2>Central de propostas comerciais</h2>
        <p>Materiais formais de proposta comercial do App Condo Darly, com dois modelos de contratação e um comparativo executivo para facilitar negociação e tomada de decisão.</p>
      </article>
      <article class="card half">
        <h2>Modelos disponíveis</h2>
        <ol>
          <li>licença de uso da solução</li>
          <li>venda da solução com 12 meses de manutenção e consultoria</li>
          <li>comparativo executivo dos dois modelos</li>
        </ol>
      </article>
      <article class="card half">
        <h2>Arquivos</h2>
        <table>
          <thead><tr><th>Material</th><th>Formato</th><th>Arquivo</th></tr></thead>
          <tbody>
            <tr><td>Proposta de licença</td><td>HTML</td><td><a href="proposta-licenca-uso-techuser.html">abrir</a></td></tr>
            <tr><td>Proposta de licença</td><td>PDF</td><td><a href="proposta-licenca-uso-techuser.pdf">baixar</a></td></tr>
            <tr><td>Proposta de venda</td><td>HTML</td><td><a href="proposta-venda-solucao-techuser.html">abrir</a></td></tr>
            <tr><td>Proposta de venda</td><td>PDF</td><td><a href="proposta-venda-solucao-techuser.pdf">baixar</a></td></tr>
            <tr><td>Valores por condomínio</td><td>HTML</td><td><a href="proposta-por-condominio-techuser.html">abrir</a></td></tr>
            <tr><td>Valores por condomínio</td><td>PDF</td><td><a href="proposta-por-condominio-techuser.pdf">baixar</a></td></tr>
            <tr><td>Comparativo executivo</td><td>HTML</td><td><a href="comparativo-propostas-techuser.html">abrir</a></td></tr>
            <tr><td>Comparativo executivo</td><td>PDF</td><td><a href="comparativo-propostas-techuser.pdf">baixar</a></td></tr>
          </tbody>
        </table>
      </article>
    </section>
    """
    return proposal_shell(
        "Central de Propostas Comerciais",
        "Porta de entrada dos materiais comerciais do App Condo Darly, com propostas formais e comparativo de modelos de contratação.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    files = {
        OUT_DIR / "proposta-licenca-uso-techuser.md": license_md,
        OUT_DIR / "proposta-licenca-uso-techuser.html": build_license_html(),
        OUT_DIR / "proposta-venda-solucao-techuser.md": sale_md,
        OUT_DIR / "proposta-venda-solucao-techuser.html": build_sale_html(),
        OUT_DIR / "proposta-por-condominio-techuser.md": per_condo_md,
        OUT_DIR / "proposta-por-condominio-techuser.html": build_per_condo_html(),
        OUT_DIR / "comparativo-propostas-techuser.md": comparison_md,
        OUT_DIR / "comparativo-propostas-techuser.html": build_comparison_html(),
        OUT_DIR / "central-propostas-comerciais-techuser.html": build_index_html(),
    }
    for path, content in files.items():
        path.write_text(content, encoding="utf-8")

    (OUT_DIR / "proposta-licenca-uso-techuser.pdf").write_bytes(build_license_pdf())
    (OUT_DIR / "proposta-venda-solucao-techuser.pdf").write_bytes(build_sale_pdf())
    (OUT_DIR / "proposta-por-condominio-techuser.pdf").write_bytes(build_per_condo_pdf())
    (OUT_DIR / "comparativo-propostas-techuser.pdf").write_bytes(build_comparison_pdf())

    for path in [
        OUT_DIR / "proposta-licenca-uso-techuser.md",
        OUT_DIR / "proposta-licenca-uso-techuser.html",
        OUT_DIR / "proposta-licenca-uso-techuser.pdf",
        OUT_DIR / "proposta-venda-solucao-techuser.md",
        OUT_DIR / "proposta-venda-solucao-techuser.html",
        OUT_DIR / "proposta-venda-solucao-techuser.pdf",
        OUT_DIR / "proposta-por-condominio-techuser.md",
        OUT_DIR / "proposta-por-condominio-techuser.html",
        OUT_DIR / "proposta-por-condominio-techuser.pdf",
        OUT_DIR / "comparativo-propostas-techuser.md",
        OUT_DIR / "comparativo-propostas-techuser.html",
        OUT_DIR / "comparativo-propostas-techuser.pdf",
        OUT_DIR / "central-propostas-comerciais-techuser.html",
    ]:
        print(path)


if __name__ == "__main__":
    main()
