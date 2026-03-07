#!/usr/bin/env python3
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from pathlib import Path
from textwrap import wrap
import base64


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "docs" / "relatorios"
REPORT_DATE = date(2026, 3, 7)
INVESTOR_NAME = "Djeidson Pierre"
FAVICON_PATH = ROOT / "frontend" / "public" / "favicon.svg"
FALLBACK_LOGO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="TechUser">
  <rect x="8" y="8" width="112" height="112" rx="20" fill="#0f4c81"/>
  <path d="M34 88V50l30-20 30 20v38h-14V58L64 47 48 58v30H34z" fill="#ffffff"/>
</svg>"""


USD = "US$"
BRL = "R$"
FX_USD_BRL = 5.24
FX_SENS_LOW = 5.10
FX_SENS_HIGH = 5.50


def usd(value: float) -> str:
    return f"{USD} {value:,.2f}"


def brl(value: float) -> str:
    return f"{BRL} {value:,.2f}"


def money_range(low: float, high: float) -> str:
    return f"{usd(low)} a {usd(high)}"


def brl_from_usd(value: float, fx: float = FX_USD_BRL) -> float:
    return value * fx


@dataclass(frozen=True)
class Pricing:
    fargate_vcpu_s: float = 0.000011244
    fargate_mem_gb_s: float = 0.000001235
    alb_hour: float = 0.0225
    alb_lcu_hour: float = 0.008
    nat_hour: float = 0.045
    route53_hosted_zone_month: float = 0.50
    ses_per_1000_email: float = 0.10
    s3_standard_gb_month: float = 0.023
    github_linux_min: float = 0.008
    google_workspace_starter_user_month: float = 7.0
    twilio_whatsapp_message: float = 0.005
    meta_auth_message: float = 0.0034
    registro_br_domain_year_brl: float = 40.0
    month_hours: int = 730


P = Pricing()


def fargate_monthly(tasks: int, cpu_vcpu: float, memory_gb: float) -> float:
    return tasks * (
        cpu_vcpu * P.fargate_vcpu_s + memory_gb * P.fargate_mem_gb_s
    ) * 3600 * P.month_hours


calc = {
    "staging_backend": fargate_monthly(1, 0.5, 1),
    "staging_frontend": fargate_monthly(1, 0.25, 0.5),
    "prod_backend_4": fargate_monthly(4, 0.5, 1),
    "prod_frontend_3": fargate_monthly(3, 0.25, 0.5),
    "prod_backend_6": fargate_monthly(6, 0.5, 1),
    "prod_frontend_4": fargate_monthly(4, 0.25, 0.5),
    "alb_fixed": P.alb_hour * P.month_hours,
    "alb_lcu_1_5": P.alb_lcu_hour * 1.5 * P.month_hours,
    "alb_lcu_3_0": P.alb_lcu_hour * 3.0 * P.month_hours,
    "nat_fixed": P.nat_hour * P.month_hours,
    "s3_486": 486 * P.s3_standard_gb_month,
    "ses_10000": 10 * P.ses_per_1000_email,
    "ses_60000": 60 * P.ses_per_1000_email,
    "ses_120000": 120 * P.ses_per_1000_email,
    "workspace_5": 5 * P.google_workspace_starter_user_month,
    "workspace_10": 10 * P.google_workspace_starter_user_month,
    "wa_5000_auth": 5000 * (P.twilio_whatsapp_message + P.meta_auth_message),
    "wa_20000_auth": 20000 * (P.twilio_whatsapp_message + P.meta_auth_message),
    "github_500_over": 500 * P.github_linux_min,
}


staging_total = 120.0
prod_rollout_total = 300.0
prod_recommended_total = 375.0
prod_peak_total = 500.0

tooling_lean_total = (
    P.route53_hosted_zone_month
    + calc["ses_60000"]
    + calc["workspace_5"]
    + calc["wa_5000_auth"]
)
tooling_expanded_total = (
    P.route53_hosted_zone_month
    + calc["ses_120000"]
    + calc["workspace_10"]
    + calc["wa_20000_auth"]
)

combined_staging_plus_prod_lean = staging_total + prod_recommended_total + tooling_lean_total
combined_staging_plus_prod_expanded = (
    staging_total + prod_recommended_total + tooling_expanded_total
)

logo_svg_bytes = FAVICON_PATH.read_bytes() if FAVICON_PATH.exists() else FALLBACK_LOGO_SVG.encode("utf-8")
logo_data_uri = "data:image/svg+xml;base64," + base64.b64encode(logo_svg_bytes).decode("ascii")


def image_data_uri(path: Path, mime: str = "image/png") -> str:
    if path.exists():
        data = path.read_bytes()
    else:
        fallback_svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" role="img" aria-label="Preview indisponivel">
  <defs>
    <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#0d2542"/>
      <stop offset="100%" stop-color="#1f5f9d"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="760" rx="28" fill="url(#g)"/>
  <rect x="54" y="54" width="1092" height="652" rx="22" fill="#f4f6fb" opacity="0.96"/>
  <rect x="96" y="108" width="360" height="44" rx="12" fill="#dcecff"/>
  <rect x="96" y="184" width="220" height="160" rx="18" fill="#ffffff"/>
  <rect x="340" y="184" width="220" height="160" rx="18" fill="#ffffff"/>
  <rect x="584" y="184" width="220" height="160" rx="18" fill="#ffffff"/>
  <rect x="828" y="184" width="220" height="160" rx="18" fill="#ffffff"/>
  <rect x="96" y="386" width="952" height="240" rx="18" fill="#ffffff"/>
  <text x="96" y="94" font-family="Arial, sans-serif" font-size="30" fill="#0d3a66">Preview visual do produto</text>
  <text x="96" y="664" font-family="Arial, sans-serif" font-size="28" fill="#5f6b7a">Asset local indisponível neste ambiente. O layout permanece válido para publicação.</text>
</svg>"""
        mime = "image/svg+xml"
        data = fallback_svg.encode("utf-8")
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


admin_dashboard_img = image_data_uri(ROOT / "docs" / "apresentacoes" / "assets" / "screenshots" / "admin-dashboard.png")
morador_dashboard_img = image_data_uri(ROOT / "docs" / "apresentacoes" / "assets" / "screenshots" / "morador-dashboard.png")
admin_zeladoria_img = image_data_uri(ROOT / "docs" / "apresentacoes" / "assets" / "screenshots" / "admin-zeladoria.png")
mobile_dashboard_img = image_data_uri(ROOT / "docs" / "apresentacoes" / "assets" / "screenshots-android" / "morador-dashboard.png")


sources = [
    ("AWS Fargate pricing", "https://aws.amazon.com/fargate/pricing/"),
    ("AWS Elastic Load Balancing pricing", "https://aws.amazon.com/elasticloadbalancing/pricing/"),
    ("AWS VPC pricing (NAT Gateway)", "https://aws.amazon.com/vpc/pricing/"),
    ("Amazon Route 53 pricing", "https://aws.amazon.com/route53/pricing/"),
    ("Amazon SES pricing", "https://aws.amazon.com/ses/pricing/"),
    ("Amazon S3 pricing", "https://aws.amazon.com/s3/pricing/"),
    ("Amazon RDS for PostgreSQL pricing", "https://aws.amazon.com/rds/postgresql/pricing/"),
    ("GitHub Actions billing", "https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions"),
    ("GitHub pricing", "https://github.com/pricing"),
    ("Google Workspace pricing", "https://workspace.google.com/pricing.html"),
    ("Twilio WhatsApp pricing (Brazil)", "https://www.twilio.com/en-us/whatsapp/pricing/br"),
    ("WhatsApp Business Platform pricing", "https://business.whatsapp.com/products/platform-pricing"),
    ("NIC.br on domain cost reference", "https://nic.br/noticia/na-midia/cresce-o-numero-de-empreendedores-no-pais-e-no-registro-br/"),
    ("USD/BRL spot reference (07/03/2026)", "https://30rates.com/usd-to-brl-forecast-today-dollar-to-real"),
]


