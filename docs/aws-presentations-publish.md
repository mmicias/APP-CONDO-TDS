# Publicação de Apresentações na AWS

## Fluxo usado anteriormente para o investidor

O material do investidor foi publicado por um fluxo manual:

1. geração local dos arquivos em `docs/relatorios`
2. `aws s3 sync` para bucket S3
3. invalidação manual do CloudFront

Script original:
- [publish-investor-reports-to-s3.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/publish-investor-reports-to-s3.sh)

## Fluxo novo recomendado

Para evitar mistura com deploy do produto, as apresentações passam a ter um fluxo dedicado:

- workflow:
  - [publish-presentations.yml](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/.github/workflows/publish-presentations.yml)
- script:
  - [publish-presentations-to-s3.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/publish-presentations-to-s3.sh)

Esse fluxo:
- gera materiais do investidor
- gera materiais do cliente
- publica HTML e PDF no S3
- invalida o CloudFront quando configurado

## Variáveis necessárias no GitHub

No environment `staging`:

- `AWS_REGION`
- `PRESENTATIONS_BUCKET`
- `PRESENTATIONS_PREFIX`
- opcional: `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`

Secret:
- `AWS_ROLE_TO_ASSUME`

## Uso manual equivalente

```bash
export AWS_REGION=us-east-1
export BUCKET_NAME=techuser-investor-reports
export PREFIX=presentations
bash scripts/aws/publish-presentations-to-s3.sh
```

Com limpeza remota:

```bash
export AWS_REGION=us-east-1
export BUCKET_NAME=techuser-investor-reports
export PREFIX=presentations
export DELETE_REMOTE=true
bash scripts/aws/publish-presentations-to-s3.sh
```

## Entradas principais publicadas

- cliente:
  - `central-cliente-techuser.html`
  - `apresentacao-cliente-techuser.html`
  - `one-pager-cliente-techuser.html`
- investidor:
  - `index.html`
  - `relatorio-investidor-techuser.html`
  - `one-pager-investidor-techuser.html`


## Materiais adicionais

O fluxo novo também publica materiais institucionais para moradores:
- `scripts/generate_resident_value_presentation.py`
- `docs/relatorios/apresentacao-morador-techuser.html`
- `docs/relatorios/one-pager-morador-techuser.html`
- `docs/relatorios/central-morador-techuser.html`


## Navegação unificada

Além das centrais específicas, a publicação agora pode usar uma porta de entrada única:
- `docs/relatorios/central-apresentacoes-techuser.html`

Essa central reúne os materiais de investidor, síndica e morador em uma mesma navegação pública.


## Protecao por usuario e senha

Para acesso corporativo as apresentacoes, o projeto agora inclui um workflow dedicado:
- [presentations-basic-auth.yml](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/.github/workflows/presentations-basic-auth.yml)
- script:
  - [apply-presentations-basic-auth.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/apply-presentations-basic-auth.sh)

Esse fluxo aplica `Basic Auth` no CloudFront de `presentations.techuser.com.br` usando `CloudFront Function`.

Variaveis recomendadas no environment `staging`:
- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`
- `PRESENTATIONS_BASIC_AUTH_USER`
- opcional: `PRESENTATIONS_BASIC_AUTH_FUNCTION_NAME`
- opcional: `PRESENTATIONS_BASIC_AUTH_REALM`

Secret:
- `PRESENTATIONS_BASIC_AUTH_PASSWORD`

Uso:
- workflow `Presentations | Configure Basic Auth`
- `mode=enable` para habilitar
- `mode=disable` para remover
