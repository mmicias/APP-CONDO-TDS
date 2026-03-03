output "amplify_app_id" {
  description = "Amplify app ID."
  value       = aws_amplify_app.frontend.id
}

output "amplify_app_arn" {
  description = "Amplify app ARN."
  value       = aws_amplify_app.frontend.arn
}

output "amplify_default_domain" {
  description = "Amplify default domain (example: main.xxxxx.amplifyapp.com)."
  value       = aws_amplify_app.frontend.default_domain
}

output "amplify_branch_name" {
  description = "Configured Amplify branch name."
  value       = aws_amplify_branch.main.branch_name
}

output "amplify_branch_web_url" {
  description = "Branch URL in Amplify."
  value       = "https://${aws_amplify_branch.main.branch_name}.${aws_amplify_app.frontend.default_domain}"
}

output "custom_domain_verification_dns_record" {
  description = "DNS verification record required when custom domain association is enabled."
  value       = try(aws_amplify_domain_association.custom[0].certificate_verification_dns_record, null)
}

output "custom_domain_association_id" {
  description = "Custom domain association resource ID."
  value       = try(aws_amplify_domain_association.custom[0].id, null)
}