markdown = f"""# Relatório de Projeção de Custos

## App Condo Darly

Data de consolidação: {REPORT_DATE.strftime("%d/%m/%Y")}

Destinatário: {INVESTOR_NAME}

## 1. Objetivo

Projetar o custo operacional da plataforma para absorver uma curva de crescimento acelerado de moradores em **10 condomínios com 300 unidades cada**, mantendo o ambiente atual de `staging` e preparando a operação futura de `produção`.

## 2. Premissas adotadas

- Capacidade alvo contratada: **3.000 unidades**
- Capacidade de contas de moradores planejada: **3.600 contas**, assumindo `1,2` conta por unidade
- Curva de acesso: crescimento exponencial no onboarding, com saturação operacional no mês 12
- Base técnica do projeto: ECS Fargate + ALB + RDS PostgreSQL + S3 + Route 53 + SES
- Região de referência: `us-east-1`
- Retenção de mídia ativa: `30 dias`
- Premissa de tasks baseada no documento interno `docs/phase0/03-sla-slo-capacidade.md`

## 3. Curva de crescimento prevista

| Marco | Condomínios ativos | Unidades ativas | Acessos de moradores/mês | Pico simultâneo estimado |
| --- | ---: | ---: | ---: | ---: |
| Mês 1 | 2 | 600 | 12.000 | 50 |
| Mês 3 | 4 | 1.200 | 24.000 | 90 |
| Mês 6 | 7 | 2.100 | 48.000 | 160 |
| Mês 9 | 9 | 2.700 | 84.000 | 220 |
| Mês 12 | 10 | 3.000 | 120.000 | 280 |

### Observação técnica

O crescimento foi modelado como **exponencial com teto operacional**, porque o número de unidades é finito. Isso é mais defensável do que projetar crescimento exponencial infinito.

## 4. Volume operacional estimado

O baseline interno atual usa:

- `2.000` usuários licenciados
- `600` tarefas/dia
- `3` anexos por tarefa
- `6 MB` por anexo

Escalando para `3.000` unidades:

- tarefas/dia projetadas: **900**
- volume de mídia/dia: **16,2 GB**
- mídia ativa em 30 dias: **486 GB**

## 5. Custo operacional AWS

### 5.1 Ambiente atual: staging

| Bloco | Premissa | Custo mensal |
| --- | --- | ---: |
| ECS backend | 1 task `0,5 vCPU / 1 GB` | {usd(calc["staging_backend"])} |
| ECS frontend | 1 task `0,25 vCPU / 0,5 GB` | {usd(calc["staging_frontend"])} |
| ALB | listener HTTPS + baixo uso de LCU | {usd(18.00)} |
| NAT Gateway | 1 NAT single-AZ | {usd(calc["nat_fixed"])} |
| RDS PostgreSQL | `db.t3.micro`, single-AZ, 20 GB | {money_range(25, 35)} |
| S3 + requests | staging leve | {usd(3.00)} |
| CloudWatch + ECR | logs e imagens | {usd(8.00)} |
| **Total staging** |  | **{money_range(115, 130)}** |

### 5.2 Produção futura: 10 condomínios / 3.000 unidades

#### Cenário recomendado para investidor

| Bloco | Premissa | Custo mensal |
| --- | --- | ---: |
| ECS backend | 4 tasks `0,5 vCPU / 1 GB` | {usd(calc["prod_backend_4"])} |
| ECS frontend | 3 tasks `0,25 vCPU / 0,5 GB` | {usd(calc["prod_frontend_3"])} |
| ALB | base fixa + 1,5 LCU média | {usd(calc["alb_fixed"] + calc["alb_lcu_1_5"])} |
| NAT Gateway | 1 NAT + folga de tráfego administrativo | {usd(37.85)} |
| RDS PostgreSQL | Multi-AZ, classe equivalente a `db.t4g.medium`, 100-200 GB | {money_range(160, 190)} |
| S3 + requests | ~486 GB ativos + requests + lifecycle | {usd(16.00)} |
| CloudWatch + ECR | logs, métricas e imagens | {usd(22.00)} |
| **Total produção recomendado** |  | **{money_range(360, 430)}** |

#### Cenário de reserva para pico

| Bloco | Premissa | Custo mensal |
| --- | --- | ---: |
| ECS backend | 6 tasks `0,5 vCPU / 1 GB` | {usd(calc["prod_backend_6"])} |
| ECS frontend | 4 tasks `0,25 vCPU / 0,5 GB` | {usd(calc["prod_frontend_4"])} |
| ALB | base fixa + 3 LCU | {usd(calc["alb_fixed"] + calc["alb_lcu_3_0"])} |
| NAT Gateway | maior folga | {usd(42.85)} |
| RDS PostgreSQL | Multi-AZ reforçado | {money_range(200, 240)} |
| S3 + requests | maior volume de mídia | {usd(24.00)} |
| CloudWatch + ECR | retenção e métricas ampliadas | {usd(35.00)} |
| **Total produção com headroom** |  | **{money_range(480, 560)}** |

## 6. Custos de ferramentas e canais

### 6.1 Domínio e DNS

| Item | Premissa | Custo |
| --- | --- | ---: |
| Registro do domínio `.com.br` | referência institucional NIC.br | {brl(P.registro_br_domain_year_brl)}/ano |
| Route 53 Hosted Zone | 1 zona hospedada | {usd(P.route53_hosted_zone_month)}/mês |
| ACM TLS | certificado gerenciado | {usd(0.0)}/mês |

### 6.2 E-mail

#### E-mail transacional

| Volume | Serviço | Custo mensal |
| --- | --- | ---: |
| 10.000 e-mails/mês | Amazon SES | {usd(calc["ses_10000"])} |
| 60.000 e-mails/mês | Amazon SES | {usd(calc["ses_60000"])} |
| 120.000 e-mails/mês | Amazon SES | {usd(calc["ses_120000"])} |

#### Caixas corporativas

| Equipe | Serviço | Custo mensal |
| --- | --- | ---: |
| 5 caixas | Google Workspace Business Starter | {usd(calc["workspace_5"])} |
| 10 caixas | Google Workspace Business Starter | {usd(calc["workspace_10"])} |

### 6.3 WhatsApp

O código atual já foi preparado para Twilio. Para orçamento conservador, o melhor é usar WhatsApp apenas em:

- recuperação de senha
- alertas críticos
- comunicação administrativa de alto valor

| Uso | Base de cálculo | Custo mensal |
| --- | --- | ---: |
| Crítico/essencial | 5.000 mensagens de autenticação | {usd(calc["wa_5000_auth"])} |
| Operação ampliada | 20.000 mensagens de autenticação | {usd(calc["wa_20000_auth"])} |

### 6.4 CI/CD

| Item | Premissa | Custo |
| --- | --- | ---: |
| GitHub Actions | até 2.000 minutos Linux/mês no plano Free org | {usd(0.0)}/mês |
| Excedente de 500 min | caso o projeto estoure a franquia | {usd(calc["github_500_over"])} |

## 7. Consolidação financeira

### 7.1 Run-rate mensal de operação

| Cenário | Plataforma | Ferramentas | Total mensal |
| --- | ---: | ---: | ---: |
| Staging atual | {usd(staging_total)} | {usd(1.50)} + domínio anual | {usd(staging_total + 1.50)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Produção enxuta | {usd(prod_rollout_total)} | {usd(tooling_lean_total)} + domínio anual | {usd(prod_rollout_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Produção recomendada | {usd(prod_recommended_total)} | {usd(tooling_lean_total)} + domínio anual | {usd(prod_recommended_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Produção expandida | {usd(prod_recommended_total)} | {usd(tooling_expanded_total)} + domínio anual | {usd(prod_recommended_total + tooling_expanded_total)} + {brl(P.registro_br_domain_year_brl)}/ano |

### 7.2 Staging + produção em paralelo

| Cenário | Total mensal |
| --- | ---: |
| Operação paralela enxuta | {usd(combined_staging_plus_prod_lean)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Operação paralela expandida | {usd(combined_staging_plus_prod_expanded)} + {brl(P.registro_br_domain_year_brl)}/ano |

## 8. Recomendação executiva

1. **Manter `staging` enxuto** e usar `produção` com autoscaling por CPU/memória.
2. **Controlar o WhatsApp como canal premium**, deixando push e e-mail como padrão.
3. **Usar SES para transacional** e contratar caixas corporativas separadas apenas para equipe operacional.
4. **Planejar o investidor com dois envelopes de custo**:
   - envelope recomendado: **{usd(prod_recommended_total + tooling_lean_total)} / mês**
   - envelope com comunicação ampliada: **{usd(prod_recommended_total + tooling_expanded_total)} / mês**
5. **Reservar headroom** para campanhas, onboarding agressivo ou picos sazonais em torno de **{money_range(480 + tooling_lean_total, 560 + tooling_expanded_total)} / mês**.

## 9. Notas metodológicas

- Os custos de Fargate, ALB, NAT, Route 53, SES, GitHub, Workspace e Twilio foram calculados com base em páginas oficiais consultadas em {REPORT_DATE.strftime("%d/%m/%Y")}.
- O custo de RDS foi apresentado em faixa, porque varia por classe, storage, backup e política Multi-AZ; a estimativa foi alinhada às classes já previstas no Terraform do projeto.
- O custo do domínio `.com.br` foi mantido separado em BRL porque o registro costuma ser faturado nessa moeda.
- O relatório é adequado para **investidor**, não para fechamento fiscal. A contratação final deve ser validada no mês de compra.

## 10. Fontes oficiais

""" + "\n".join(f"- [{label}]({url})" for label, url in sources) + "\n"


