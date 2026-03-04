# 03 - Checklist para Promocao em Producao

## Governanca e seguranca

- [ ] Conta/role de producao separada de staging
- [ ] State Terraform remoto com criptografia e lock
- [ ] WAF associado ao ALB
- [ ] CloudTrail, GuardDuty e Security Hub ativos
- [ ] Segredos com rotacao definida

## Banco e dados

- [ ] `db_multi_az = true`
- [ ] `db_deletion_protection = true`
- [ ] `db_skip_final_snapshot = false`
- [ ] Backup/restore testado
- [ ] Politica de retencao de 30 dias validada

## Aplicacao

- [ ] Build frontend com `VITE_ENABLE_MORADOR_*` conforme onda ativa
- [ ] Backend com `ENABLE_MORADOR_MODULE` conforme onda ativa
- [ ] Health checks estaveis
- [ ] Migrations aplicadas e validadas

## Operacao

- [ ] Alarmes CloudWatch configurados (5xx, latencia, CPU, memoria)
- [ ] Runbook de rollback aprovado
- [ ] Janela de monitoracao assistida (72h) definida
- [ ] Workflow `.github/workflows/aws-deploy-ecs.yml` configurado com vars/secrets de `prod`

## Rollout funcional

- [ ] Onda 1 liberada (Admin/Zelador)
- [ ] KPIs de estabilidade atingidos
- [ ] Onda 2 planejada para habilitacao do Morador
