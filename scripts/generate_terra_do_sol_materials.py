#!/usr/bin/env python3
from __future__ import annotations

from datetime import date
from pathlib import Path
import base64
import mimetypes
import sys

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import generate_investor_cost_report as base

OUT_DIR = ROOT / "docs" / "relatorios"
REPORT_DATE = date(2026, 3, 9)
CONDO_NAME = "Condomínio Terra do Sol"
CLIENT_NAME = "Darly Leal"
UNITS = 329
LICENSE_PER_UNIT = 6.50
STANDARD_IMPLANT_BRL = 3900.0
ASSEMBLY_BONUS_BRL = STANDARD_IMPLANT_BRL
ASSEMBLY_IMPLANT_BRL = 0.0
FX_USD_BRL = 5.24

AWS_MONTHLY_USD = 119.57
AWS_MONTHLY_BRL = round(AWS_MONTHLY_USD * FX_USD_BRL, 2)
TWILIO_MONTHLY_USD = 4.20
TWILIO_MONTHLY_BRL = round(TWILIO_MONTHLY_USD * FX_USD_BRL, 2)
DOMAIN_MONTHLY_BRL = round(40.0 / 12.0, 2)
TOTAL_OPERATIONAL_BRL = round(AWS_MONTHLY_BRL + TWILIO_MONTHLY_BRL + DOMAIN_MONTHLY_BRL, 2)

SCREENSHOTS_DIR = ROOT / "docs" / "apresentacoes" / "assets" / "screenshots"


def brl(value: float) -> str:
    return f"R$ {value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def usd(value: float) -> str:
    return f"US$ {value:,.2f}"


def image_data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "image/png"
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def shot(name: str) -> str:
    return image_data_uri(SCREENSHOTS_DIR / name)


def shell(title: str, subtitle: str, body: str, nav_html: str = "") -> str:
    return base.html_shell(title, subtitle, body, nav_html=nav_html)


class TerraProposalPDFWriter(base.PDFWriter):
    def title(self, title: str, subtitle: str) -> None:
        self.ensure(180)
        self.rect(self.margin_x, self.height - 250, self.width - self.margin_x * 2, 160, fill=(0.95, 0.97, 1.0), stroke=(0.8, 0.87, 0.96))
        self.rect(self.margin_x + 24, self.height - 158, 34, 34, fill=(0.06, 0.30, 0.51), stroke=(0.06, 0.30, 0.51))
        self.text(self.margin_x + 33, self.height - 146, "A", font="F2", size=16, color=(1, 1, 1))
        self.text(self.margin_x + 70, self.height - 140, title, font="F2", size=22, color=(0.05, 0.18, 0.35))
        for idx, line in enumerate(base.wrap(subtitle, width=62)):
            self.text(self.margin_x + 24, self.height - 176 - idx * 18, line, size=12, color=(0.20, 0.25, 0.33))
        self.text(self.margin_x + 24, self.height - 222, f"Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}", size=11, color=(0.35, 0.35, 0.35))
        self.y = self.height - 290


MORADOR_SHOTS = [
    ("morador-dashboard.png", "Dashboard do morador", "Centraliza avisos, atalhos, contatos e visão geral do condomínio."),
    ("morador-ocorrencias.png", "Central de ocorrências", "Registro e acompanhamento estruturado de problemas e atendimentos."),
    ("morador-ouvidoria.png", "Ouvidoria e sugestões", "Canal formal para demandas, sugestões e retorno administrativo."),
    ("morador-avisos.png", "Avisos do morador", "Troca de avisos e circulação de informações relevantes entre moradores."),
    ("morador-anuncios.png", "Publicidade e informações", "Espaço para anúncios, utilidade pública e informações complementares."),
]

