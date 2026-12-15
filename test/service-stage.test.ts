import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { prod, staging } from "../config/environments";
import { ServiceStage } from "../lib/service-stage";

function synth(config = staging) {
  const app = new App();
  const stage = new ServiceStage(app, config.stageName, {
    config,
    repositoryName: "orders-api",
    imageTag: "1.0.0",
  });
  const stack = stage.node.findChild("Service") as any;
  return Template.fromStack(stack);
}

describe("ServiceStage", () => {
  test("runs on Fargate with circuit breaker rollback", () => {
    synth().hasResourceProperties("AWS::ECS::Service", {
      LaunchType: "FARGATE",
      DeploymentConfiguration: Match.objectLike({
        DeploymentCircuitBreaker: { Enable: true, Rollback: true },
      }),
    });
  });

  test("tasks run in private subnets without public IPs", () => {
    synth().hasResourceProperties("AWS::ECS::Service", {
      NetworkConfiguration: {
        AwsvpcConfiguration: Match.objectLike({ AssignPublicIp: "DISABLED" }),
      },
    });
  });

  test("health check hits /health", () => {
    synth().hasResourceProperties("AWS::ElasticLoadBalancingV2::TargetGroup", {
      HealthCheckPath: "/health",
    });
  });

  test("prod uses one NAT gateway per AZ, staging uses one", () => {
    synth(prod).resourceCountIs("AWS::EC2::NatGateway", 3);
    synth(staging).resourceCountIs("AWS::EC2::NatGateway", 1);
  });

  test("prod scales between 3 and 10 tasks", () => {
    synth(prod).hasResourceProperties("AWS::ApplicationAutoScaling::ScalableTarget", {
      MinCapacity: 3,
      MaxCapacity: 10,
    });
  });
});
