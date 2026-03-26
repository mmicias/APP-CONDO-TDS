# Publicação dos Relatórios do Investidor na AWS

> Documento legado. O fluxo de publicacao de materiais de investidor foi retirado da trilha ativa do repositório.

## Objetivo

Publicar os arquivos de `docs/relatorios` em nuvem com um ponto único de acesso:

- `index.html`
- relatórios HTML
- relatórios PDF

## Recomendação

Para este caso, há duas opções corretas:

1. `S3 + CloudFront`
- melhor para controle, cache, domínio próprio e HTTPS
- recomendação pragmática quando você quer URL estável para investidor

2. `AWS Amplify Hosting`
- melhor para operação simples e publicação rápida
- boa opção quando você quer uma frente estática com menos configuração manual

## Script pronto no repositório

Arquivo:
- [publish-investor-reports-to-s3.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/publish-investor-reports-to-s3.sh)

Uso:

```bash
export AWS_REGION=us-east-1
export BUCKET_NAME=SEU_BUCKET
export PREFIX=investor
bash scripts/aws/publish-investor-reports-to-s3.sh
```

Opcional para limpar arquivos antigos no prefixo:

```bash
export AWS_REGION=us-east-1
export BUCKET_NAME=SEU_BUCKET
export PREFIX=investor
export DELETE_REMOTE=true
bash scripts/aws/publish-investor-reports-to-s3.sh
```

## Estrutura publicada

O script publica:

- `index.html`
- `relatorio-investidor-techuser.html`
- `relatorio-investidor-techuser.pdf`
- `relatorio-investidor-techuser-brl.html`
- `relatorio-investidor-techuser-brl.pdf`
- `one-pager-investidor-techuser.html`
- `one-pager-investidor-techuser.pdf`

## Caminho recomendado com CloudFront

1. Criar bucket S3 dedicado para os materiais do investidor
2. Rodar o script de sync
3. Criar distribuição CloudFront apontando para o bucket
4. Definir `Default root object = index.html`
5. Se quiser domínio próprio:
- emitir certificado ACM em `us-east-1`
- criar alias no Route 53 para a distribuição

## Caminho recomendado com Amplify Hosting

1. Rodar o script de sync para um bucket S3
2. No Amplify, criar app sem Git
3. Escolher implantação manual a partir de pacote ou conteúdo S3
4. Publicar a pasta com `index.html` como entrada

## Links oficiais AWS

- S3 website hosting:
  - https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html
- AWS recomenda Amplify Hosting para sites estáticos:
  - https://docs.aws.amazon.com/console/s3/hostingstaticwebsite
- Deploy de site estático do S3 para Amplify:
  - https://docs.aws.amazon.com/amplify/latest/userguide/deploy-website-from-s3.html
- Deploy manual no Amplify:
  - https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html
- HTTPS com CloudFront:
  - https://docs.aws.amazon.com/whitepapers/latest/build-static-websites-aws/using-https-with-amazon-cloudfront.html
