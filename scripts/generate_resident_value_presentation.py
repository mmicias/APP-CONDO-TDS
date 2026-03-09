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
REPORT_DATE = date(2026, 3, 8)
AUDIENCE = "Moradores do condomínio"
TITLE_PREFIX = "Apresentação ao Morador"


def resident_shell(title: str, subtitle: str, body: str, nav_html: str = "") -> str:
    html = base.html_shell(title, subtitle, body, nav_html=nav_html)
    html = html.replace(f"Investidor: {base.INVESTOR_NAME}", f"Público: {AUDIENCE}")
    html = html.replace("Preparado para investidor", "Apresentação institucional")
    return html


resident_detailed_md = f"""# Apresentação ao Morador

## App Condo Darly

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

Público: {AUDIENCE}

## 1. O que o aplicativo entrega para o morador

O App Condo Darly foi pensado para organizar a experiência do morador em um único lugar. Em vez de depender de conversas dispersas, grupos desorganizados e falta de histórico, a proposta é centralizar a vida condominial em um ambiente simples, rastreável e acessível pelo celular e pela web.

Na prática, o morador passa a ter em um único aplicativo:
- informações do condomínio,
- comunicação com a administração,
- contato com funcionários e prestadores,
- mural de avisos,
- central de ocorrências,
- ouvidoria e sugestões,
- e informações úteis da cidade.

## 2. Benefícios de centralizar as informações do condomínio

### 2.1 Organização
- informações importantes deixam de ficar perdidas em conversas ou papéis soltos;
- o morador encontra tudo em um único ambiente;
- diminui a dependência de mensagens repetidas.

### 2.2 Transparência
- o morador sabe onde registrar uma demanda;
- a resposta administrativa fica mais clara;
- os avisos passam a ter um ponto oficial de consulta.

### 2.3 Agilidade
- ocorrências e solicitações seguem um fluxo definido;
- a administração responde com mais contexto;
- a comunicação fica menos sujeita a ruído.

## 3. Benefícios de comunicação no ecossistema do condomínio

### Administração
- contato administrativo mais claro;
- menos desencontro de informação;
- histórico das interações.

### Funcionários e zeladoria
- o morador percebe mais organização no atendimento;
- demandas operacionais podem ser tratadas com mais rastreabilidade.

### Prestadores de serviço
- serviços e atividades ficam mais visíveis para a rotina do condomínio;
- gera mais previsibilidade no atendimento.

### Outros moradores
- mural e avisos ajudam a difundir informações relevantes sem depender apenas de grupos informais;
- melhora a convivência ao reduzir ruído e retrabalho de comunicação.

## 4. Recursos percebidos pelo morador

| Recurso | Valor entregue |
| --- | --- |
| Mural de avisos | ponto oficial para comunicados importantes |
| Central de ocorrências | abertura de demandas com histórico |
| Ouvidoria e sugestões | canal estruturado para contribuição e reclamação |
| Contatos administrativos | acesso rápido aos responsáveis |
| Publicidade e parceiros | visibilidade de serviços e ofertas locais |
| Informações da cidade | contatos úteis, clima, utilidade pública e referência local |

## 5. Valor prático no dia a dia

- menos tempo procurando informação;
- menos dúvida sobre com quem falar;
- mais clareza sobre o andamento de uma demanda;
- melhor experiência de comunicação com o condomínio;
- percepção de organização e cuidado na gestão.

## 6. Diferenciais da solução

- acesso web e app;
- login segmentado por perfil;
- visual responsivo;
- modo noturno;
- comunicação estruturada;
- centralização da rotina condominial;
- arquitetura pronta para evolução.

## 7. Mensagem final

O App Condo Darly entrega mais do que conveniência. Ele melhora a experiência do morador ao transformar informações dispersas em um ponto único de acesso, comunicação e acompanhamento, fortalecendo a relação entre moradores e administração.
"""


resident_summary_md = f"""# One Pager Morador

## App Condo Darly

Data: {REPORT_DATE.strftime('%d/%m/%Y')}

Público: {AUDIENCE}

### O que o aplicativo concentra

- avisos do condomínio
- central de ocorrências
- ouvidoria e sugestões
- contatos administrativos
- funcionários e prestadores
- informações e serviços úteis da cidade

### Benefícios principais

- comunicação mais organizada
- informações centralizadas
- mais clareza no atendimento
- menos ruído entre moradores e administração
- experiência mais simples no dia a dia

### Mensagem central

O App Condo Darly centraliza a rotina do condomínio e melhora a comunicação entre moradores, administração e operação, com mais organização, visibilidade e praticidade.
"""


