#!/usr/bin/env python3
from __future__ import annotations

from datetime import date
from pathlib import Path
import base64
import sys

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import generate_investor_cost_report as base

OUT_DIR = ROOT / "docs" / "relatorios"
REPORT_DATE = date(2026, 3, 8)
CLIENT_NAME = "Darly Leal"
CLIENT_COMPANY = "Leal Gestão Condominial"
CLIENT_SEGMENT = "Síndica profissional"
CLIENT_LOGO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" role="img" aria-label="Leal Gestão Condominial">
  <defs>
    <linearGradient id="gold" x1="0%" x2="100%" y1="0%" y2="100%">
      <stop offset="0%" stop-color="#f0d48a"/>
      <stop offset="45%" stop-color="#c79a36"/>
      <stop offset="100%" stop-color="#8f6520"/>
    </linearGradient>
  </defs>
  <rect width="320" height="320" rx="42" fill="#f4efe6"/>
  <circle cx="160" cy="148" r="92" fill="#fffaf1" stroke="#171717" stroke-width="10"/>
  <path d="M160 78l44 22v42c0 34-19 63-44 76-25-13-44-42-44-76v-42l44-22z" fill="none" stroke="url(#gold)" stroke-width="8"/>
  <text x="160" y="135" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="54" fill="url(#gold)">L</text>
  <text x="160" y="196" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="42" font-weight="700" fill="url(#gold)">LEAL</text>
  <text x="160" y="226" text-anchor="middle" font-family="'Trebuchet MS', sans-serif" font-size="17" font-weight="700" fill="#7e5f24">GESTÃO</text>
  <text x="160" y="248" text-anchor="middle" font-family="'Trebuchet MS', sans-serif" font-size="17" font-weight="700" fill="#7e5f24">CONDOMINIAL</text>
</svg>"""
CLIENT_LOGO_DATA_URI = "data:image/svg+xml;base64," + base64.b64encode(
    CLIENT_LOGO_SVG.encode("utf-8")
).decode("ascii")


def client_shell(title: str, subtitle: str, body: str, nav_html: str = "") -> str:
    html = base.html_shell(title, subtitle, body, nav_html=nav_html)
    html = html.replace(base.logo_data_uri, CLIENT_LOGO_DATA_URI)
    html = html.replace("TechUser Technology", CLIENT_COMPANY)
    html = html.replace(f"Investidor: {base.INVESTOR_NAME}", f"Destinatária: {CLIENT_NAME}")
    html = html.replace("Preparado para investidor", "Apresentação comercial")
    return html


apresentacao_detalhada_md = f"""# Apresentação Executiva ao Cliente

## App Condo Darly

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

Destinatária: {CLIENT_NAME}
Empresa: {CLIENT_COMPANY}

## 1. Síntese da proposta

O App Condo Darly foi desenhado para organizar a operação condominial com uma proposta objetiva: **centralizar atendimento, comunicação, execução e governança em uma única plataforma web/app**.

Na prática, a solução conecta:
- morador,
- zeladoria,
- síndico,
- administradora multi-condomínio,
- e plataforma de gestão.

Isso reduz ruído operacional, melhora rastreabilidade e eleva a capacidade de resposta da administração.

## 2. Valor que o aplicativo entrega

### 2.1 Para a administração
- visão clara do que foi aberto, atendido, respondido e concluído;
- padronização da rotina de atendimento;
- histórico operacional estruturado;
- menos dependência de mensagens dispersas e memória operacional.

### 2.2 Para a zeladoria
- tarefas recebidas com status e prioridade;
- evidência por foto ou vídeo;
- histórico de execução;
- menos dúvida sobre o que precisa ser feito e quando foi feito.

### 2.3 Para o morador
- acesso claro a ocorrências, ouvidoria, sugestões e avisos;
- retorno administrativo mais estruturado;
- percepção de organização, transparência e cuidado.

## 3. Vantagens da proposta

| Frente | Vantagem prática |
| --- | --- |
| Comunicação | canais segmentados por perfil, sem mistura de contexto |
| Atendimento | ocorrência, ouvidoria e sugestões com rastreabilidade |
| Execução | tarefas da zeladoria com evidência e histórico |
| Gestão | dashboards e visão consolidada por papel |
| Multi-condomínio | isolamento por condomínio e operação por carteira |
| Evolução | arquitetura pronta para novos módulos |

## 4. Benefícios por módulo

### Morador
- mural de avisos;
- informações úteis;
- contatos administrativos;
- publicidade;
- ouvidoria e sugestões;
- central de ocorrências.

