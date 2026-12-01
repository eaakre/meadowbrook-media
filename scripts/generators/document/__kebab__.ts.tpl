import { defineField, defineType } from "sanity";

export const __camel__ = defineType({
  name: "__camel__",
  title: "__Title__",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
    }),
    defineField({ name: "description", type: "text", rows: 3 }),
  ],
  preview: {
    select: { title: "title" },
  },
});