def build_resident_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Apresentação ao Morador",
        "Visão institucional do valor entregue pelo App Condo Darly para o dia a dia do morador, com foco em comunicação, centralização de informações e relacionamento com a administração do condomínio.",
    )
    pdf.section("Mensagem principal")
    pdf.paragraph(
        "O App Condo Darly concentra em um só lugar as informações, os contatos e os canais de atendimento do condomínio, reduzindo ruído e facilitando a vida do morador."
    )
    pdf.section("Benefícios percebidos")
    for line in [
        "Acesso rápido a avisos, ocorrências, ouvidoria e sugestões.",
        "Comunicação mais clara com administração, funcionários e prestadores.",
        "Histórico mais organizado das solicitações e respostas.",
        "Informações úteis da cidade e contatos importantes em um único ambiente.",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Valor por frente")
    pdf.table(
        ["Frente", "Valor entregue"],
        [
            ["Avisos", "Consulta rápida a comunicados oficiais do condomínio."],
            ["Ocorrências", "Registro e acompanhamento estruturado de demandas."],
            ["Ouvidoria e sugestões", "Canal adequado para contribuição, crítica e melhoria."],
            ["Contatos e cidade", "Mais autonomia para encontrar responsáveis e serviços úteis."],
        ],
        [136, 320],
    )
    pdf.section("Conclusão")
    pdf.paragraph(
        "A proposta do aplicativo é simplificar a rotina do morador e melhorar a relação com o condomínio, criando um ambiente único, confiável e mais organizado para informação e atendimento."
    )
    return pdf.build()


def build_resident_html() -> str:
    body = f"""
    <section class=\"grid\">
      <article class=\"card\">
        <h2>Por que centralizar as informações do condomínio</h2>
        <p>O App Condo Darly organiza em um único lugar os avisos, os contatos, as ocorrências, a ouvidoria, os serviços úteis e as informações do dia a dia condominial. O objetivo é reduzir ruído, facilitar o acesso e melhorar a relação entre morador e administração.</p>
      </article>
      <article class=\"card half\">
        <h2>Benefícios diretos para o morador</h2>
        <div class=\"kpis\">
          <div class=\"kpi\"><div class=\"label\">Informação</div><div class=\"value\">1 só lugar</div></div>
          <div class=\"kpi\"><div class=\"label\">Atendimento</div><div class=\"value\">Mais clareza</div></div>
          <div class=\"kpi\"><div class=\"label\">Comunicação</div><div class=\"value\">Menos ruído</div></div>
        </div>
      </article>
      <article class=\"card half\">
        <h2>O que o aplicativo reúne</h2>
        <ul>
          <li>mural de avisos do condomínio</li>
          <li>central de ocorrências</li>
          <li>ouvidoria e sugestões</li>
          <li>contatos administrativos e operacionais</li>
          <li>publicidade e serviços úteis</li>
          <li>informações e contatos da cidade</li>
        </ul>
      </article>
      <article class=\"card half\">
        <h2>Comunicação com a administração</h2>
        <p>O morador passa a ter um canal mais claro para registrar demandas, acompanhar respostas e consultar comunicados oficiais, sem depender apenas de conversas informais ou grupos dispersos.</p>
      </article>
      <article class=\"card half\">
        <h2>Comunicação com funcionários e prestadores</h2>
        <p>Quando a rotina operacional é organizada, o atendimento melhora. O aplicativo ajuda a criar mais visibilidade sobre tarefas, ocorrências e serviços, favorecendo a relação com zeladoria, funcionários e prestadores.</p>
      </article>
      <article class=\"card\">
        <h2>Valor entregue no dia a dia</h2>
        <table>
          <thead><tr><th>Frente</th><th>Benefício prático</th></tr></thead>
          <tbody>
            <tr><td>Avisos</td><td>Mais confiança para consultar o que é oficial e relevante.</td></tr>
            <tr><td>Ocorrências</td><td>Mais organização no registro e retorno de demandas.</td></tr>
            <tr><td>Ouvidoria e sugestões</td><td>Mais espaço para participação estruturada do morador.</td></tr>
            <tr><td>Contatos administrativos</td><td>Mais rapidez para encontrar os responsáveis certos.</td></tr>
            <tr><td>Informações da cidade</td><td>Mais conveniência com contatos e referências úteis do entorno.</td></tr>
          </tbody>
        </table>
      </article>
      <article class=\"card\">
        <div class=\"callout\">
          <strong>Mensagem central</strong>
          <p>O App Condo Darly transforma a experiência do morador ao centralizar a comunicação e as informações do condomínio em um ambiente único, simples e acessível.</p>
        </div>
      </article>
    </section>
    <div class=\"footer\">Material institucional preparado para comunicação com moradores e apresentação do valor percebido da solução.</div>
    """
    return resident_shell(
        f"{TITLE_PREFIX} | App Condo Darly",
        "Benefícios de centralizar informações, comunicação e atendimento em um único aplicativo para o morador.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_resident_one_pager_html() -> str:
    body = f"""
    <section class=\"grid\">
      <article class=\"card\">
        <h2>One-pager do morador</h2>
        <p>Resumo executivo dos benefícios percebidos pelo morador ao concentrar avisos, atendimento, contatos e informações úteis em um único app.</p>
      </article>
      <article class=\"card third\"><h3>Avisos e informações</h3><p>Consulta mais simples a comunicados, contatos e referências úteis.</p></article>
      <article class=\"card third\"><h3>Ocorrências e ouvidoria</h3><p>Canal estruturado para solicitar atendimento, registrar problemas e enviar sugestões.</p></article>
      <article class=\"card third\"><h3>Relacionamento com o condomínio</h3><p>Mais proximidade com a administração, funcionários, prestadores e rotina do condomínio.</p></article>
      <article class=\"card\">
        <div class=\"callout\"><strong>Resumo</strong><p>O aplicativo melhora a experiência do morador ao reduzir ruído, centralizar informações e facilitar a comunicação com quem cuida do condomínio.</p></div>
      </article>
    </section>
    <div class=\"footer\">Resumo institucional voltado ao público morador.</div>
    """
    return resident_shell(
        "One-pager | App Condo Darly para Moradores",
        "Resumo dos benefícios de centralizar a vida condominial em um único ambiente digital.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_resident_central_html() -> str:
    return f"""<!doctype html>
<html lang=\"pt-BR\">
<head>
  <meta charset=\"utf-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
  <title>Central de Materiais do Morador</title>
  <style>
    :root {{ --bg:#f4f6fb; --paper:#ffffff; --ink:#152033; --muted:#5f6b7a; --brand:#0d3a66; --line:#d6dfeb; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:"Segoe UI","Trebuchet MS",sans-serif; background:linear-gradient(180deg,#edf3fb 0%,var(--bg) 100%); color:var(--ink); }}
    .wrap {{ max-width:1100px; margin:0 auto; padding:32px 20px 56px; }}
    .topnav {{ display:flex; justify-content:flex-end; margin-bottom:16px; }}
    .topnav a {{ appearance:none; border:1px solid rgba(13,58,102,.18); background:rgba(255,255,255,.9); color:var(--brand); border-radius:999px; padding:10px 16px; font-size:14px; font-weight:600; box-shadow:0 10px 24px rgba(22,41,71,.08); text-decoration:none; }}
    .topnav a:hover {{ text-decoration:none; background:#fff; box-shadow:0 14px 28px rgba(22,41,71,.12); }}
    .hero {{ background:linear-gradient(135deg,#0d2542 0%,#0d3a66 55%,#1f5f9d 100%); color:#fff; border-radius:24px; padding:34px; }}
    .eyebrow {{ display:flex; align-items:center; gap:12px; letter-spacing:.12em; text-transform:uppercase; font-size:12px; opacity:.82; margin-bottom:14px; }}
    .eyebrow img {{ width:34px; height:34px; border-radius:10px; }}
    h1 {{ margin:0 0 10px; font-size:40px; line-height:1.05; }}
    .hero p {{ margin:0; max-width:760px; font-size:18px; line-height:1.55; color:rgba(255,255,255,.92); }}
    .meta {{ display:flex; flex-wrap:wrap; gap:12px; margin-top:22px; }}
    .pill {{ padding:10px 14px; border-radius:999px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.14); font-size:14px; }}
    .grid {{ display:grid; grid-template-columns:repeat(12,1fr); gap:18px; margin-top:24px; }}
    .card {{ grid-column:span 12; background:var(--paper); border:1px solid var(--line); border-radius:20px; padding:24px; box-shadow:0 10px 30px rgba(22,41,71,.05); }}
    .card.half {{ grid-column:span 6; }}
    h2 {{ margin:0 0 14px; font-size:22px; color:var(--brand); }}
    p,li {{ font-size:15px; line-height:1.65; color:var(--ink); }}
    table {{ width:100%; border-collapse:collapse; border:1px solid var(--line); border-radius:16px; overflow:hidden; }}
    th,td {{ text-align:left; padding:12px 14px; border-bottom:1px solid var(--line); font-size:14px; }}
    th {{ background:#eef5ff; color:var(--brand); font-size:12px; letter-spacing:.08em; text-transform:uppercase; }}
    tr:last-child td {{ border-bottom:none; }}
    .footer {{ margin-top:28px; color:var(--muted); font-size:13px; }}
    a {{ color:#0f5e9c; text-decoration:none; }}
    a:hover {{ text-decoration:underline; }}
    @media (max-width:820px) {{ h1{{font-size:31px;}} .card.half{{grid-column:span 12;}} }}
  </style>
</head>
<body>
  <div class=\"wrap\">
    <div class=\"topnav\"><a href=\"central-apresentacoes-techuser.html\">Voltar para a tela principal</a></div>
    <section class=\"hero\">
      <div class=\"eyebrow\"><img src=\"{base.logo_data_uri}\" alt=\"TechUser logo\"> <span>TechUser Technology</span></div>
      <h1>Central de Materiais do Morador</h1>
      <p>Materiais institucionais para apresentar ao morador o valor do App Condo Darly como ponto único de informação, comunicação e relacionamento com o condomínio.</p>
      <div class=\"meta\">
        <div class=\"pill\">Emitido em {REPORT_DATE.strftime('%d/%m/%Y')}</div>
        <div class=\"pill\">Público: {AUDIENCE}</div>
        <div class=\"pill\">Apresentação institucional</div>
      </div>
    </section>
    <section class=\"grid\">
      <article class=\"card\">
        <h2>Materiais disponíveis</h2>
        <table>
          <thead><tr><th>Material</th><th>Formato</th><th>Arquivo</th></tr></thead>
          <tbody>
            <tr><td>Apresentação ao morador</td><td>HTML</td><td><a href=\"apresentacao-morador-techuser.html\">abrir</a></td></tr>
            <tr><td>Apresentação ao morador</td><td>PDF</td><td><a href=\"apresentacao-morador-techuser.pdf\">baixar</a></td></tr>
            <tr><td>One-pager do morador</td><td>HTML</td><td><a href=\"one-pager-morador-techuser.html\">abrir</a></td></tr>
            <tr><td>One-pager do morador</td><td>PDF</td><td><a href=\"one-pager-morador-techuser.pdf\">baixar</a></td></tr>
          </tbody>
        </table>
      </article>
      <article class=\"card half\">
        <h2>Mensagem principal</h2>
        <p>O aplicativo melhora a experiência do morador ao concentrar avisos, contatos, atendimento e informações do condomínio em um ambiente único e mais organizado.</p>
      </article>
      <article class=\"card half\">
        <h2>Uso recomendado</h2>
        <ol>
          <li>abrir a apresentação principal</li>
          <li>usar o one-pager em comunicações rápidas</li>
          <li>publicar como apoio institucional ao onboarding dos moradores</li>
        </ol>
      </article>
    </section>
    <div class=\"footer\">Central institucional para apresentação do valor do aplicativo ao público morador.</div>
  </div>
</body>
</html>
"""


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    (OUT_DIR / "apresentacao-morador-techuser.md").write_text(resident_detailed_md, encoding="utf-8")
    (OUT_DIR / "one-pager-morador-techuser.md").write_text(resident_summary_md, encoding="utf-8")
    (OUT_DIR / "apresentacao-morador-techuser.html").write_text(build_resident_html(), encoding="utf-8")
    (OUT_DIR / "one-pager-morador-techuser.html").write_text(build_resident_one_pager_html(), encoding="utf-8")
    (OUT_DIR / "central-morador-techuser.html").write_text(build_resident_central_html(), encoding="utf-8")
    (OUT_DIR / "apresentacao-morador-techuser.pdf").write_bytes(build_resident_pdf())
    one_pager_pdf = base.PDFWriter()
    one_pager_pdf.new_page()
    one_pager_pdf.title(
        "One-pager do Morador",
        "Resumo institucional dos principais benefícios de centralizar a comunicação e as informações do condomínio em um único aplicativo.",
    )
    one_pager_pdf.paragraph(
        "O App Condo Darly reúne avisos, ocorrências, ouvidoria, contatos e informações úteis em um único ambiente digital para simplificar a rotina do morador."
    )
    one_pager_pdf.section("Benefícios principais")
    for line in [
        "Mais clareza na comunicação com a administração.",
        "Mais facilidade para consultar informações importantes.",
        "Mais organização no registro de demandas e sugestões.",
        "Mais conveniência com contatos e referências da cidade.",
    ]:
        one_pager_pdf.paragraph(line, bullet="•")
    (OUT_DIR / "one-pager-morador-techuser.pdf").write_bytes(one_pager_pdf.build())


if __name__ == "__main__":
    main()