branded_markdown = f"""# Relatório Executivo para Investidor

## TECHUSER TECHNOLOGY | App Condo Darly

Destinatário: {INVESTOR_NAME}

Data de consolidação: {REPORT_DATE.strftime("%d/%m/%Y")}

Destinatário: {INVESTOR_NAME}

## Mensagem principal

O App Condo Darly já possui base técnica e arquitetura compatíveis com uma operação multi-condomínio. Para absorver o crescimento acelerado de **10 condomínios com 300 unidades**, o envelope financeiro recomendado para produção é de **{usd(prod_recommended_total + tooling_lean_total)} por mês**, mantendo o ambiente de homologação ativo e governando o WhatsApp como canal premium.

## O que está sendo financiado

- infraestrutura AWS para operação SaaS com `ECS Fargate + ALB + RDS + S3`
- comunicação transacional com `SES`
- comunicação premium/recuperação crítica com `WhatsApp`
- produtividade interna com `Google Workspace`
- governança técnica via `GitHub Actions`

## Faixas de custo

| Faixa | Total mensal |
| --- | ---: |
| Produção recomendada | {usd(prod_recommended_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Produção expandida | {usd(prod_recommended_total + tooling_expanded_total)} + {brl(P.registro_br_domain_year_brl)}/ano |
| Staging + produção enxuta | {usd(combined_staging_plus_prod_lean)} + {brl(P.registro_br_domain_year_brl)}/ano |

## Tese de eficiência

1. `staging` fica enxuto e não contamina o custo de produção.
2. `SES` resolve o e-mail com custo marginal baixo.
3. `WhatsApp` entra apenas onde agrega valor operacional real.
4. O principal custo estrutural é `RDS`, seguido de `NAT Gateway`, e ambos podem ser escalados com previsibilidade.

## Fontes oficiais

""" + "\n".join(f"- [{label}]({url})" for label, url in sources) + "\n"


brl_markdown = f"""# Relatório em BRL

## TECHUSER TECHNOLOGY | App Condo Darly

Data de consolidação: {REPORT_DATE.strftime("%d/%m/%Y")}

## Premissa cambial

- câmbio de trabalho: **1 USD = {brl(FX_USD_BRL)}**
- faixa de sensibilidade: **{brl(FX_SENS_LOW)} a {brl(FX_SENS_HIGH)}**

## Conversão dos principais envelopes

| Cenário | USD/mês | BRL/mês na taxa base |
| --- | ---: | ---: |
| Staging atual | {usd(staging_total)} | {brl(brl_from_usd(staging_total))} |
| Produção recomendada + ferramentas essenciais | {usd(prod_recommended_total + tooling_lean_total)} | {brl(brl_from_usd(prod_recommended_total + tooling_lean_total))} |
| Produção expandida | {usd(prod_recommended_total + tooling_expanded_total)} | {brl(brl_from_usd(prod_recommended_total + tooling_expanded_total))} |
| Staging + produção enxuta | {usd(combined_staging_plus_prod_lean)} | {brl(brl_from_usd(combined_staging_plus_prod_lean))} |
| Staging + produção expandida | {usd(combined_staging_plus_prod_expanded)} | {brl(brl_from_usd(combined_staging_plus_prod_expanded))} |

## Sensibilidade cambial do cenário recomendado

| Taxa USD/BRL | Produção recomendada + ferramentas |
| --- | ---: |
| {brl(FX_SENS_LOW)} | {brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_LOW))} |
| {brl(FX_USD_BRL)} | {brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_USD_BRL))} |
| {brl(FX_SENS_HIGH)} | {brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_HIGH))} |

## Leituras executivas

- abaixo de {brl(2500)} por mês ainda é um envelope plausível para uma operação enxuta com `staging` e produção paralelos
- a maior volatilidade em BRL vem do custo dolarizado da AWS e dos canais de mensageria
- o domínio `.com.br` permanece em BRL e já foi mantido separado

## Fontes oficiais

""" + "\n".join(f"- [{label}]({url})" for label, url in sources) + "\n"


pitch_markdown = f"""# One Pager para Investidor

## TECHUSER TECHNOLOGY | App Condo Darly

### Tese

Plataforma condominial com operação web/app, backend já estruturado em AWS, preparada para escalar até **10 condomínios / 3.000 unidades** com custo recorrente controlado e canais de comunicação multicanal.

### Indicadores-chave

- `3.000` unidades alvo
- `3.600` contas de moradores planejadas
- `120.000` acessos de moradores por mês no mês 12
- pico simultâneo estimado: `280`
- envelope recomendado: **{usd(prod_recommended_total + tooling_lean_total)} / mês**

### Estrutura de custo

- AWS produção recomendada: **{usd(prod_recommended_total)} / mês**
- ferramentas e comunicação essenciais: **{usd(tooling_lean_total)} / mês**
- staging paralelo: **{usd(staging_total)} / mês**

### Estratégia de margem

1. `SES` como canal transacional base
2. `WhatsApp` como canal premium controlado
3. autoscaling no `ECS`
4. retenção de mídia e sizing do `RDS` sob governança

### Uso do capital

- crescimento comercial de novos condomínios
- robustez operacional da produção
- canais transacionais e suporte ao morador
- governança técnica e automação de deploy

### Envelope sugerido ao investidor

- operação recomendada: **{usd(prod_recommended_total + tooling_lean_total)} / mês**
- operação expandida: **{usd(prod_recommended_total + tooling_expanded_total)} / mês**
- headroom de pico: **{money_range(480 + tooling_lean_total, 560 + tooling_expanded_total)} / mês**
"""


