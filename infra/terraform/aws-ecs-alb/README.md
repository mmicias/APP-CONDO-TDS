# Terraform - AWS ECS + ALB + RDS bindings

## Uso rapido

1. Ajuste variaveis:
   - `cp terraform.tfvars.example terraform.tfvars`
2. Inicialize:
   - `terraform init`
3. Revise plano:
   - `terraform plan`
4. Aplique:
   - `terraform apply`

## Observacoes

- Este pacote e um baseline funcional.
- Para producao, recomenda-se:
  - listeners HTTPS com ACM
  - WAF
  - SG restritos (remover ingress publico direto em tasks)
  - RDS privado em subnets privadas
