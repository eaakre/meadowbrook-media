import { defineField, defineType } from "sanity";

export const __camel__Module = defineType({
  name: "__moduleType__",
  title: "__Title__",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "string", validation: (r) => r.required() }),
    defineField({ name: "body", type: "text", rows: 3 }),
  ],
  preview: {
    select: { title: "heading" },
    prepare: ({ title }) => ({ title: title || "__Title__", subtitle: "__Title__" }),
  },
});