class PDFWriter:
    def __init__(self, width: int = 595, height: int = 842) -> None:
        self.width = width
        self.height = height
        self.pages: list[list[str]] = []
        self.current: list[str] = []
        self.page_number = 0
        self.margin_x = 48
        self.y = height - 72
        self.leading = 14

    def new_page(self) -> None:
        if self.current:
            self._footer()
            self.pages.append(self.current)
        self.page_number += 1
        self.current = []
        self.y = self.height - 72
        self.rect(0, self.height - 36, self.width, 36, fill=(0.05, 0.18, 0.35))
        self.text(
            self.margin_x,
            self.height - 24,
            "App Condo Darly  |  Projeção de Custos e Escala",
            font="F2",
            size=13,
            color=(1, 1, 1),
        )

    def _footer(self) -> None:
        self.line(self.margin_x, 36, self.width - self.margin_x, 36, color=(0.7, 0.7, 0.7))
        self.text(self.margin_x, 22, REPORT_DATE.strftime("Emitido em %d/%m/%Y"), size=9, color=(0.35, 0.35, 0.35))
        self.text(self.width - 90, 22, f"Página {self.page_number}", size=9, color=(0.35, 0.35, 0.35))

    def ensure(self, needed: int) -> None:
        if not self.current:
            self.new_page()
        if self.y - needed < 56:
            self.new_page()

    @staticmethod
    def _escape(text: str) -> str:
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    def text(
        self,
        x: float,
        y: float,
        text: str,
        *,
        font: str = "F1",
        size: int = 11,
        color: tuple[float, float, float] = (0, 0, 0),
    ) -> None:
        escaped = self._escape(text)
        self.current.append(
            f"BT /{font} {size} Tf {color[0]:.3f} {color[1]:.3f} {color[2]:.3f} rg 1 0 0 1 {x:.2f} {y:.2f} Tm ({escaped}) Tj ET"
        )

    def line(self, x1: float, y1: float, x2: float, y2: float, *, color=(0.75, 0.75, 0.75), width=1) -> None:
        self.current.append(
            f"{width} w {color[0]:.3f} {color[1]:.3f} {color[2]:.3f} RG {x1:.2f} {y1:.2f} m {x2:.2f} {y2:.2f} l S"
        )

    def rect(self, x: float, y: float, w: float, h: float, *, fill=None, stroke=(0.85, 0.85, 0.85)) -> None:
        if fill is not None:
            self.current.append(
                f"{stroke[0]:.3f} {stroke[1]:.3f} {stroke[2]:.3f} RG {fill[0]:.3f} {fill[1]:.3f} {fill[2]:.3f} rg {x:.2f} {y:.2f} {w:.2f} {h:.2f} re B"
            )
        else:
            self.current.append(
                f"{stroke[0]:.3f} {stroke[1]:.3f} {stroke[2]:.3f} RG {x:.2f} {y:.2f} {w:.2f} {h:.2f} re S"
            )

    def title(self, title: str, subtitle: str) -> None:
        self.ensure(180)
        self.rect(self.margin_x, self.height - 250, self.width - self.margin_x * 2, 160, fill=(0.95, 0.97, 1.0), stroke=(0.8, 0.87, 0.96))
        self.rect(self.margin_x + 24, self.height - 158, 34, 34, fill=(0.06, 0.30, 0.51), stroke=(0.06, 0.30, 0.51))
        self.text(self.margin_x + 33, self.height - 146, "A", font="F2", size=16, color=(1, 1, 1))
        self.text(self.margin_x + 70, self.height - 140, title, font="F2", size=22, color=(0.05, 0.18, 0.35))
        for idx, line in enumerate(wrap(subtitle, width=62)):
            self.text(self.margin_x + 24, self.height - 176 - idx * 18, line, size=12, color=(0.20, 0.25, 0.33))
        self.text(self.margin_x + 24, self.height - 222, f"Data de consolidação: {REPORT_DATE.strftime('%d/%m/%Y')}", size=11, color=(0.35, 0.35, 0.35))
        self.text(self.margin_x + 250, self.height - 222, f"Investidor: {INVESTOR_NAME}", size=11, color=(0.35, 0.35, 0.35))
        self.y = self.height - 290

    def section(self, title: str) -> None:
        self.ensure(36)
        self.rect(self.margin_x, self.y - 18, self.width - self.margin_x * 2, 24, fill=(0.95, 0.97, 1.0), stroke=(0.87, 0.90, 0.96))
        self.text(self.margin_x + 10, self.y - 2, title, font="F2", size=13, color=(0.05, 0.18, 0.35))
        self.y -= 34

    def paragraph(self, text: str, *, size: int = 11, color=(0.1, 0.1, 0.1), bullet: str | None = None) -> None:
        max_chars = 88 if bullet is None else 82
        lines = wrap(text, width=max_chars)
        needed = len(lines) * (size + 4) + 4
        self.ensure(needed)
        x = self.margin_x
        if bullet:
            self.text(x, self.y, bullet, font="F2", size=size, color=color)
            x += 14
        for idx, line in enumerate(lines):
            self.text(x, self.y - idx * (size + 4), line, size=size, color=color)
        self.y -= len(lines) * (size + 4) + 6

    def key_value_grid(self, rows: list[tuple[str, str]]) -> None:
        row_h = 24
        needed = row_h * len(rows) + 12
        self.ensure(needed)
        left = self.margin_x
        mid = 250
        right_w = self.width - self.margin_x * 2 - (mid - left)
        for idx, (k, v) in enumerate(rows):
            y = self.y - idx * row_h
            self.rect(left, y - 16, mid - left, 20, fill=(0.98, 0.98, 0.99))
            self.rect(mid, y - 16, right_w, 20)
            self.text(left + 8, y - 2, k, font="F2", size=10, color=(0.12, 0.12, 0.12))
            self.text(mid + 8, y - 2, v, size=10, color=(0.12, 0.12, 0.12))
        self.y -= row_h * len(rows) + 8

    def table(self, headers: list[str], rows: list[list[str]], widths: list[int], row_h: int = 24) -> None:
        needed = row_h * (len(rows) + 1) + 18
        self.ensure(needed)
        x0 = self.margin_x
        y = self.y
        x = x0
        for header, width in zip(headers, widths):
            self.rect(x, y - 18, width, row_h, fill=(0.92, 0.95, 0.99), stroke=(0.74, 0.82, 0.91))
            self.text(x + 6, y - 2, header, font="F2", size=9, color=(0.05, 0.18, 0.35))
            x += width
        y -= row_h
        for row in rows:
            x = x0
            for cell, width in zip(row, widths):
                self.rect(x, y - 18, width, row_h)
                for idx, line in enumerate(wrap(cell, width=max(8, int(width / 7)))):
                    if idx > 1:
                        break
                    self.text(x + 6, y - 2 - idx * 10, line, size=8, color=(0.12, 0.12, 0.12))
                x += width
            y -= row_h
        self.y = y - 10

    def build(self) -> bytes:
        if self.current:
            self._footer()
            self.pages.append(self.current)
            self.current = []

        objects: list[bytes] = []

        def add(obj: bytes) -> int:
            objects.append(obj)
            return len(objects)

        font1 = add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        font2 = add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

        page_ids: list[int] = []
        content_ids: list[int] = []
        for commands in self.pages:
            stream = "\n".join(commands).encode("latin-1", errors="replace")
            content_id = add(
                b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream"
            )
            content_ids.append(content_id)
            page_id = add(
                (
                    f"<< /Type /Page /Parent 0 0 R /MediaBox [0 0 {self.width} {self.height}] "
                    f"/Resources << /Font << /F1 {font1} 0 R /F2 {font2} 0 R >> >> "
                    f"/Contents {content_id} 0 R >>"
                ).encode("latin-1")
            )
            page_ids.append(page_id)

        pages_kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        pages_id = add(
            (
                f"<< /Type /Pages /Count {len(page_ids)} /Kids [{pages_kids}] >>"
            ).encode("latin-1")
        )

        catalog_id = add(f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1"))

        objects = [obj.replace(b"/Parent 0 0 R", f"/Parent {pages_id} 0 R".encode("latin-1")) for obj in objects]

        pdf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets = [0]
        for idx, obj in enumerate(objects, start=1):
            offsets.append(len(pdf))
            pdf.extend(f"{idx} 0 obj\n".encode("latin-1"))
            pdf.extend(obj)
            pdf.extend(b"\nendobj\n")

        xref_pos = len(pdf)
        pdf.extend(f"xref\n0 {len(objects)+1}\n".encode("latin-1"))
        pdf.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            pdf.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
        pdf.extend(
            (
                f"trailer\n<< /Size {len(objects)+1} /Root {catalog_id} 0 R >>\n"
                f"startxref\n{xref_pos}\n%%EOF\n"
            ).encode("latin-1")
        )
        return bytes(pdf)


def build_pdf() -> bytes:
    pdf = PDFWriter()
    pdf.new_page()
    pdf.title(
        "Projeção de Custos e Escala",
        "Plano financeiro-operacional para suportar crescimento acelerado de moradores em 10 condomínios com 300 unidades, preservando staging e preparando produção escalável.",
    )

    pdf.section("Resumo executivo")
    pdf.paragraph(
        f"O envelope recomendado para produção em 10 condomínios é de {usd(prod_recommended_total)} por mês em infraestrutura AWS. "
        f"Com ferramentas essenciais, o run-rate recomendado sobe para {usd(prod_recommended_total + tooling_lean_total)} por mês, "
        f"mantendo staging ativo em paralelo."
    )
    pdf.paragraph(
        f"Com staging e produção coexistindo, o custo combinado recomendado fica em {usd(combined_staging_plus_prod_lean)} por mês "
        f"mais {brl(P.registro_br_domain_year_brl)} por ano do domínio principal."
    )

    pdf.section("Premissas")
    pdf.key_value_grid(
        [
            ("Unidades alvo", "3.000"),
            ("Contas de moradores planejadas", "3.600"),
            ("Região AWS", "us-east-1"),
            ("Retenção de mídia ativa", "30 dias"),
            ("Mídia ativa estimada", "486 GB"),
            ("Pico simultâneo no mês 12", "280 moradores"),
        ]
    )

    pdf.section("Curva de crescimento")
    pdf.table(
        ["Marco", "Condomínios", "Unidades", "Acessos/mês", "Pico"],
        [
            ["Mês 1", "2", "600", "12.000", "50"],
            ["Mês 3", "4", "1.200", "24.000", "90"],
            ["Mês 6", "7", "2.100", "48.000", "160"],
            ["Mês 9", "9", "2.700", "84.000", "220"],
            ["Mês 12", "10", "3.000", "120.000", "280"],
        ],
        [70, 88, 86, 120, 70],
    )
    pdf.paragraph(
        "A curva foi modelada como exponencial com saturação operacional. Isso preserva o comportamento de adoção acelerada sem perder aderência ao limite físico de 3.000 unidades."
    )

    pdf.section("AWS: staging atual")
    pdf.table(
        ["Bloco", "Premissa", "Custo mensal"],
        [
            ["ECS backend", "1 task 0,5 vCPU / 1 GB", usd(calc["staging_backend"])],
            ["ECS frontend", "1 task 0,25 vCPU / 0,5 GB", usd(calc["staging_frontend"])],
            ["ALB", "listener HTTPS + baixo LCU", usd(18.00)],
            ["NAT Gateway", "single-AZ", usd(calc["nat_fixed"])],
            ["RDS", "db.t3.micro single-AZ", money_range(25, 35)],
            ["S3 + CloudWatch + ECR", "operação leve", usd(11.00)],
            ["Total staging", "faixa recomendada", money_range(115, 130)],
        ],
        [118, 228, 110],
    )

    pdf.section("AWS: produção alvo")
    pdf.table(
        ["Bloco", "Premissa", "Custo mensal"],
        [
            ["ECS backend", "4 tasks 0,5 vCPU / 1 GB", usd(calc["prod_backend_4"])],
            ["ECS frontend", "3 tasks 0,25 vCPU / 0,5 GB", usd(calc["prod_frontend_3"])],
            ["ALB", "base + 1,5 LCU média", usd(calc["alb_fixed"] + calc["alb_lcu_1_5"])],
            ["NAT Gateway", "single NAT com folga", usd(37.85)],
            ["RDS", "Multi-AZ, classe equivalente db.t4g.medium", money_range(160, 190)],
            ["S3", "486 GB ativos + requests", usd(16.00)],
            ["CloudWatch + ECR", "logs e imagens", usd(22.00)],
            ["Total produção", "faixa recomendada", money_range(360, 430)],
        ],
        [118, 228, 110],
    )

    pdf.new_page()
    pdf.section("Ferramentas complementares")
    pdf.table(
        ["Categoria", "Premissa", "Custo"],
        [
            ["Domínio .com.br", "Registro anual", f"{brl(P.registro_br_domain_year_brl)}/ano"],
            ["Route 53", "Hosted Zone", f"{usd(P.route53_hosted_zone_month)}/mês"],
            ["SES", "60.000 e-mails/mês", f"{usd(calc['ses_60000'])}/mês"],
            ["Workspace", "5 caixas corporativas", f"{usd(calc['workspace_5'])}/mês"],
            ["WhatsApp", "5.000 mensagens críticas/mês", f"{usd(calc['wa_5000_auth'])}/mês"],
            ["GitHub Actions", "até 2.000 min Linux/mês", f"{usd(0.0)}/mês"],
        ],
        [120, 225, 111],
    )
    pdf.paragraph(
        "WhatsApp deve ser tratado como canal premium. O melhor uso econômico é recuperação de senha, alertas críticos e notificações administrativas de alto valor."
    )

    pdf.section("Consolidação mensal")
    pdf.table(
        ["Cenário", "Total mensal"],
        [
            ["Produção recomendada", f"{usd(prod_recommended_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano"],
            ["Produção expandida", f"{usd(prod_recommended_total + tooling_expanded_total)} + {brl(P.registro_br_domain_year_brl)}/ano"],
            ["Staging + produção enxuta", f"{usd(combined_staging_plus_prod_lean)} + {brl(P.registro_br_domain_year_brl)}/ano"],
            ["Staging + produção expandida", f"{usd(combined_staging_plus_prod_expanded)} + {brl(P.registro_br_domain_year_brl)}/ano"],
        ],
        [200, 256],
    )

    pdf.section("Recomendação ao investidor")
    for line in [
        f"Trabalhar com envelope recomendado de {usd(prod_recommended_total + tooling_lean_total)} por mês para a entrada nos 10 condomínios.",
        f"Reservar headroom financeiro até {usd(prod_peak_total + tooling_expanded_total)} por mês para picos, campanhas e sazonalidade.",
        "Controlar custo variável com WhatsApp usando push e e-mail como canais padrão.",
        "Revisar o sizing do RDS na virada entre 7 e 10 condomínios, porque esse é o principal custo estrutural depois do NAT Gateway.",
    ]:
        pdf.paragraph(line, bullet="•")

    pdf.section("Fontes")
    for label, url in sources:
        pdf.paragraph(f"{label}: {url}", size=9)

    return pdf.build()


def build_branded_pdf() -> bytes:
    pdf = PDFWriter()
    pdf.new_page()
    pdf.title(
        "TECHUSER TECHNOLOGY",
        "Relatório executivo para investidor com projeção de escala, custos operacionais e envelope financeiro do App Condo Darly para 10 condomínios.",
    )
    pdf.section("Mensagem principal")
    pdf.paragraph(
        f"O envelope recomendado para produção em 10 condomínios é de {usd(prod_recommended_total + tooling_lean_total)} por mês, "
        f"com `staging` ativo e operação orientada por automação de deploy, SES e controle de custo variável no WhatsApp."
    )
    pdf.section("Faixas de custo")
    pdf.table(
        ["Faixa", "Total mensal"],
        [
            ["Produção recomendada", f"{usd(prod_recommended_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano"],
            ["Produção expandida", f"{usd(prod_recommended_total + tooling_expanded_total)} + {brl(P.registro_br_domain_year_brl)}/ano"],
            ["Staging + produção enxuta", f"{usd(combined_staging_plus_prod_lean)} + {brl(P.registro_br_domain_year_brl)}/ano"],
        ],
        [210, 246],
    )
    pdf.section("Tese de eficiência")
    for line in [
        "A infraestrutura principal já está aderente ao desenho SaaS do produto.",
        "SES resolve e-mail transacional com baixo custo marginal.",
        "WhatsApp entra apenas em fluxos de alto valor operacional.",
        "RDS e NAT Gateway são os dois pontos estruturais que merecem vigilância financeira.",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Fontes")
    for label, url in sources:
        pdf.paragraph(f"{label}: {url}", size=9)
    return pdf.build()


def build_brl_pdf() -> bytes:
    pdf = PDFWriter()
    pdf.new_page()
    pdf.title(
        "Versão em BRL",
        f"Conversão executiva dos principais envelopes financeiros com câmbio de trabalho de 1 USD = {brl(FX_USD_BRL)}.",
    )
    pdf.section("Premissa cambial")
    pdf.key_value_grid(
        [
            ("Taxa base", brl(FX_USD_BRL)),
            ("Sensibilidade inferior", brl(FX_SENS_LOW)),
            ("Sensibilidade superior", brl(FX_SENS_HIGH)),
            ("Domínio .com.br", f"{brl(P.registro_br_domain_year_brl)}/ano"),
        ]
    )
    pdf.section("Conversão dos envelopes")
    pdf.table(
        ["Cenário", "USD/mês", "BRL/mês"],
        [
            ["Staging atual", usd(staging_total), brl(brl_from_usd(staging_total))],
            ["Produção recomendada + ferramentas", usd(prod_recommended_total + tooling_lean_total), brl(brl_from_usd(prod_recommended_total + tooling_lean_total))],
            ["Produção expandida", usd(prod_recommended_total + tooling_expanded_total), brl(brl_from_usd(prod_recommended_total + tooling_expanded_total))],
            ["Staging + produção enxuta", usd(combined_staging_plus_prod_lean), brl(brl_from_usd(combined_staging_plus_prod_lean))],
        ],
        [190, 110, 140],
    )
    pdf.section("Sensibilidade cambial")
    pdf.table(
        ["USD/BRL", "Cenário recomendado em BRL"],
        [
            [brl(FX_SENS_LOW), brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_LOW))],
            [brl(FX_USD_BRL), brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_USD_BRL))],
            [brl(FX_SENS_HIGH), brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_HIGH))],
        ],
        [150, 250],
    )
    pdf.paragraph("Essa versão é adequada para discussão comercial e financeira em comitês locais. O fechamento contratual deve ser revisado com o câmbio da data de contratação.")
    return pdf.build()


