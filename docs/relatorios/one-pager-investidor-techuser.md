# One Pager para Investidor

## TECHUSER TECHNOLOGY | App Condo Darly

### Tese

Plataforma condominial com operação web/app, backend já estruturado em AWS, preparada para escalar até **10 condomínios / 3.000 unidades** com custo recorrente controlado e canais de comunicação multicanal.

### Indicadores-chave

- `3.000` unidades alvo
- `3.600` contas de moradores planejadas
- `120.000` acessos de moradores por mês no mês 12
- pico simultâneo estimado: `280`
- envelope recomendado: **US$ 458.50 / mês**

### Estrutura de custo operacional

- AWS produção recomendada: **US$ 375.00 / mês**
- ferramentas e comunicação essenciais: **US$ 83.50 / mês**
- staging paralelo: **US$ 120.00 / mês**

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

- operação recomendada: **US$ 458.50 / mês**
- operação expandida: **US$ 625.50 / mês**
- headroom de pico: **US$ 563.50 a US$ 810.50 / mês**
