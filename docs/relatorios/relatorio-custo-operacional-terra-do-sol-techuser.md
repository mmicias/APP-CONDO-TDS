# Relatório de custo operacional | Condomínio Terra do Sol

Data de consolidação: 09/03/2026

## Premissas

- condomínio único
- 329 unidades
- arquitetura atual: Amplify Frontend + ECS API + RDS PostgreSQL + ALB + NAT + SES
- mensageria externa de referência: Twilio/WhatsApp para alertas críticos e notificações selecionadas
- câmbio de trabalho: R$ 5,24

## Projeção mensal

| Bloco | Referência | Valor |
| --- | --- | ---: |
| AWS | infraestrutura principal do app | US$ 119.57 / R$ 626,55 |
| Twilio/WhatsApp | ~500 mensagens críticas/mês | US$ 4.20 / R$ 22,01 |
| Domínio | rateio mensal equivalente | R$ 3,33 |
| **Custo operacional estimado** |  | **R$ 651,89 / mês** |

## Leitura prática

- licença sugerida: R$ 6,50 por unidade/mês
- receita mensal estimada para 329 unidades: R$ 2.138,50
- margem bruta técnica estimada antes de suporte, comercial, impostos e evolução: R$ 1.486,61 / mês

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
