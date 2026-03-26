provider "aws" {
  region = var.aws_region

  default_tags {
    tags = local.common_tags
  }
}

locals {
  name_prefix = "${var.project_name}-${var.environment}"

  common_tags = merge(
    {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "terraform"
    },
    var.tags,
  )

  frontend_environment = {
    AMPLIFY_MONOREPO_APP_ROOT     = var.app_root
    VITE_API_URL                  = var.vite_api_url
    VITE_ENABLE_THEME_TOGGLE      = tostring(var.vite_enable_theme_toggle)
    VITE_ENABLE_ESTOQUE_MODULE    = tostring(var.vite_enable_estoque_module)
    VITE_ENABLE_CAMERA_MODULE     = tostring(var.vite_enable_camera_module)
    VITE_ENABLE_MORADOR_PORTAL    = tostring(var.vite_enable_morador_portal)
    VITE_ENABLE_MORADOR_MODULE    = tostring(var.vite_enable_morador_module)
    VITE_WHATSAPP_GRUPO_MORADORES = var.vite_whatsapp_grupo_moradores
    VITE_WHATSAPP_CASA_PLAN       = var.vite_whatsapp_casa_plan
    VITE_WEATHER_LAT              = var.vite_weather_lat
    VITE_WEATHER_LON              = var.vite_weather_lon
    VITE_WEATHER_LOCATION_LABEL   = var.vite_weather_location_label
  }
}

data "aws_caller_identity" "current" {}

data "aws_iam_policy_document" "amplify_assume_role" {
  statement {
    effect = "Allow"

    principals {
      type        = "Service"
      identifiers = [
        "amplify.amazonaws.com",
        "amplify.${var.aws_region}.amazonaws.com",
      ]
    }

    actions = ["sts:AssumeRole"]

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }

    condition {
      test     = "ArnLike"
      variable = "aws:SourceArn"
      values   = ["arn:aws:amplify:${var.aws_region}:${data.aws_caller_identity.current.account_id}:apps/*"]
    }
  }
}

resource "aws_iam_role" "amplify_service" {
  name               = "${local.name_prefix}-amplify-service-role"
  assume_role_policy = data.aws_iam_policy_document.amplify_assume_role.json
}

resource "aws_iam_role_policy_attachment" "amplify_admin" {
  role       = aws_iam_role.amplify_service.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess-Amplify"
}

resource "aws_amplify_app" "frontend" {
  name                 = "${local.name_prefix}-frontend"
  repository           = var.repository_url
  access_token         = var.github_access_token
  iam_service_role_arn = aws_iam_role.amplify_service.arn
  platform             = "WEB"

  enable_branch_auto_build    = var.enable_auto_build
  enable_branch_auto_deletion = true

  build_spec = file("${path.module}/amplify-buildspec.yml")

  environment_variables = local.frontend_environment

  custom_rule {
    source = "/<*>"
    status = "404-200"
    target = "/index.html"
  }

  lifecycle {
    ignore_changes = [access_token]
  }
}

resource "aws_amplify_branch" "main" {
  app_id      = aws_amplify_app.frontend.id
  branch_name = var.branch_name
  stage       = upper(var.branch_stage)
  framework   = "React"

  enable_auto_build           = var.enable_auto_build
  enable_pull_request_preview = var.enable_pull_request_preview

  environment_variables = local.frontend_environment
}

resource "aws_amplify_domain_association" "custom" {
  count = trimspace(var.custom_domain_name) == "" ? 0 : 1

  app_id      = aws_amplify_app.frontend.id
  domain_name = var.custom_domain_name

  wait_for_verification = true

  sub_domain {
    branch_name = aws_amplify_branch.main.branch_name
    prefix      = var.custom_domain_prefix
  }
}
