output "backend_alb_dns" {
  value = aws_lb.backend.dns_name
}

output "frontend_alb_dns" {
  value = aws_lb.frontend.dns_name
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.this.name
}