### Zelador
- tarefas administrativas;
- tarefas diárias;
- anexos de antes e depois;
- solicitação operacional estruturada.

### Síndico
- gestão do condomínio;
- usuários;
- comunicação;
- acompanhamento de tarefas e respostas.

### Administrador
- gestão de múltiplos condomínios;
- troca de contexto por condomínio;
- visão consolidada da carteira;
- acompanhamento de zeladoria por condomínio.

## 5. Diferenciais já implementados

- login segmentado por perfil;
- operação web e app;
- modo noturno;
- evidência por câmera do dispositivo;
- notificações internas entre áreas;
- separação por condomínio;
- estrutura multi-condomínio para síndica profissional;
- deploy separado de backend e frontend.

## 6. Leitura comercial

A proposta entrega mais do que um aplicativo. Ela entrega:
- organização da rotina;
- governança da operação;
- melhoria de experiência para o morador;
- e capacidade de crescer a carteira sem perder controle.

## 7. Próximos módulos possíveis

- estoque e reabastecimento;
- financeiro e transparência expandida;
- agenda de serviços;
- domínio e subdomínio por condomínio;
- analytics da carteira administrativa.

## 8. Recomendação executiva

O App Condo Darly já está em um estágio maduro para demonstrar valor operacional real. O principal argumento comercial para a cliente é que a solução une:
- comunicação,
- atendimento,
- execução,
- e gestão multi-condomínio

em um único ecossistema, reduzindo ruído e ampliando controle.
"""


apresentacao_curta_md = f"""# Apresentação Executiva ao Cliente

## {CLIENT_COMPANY}

Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}

Destinatária: {CLIENT_NAME}

### Mensagem principal

O App Condo Darly organiza a operação condominial, melhora a comunicação entre moradores e administração, dá rastreabilidade à zeladoria e cria base para gestão multi-condomínio.

### Valor entregue

- menos ruído operacional
- mais controle e histórico
- evidência de execução
- melhor experiência do morador
- escalabilidade para carteira administrativa

### Benefícios-chave

| Bloco | Ganho percebido |
| --- | --- |
| Morador | canal claro e retorno estruturado |
| Zeladoria | tarefas com status e evidência |
| Síndico | visão central do condomínio |
| Administrador | gestão multi-condomínio com contexto isolado |
"""


one_pager_md = f"""# One Pager Cliente

## App Condo Darly

Data: {REPORT_DATE.strftime('%d/%m/%Y')}

Destinatária: {CLIENT_NAME}

### O que a solução resolve

- centraliza a rotina do condomínio
- reduz ruído entre morador, zeladoria e administração
- cria rastreabilidade de atendimento e execução
- suporta gestão de múltiplos condomínios

### O que a cliente ganha

- mais produtividade
- mais visibilidade
- mais controle operacional
- melhor experiência para o morador

### Valor da proposta