ADMIN_SHOTS = [
    ("admin-dashboard.png", "Dashboard da síndica", "Visão operacional do condomínio com indicadores, atalhos e gestão central."),
    ("admin-comunicados.png", "Comunicados", "Publicação de mensagens oficiais para os moradores."),
    ("admin-usuarios.png", "Gestão de usuários", "Controle de moradores, zeladores e acessos administrativos."),
    ("admin-ocorrencias.png", "Ocorrências", "Tratamento das demandas abertas pelos moradores com rastreabilidade."),
    ("admin-ouvidoria.png", "Ouvidoria", "Fila estruturada de solicitações, respostas e acompanhamento."),
    ("admin-zeladoria.png", "Zeladoria e rotinas", "Criação de rotinas, tarefas e acompanhamento da execução com evidência."),
]


def build_terra_cost_md() -> str:
    return f"""# Relatório de custo operacional | {CONDO_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## Premissas

- condomínio único
- {UNITS} unidades
- arquitetura atual: Amplify Frontend + ECS API + RDS PostgreSQL + ALB + NAT + SES
- mensageria externa de referência: Twilio/WhatsApp para alertas críticos e notificações selecionadas
- câmbio de trabalho: {brl(FX_USD_BRL)}

## Estrutura técnica de custo

| Bloco | Referência | Valor |
| --- | --- | ---: |
| AWS | infraestrutura principal do app | {usd(AWS_MONTHLY_USD)} / {brl(AWS_MONTHLY_BRL)} |
| Twilio/WhatsApp | ~500 mensagens críticas/mês | {usd(TWILIO_MONTHLY_USD)} / {brl(TWILIO_MONTHLY_BRL)} |
| Domínio | rateio mensal equivalente | {brl(DOMAIN_MONTHLY_BRL)} |
| **Custo operacional estimado** |  | **{brl(TOTAL_OPERATIONAL_BRL)}** |

## Leitura prática

- licença sugerida: {brl(LICENSE_PER_UNIT)} por unidade
- esta leitura serve para apoiar a formação de preço, não como composição obrigatória de repasse
- a consolidação final pode ser feita pela administração conforme a política comercial adotada

## Observações

- o custo operacional é uma estimativa técnica, não uma composição obrigatória de repasse ao cliente
- Twilio/WhatsApp pode ser reduzido se a operação priorizar push e e-mail como canais padrão
- a maior pressão estrutural de custo continua em NAT Gateway e RDS

## Fontes

- AWS Fargate pricing: https://aws.amazon.com/fargate/pricing/
- AWS Elastic Load Balancing pricing: https://aws.amazon.com/elasticloadbalancing/pricing/
- AWS VPC pricing: https://aws.amazon.com/vpc/pricing/
- AWS Route 53 pricing: https://aws.amazon.com/route53/pricing/
- AWS SES pricing: https://aws.amazon.com/ses/pricing/
- Twilio WhatsApp pricing: https://www.twilio.com/en-us/whatsapp/pricing/br
- WhatsApp Business Platform pricing: https://business.whatsapp.com/products/platform-pricing
"""


