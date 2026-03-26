output "vpc_id" {
  description = "VPC ID created for the stack."
  value       = aws_vpc.this.id
}

output "public_subnet_ids" {
  description = "Public subnets used by ALB and NAT."
  value       = aws_subnet.public[*].id
}

output "private_app_subnet_ids" {
  description = "Private app subnets used by ECS services."
  value       = aws_subnet.private_app[*].id
}

output "private_db_subnet_ids" {
  description = "Private database subnets used by RDS."
  value       = aws_subnet.private_db[*].id
}

output "alb_dns_name" {
  description = "ALB DNS name."
  value       = aws_lb.this.dns_name
}

output "frontend_url" {
  description = "Frontend URL configured for this environment."
  value       = "https://${var.app_domain}"
}

output "api_url" {
  description = "API URL configured for this environment."
  value       = "https://${var.api_domain}"
}

output "ecs_cluster_name" {
  description = "ECS cluster name."
  value       = aws_ecs_cluster.this.name
}

output "backend_service_name" {
  description = "Backend ECS service name."
  value       = aws_ecs_service.backend.name
}

output "frontend_service_name" {
  description = "Frontend ECS service name."
  value       = var.enable_frontend_ecs ? aws_ecs_service.frontend[0].name : null
}

output "backend_ecr_repository_url" {
  description = "Backend ECR repository URL."
  value       = aws_ecr_repository.backend.repository_url
}

output "frontend_ecr_repository_url" {
  description = "Frontend ECR repository URL."
  value       = aws_ecr_repository.frontend.repository_url
}

output "rds_endpoint" {
  description = "RDS endpoint (hostname:port)."
  value       = aws_db_instance.this.endpoint
}

output "rds_db_name" {
  description = "RDS database name."
  value       = aws_db_instance.this.db_name
}

output "media_bucket_name" {
  description = "S3 bucket name for activity media."
  value       = aws_s3_bucket.media.bucket
}
