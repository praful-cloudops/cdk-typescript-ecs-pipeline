#!/usr/bin/env node
import { App } from "aws-cdk-lib";
import { prod, staging } from "../config/environments";
import { ServiceStage } from "../lib/service-stage";

const app = new App();

const imageTag = app.node.tryGetContext("imageTag") ?? "latest";
const repositoryName = app.node.tryGetContext("repositoryName") ?? "orders-api";

new ServiceStage(app, "Staging", { config: staging, repositoryName, imageTag });
new ServiceStage(app, "Prod", { config: prod, repositoryName, imageTag });