def build_terra_cost_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Custo operacional previsto para {CONDO_NAME}</h2>
        <p>Estimativa técnica de operação da solução considerando {UNITS} unidades, a arquitetura atual na AWS e uma camada enxuta de mensageria externa para alertas de alto valor operacional.</p>
      </article>
      <article class="card half">
        <h2>Premissas de operação</h2>
        <ul>
          <li>frontend publicado no Amplify</li>
          <li>API em ECS Fargate</li>
          <li>RDS PostgreSQL single-AZ para condomínio único</li>
          <li>Twilio/WhatsApp apenas para mensagens críticas e lembretes selecionados</li>
          <li>câmbio de trabalho: {brl(FX_USD_BRL)}</li>
        </ul>
      </article>
      <article class="card half">
        <h2>Estrutura técnica de custo</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">AWS</div><div class="value">{brl(AWS_MONTHLY_BRL)}</div></div>
          <div class="kpi"><div class="label">Twilio/WhatsApp</div><div class="value">{brl(TWILIO_MONTHLY_BRL)}</div></div>
          <div class="kpi"><div class="label">Domínio</div><div class="value">{brl(DOMAIN_MONTHLY_BRL)}</div></div>
          <div class="kpi"><div class="label">Total técnico</div><div class="value">{brl(TOTAL_OPERATIONAL_BRL)}</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Leitura econômica para a oferta</h2>
        <table>
          <thead><tr><th>Indicador</th><th>Valor</th></tr></thead>
          <tbody>
            <tr><td>Unidades</td><td>{UNITS}</td></tr>
            <tr><td>Licença sugerida por unidade</td><td>{brl(LICENSE_PER_UNIT)}</td></tr>
            <tr><td>Licença sugerida por unidade</td><td>{brl(LICENSE_PER_UNIT)}</td></tr>
            <tr><td>Uso recomendado</td><td>Base para formação de preço comercial</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card">
        <div class="callout">
          <strong>Leitura pragmática</strong>
          <p>O custo técnico estimado da operação do Terra do Sol funciona como base de precificação e apoio comercial. A consolidação final pode ser ajustada pela administração conforme a estratégia de negociação adotada.</p>
        </div>
      </article>
    </section>
    """
    return shell(
        f"Custo Operacional | {CONDO_NAME}",
        f"Estimativa técnica de operação para {UNITS} unidades, usando a arquitetura atual do App Condo Darly em AWS e mensageria externa de referência.",
        body,
        nav_html='<div class="topnav"><a href="central-terra-do-sol-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_terra_cost_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        f"Custo Operacional | {CONDO_NAME}",
        f"Estimativa técnica de operação para {UNITS} unidades na arquitetura atual do App Condo Darly.",
    )
    pdf.section("Premissas")
    for line in [
        "frontend no Amplify",
        "API em ECS Fargate",
        "RDS PostgreSQL single-AZ para o condomínio",
        "Twilio/WhatsApp usado apenas em mensagens críticas",
        f"câmbio de trabalho: {brl(FX_USD_BRL)}",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Estrutura técnica")
    pdf.key_value_grid(
        [
            ("AWS", f"{usd(AWS_MONTHLY_USD)} / {brl(AWS_MONTHLY_BRL)}"),
            ("Twilio/WhatsApp", f"{usd(TWILIO_MONTHLY_USD)} / {brl(TWILIO_MONTHLY_BRL)}"),
            ("Domínio", brl(DOMAIN_MONTHLY_BRL)),
            ("Total técnico", brl(TOTAL_OPERATIONAL_BRL)),
        ]
    )
    pdf.section("Leitura econômica")
    pdf.key_value_grid(
        [
            ("Unidades", str(UNITS)),
            ("Licença sugerida por unidade", brl(LICENSE_PER_UNIT)),
            ("Licença sugerida por unidade", brl(LICENSE_PER_UNIT)),
            ("Uso recomendado", "Base para formação de preço comercial"),
        ]
    )
    return pdf.build()


def build_terra_presentation_md() -> str:
    return f"""# Apresentação funcional | {CONDO_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## Objetivo

Apresentar, de forma simples, como o App Condo Darly organiza a rotina do {CONDO_NAME}, segmentando as telas por perfil de acesso.

## Perfis destacados

- Morador
- Síndica/Administração
- Zeladoria

## Mensagem central

