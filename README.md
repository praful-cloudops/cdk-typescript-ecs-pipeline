# cdk-typescript-ecs-pipeline

An AWS CDK app in TypeScript that defines one reusable `ServiceStage` and deploys it to **staging** and **production** accounts. Each stage creates a VPC and an ECS Fargate service behind an Application Load Balancer, with autoscaling and circuit-breaker rollback. GitHub Actions runs the tests, builds the Docker image, pushes it to ECR and runs `cdk deploy` through OIDC role assumption.

> Reference implementation. Account IDs are placeholders.

## How it fits together
```
GitHub Actions
  test        tsc + jest assertions + cdk synth
  build-image docker build app/ -> ECR (tag = commit SHA)
  staging     cdk deploy Staging/*   (OIDC role in staging account)
  prod        cdk deploy Prod/*      (OIDC role in prod account, manual approval)

ServiceStage (same code for both)
  Network  VPC, public + private subnets, NAT, flow logs
  Service  ECS cluster, ALB + Fargate service, /health check, CPU autoscaling
```

## What it covers
- One `Stage` class reused for every environment; differences live in `config/environments.ts`, not in `if` branches
- Small constructs (`Network`, `Service`) that are easy to test on their own
- Fargate tasks in private subnets with no public IPs, logs in CloudWatch with 30-day retention
- Deployment circuit breaker with automatic rollback, CPU target tracking between min and max task counts
- Unit tests with `aws-cdk-lib/assertions` covering the rules that matter: private networking, health check path, NAT layout per environment, scaling limits
- Image tag passed in as CDK context, so every deploy is traceable to a commit
- Deploy jobs skip until the AWS role ARNs are set as repository variables, so forks and fresh clones stay green

## Layout
```
bin/app.ts                    entry point, creates Staging and Prod stages
lib/service-stage.ts          the reusable stage
lib/constructs/network.ts     VPC
lib/constructs/service.ts     ECS + ALB + autoscaling
config/environments.ts        per-environment sizing and accounts
test/service-stage.test.ts    assertion tests
app/                          small Node.js API and Dockerfile
.github/workflows/deploy.yml
```

## Run it
```bash
npm install
npm test
npx cdk synth
npx cdk bootstrap aws://111111111111/us-east-1 --trust <tooling-account-id>
npx cdk deploy "Staging/*" -c imageTag=<git-sha>
```

## Design notes
- **Config over conditionals.** Staging and prod differ in size and account only, so those values are data. The stage code has no environment checks.
- **One NAT in staging, one per AZ in prod.** Staging trades availability for cost; prod doesn't share a NAT across zones.
- **Tests check intent, not snapshots.** Snapshot tests break on every CDK upgrade. Assertions on the few properties that matter stay stable.
