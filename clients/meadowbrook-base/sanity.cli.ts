import { defineCliConfig } from "sanity/cli";

import { dataset, projectId } from "@meadowbrook/site-core";

export default defineCliConfig({ api: { projectId, dataset } });