O valor da solução está em centralizar comunicação, atendimento, execução, histórico e acompanhamento em um único ambiente web e mobile, reduzindo ruído operacional e elevando a percepção de organização do condomínio.
"""


def build_terra_presentation_html() -> str:
    morador_cards = "".join(
        f"""
        <article class="card half">
          <h3>{title}</h3>
          <img src="{shot(filename)}" alt="{title}" style="width:100%; border-radius:16px; border:1px solid #d7dfeb; margin:12px 0;">
          <p>{desc}</p>
        </article>
        """
        for filename, title, desc in MORADOR_SHOTS
    )
    admin_cards = "".join(
        f"""
        <article class="card half">
          <h3>{title}</h3>
          <img src="{shot(filename)}" alt="{title}" style="width:100%; border-radius:16px; border:1px solid #d7dfeb; margin:12px 0;">
          <p>{desc}</p>
        </article>
        """
        for filename, title, desc in ADMIN_SHOTS
    )
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Visão geral da solução para o {CONDO_NAME}</h2>
        <p>O App Condo Darly foi organizado para que cada perfil visualize apenas o que faz sentido na sua rotina. Isso reduz ruído, melhora a comunicação e dá previsibilidade operacional para moradores, síndica e zeladoria.</p>
      </article>
      <article class="card">
        <h2>Perfil Morador</h2>
        <p>O morador acessa informações do condomínio, canais de contato, mural de avisos, ocorrências, ouvidoria, reservas e comunicação organizada com a administração.</p>
      </article>
      {morador_cards}
      <article class="card">
        <h2>Perfil Síndica / Administração</h2>
        <p>A gestão administrativa concentra indicadores, comunicados, usuários, atendimento, zeladoria e resposta ao morador em uma única operação rastreável.</p>
      </article>
      {admin_cards}
      <article class="card half">
        <h2>Perfil Zeladoria</h2>
        <img src="{shot('admin-zeladoria.png')}" alt="Zeladoria" style="width:100%; border-radius:16px; border:1px solid #d7dfeb; margin:12px 0;">
        <p>A zeladoria recebe rotinas e tarefas operacionais com status claro, evidência por câmera e histórico de execução para suporte à síndica.</p>
      </article>
      <article class="card half">
        <h2>Valor prático para o Terra do Sol</h2>
        <ul>
          <li>mais previsibilidade na comunicação com moradores</li>
          <li>menos dependência de mensagens dispersas</li>
          <li>mais rastreabilidade de atendimentos e tarefas</li>
          <li>mais percepção de organização e resposta da gestão</li>
        </ul>
      </article>
    </section>
    """
    return shell(
        f"Apresentação funcional | {CONDO_NAME}",
        f"Material de apresentação simples com as telas principais do App Condo Darly, separado por perfis de acesso e focado no valor prático para o {CONDO_NAME}.",
        body,
        nav_html='<div class="topnav"><a href="central-terra-do-sol-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_terra_presentation_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        f"Apresentação funcional | {CONDO_NAME}",
        "Resumo executivo das funcionalidades do App Condo Darly por perfil de acesso.",
    )
    pdf.section("Perfis e valor")
    pdf.table(
        ["Perfil", "Valor principal"],
        [
            ["Morador", "Informação centralizada, ocorrências, ouvidoria, avisos e contato administrativo."],
            ["Síndica/Administração", "Gestão do condomínio com indicadores, comunicados, usuários e atendimento."],
            ["Zeladoria", "Execução de rotinas e tarefas com evidência e histórico operacional."],
        ],
        [130, 326],
    )
    pdf.section("Mensagem central")
    pdf.paragraph(
        f"O App Condo Darly organiza comunicação, execução e atendimento no {CONDO_NAME}, reduzindo ruído operacional e fortalecendo a percepção de gestão para moradores e administração."
    )
    return pdf.build()


def build_terra_offer_md() -> str:
    return f"""# Proposta de licença | {CONDO_NAME}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

## Modelo proposto

- licença de uso da solução
- cobrança por unidade
- valor de referência: {brl(LICENSE_PER_UNIT)} por unidade

## Cálculo da proposta

- unidades do condomínio: {UNITS}
- modelo de cobrança: licença por unidade
- consolidação final: sob critério da administração

## Implantação

- implantação padrão: {brl(STANDARD_IMPLANT_BRL)}
- bônus comercial para o {CONDO_NAME}: implantação bonificada em {brl(ASSEMBLY_BONUS_BRL)}, condicionada à aprovação em assembleia

## Observação comercial

Essa proposta foi estruturada para facilitar a leitura por unidade, evitando apresentar um valor consolidado agressivo logo na abertura da negociação.
"""