def build_pitch_pdf() -> bytes:
    pdf = PDFWriter()
    pdf.new_page()
    pdf.title(
        "One Pager do Investidor",
        "Síntese executiva para reunião de captação, com tese, envelope financeiro e uso do capital.",
    )
    pdf.section("Tese")
    pdf.paragraph(
        "Plataforma condominial com operação web/app, backend já estruturado em AWS, preparada para escalar até 10 condomínios com custo recorrente previsível."
    )
    pdf.section("Indicadores-chave")
    pdf.key_value_grid(
        [
            ("Unidades alvo", "3.000"),
            ("Contas planejadas", "3.600"),
            ("Acessos/mês no mês 12", "120.000"),
            ("Pico simultâneo", "280"),
            ("Envelope recomendado", usd(prod_recommended_total + tooling_lean_total)),
        ]
    )
    pdf.section("Estrutura de custo")
    for line in [
        f"AWS produção recomendada: {usd(prod_recommended_total)} por mês.",
        f"Ferramentas e comunicação essenciais: {usd(tooling_lean_total)} por mês.",
        f"Staging paralelo: {usd(staging_total)} por mês.",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Uso do capital")
    for line in [
        "crescimento comercial de novos condomínios",
        "robustez operacional da produção",
        "canais transacionais e suporte ao morador",
        "governança técnica e automação de deploy",
    ]:
        pdf.paragraph(line, bullet="•")
    pdf.section("Envelope sugerido")
    pdf.paragraph(f"Operação recomendada: {usd(prod_recommended_total + tooling_lean_total)} por mês.")
    pdf.paragraph(f"Operação expandida: {usd(prod_recommended_total + tooling_expanded_total)} por mês.")
    pdf.paragraph(f"Headroom de pico: {money_range(480 + tooling_lean_total, 560 + tooling_expanded_total)} por mês.")
    return pdf.build()


def html_shell(title: str, subtitle: str, body: str) -> str:
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <style>
    :root {{
      --bg: #f4f6fb;
      --paper: #ffffff;
      --ink: #152033;
      --muted: #5f6b7a;
      --brand: #0d3a66;
      --brand-soft: #dcecff;
      --line: #d6dfeb;
      --accent: #179b7e;
      --warn: #c47d10;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      font-family: "Segoe UI", "Trebuchet MS", sans-serif;
      background:
        radial-gradient(circle at top right, rgba(23, 155, 126, 0.10), transparent 28%),
        linear-gradient(180deg, #edf3fb 0%, var(--bg) 100%);
      color: var(--ink);
    }}
    .wrap {{
      max-width: 1100px;
      margin: 0 auto;
      padding: 32px 20px 56px;
    }}
    .hero {{
      background: linear-gradient(135deg, #0d2542 0%, #0d3a66 55%, #1f5f9d 100%);
      color: #fff;
      border-radius: 24px;
      padding: 34px;
      box-shadow: 0 22px 70px rgba(14, 35, 62, 0.18);
    }}
    .eyebrow {{
      display: flex;
      align-items: center;
      gap: 12px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      font-size: 12px;
      opacity: 0.82;
      margin-bottom: 14px;
    }}
    .eyebrow img {{
      width: 34px;
      height: 34px;
      border-radius: 10px;
      box-shadow: 0 8px 18px rgba(0,0,0,0.18);
      background: rgba(255,255,255,0.12);
      flex: 0 0 auto;
    }}
    h1 {{
      margin: 0 0 10px;
      font-size: 40px;
      line-height: 1.05;
    }}
    .hero p {{
      margin: 0;
      max-width: 760px;
      font-size: 18px;
      line-height: 1.55;
      color: rgba(255,255,255,0.92);
    }}
    .meta {{
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 22px;
    }}
    .pill {{
      padding: 10px 14px;
      border-radius: 999px;
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.14);
      font-size: 14px;
    }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 18px;
      margin-top: 24px;
    }}
    .card {{
      grid-column: span 12;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 20px;
      padding: 24px;
      box-shadow: 0 10px 30px rgba(22, 41, 71, 0.05);
    }}
    .card.half {{ grid-column: span 6; }}
    .card.third {{ grid-column: span 4; }}
    .card.two-thirds {{ grid-column: span 8; }}
    h2 {{
      margin: 0 0 14px;
      font-size: 22px;
      color: var(--brand);
    }}
    h3 {{
      margin: 0 0 10px;
      font-size: 17px;
      color: var(--brand);
    }}
    p, li {{
      font-size: 15px;
      line-height: 1.65;
      color: var(--ink);
    }}
    .muted {{ color: var(--muted); }}
    .kpis {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 14px;
    }}
    .kpi {{
      background: linear-gradient(180deg, #f9fbff 0%, #eef5ff 100%);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 18px;
    }}
    .kpi .label {{
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 10px;
    }}
    .kpi .value {{
      font-size: 28px;
      font-weight: 700;
      color: var(--brand);
    }}
    .gallery {{
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 14px;
    }}
    .shot {{
      grid-column: span 6;
      background: #f8fbff;
      border: 1px solid var(--line);
      border-radius: 18px;
      overflow: hidden;
    }}
    .shot.mobile {{
      grid-column: span 3;
    }}
    .shot img {{
      display: block;
      width: 100%;
      height: auto;
      background: #eef5ff;
    }}
    .shot .caption {{
      padding: 14px 14px 16px;
      font-size: 13px;
      color: var(--muted);
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      overflow: hidden;
      border-radius: 16px;
      border: 1px solid var(--line);
    }}
    th, td {{
      text-align: left;
      padding: 12px 14px;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
      font-size: 14px;
    }}
    th {{
      background: #eef5ff;
      color: var(--brand);
      font-size: 12px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }}
    tr:last-child td {{ border-bottom: none; }}
    .callout {{
      border-left: 5px solid var(--accent);
      background: #f2fbf8;
      padding: 16px 18px;
      border-radius: 14px;
    }}
    .warn {{
      border-left-color: var(--warn);
      background: #fff7ea;
    }}
    .footer {{
      margin-top: 28px;
      color: var(--muted);
      font-size: 13px;
    }}
    a {{ color: #0f5e9c; text-decoration: none; }}
    a:hover {{ text-decoration: underline; }}
    @media (max-width: 820px) {{
      h1 {{ font-size: 31px; }}
      .card.half, .card.third, .card.two-thirds, .shot, .shot.mobile {{ grid-column: span 12; }}
    }}
  </style>
</head>
<body>
  <div class="wrap">
    <section class="hero">
      <div class="eyebrow"><img src="{logo_data_uri}" alt="TechUser logo"> <span>TechUser Technology</span></div>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <div class="meta">
        <div class="pill">Emitido em {REPORT_DATE.strftime("%d/%m/%Y")}</div>
        <div class="pill">Investidor: {INVESTOR_NAME}</div>
        <div class="pill">Preparado para investidor</div>
        <div class="pill">Base técnica: App Condo Darly</div>
      </div>
    </section>
    {body}
    <div class="footer">Documento gerado automaticamente a partir do repositório do projeto. Revisar câmbio e preços antes de contratação.</div>
  </div>
</body>
</html>
"""


def build_branded_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Mensagem principal</h2>
        <p>O App Condo Darly já possui base técnica compatível com uma operação multi-condomínio. Para absorver o crescimento acelerado de <strong>10 condomínios com 300 unidades</strong>, o envelope financeiro recomendado para produção é de <strong>{usd(prod_recommended_total + tooling_lean_total)} por mês</strong>, mantendo <code>staging</code> ativo e governando o WhatsApp como canal premium.</p>
      </article>
      <article class="card">
        <h2>Indicadores de negócio</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Condomínios alvo</div><div class="value">10</div></div>
          <div class="kpi"><div class="label">Unidades alvo</div><div class="value">3.000</div></div>
          <div class="kpi"><div class="label">Contas planejadas</div><div class="value">3.600</div></div>
          <div class="kpi"><div class="label">Acessos/mês</div><div class="value">120 mil</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Totais consolidados</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Ambiente de homologação</div><div class="value">{usd(staging_total)}</div></div>
          <div class="kpi"><div class="label">Ambiente de operação</div><div class="value">{usd(prod_recommended_total)}</div></div>
          <div class="kpi"><div class="label">Ferramentas e canais</div><div class="value">{usd(tooling_lean_total)}</div></div>
          <div class="kpi"><div class="label">Total mensal recomendado</div><div class="value">{usd(combined_staging_plus_prod_lean)}</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Faixas de custo</h2>
        <table>
          <thead><tr><th>Faixa</th><th>Total mensal</th></tr></thead>
          <tbody>
            <tr><td>Ambiente de operação recomendado</td><td>{usd(prod_recommended_total + tooling_lean_total)} + {brl(P.registro_br_domain_year_brl)}/ano</td></tr>
            <tr><td>Ambiente de operação expandido</td><td>{usd(prod_recommended_total + tooling_expanded_total)} + {brl(P.registro_br_domain_year_brl)}/ano</td></tr>
            <tr><td>Homologação + operação enxuta</td><td>{usd(combined_staging_plus_prod_lean)} + {brl(P.registro_br_domain_year_brl)}/ano</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Leitura executiva dos ambientes</h2>
        <ol>
          <li><strong>Ambiente de homologação</strong>: mantém QA, validações e deploy controlado sem inflar o custo recorrente.</li>
          <li><strong>Ambiente de operação</strong>: absorve o tráfego real dos condomínios e concentra o custo estrutural.</li>
          <li><code>SES</code> resolve o e-mail com custo marginal baixo.</li>
          <li><code>WhatsApp</code> entra apenas onde agrega valor operacional real.</li>
        </ol>
      </article>
      <article class="card">
        <h2>Publicação ideal na AWS</h2>
        <div class="callout">
          <p><strong>Recomendação:</strong> publicar esta versão HTML em <strong>AWS Amplify Hosting</strong> ou em <strong>S3 + CloudFront</strong>.</p>
          <p class="muted">A própria documentação da AWS recomenda Amplify Hosting para conteúdo estático em S3, com CDN e HTTPS gerenciado. CloudFront continua sendo a opção mais controlável quando você quer distribuição própria e cache fino.</p>
        </div>
      </article>
      <article class="card">
        <h2>Fontes oficiais</h2>
        <ul>
          {"".join(f'<li><a href="{url}">{label}</a></li>' for label, url in sources)}
        </ul>
      </article>
    </section>
    """
    return html_shell(
        "Relatório Executivo para Investidor",
        f"Versão institucional TechUser preparada para {INVESTOR_NAME}, com foco em envelope financeiro, eficiência operacional e capacidade de crescimento.",
        body,
    )


def build_brl_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Premissa cambial</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Taxa base</div><div class="value">{brl(FX_USD_BRL)}</div></div>
          <div class="kpi"><div class="label">Sensibilidade baixa</div><div class="value">{brl(FX_SENS_LOW)}</div></div>
          <div class="kpi"><div class="label">Sensibilidade alta</div><div class="value">{brl(FX_SENS_HIGH)}</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Totais em BRL</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Homologação</div><div class="value">{brl(brl_from_usd(staging_total))}</div></div>
          <div class="kpi"><div class="label">Operação</div><div class="value">{brl(brl_from_usd(prod_recommended_total))}</div></div>
          <div class="kpi"><div class="label">Ferramentas e canais</div><div class="value">{brl(brl_from_usd(tooling_lean_total))}</div></div>
          <div class="kpi"><div class="label">Total recomendado</div><div class="value">{brl(brl_from_usd(combined_staging_plus_prod_lean))}</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Conversão dos envelopes</h2>
        <table>
          <thead><tr><th>Cenário</th><th>USD/mês</th><th>BRL/mês</th></tr></thead>
          <tbody>
            <tr><td>Ambiente de homologação</td><td>{usd(staging_total)}</td><td>{brl(brl_from_usd(staging_total))}</td></tr>
            <tr><td>Ambiente de operação + ferramentas</td><td>{usd(prod_recommended_total + tooling_lean_total)}</td><td>{brl(brl_from_usd(prod_recommended_total + tooling_lean_total))}</td></tr>
            <tr><td>Operação expandida</td><td>{usd(prod_recommended_total + tooling_expanded_total)}</td><td>{brl(brl_from_usd(prod_recommended_total + tooling_expanded_total))}</td></tr>
            <tr><td>Homologação + operação enxuta</td><td>{usd(combined_staging_plus_prod_lean)}</td><td>{brl(brl_from_usd(combined_staging_plus_prod_lean))}</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Sensibilidade cambial</h2>
        <table>
          <thead><tr><th>USD/BRL</th><th>Cenário recomendado</th></tr></thead>
          <tbody>
            <tr><td>{brl(FX_SENS_LOW)}</td><td>{brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_LOW))}</td></tr>
            <tr><td>{brl(FX_USD_BRL)}</td><td>{brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_USD_BRL))}</td></tr>
            <tr><td>{brl(FX_SENS_HIGH)}</td><td>{brl(brl_from_usd(prod_recommended_total + tooling_lean_total, FX_SENS_HIGH))}</td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Leituras executivas</h2>
        <div class="callout warn">
          <p>Essa versão é adequada para discussão com investidor local e comitê financeiro.</p>
          <p class="muted">A maior volatilidade em BRL vem do custo dolarizado da AWS e dos canais de mensageria. O domínio <code>.com.br</code> já foi mantido separado em moeda local.</p>
        </div>
      </article>
    </section>
    """
    return html_shell(
        "Relatório em BRL",
        f"Conversão executiva dos principais envelopes financeiros para {INVESTOR_NAME}, com câmbio de trabalho de 1 USD = {brl(FX_USD_BRL)}.",
        body,
    )


def build_pitch_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card third">
        <h3>Unidades alvo</h3>
        <p><strong>3.000</strong></p>
      </article>
      <article class="card third">
        <h3>Contas planejadas</h3>
        <p><strong>3.600</strong></p>
      </article>
      <article class="card third">
        <h3>Acessos/mês</h3>
        <p><strong>120.000</strong></p>
      </article>
      <article class="card">
        <h2>Totais mensais</h2>
        <div class="kpis">
          <div class="kpi"><div class="label">Homologação</div><div class="value">{usd(staging_total)}</div></div>
          <div class="kpi"><div class="label">Operação</div><div class="value">{usd(prod_recommended_total)}</div></div>
          <div class="kpi"><div class="label">Ferramentas</div><div class="value">{usd(tooling_lean_total)}</div></div>
          <div class="kpi"><div class="label">Total recomendado</div><div class="value">{usd(combined_staging_plus_prod_lean)}</div></div>
        </div>
      </article>
      <article class="card">
        <h2>Tese</h2>
        <p>Plataforma condominial com operação web/app, backend já estruturado em AWS, preparada para escalar até <strong>10 condomínios / 3.000 unidades</strong> com custo recorrente controlado e canais de comunicação multicanal.</p>
      </article>
      <article class="card half">
        <h2>Estrutura de custo</h2>
        <ul>
          <li>Ambiente de operação recomendado: <strong>{usd(prod_recommended_total)}</strong> por mês</li>
          <li>Ferramentas e comunicação essenciais: <strong>{usd(tooling_lean_total)}</strong> por mês</li>
          <li>Ambiente de homologação paralelo: <strong>{usd(staging_total)}</strong> por mês</li>
        </ul>
      </article>
      <article class="card half">
        <h2>Envelope sugerido</h2>
        <div class="callout">
          <p>Operação recomendada: <strong>{usd(prod_recommended_total + tooling_lean_total)}</strong> por mês.</p>
          <p>Operação expandida: <strong>{usd(prod_recommended_total + tooling_expanded_total)}</strong> por mês.</p>
          <p>Headroom de pico: <strong>{money_range(480 + tooling_lean_total, 560 + tooling_expanded_total)}</strong> por mês.</p>
        </div>
      </article>
      <article class="card">
        <h2>Uso do capital</h2>
        <ol>
          <li>crescimento comercial de novos condomínios</li>
          <li>robustez operacional da produção</li>
          <li>canais transacionais e suporte ao morador</li>
          <li>governança técnica e automação de deploy</li>
        </ol>
      </article>
    </section>
    """
    return html_shell(
        "One Pager do Investidor",
        f"Síntese executiva preparada para {INVESTOR_NAME}, com tese, envelope financeiro e uso do capital.",
        body,
    )


