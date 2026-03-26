variable "aws_region" {
  description = "AWS region for Amplify resources."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project identifier used in resource names."
  type        = string
}

variable "environment" {
  description = "Environment name (staging, prod)."
  type        = string
}

variable "repository_url" {
  description = "Git repository URL connected to Amplify (example: https://github.com/org/repo)."
  type        = string
}

variable "github_access_token" {
  description = "GitHub PAT used by Amplify to read the repository. Use TF_VAR_github_access_token and keep state protected."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.github_access_token) > 0
    error_message = "github_access_token cannot be empty."
  }
}

variable "branch_name" {
  description = "Repository branch deployed by Amplify."
  type        = string
  default     = "main"
}

variable "branch_stage" {
  description = "Amplify branch stage. Valid values: PRODUCTION, BETA, DEVELOPMENT, EXPERIMENTAL, PULL_REQUEST."
  type        = string
  default     = "PRODUCTION"

  validation {
    condition = contains(
      ["PRODUCTION", "BETA", "DEVELOPMENT", "EXPERIMENTAL", "PULL_REQUEST"],
      upper(var.branch_stage),
    )
    error_message = "branch_stage must be one of PRODUCTION, BETA, DEVELOPMENT, EXPERIMENTAL, PULL_REQUEST."
  }
}

variable "enable_auto_build" {
  description = "Enable automatic build on commits."
  type        = bool
  default     = true
}

variable "enable_pull_request_preview" {
  description = "Enable preview environments for pull requests."
  type        = bool
  default     = false
}

variable "app_root" {
  description = "Monorepo app root used by Amplify build."
  type        = string
  default     = "frontend"
}

variable "vite_api_url" {
  description = "API base URL injected at frontend build time (VITE_API_URL)."
  type        = string
}

variable "vite_enable_theme_toggle" {
  description = "Enable theme toggle feature flag in frontend build."
  type        = bool
  default     = true
}

variable "vite_enable_estoque_module" {
  description = "Enable estoque module feature flag in frontend build."
  type        = bool
  default     = true
}

variable "vite_enable_camera_module" {
  description = "Enable camera module feature flag in frontend build."
  type        = bool
  default     = false
}

variable "vite_enable_morador_portal" {
  description = "Enable Morador portal feature flag in frontend build."
  type        = bool
  default     = true
}

variable "vite_enable_morador_module" {
  description = "Enable Morador module feature flag in frontend build."
  type        = bool
  default     = true
}

variable "vite_whatsapp_grupo_moradores" {
  description = "Optional value injected as VITE_WHATSAPP_GRUPO_MORADORES."
  type        = string
  default     = ""
}

variable "vite_whatsapp_casa_plan" {
  description = "Optional value injected as VITE_WHATSAPP_CASA_PLAN."
  type        = string
  default     = ""
}

variable "vite_weather_lat" {
  description = "Latitude injected as VITE_WEATHER_LAT."
  type        = string
  default     = "-23.5425"
}

variable "vite_weather_lon" {
  description = "Longitude injected as VITE_WEATHER_LON."
  type        = string
  default     = "-46.3108"
}

variable "vite_weather_location_label" {
  description = "Location label injected as VITE_WEATHER_LOCATION_LABEL."
  type        = string
  default     = "Suzano/SP"
}

variable "custom_domain_name" {
  description = "Domain associated in Amplify (example: techuser.com.br or a delegated subzone like tds.techuser.com.br). Leave empty to skip domain association."
  type        = string
  default     = ""
}

variable "custom_domain_prefix" {
  description = "Subdomain prefix mapped to the branch inside custom_domain_name (example: app). Use empty string for apex domain."
  type        = string
  default     = "app"

  validation {
    condition     = !strcontains(var.custom_domain_prefix, ".")
    error_message = "custom_domain_prefix must not contain dots."
  }
}

variable "tags" {
  description = "Additional tags applied to resources."
  type        = map(string)
  default     = {}
}
