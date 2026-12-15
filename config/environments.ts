export interface ServiceConfig {
  readonly stageName: string;
  readonly account: string;
  readonly region: string;
  readonly vpcCidr: string;
  readonly maxAzs: number;
  readonly natGateways: number;
  readonly desiredCount: number;
  readonly cpu: number;
  readonly memoryLimitMiB: number;
  readonly minCapacity: number;
  readonly maxCapacity: number;
}

// Account IDs are placeholders. Real values come from CDK context or CI variables.
export const staging: ServiceConfig = {
  stageName: "Staging",
  account: process.env.STAGING_ACCOUNT_ID ?? "111111111111",
  region: "us-east-1",
  vpcCidr: "10.30.0.0/16",
  maxAzs: 2,
  natGateways: 1,
  desiredCount: 1,
  cpu: 256,
  memoryLimitMiB: 512,
  minCapacity: 1,
  maxCapacity: 2,
};

export const prod: ServiceConfig = {
  stageName: "Prod",
  account: process.env.PROD_ACCOUNT_ID ?? "222222222222",
  region: "us-east-1",
  vpcCidr: "10.40.0.0/16",
  maxAzs: 3,
  natGateways: 3,
  desiredCount: 3,
  cpu: 512,
  memoryLimitMiB: 1024,
  minCapacity: 3,
  maxCapacity: 10,
};