def build_terra_offer_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Proposta comercial por licença | {CONDO_NAME}</h2>
        <p>Modelo de contratação orientado por unidade, com leitura simples para assembleia e para aprovação comercial no condomínio.</p>
      </article>
      <article class="card half">
        <h2>Cálculo da licença</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Unidades</div><div class="value">{UNITS}</div></div>
          <div class="kpi"><div class="label">Valor por unidade</div><div class="value">{brl(LICENSE_PER_UNIT)}</div></div>
          <div class="kpi"><div class="label">Implantação</div><div class="value">{brl(ASSEMBLY_IMPLANT_BRL)}</div></div>
          <div class="kpi"><div class="label">Modelo</div><div class="value">Por unidade</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Bônus comercial</h2>
        <div class="callout">
          <p><strong>Implantação padrão:</strong> {brl(STANDARD_IMPLANT_BRL)}</p>
          <p><strong>Bônus Terra do Sol:</strong> implantação bonificada em {brl(ASSEMBLY_BONUS_BRL)}, condicionada à aprovação da contratação em assembleia.</p>
        </div>
      </article>
      <article class="card">
        <h2>Leitura para aprovação</h2>
        <table>
          <thead><tr><th>Item</th><th>Valor</th></tr></thead>
          <tbody>
            <tr><td>Licença por unidade</td><td>{brl(LICENSE_PER_UNIT)}</td></tr>
            <tr><td>Modelo de cobrança</td><td>Licença por unidade</td></tr>
            <tr><td>Implantação em condição padrão</td><td>{brl(STANDARD_IMPLANT_BRL)}</td></tr>
            <tr><td>Implantação na condição bonificada</td><td>{brl(ASSEMBLY_IMPLANT_BRL)}</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card">
        <div class="callout">
          <strong>Estratégia comercial</strong>
          <p>O modelo por unidade deixa a proposta mais previsível e mais fácil de ser defendida em assembleia. A bonificação de implantação funciona como incentivo claro para aprovação, deixando a consolidação final sob critério da administração.</p>
        </div>
      </article>
    </section>
    """
    html = shell(
        f"Proposta de licença | {CONDO_NAME}",
        f"Proposta comercial simples para o {CONDO_NAME}, baseada em {brl(LICENSE_PER_UNIT)} por unidade e bonificação de implantação condicionada à aprovação em assembleia.",
        body,
        nav_html='<div class="topnav"><a href="central-terra-do-sol-techuser.html">Voltar para a tela principal</a></div>',
    )
    html = html.replace(f'<div class="pill">Investidor: {base.INVESTOR_NAME}</div>\n', "")
    html = html.replace('        <div class="pill">Preparado para investidor</div>\n', "")
    return html


def build_terra_offer_pdf() -> bytes:
    pdf = TerraProposalPDFWriter()
    pdf.new_page()
    pdf.title(
        f"Proposta de licença | {CONDO_NAME}",
        f"Modelo de contratação por unidade para o {CONDO_NAME}, com implantação bonificada condicionada à aprovação em assembleia.",
    )
    pdf.section("Cálculo da proposta")
    pdf.key_value_grid(
        [
            ("Unidades", str(UNITS)),
            ("Valor por unidade", brl(LICENSE_PER_UNIT)),
            ("Modelo", "Licença por unidade"),
        ]
    )
    pdf.section("Implantação")
    pdf.key_value_grid(
        [
            ("Implantação padrão", brl(STANDARD_IMPLANT_BRL)),
            ("Bônus Terra do Sol", brl(ASSEMBLY_BONUS_BRL)),
            ("Condição final em assembleia", brl(ASSEMBLY_IMPLANT_BRL)),
        ]
    )
    pdf.section("Mensagem comercial")
    pdf.paragraph(
        "A proposta foi construída para facilitar a leitura do valor por unidade e reduzir atrito em assembleia, deixando a consolidação final sob critério da administração."
    )
    return pdf.build()


def build_terra_index_html() -> str:
    body = """
    <section class="grid">
      <article class="card">
        <h2>Central Terra do Sol</h2>
        <p>Pacote específico preparado para o Condomínio Terra do Sol, reunindo apresentação funcional por perfil, relatório técnico de custo operacional e proposta comercial por licença.</p>
      </article>
      <article class="card half">
        <h2>Materiais disponíveis</h2>
        <table>
          <thead><tr><th>Material</th><th>Formato</th><th>Acesso</th></tr></thead>
          <tbody>
            <tr><td>Apresentação funcional por perfil</td><td>HTML</td><td><a href="apresentacao-terra-do-sol-techuser.html">abrir</a></td></tr>
            <tr><td>Apresentação funcional por perfil</td><td>PDF</td><td><a href="apresentacao-terra-do-sol-techuser.pdf">baixar</a></td></tr>
            <tr><td>Custo operacional</td><td>HTML</td><td><a href="relatorio-custo-operacional-terra-do-sol-techuser.html">abrir</a></td></tr>
            <tr><td>Custo operacional</td><td>PDF</td><td><a href="relatorio-custo-operacional-terra-do-sol-techuser.pdf">baixar</a></td></tr>
            <tr><td>Proposta por licença</td><td>HTML</td><td><a href="proposta-terra-do-sol-licenca-techuser.html">abrir</a></td></tr>
            <tr><td>Proposta por licença</td><td>PDF</td><td><a href="proposta-terra-do-sol-licenca-techuser.pdf">baixar</a></td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Mensagem executiva</h2>
        <p>O material foi separado para que o Terra do Sol consiga enxergar a solução em três camadas claras: valor funcional, custo operacional interno e proposta comercial para deliberação em assembleia.</p>
      </article>
    </section>
    """
    return shell(
        f"Central Terra do Sol | {CONDO_NAME}",
        f"Central específica do {CONDO_NAME}, com os materiais preparados para apresentação funcional, leitura de custo técnico e proposta comercial por licença.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files = {
        OUT_DIR / "relatorio-custo-operacional-terra-do-sol-techuser.md": build_terra_cost_md(),
        OUT_DIR / "relatorio-custo-operacional-terra-do-sol-techuser.html": build_terra_cost_html(),
        OUT_DIR / "apresentacao-terra-do-sol-techuser.md": build_terra_presentation_md(),
        OUT_DIR / "apresentacao-terra-do-sol-techuser.html": build_terra_presentation_html(),
        OUT_DIR / "proposta-terra-do-sol-licenca-techuser.md": build_terra_offer_md(),
        OUT_DIR / "proposta-terra-do-sol-licenca-techuser.html": build_terra_offer_html(),
        OUT_DIR / "central-terra-do-sol-techuser.html": build_terra_index_html(),
    }
    for path, content in files.items():
        path.write_text(content, encoding="utf-8")

    (OUT_DIR / "relatorio-custo-operacional-terra-do-sol-techuser.pdf").write_bytes(build_terra_cost_pdf())
    (OUT_DIR / "apresentacao-terra-do-sol-techuser.pdf").write_bytes(build_terra_presentation_pdf())
    (OUT_DIR / "proposta-terra-do-sol-licenca-techuser.pdf").write_bytes(build_terra_offer_pdf())

    for path in sorted(files):
        print(path)
    print(OUT_DIR / "relatorio-custo-operacional-terra-do-sol-techuser.pdf")
    print(OUT_DIR / "apresentacao-terra-do-sol-techuser.pdf")
    print(OUT_DIR / "proposta-terra-do-sol-licenca-techuser.pdf")


if __name__ == "__main__":
    main()
