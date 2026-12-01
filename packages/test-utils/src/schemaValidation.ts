import {
  createSchema,
  validateDocument,
  type SanityDocument,
  type SchemaTypeDefinition,
  type Workspace,
} from "sanity";

export interface SchemaProblem {
  path: string;
  message: string;
}

type CompiledType = {
  name: string;
  jsonType?: string;
  fields?: { name: string; type: CompiledType }[];
  of?: CompiledType[];
  type?: CompiledType;
};

// Human-readable versions of Sanity's i18n validation keys.
const messages: Record<string, string> = {
  "validation:generic.required": "Required",
};

/**
 * The minimum of a Sanity Workspace that `validateDocument` touches, faked
 * for offline tests. The fake client makes reference/slug-uniqueness checks
 * pass rather than hitting the network.
 */
function createTestWorkspace(types: SchemaTypeDefinition[]) {
  const schema = createSchema({ name: "test", types });
  const fakeClient: Record<string, unknown> = {
    fetch: async () => true,
  };
  fakeClient.withConfig = () => fakeClient;

  const workspace = {
    schema,
    i18n: {
      t: (key: string) => messages[key] ?? key,
      loadNamespaces: async () => {},
    },
    getClient: () => fakeClient,
  } as unknown as Workspace;

  return { schema, workspace };
}

function pathToString(path: unknown[]): string {
  return path
    .map((segment) =>
      typeof segment === "object" && segment !== null && "_key" in segment
        ? `[_key=="${(segment as { _key: string })._key}"]`
        : String(segment)
    )
    .join(".")
    .replace(/\.\[/g, "[");
}

/**
 * Walks a value alongside its compiled schema type and reports data Sanity's
 * rule engine silently accepts: fields the schema doesn't define (typos,
 * renamed fields) and array items whose _type isn't allowed.
 */
function findUnknownData(value: unknown, type: CompiledType | undefined, path: string): SchemaProblem[] {
  if (!type || value === null || value === undefined) return [];

  if (Array.isArray(value)) {
    const members = type.of ?? [];
    return value.flatMap((item, index) => {
      const itemPath =
        item && typeof item === "object" && "_key" in item
          ? `${path}[_key=="${(item as { _key: string })._key}"]`
          : `${path}[${index}]`;
      if (!item || typeof item !== "object") return [];

      const itemType = (item as { _type?: string })._type;
      const member = itemType
        ? members.find((m) => m.name === itemType)
        : members.length === 1
          ? members[0]
          : undefined;

      if (!member) {
        return [
          {
            path: itemPath,
            message: `Array item type "${itemType}" is not allowed here (allowed: ${members
              .map((m) => m.name)
              .join(", ")})`,
          },
        ];
      }
      return findUnknownData(item, member, itemPath);
    });
  }

  if (typeof value === "object" && type.fields) {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
      if (key.startsWith("_")) return [];
      const field = type.fields!.find((f) => f.name === key);
      const childPath = path ? `${path}.${key}` : key;
      if (!field) {
        return [
          {
            path: childPath,
            message: `Unknown field "${key}" — not defined on type "${type.name}"`,
          },
        ];
      }
      return findUnknownData(child, field.type, childPath);
    });
  }

  return [];
}

/**
 * Validate a document against a schema using Sanity's own validation rules
 * (required, min/max, custom validators...) plus an unknown-field check.
 * Returns a list of problems; empty means valid.
 */
export async function validateDocumentAgainstSchema<TDocument extends { _type: string }>(
  types: SchemaTypeDefinition[],
  document: TDocument
): Promise<SchemaProblem[]> {
  const { schema, workspace } = createTestWorkspace(types);

  const schemaType = schema.get(document._type) as CompiledType | undefined;
  if (!schemaType) {
    return [{ path: "", message: `Unknown document type "${document._type}"` }];
  }

  const fullDocument = {
    _id: "test-document",
    _createdAt: "2024-01-01T00:00:00Z",
    _updatedAt: "2024-01-01T00:00:00Z",
    _rev: "test",
    ...document,
  } as SanityDocument;

  const markers = await validateDocument({
    document: fullDocument,
    workspace,
    getDocumentExists: async () => true,
  });

  const ruleProblems = markers
    .filter((marker) => marker.level === "error")
    .map((marker) => {
      const legacy = marker as unknown as { message?: string; item?: { message?: string } };
      return {
        path: pathToString(marker.path as unknown[]),
        message: legacy.message ?? legacy.item?.message ?? "Invalid",
      };
    });

  return [...ruleProblems, ...findUnknownData(document, schemaType, "")];
}

/**
 * Validate a single page-builder module (e.g. a test fixture) by placing it
 * in a minimal valid `page` document — so it's checked in the same context
 * the studio would check it, including "is this module allowed on a page".
 */
export async function validateModuleAgainstSchema<TModule extends { _type: string; _key: string }>(
  types: SchemaTypeDefinition[],
  module: TModule
): Promise<SchemaProblem[]> {
  return validateDocumentAgainstSchema(types, {
    _type: "page",
    title: "Fixture page",
    slug: { _type: "slug", current: "fixture-page" },
    pageBuilder: [module],
  });
}