def build_index_html() -> str:
    body = f"""
    <section class="grid">
      <article class="card">
        <h2>Visão executiva</h2>
        <p>Material preparado para <strong>{INVESTOR_NAME}</strong>, com foco em decisão de investimento, previsibilidade de custo e capacidade de escala para <strong>10 condomínios / 3.000 unidades</strong>.</p>
        <div class="kpis">
          <div class="kpi"><div class="label">Ambiente de operação</div><div class="value">{usd(prod_recommended_total)}</div></div>
          <div class="kpi"><div class="label">Ferramentas e canais</div><div class="value">{usd(tooling_lean_total)}</div></div>
          <div class="kpi"><div class="label">Homologação</div><div class="value">{usd(staging_total)}</div></div>
          <div class="kpi"><div class="label">Total recomendado</div><div class="value">{usd(combined_staging_plus_prod_lean)}</div></div>
        </div>
      </article>
      <article class="card half">
        <h2>Tese do investimento</h2>
        <ol>
          <li>produto já estruturado em AWS, com fluxo web/app e módulos operacionais ativos</li>
          <li>crescimento suportado com autoscaling e custo previsível</li>
          <li>comunicação multicanal com uso controlado de WhatsApp</li>
          <li>governança técnica com CI, QA e deploy controlado</li>
        </ol>
      </article>
      <article class="card half">
        <h2>Envelope financeiro</h2>
        <div class="callout">
          <p><strong>Operação recomendada:</strong> {usd(prod_recommended_total + tooling_lean_total)} por mês.</p>
          <p><strong>Operação expandida:</strong> {usd(prod_recommended_total + tooling_expanded_total)} por mês.</p>
          <p><strong>Headroom de pico:</strong> {money_range(480 + tooling_lean_total, 560 + tooling_expanded_total)} por mês.</p>
        </div>
      </article>
      <article class="card two-thirds">
        <h2>Prova visual do produto</h2>
        <div class="gallery">
          <div class="shot"><img src="{admin_dashboard_img}" alt="Dashboard administrativo"><div class="caption">Dashboard administrativo com visão operacional, usuários, ocorrências e canais.</div></div>
          <div class="shot"><img src="{morador_dashboard_img}" alt="Dashboard do morador"><div class="caption">Experiência do morador com acesso a serviços, avisos e comunicação centralizada.</div></div>
          <div class="shot"><img src="{admin_zeladoria_img}" alt="Módulo de zeladoria"><div class="caption">Módulo de zeladoria com tarefas, status e acompanhamento operacional.</div></div>
          <div class="shot mobile"><img src="{mobile_dashboard_img}" alt="Visão mobile do dashboard"><div class="caption">Visão mobile real para reforçar aderência web/app.</div></div>
        </div>
      </article>
      <article class="card third">
        <h2>Módulos ativos</h2>
        <ul>
          <li>autenticação por perfil</li>
          <li>administração e usuários</li>
          <li>ocorrências</li>
          <li>ouvidoria</li>
          <li>zeladoria</li>
          <li>avisos do morador</li>
          <li>comunicados e anúncios</li>
        </ul>
      </article>
      <article class="card">
        <h2>Materiais disponíveis</h2>
        <p>Escolha o formato de leitura conforme o contexto da reunião.</p>
        <table>
          <thead><tr><th>Material</th><th>Formato</th><th>Arquivo</th></tr></thead>
          <tbody>
            <tr><td>Relatório executivo TechUser</td><td>HTML</td><td><a href="relatorio-investidor-techuser.html">abrir</a></td></tr>
            <tr><td>Relatório executivo TechUser</td><td>PDF</td><td><a href="relatorio-investidor-techuser.pdf">baixar</a></td></tr>
            <tr><td>Relatório em BRL</td><td>HTML</td><td><a href="relatorio-investidor-techuser-brl.html">abrir</a></td></tr>
            <tr><td>Relatório em BRL</td><td>PDF</td><td><a href="relatorio-investidor-techuser-brl.pdf">baixar</a></td></tr>
            <tr><td>One-pager executivo</td><td>HTML</td><td><a href="one-pager-investidor-techuser.html">abrir</a></td></tr>
            <tr><td>One-pager executivo</td><td>PDF</td><td><a href="one-pager-investidor-techuser.pdf">baixar</a></td></tr>
          </tbody>
        </table>
      </article>
      <article class="card half">
        <h2>Uso recomendado</h2>
        <ol>
          <li>HTML para apresentação ao vivo no navegador.</li>
          <li>PDF para envio formal e registro da proposta.</li>
          <li>Versão em BRL para discussão financeira local.</li>
        </ol>
      </article>
      <article class="card half">
        <h2>Canal publicado</h2>
        <div class="callout">
          <p>Esta landing page é a porta de entrada do investidor em <strong>investidor.techuser.com.br</strong>.</p>
          <p class="muted">A navegação foi organizada para reduzir atrito: visão executiva primeiro, relatório detalhado depois.</p>
        </div>
      </article>
    </section>
    """
    return html_shell(
        "Central de Materiais do Investidor",
        f"Índice central para apresentação dos materiais do App Condo Darly preparados para {INVESTOR_NAME}.",
        body,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    md_path = OUT_DIR / "relatorio-projecao-custos-10-condominios.md"
    pdf_path = OUT_DIR / "relatorio-projecao-custos-10-condominios.pdf"
    branded_md_path = OUT_DIR / "relatorio-investidor-techuser.md"
    branded_pdf_path = OUT_DIR / "relatorio-investidor-techuser.pdf"
    branded_html_path = OUT_DIR / "relatorio-investidor-techuser.html"
    brl_md_path = OUT_DIR / "relatorio-investidor-techuser-brl.md"
    brl_pdf_path = OUT_DIR / "relatorio-investidor-techuser-brl.pdf"
    brl_html_path = OUT_DIR / "relatorio-investidor-techuser-brl.html"
    pitch_md_path = OUT_DIR / "one-pager-investidor-techuser.md"
    pitch_pdf_path = OUT_DIR / "one-pager-investidor-techuser.pdf"
    pitch_html_path = OUT_DIR / "one-pager-investidor-techuser.html"
    index_html_path = OUT_DIR / "index.html"

    md_path.write_text(markdown, encoding="utf-8")
    pdf_path.write_bytes(build_pdf())
    branded_md_path.write_text(branded_markdown, encoding="utf-8")
    branded_pdf_path.write_bytes(build_branded_pdf())
    branded_html_path.write_text(build_branded_html(), encoding="utf-8")
    brl_md_path.write_text(brl_markdown, encoding="utf-8")
    brl_pdf_path.write_bytes(build_brl_pdf())
    brl_html_path.write_text(build_brl_html(), encoding="utf-8")
    pitch_md_path.write_text(pitch_markdown, encoding="utf-8")
    pitch_pdf_path.write_bytes(build_pitch_pdf())
    pitch_html_path.write_text(build_pitch_html(), encoding="utf-8")
    index_html_path.write_text(build_index_html(), encoding="utf-8")

    print(md_path)
    print(pdf_path)
    print(branded_md_path)
    print(branded_pdf_path)
    print(branded_html_path)
    print(brl_md_path)
    print(brl_pdf_path)
    print(brl_html_path)
    print(pitch_md_path)
    print(pitch_pdf_path)
    print(pitch_html_path)
    print(index_html_path)


if __name__ == "__main__":
    main()
