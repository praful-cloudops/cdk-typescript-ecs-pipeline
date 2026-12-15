import { Duration, RemovalPolicy } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as ecsPatterns from "aws-cdk-lib/aws-ecs-patterns";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";

export interface ServiceProps {
  readonly vpc: ec2.IVpc;
  readonly repository: ecr.IRepository;
  readonly imageTag: string;
  readonly desiredCount: number;
  readonly cpu: number;
  readonly memoryLimitMiB: number;
  readonly minCapacity: number;
  readonly maxCapacity: number;
}

export class Service extends Construct {
  public readonly fargate: ecsPatterns.ApplicationLoadBalancedFargateService;

  constructor(scope: Construct, id: string, props: ServiceProps) {
    super(scope, id);

    const cluster = new ecs.Cluster(this, "Cluster", {
      vpc: props.vpc,
      containerInsightsV2: ecs.ContainerInsights.ENABLED,
    });

    const logGroup = new logs.LogGroup(this, "Logs", {
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.fargate = new ecsPatterns.ApplicationLoadBalancedFargateService(this, "Fargate", {
      cluster,
      desiredCount: props.desiredCount,
      cpu: props.cpu,
      memoryLimitMiB: props.memoryLimitMiB,
      publicLoadBalancer: true,
      circuitBreaker: { rollback: true },
      taskImageOptions: {
        image: ecs.ContainerImage.fromEcrRepository(props.repository, props.imageTag),
        containerPort: 8080,
        logDriver: ecs.LogDrivers.awsLogs({ streamPrefix: "app", logGroup }),
      },
    });

    this.fargate.targetGroup.configureHealthCheck({
      path: "/health",
      healthyThresholdCount: 2,
      interval: Duration.seconds(15),
    });

    const scaling = this.fargate.service.autoScaleTaskCount({
      minCapacity: props.minCapacity,
      maxCapacity: props.maxCapacity,
    });
    scaling.scaleOnCpuUtilization("Cpu", { targetUtilizationPercent: 60 });
  }
}
