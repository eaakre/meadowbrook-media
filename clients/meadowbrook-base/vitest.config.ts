import { createVitestConfig } from "@meadowbrook/test-utils/config";

import pkg from "./package.json";

export default createVitestConfig({ name: pkg.name });
