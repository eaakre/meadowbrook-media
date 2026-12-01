import { createSchemaTypes } from "@meadowbrook/sanity-schemas";
import { describeClientContract } from "@meadowbrook/test-utils/contract";

import { sharedModuleFixtures } from "../src/fixtures";
import { sharedModuleRenderers } from "../src/renderers";
import { sharedModuleSchemas } from "../src/schemas";

// Runs the same contract every client runs, against the base schema plus the
// shared library: each shared module must be registered, renderable, have a
// fixture that passes schema validation, and not collide with a base type.
describeClientContract({
  name: "@meadowbrook/modules",
  config: {
    basePath: "/studio",
    projectId: "test",
    dataset: "test",
    schema: {
      types: createSchemaTypes({
        extraTypes: sharedModuleSchemas,
        extraModuleTypeNames: sharedModuleSchemas.map((type) => type.name),
      }),
    },
  },
  renderers: sharedModuleRenderers,
  extraModuleFixtures: sharedModuleFixtures,
});
