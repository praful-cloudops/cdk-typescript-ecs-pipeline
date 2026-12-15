import { CfnOutput, Stack, Stage, StageProps } from "aws-cdk-lib";
import * as ecr from "aws-cdk-lib/aws-ecr";
import { Construct } from "constructs";
import { ServiceConfig } from "../config/environments";
import { Network } from "./constructs/network";
import { Service } from "./constructs/service";

export interface ServiceStageProps extends StageProps {
  readonly config: ServiceConfig;
  readonly repositoryName: string;
  readonly imageTag: string;
}

/**
 * One deployable copy of the service. The same stage is used for staging
 * and prod; only the config passed in differs.
 */
export class ServiceStage extends Stage {
  constructor(scope: Construct, id: string, props: ServiceStageProps) {
    super(scope, id, props);

    const stack = new Stack(this, "Service", {
      env: { account: props.config.account, region: props.config.region },
    });

    const network = new Network(stack, "Network", {
      cidr: props.config.vpcCidr,
      maxAzs: props.config.maxAzs,
      natGateways: props.config.natGateways,
    });

    const repository = ecr.Repository.fromRepositoryName(stack, "Repo", props.repositoryName);

    const service = new Service(stack, "Api", {
      vpc: network.vpc,
      repository,
      imageTag: props.imageTag,
      desiredCount: props.config.desiredCount,
      cpu: props.config.cpu,
      memoryLimitMiB: props.config.memoryLimitMiB,
      minCapacity: props.config.minCapacity,
      maxCapacity: props.config.maxCapacity,
    });

    new CfnOutput(stack, "LoadBalancerDns", {
      value: service.fargate.loadBalancer.loadBalancerDnsName,
    });
  }
}
