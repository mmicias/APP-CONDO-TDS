# Relatório de Projeção de Custos

## App Condo Darly

Data de consolidação: 07/03/2026

Destinatário: Djeidson Pierre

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
| ECS backend | 1 task `0,5 vCPU / 1 GB` | US$ 18.02 |
| ECS frontend | 1 task `0,25 vCPU / 0,5 GB` | US$ 9.01 |
| ALB | listener HTTPS + baixo uso de LCU | US$ 18.00 |
| NAT Gateway | 1 NAT single-AZ | US$ 32.85 |
| RDS PostgreSQL | `db.t3.micro`, single-AZ, 20 GB | US$ 25.00 a US$ 35.00 |
| S3 + requests | staging leve | US$ 3.00 |
| CloudWatch + ECR | logs e imagens | US$ 8.00 |
| **Total staging** |  | **US$ 115.00 a US$ 130.00** |

### 5.2 Produção futura: 10 condomínios / 3.000 unidades

#### Cenário recomendado para investidor

| Bloco | Premissa | Custo mensal |
| --- | --- | ---: |
| ECS backend | 4 tasks `0,5 vCPU / 1 GB` | US$ 72.08 |
| ECS frontend | 3 tasks `0,25 vCPU / 0,5 GB` | US$ 27.03 |
| ALB | base fixa + 1,5 LCU média | US$ 25.19 |
| NAT Gateway | 1 NAT + folga de tráfego administrativo | US$ 37.85 |
| RDS PostgreSQL | Multi-AZ, classe equivalente a `db.t4g.medium`, 100-200 GB | US$ 160.00 a US$ 190.00 |
| S3 + requests | ~486 GB ativos + requests + lifecycle | US$ 16.00 |
| CloudWatch + ECR | logs, métricas e imagens | US$ 22.00 |
| **Total produção recomendado** |  | **US$ 360.00 a US$ 430.00** |

#### Cenário de reserva para pico

| Bloco | Premissa | Custo mensal |
| --- | --- | ---: |
| ECS backend | 6 tasks `0,5 vCPU / 1 GB` | US$ 108.12 |
| ECS frontend | 4 tasks `0,25 vCPU / 0,5 GB` | US$ 36.04 |
| ALB | base fixa + 3 LCU | US$ 33.95 |
| NAT Gateway | maior folga | US$ 42.85 |
| RDS PostgreSQL | Multi-AZ reforçado | US$ 200.00 a US$ 240.00 |
| S3 + requests | maior volume de mídia | US$ 24.00 |
| CloudWatch + ECR | retenção e métricas ampliadas | US$ 35.00 |
| **Total produção com headroom** |  | **US$ 480.00 a US$ 560.00** |

## 6. Custos de ferramentas e canais

### 6.1 Domínio e DNS

| Item | Premissa | Custo |
| --- | --- | ---: |
| Registro do domínio `.com.br` | referência institucional NIC.br | R$ 40.00/ano |
| Route 53 Hosted Zone | 1 zona hospedada | US$ 0.50/mês |
| ACM TLS | certificado gerenciado | US$ 0.00/mês |

### 6.2 E-mail

#### E-mail transacional

| Volume | Serviço | Custo mensal |
| --- | --- | ---: |
| 10.000 e-mails/mês | Amazon SES | US$ 1.00 |
| 60.000 e-mails/mês | Amazon SES | US$ 6.00 |
| 120.000 e-mails/mês | Amazon SES | US$ 12.00 |

#### Caixas corporativas

| Equipe | Serviço | Custo mensal |
| --- | --- | ---: |
| 5 caixas | Google Workspace Business Starter | US$ 35.00 |
| 10 caixas | Google Workspace Business Starter | US$ 70.00 |

### 6.3 WhatsApp

O código atual já foi preparado para Twilio. Para orçamento conservador, o melhor é usar WhatsApp apenas em:

- recuperação de senha
- alertas críticos
- comunicação administrativa de alto valor

| Uso | Base de cálculo | Custo mensal |
| --- | --- | ---: |
| Crítico/essencial | 5.000 mensagens de autenticação | US$ 42.00 |
| Operação ampliada | 20.000 mensagens de autenticação | US$ 168.00 |

### 6.4 CI/CD

| Item | Premissa | Custo |
| --- | --- | ---: |
| GitHub Actions | até 2.000 minutos Linux/mês no plano Free org | US$ 0.00/mês |
| Excedente de 500 min | caso o projeto estoure a franquia | US$ 4.00 |

## 7. Consolidação financeira

### 7.1 Run-rate mensal de operação

| Cenário | Plataforma | Ferramentas | Total mensal |
| --- | ---: | ---: | ---: |
| Staging atual | US$ 120.00 | US$ 1.50 + domínio anual | US$ 121.50 + R$ 40.00/ano |
| Produção enxuta | US$ 300.00 | US$ 83.50 + domínio anual | US$ 383.50 + R$ 40.00/ano |
| Produção recomendada | US$ 375.00 | US$ 83.50 + domínio anual | US$ 458.50 + R$ 40.00/ano |
| Produção expandida | US$ 375.00 | US$ 250.50 + domínio anual | US$ 625.50 + R$ 40.00/ano |

### 7.2 Staging + produção em paralelo

| Cenário | Total mensal |
| --- | ---: |
| Operação paralela enxuta | US$ 578.50 + R$ 40.00/ano |
| Operação paralela expandida | US$ 745.50 + R$ 40.00/ano |

## 8. Recomendação executiva

1. **Manter `staging` enxuto** e usar `produção` com autoscaling por CPU/memória.
2. **Controlar o WhatsApp como canal premium**, deixando push e e-mail como padrão.
3. **Usar SES para transacional** e contratar caixas corporativas separadas apenas para equipe operacional.
4. **Planejar o investidor com dois envelopes de custo**:
   - envelope recomendado: **US$ 458.50 / mês**
   - envelope com comunicação ampliada: **US$ 625.50 / mês**
5. **Reservar headroom** para campanhas, onboarding agressivo ou picos sazonais em torno de **US$ 563.50 a US$ 810.50 / mês**.

## 9. Notas metodológicas

- Os custos de Fargate, ALB, NAT, Route 53, SES, GitHub, Workspace e Twilio foram calculados com base em páginas oficiais consultadas em 07/03/2026.
- O custo de RDS foi apresentado em faixa, porque varia por classe, storage, backup e política Multi-AZ; a estimativa foi alinhada às classes já previstas no Terraform do projeto.
- O custo do domínio `.com.br` foi mantido separado em BRL porque o registro costuma ser faturado nessa moeda.
- O relatório é adequado para **investidor**, não para fechamento fiscal. A contratação final deve ser validada no mês de compra.

## 10. Fontes oficiais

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
