# Relatório Executivo para Investidor

## TECHUSER TECHNOLOGY | App Condo Darly

Destinatário: Djeidson Pierre

Data de consolidação: 07/03/2026

Destinatário: Djeidson Pierre

## Mensagem principal

O App Condo Darly já possui base técnica e arquitetura compatíveis com uma operação multi-condomínio. Para absorver o crescimento acelerado de **10 condomínios com 300 unidades**, o envelope financeiro recomendado para produção é de **US$ 458.50 por mês**, mantendo o ambiente de homologação ativo e governando o WhatsApp como canal premium.

## O que está sendo financiado

- infraestrutura AWS para operação SaaS com `ECS Fargate + ALB + RDS + S3`
- comunicação transacional com `SES`
- comunicação premium/recuperação crítica com `WhatsApp`
- produtividade interna com `Google Workspace`
- governança técnica via `GitHub Actions`

## Faixas de custo operacional

| Faixa | Total mensal |
| --- | ---: |
| Produção recomendada | US$ 458.50 + R$ 40.00/ano |
| Produção expandida | US$ 625.50 + R$ 40.00/ano |
| Staging + produção enxuta | US$ 578.50 + R$ 40.00/ano |

## Tese de eficiência

1. `staging` fica enxuto e não contamina o custo de produção.
2. `SES` resolve o e-mail com custo marginal baixo.
3. `WhatsApp` entra apenas onde agrega valor operacional real.
4. O principal custo estrutural é `RDS`, seguido de `NAT Gateway`, e ambos podem ser escalados com previsibilidade.

## Fontes oficiais

- [AWS Fargate pricing](https://aws.amazon.com/fargate/pricing/)
- [AWS Elastic Load Balancing pricing](https://aws.amazon.com/elasticloadbalancing/pricing/)
- [AWS VPC pricing (NAT Gateway)](https://aws.amazon.com/vpc/pricing/)
- [Amazon Route 53 pricing](https://aws.amazon.com/route53/pricing/)
- [Amazon SES pricing](https://aws.amazon.com/ses/pricing/)
- [Amazon S3 pricing](https://aws.amazon.com/s3/pricing/)
- [Amazon RDS for PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/)
- [GitHub Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
- [GitHub pricing](https://github.com/pricing)
- [Google Workspace pricing](https://workspace.google.com/pricing.html)
- [Twilio WhatsApp pricing (Brazil)](https://www.twilio.com/en-us/whatsapp/pricing/br)
- [WhatsApp Business Platform pricing](https://business.whatsapp.com/products/platform-pricing)
- [NIC.br on domain cost reference](https://nic.br/noticia/na-midia/cresce-o-numero-de-empreendedores-no-pais-e-no-registro-br/)
- [USD/BRL spot reference (07/03/2026)](https://30rates.com/usd-to-brl-forecast-today-dollar-to-real)
