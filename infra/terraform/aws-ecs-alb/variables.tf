variable "aws_region" {
  description = "AWS region for all resources."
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

variable "az_count" {
  description = "Number of AZs to use (2 or 3)."
  type        = number
  default     = 2

  validation {
    condition     = var.az_count >= 2 && var.az_count <= 3
    error_message = "az_count must be between 2 and 3."
  }
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC."
  type        = string
  default     = "10.30.0.0/16"
}

variable "single_nat_gateway" {
  description = "Use a single NAT Gateway for all AZs to reduce cost in staging."
  type        = bool
  default     = true
}

variable "app_domain" {
  description = "Frontend domain name (example: app.seudominio.com)."
  type        = string
}

variable "api_domain" {
  description = "Backend API domain name (example: api.seudominio.com)."
  type        = string
}

variable "route53_zone_id" {
  description = "Hosted zone ID used when Route53 records are enabled."
  type        = string
  default     = ""

  validation {
    condition = (
      (var.create_route53_records == false && var.create_app_route53_record == false && var.create_api_route53_record == false) ||
      length(var.route53_zone_id) > 0
    )
    error_message = "route53_zone_id is required when any Route53 record creation flag is enabled."
  }
}

variable "create_route53_records" {
  description = "Legacy switch: create both app_domain and api_domain Route53 records."
  type        = bool
  default     = false
}

variable "create_app_route53_record" {
  description = "Create Route53 A/ALIAS record for app_domain."
  type        = bool
  default     = false
}

variable "create_api_route53_record" {
  description = "Create Route53 A/ALIAS record for api_domain."
  type        = bool
  default     = true
}

variable "certificate_arn" {
  description = "ACM certificate ARN for HTTPS listener."
  type        = string

  validation {
    condition     = length(var.certificate_arn) > 0
    error_message = "certificate_arn cannot be empty."
  }
}

variable "backend_container_image" {
  description = "ECR (or other registry) image URI for backend service."
  type        = string

  validation {
    condition = (
      length(trimspace(var.backend_container_image)) > 0 &&
      !endswith(trimspace(var.backend_container_image), ":") &&
      !endswith(trimspace(var.backend_container_image), ":None")
    )
    error_message = "backend_container_image must be a valid image URI with non-empty tag (cannot be empty, end with ':' or ':None')."
  }
}

variable "frontend_container_image" {
  description = "ECR (or other registry) image URI for frontend service."
  type        = string

  validation {
    condition = (
      var.enable_frontend_ecs == false ||
      length(trimspace(var.frontend_container_image)) > 0 &&
      !endswith(trimspace(var.frontend_container_image), ":") &&
      !endswith(trimspace(var.frontend_container_image), ":None")
    )
    error_message = "frontend_container_image must be a valid image URI with non-empty tag when enable_frontend_ecs is true."
  }
}

variable "backend_desired_count" {
  description = "Desired task count for backend ECS service."
  type        = number
  default     = 2
}

variable "frontend_desired_count" {
  description = "Desired task count for frontend ECS service. Ignored when enable_frontend_ecs is false."
  type        = number
  default     = 2
}

variable "enable_frontend_ecs" {
  description = "Keep frontend running in ECS behind the ALB. Set false when frontend is served by Amplify and ALB should expose only the API."
  type        = bool
  default     = true
}

variable "backend_cpu" {
  description = "Backend task CPU units."
  type        = number
  default     = 512
}

variable "backend_memory" {
  description = "Backend task memory (MiB)."
  type        = number
  default     = 1024
}

variable "frontend_cpu" {
  description = "Frontend task CPU units."
  type        = number
  default     = 256
}

variable "frontend_memory" {
  description = "Frontend task memory (MiB)."
  type        = number
  default     = 512
}

variable "backend_container_port" {
  description = "Backend container port exposed in ECS task."
  type        = number
  default     = 3001
}

variable "cors_origin" {
  description = "CORS origin accepted by backend."
  type        = string
}

variable "frontend_url" {
  description = "Frontend URL used in backend configuration (emails and redirects)."
  type        = string
}

variable "enable_morador_module" {
  description = "Enable Morador module at backend runtime. Keep false in Onda 1."
  type        = bool
  default     = false
}

variable "backend_extra_environment" {
  description = "Additional plain environment variables for backend container."
  type        = map(string)
  default     = {}
}

variable "backend_secret_arns" {
  description = "Map of backend secret environment variable names to SSM/Secrets ARNs."
  type        = map(string)

  validation {
    condition     = length(var.backend_secret_arns) > 0
    error_message = "backend_secret_arns must include at least one secret ARN."
  }
}

variable "extra_ssm_parameter_arns" {
  description = "Additional parameter ARNs to allow ecs execution role to read."
  type        = list(string)
  default     = []
}

variable "push_topic_arns" {
  description = "SNS topic ARNs the backend can publish to."
  type        = list(string)
  default     = ["*"]

  validation {
    condition     = length(var.push_topic_arns) > 0
    error_message = "push_topic_arns cannot be an empty list."
  }
}

variable "db_name" {
  description = "RDS Postgres database name."
  type        = string
  default     = "appdb"
}

variable "db_username" {
  description = "RDS Postgres master username."
  type        = string
  default     = "appadmin"
}

variable "db_password" {
  description = "RDS Postgres master password."
  type        = string
  sensitive   = true
}

variable "db_engine_version" {
  description = "RDS Postgres engine version."
  type        = string
  default     = "16.3"
}

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.medium"
}

variable "db_allocated_storage" {
  description = "Initial allocated storage for RDS (GB)."
  type        = number
  default     = 50
}

variable "db_max_allocated_storage" {
  description = "Maximum autoscaled storage for RDS (GB)."
  type        = number
  default     = 200
}

variable "db_multi_az" {
  description = "Enable Multi-AZ for RDS."
  type        = bool
  default     = true
}

variable "db_backup_retention_days" {
  description = "RDS automated backup retention period."
  type        = number
  default     = 7
}

variable "db_deletion_protection" {
  description = "Enable deletion protection for RDS."
  type        = bool
  default     = true
}

variable "db_skip_final_snapshot" {
  description = "Skip final snapshot on RDS destroy. Keep false in production."
  type        = bool
  default     = false
}

variable "db_enable_performance_insights" {
  description = "Enable Performance Insights in RDS."
  type        = bool
  default     = true
}

variable "alb_deletion_protection" {
  description = "Enable ALB deletion protection."
  type        = bool
  default     = true
}

variable "media_bucket_name" {
  description = "S3 bucket name to store zeladoria media files."
  type        = string
}

variable "media_bucket_force_destroy" {
  description = "Allow S3 bucket destroy with objects. Keep false in production."
  type        = bool
  default     = false
}

variable "activity_retention_days" {
  description = "Retention for activity media in days."
  type        = number
  default     = 30
}

variable "logs_retention_days" {
  description = "CloudWatch logs retention period."
  type        = number
  default     = 30
}

variable "tags" {
  description = "Extra tags applied to all resources."
  type        = map(string)
  default     = {}
}
