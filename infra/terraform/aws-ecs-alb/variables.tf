variable "aws_region" { type = string }
variable "name" { type = string }
variable "environment" { type = string }

variable "vpc_id" { type = string }
variable "private_subnet_ids" { type = list(string) }

variable "backend_container_image" { type = string }
variable "frontend_container_image" { type = string }

variable "backend_desired_count" { type = number  default = 2 }
variable "frontend_desired_count" { type = number default = 2 }

variable "cors_origin" { type = string }

variable "backend_secret_arns" {
  type = object({
    database_url = string
    jwt_secret   = string
    mail_host    = string
    mail_port    = string
    mail_user    = string
    mail_pass    = string
  })
}