O App Condo Darly entrega organização operacional, governança, execução com evidência e escala para administração condominial.
"""


def build_client_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "Apresentação Executiva ao Cliente",
        "Proposta de valor do App Condo Darly para administração condominial, com foco em organização operacional, rastreabilidade, execução com evidência e gestão multi-condomínio.",
    )
    pdf.section("Mensagem principal")
    pdf.paragraph(
        f"O App Condo Darly organiza a operação condominial para {CLIENT_NAME}, conectando moradores, zeladoria, síndico e administração em fluxos claros, rastreáveis e preparados para crescimento."
    )
    pdf.section("Valor entregue")
    for line in [
        "Centraliza atendimento, comunicação, execução e acompanhamento.",
        "Reduz dependência de mensagens informais e rotinas dispersas.",
        "Cria histórico real de tarefas, ocorrências, avisos e respostas.",
        "Suporta gestão de condomínio único ou carteira multi-condomínio.",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Benefícios por perfil")
    pdf.table(
        ["Perfil", "Benefício principal"],
        [
            ["Morador", "Ocorrências, avisos, ouvidoria e comunicação estruturada."],
            ["Zelador", "Tarefas claras, com prioridade, status e evidência por câmera."],
            ["Síndico", "Controle do condomínio com visão central de demandas e respostas."],
            ["Administrador", "Gestão multi-condomínio com visão consolidada da carteira."],
        ],
        [110, 346],
    )
    pdf.section("Diferenciais operacionais")
    for line in [
        "Login segmentado por perfil.",
        "Operação web e app responsiva.",
        "Modo noturno.",
        "Evidência por câmera do dispositivo.",
        "Notificações internas por contexto de condomínio.",
        "Arquitetura pronta para novos módulos.",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Leitura comercial")
    pdf.paragraph(
        "A proposta vende mais do que tecnologia. Ela entrega organização, governança, melhoria da experiência do morador e base operacional para crescimento da administração."
    )
    return pdf.build()


def build_client_one_pager_pdf() -> bytes:
    pdf = base.PDFWriter()
    pdf.new_page()
    pdf.title(
        "One Pager Cliente",
        "Resumo executivo da proposta de valor do App Condo Darly para apresentação comercial ao cliente.",
    )
    pdf.section("O que resolve")
    for line in [
        "organiza a comunicação do condomínio",
        "rastreia tarefas, ocorrências e respostas",
        "estrutura a rotina da zeladoria",
        "suporta gestão de múltiplos condomínios",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("O que a cliente ganha")
    pdf.key_value_grid(
        [
            ("Produtividade", "menos retrabalho e mais padronização"),
            ("Controle", "status, histórico e evidência da execução"),
            ("Morador", "melhor experiência e comunicação mais clara"),
            ("Escala", "estrutura adequada para carteira condominial"),
        ]
    )
    pdf.section("Valor final")
    pdf.paragraph(
        "O App Condo Darly entrega organização operacional, visibilidade e governança para uma administração condominial mais profissional."
    )
    return pdf.build()


def build_client_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Visão da proposta</h2>
        <p>O App Condo Darly foi desenhado para organizar a operação condominial de ponta a ponta. A proposta conecta morador, zeladoria, síndico, administrador e plataforma em jornadas separadas, porém integradas, com foco em controle, rastreabilidade e resposta mais rápida.</p>
      </article>
      <article class="card">
        <h2>Valor entregue</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Comunicação</div><div class="value">Centralizada</div></div>
          <div class="kpi"><div class="label">Execução</div><div class="value">Com evidência</div></div>
          <div class="kpi"><div class="label">Gestão</div><div class="value">Rastreável</div></div>
          <div class="kpi"><div class="label">Escala</div><div class="value">Multi-condomínio</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Benefícios por perfil</h2>
        <table>
          <thead><tr><th>Perfil</th><th>Benefício principal</th></tr></thead>
          <tbody>
            <tr><td>Morador</td><td>Canal estruturado para ocorrências, avisos, sugestões e comunicação administrativa.</td></tr>
            <tr><td>Zelador</td><td>Tarefas claras com status, prioridade, anexos e evidências de execução.</td></tr>
            <tr><td>Síndico</td><td>Controle do condomínio com visão central de usuários, demandas e respostas.</td></tr>
            <tr><td>Administrador</td><td>Gestão da carteira com troca de condomínio e consolidação operacional.</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Vantagens da proposta</h2>
        <ol>
          <li>menos ruído operacional e menos dependência de mensagens informais</li>
          <li>mais governança sobre o que foi aberto, atendido e concluído</li>
          <li>melhor experiência para o morador e mais clareza para a administração</li>
          <li>arquitetura preparada para crescer sem misturar dados entre condomínios</li>
        </ol>
      </article>
      <article class="card">
        <h2>Diferenciais operacionais já prontos</h2>
        <div class="callout">
          <p><strong>Já implementado:</strong> login segmentado por perfil, operação web e app, modo noturno, câmera para evidências, notificações internas, separação por condomínio e estrutura multi-condomínio para administradora de carteira.</p>
        </div>
      </article>
      <article class="card half">
        <h2>Leitura comercial</h2>
        <p>A proposta entrega mais do que um aplicativo. Ela entrega rotina mais organizada, melhor percepção de serviço para o morador e capacidade de crescer a administração com menos fricção.</p>
      </article>
      <article class="card half">
        <h2>Próximos módulos possíveis</h2>
        <ul>
          <li>estoque e reposição de materiais</li>
          <li>financeiro e transparência expandida</li>
          <li>agenda de prestadores</li>
          <li>subdomínio por condomínio</li>
          <li>analytics da carteira administrativa</li>
        </ul>
      </article>
    </section>
    """
    return client_shell(
        "Apresentação Executiva ao Cliente",
        f"Versão institucional preparada para {CLIENT_NAME}, com foco nas vantagens da proposta, no valor entregue e na capacidade do App Condo Darly de organizar e escalar a administração condominial.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_client_one_pager_html() -> str:
    body = """
    <section class="grid">
      <article class="card">
        <h2>O que a solução resolve</h2>
        <ul>
          <li>centraliza a comunicação do condomínio</li>
          <li>rastreia tarefas, ocorrências e respostas</li>
          <li>estrutura a rotina da zeladoria</li>
          <li>suporta gestão de múltiplos condomínios</li>
        </ul>
      </article>
      <article class="card">
        <h2>O que a cliente ganha</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Produtividade</div><div class="value">Mais fluxo</div></div>
          <div class="kpi"><div class="label">Controle</div><div class="value">Mais visibilidade</div></div>
          <div class="kpi"><div class="label">Morador</div><div class="value">Melhor experiência</div></div>
          <div class="kpi"><div class="label">Escala</div><div class="value">Mais condomínios</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Diferenciais</h2>
        <ul>
          <li>multi-perfil</li>
          <li>multi-condomínio</li>
          <li>web + app</li>
          <li>câmera para evidências</li>
          <li>notificações operacionais</li>
        </ul>
      </article>
      <article class="card half">
        <h2>Valor final</h2>
        <div class="callout">
          <p>O App Condo Darly entrega organização operacional, rastreabilidade, governança e base tecnológica para crescimento da administração condominial.</p>
        </div>
      </article>
    </section>
    """
    return client_shell(
        "One Pager Cliente",
        "Resumo executivo da proposta de valor do App Condo Darly para apresentação comercial ao cliente.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def build_client_index_html() -> str:
    body = """
    <section class="grid">
      <article class="card">
        <h2>Central de materiais do cliente</h2>
        <p>Materiais institucionais preparados para apresentação comercial do App Condo Darly, com foco em proposta de valor, vantagens operacionais e leitura comercial para a cliente final.</p>
      </article>
      <article class="card half">
        <h2>O que esta apresentação destaca</h2>
        <ol>
          <li>vantagens da proposta</li>
          <li>valor prático por perfil</li>
          <li>diferenciais operacionais</li>
          <li>capacidade de crescimento</li>
        </ol>
      </article>
      <article class="card half">
        <h2>Formatos disponíveis</h2>
        <table>
          <thead><tr><th>Material</th><th>Formato</th><th>Arquivo</th></tr></thead>
          <tbody>
            <tr><td>Apresentação executiva ao cliente</td><td>HTML</td><td><a href="apresentacao-cliente-techuser.html">abrir</a></td></tr>
            <tr><td>Apresentação executiva ao cliente</td><td>PDF</td><td><a href="apresentacao-cliente-techuser.pdf">baixar</a></td></tr>
            <tr><td>One-pager cliente</td><td>HTML</td><td><a href="one-pager-cliente-techuser.html">abrir</a></td></tr>
            <tr><td>One-pager cliente</td><td>PDF</td><td><a href="one-pager-cliente-techuser.pdf">baixar</a></td></tr>
          </tbody>
        </table>
      </article>
    </section>
    """
    return client_shell(
        "Central de Materiais do Cliente",
        f"Índice central para apresentação comercial do App Condo Darly a {CLIENT_NAME}.",
        body,
        nav_html='<div class="topnav"><a href="central-apresentacoes-techuser.html">Voltar para a tela principal</a></div>',
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    files = {
        OUT_DIR / "apresentacao-cliente-techuser.md": apresentacao_curta_md,
        OUT_DIR / "apresentacao-cliente-techuser.html": build_client_html(),
        OUT_DIR / "one-pager-cliente-techuser.md": one_pager_md,
        OUT_DIR / "one-pager-cliente-techuser.html": build_client_one_pager_html(),
        OUT_DIR / "central-cliente-techuser.html": build_client_index_html(),
        OUT_DIR / "apresentacao-executiva-cliente.md": apresentacao_detalhada_md,
    }
    for path, content in files.items():
        path.write_text(content, encoding="utf-8")

    (OUT_DIR / "apresentacao-cliente-techuser.pdf").write_bytes(build_client_pdf())
    (OUT_DIR / "one-pager-cliente-techuser.pdf").write_bytes(build_client_one_pager_pdf())

    for path in [
        OUT_DIR / "apresentacao-cliente-techuser.md",
        OUT_DIR / "apresentacao-cliente-techuser.html",
        OUT_DIR / "apresentacao-cliente-techuser.pdf",
        OUT_DIR / "one-pager-cliente-techuser.md",
        OUT_DIR / "one-pager-cliente-techuser.html",
        OUT_DIR / "one-pager-cliente-techuser.pdf",
        OUT_DIR / "central-cliente-techuser.html",
        OUT_DIR / "apresentacao-executiva-cliente.md",
    ]:
        print(path)


if __name__ == "__main__":
    main()
