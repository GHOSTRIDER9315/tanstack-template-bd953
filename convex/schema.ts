import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  conversations: defineTable({
    title: v.string(),
    messages: v.array(
      v.object({
        id: v.string(),
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      })
    ),
  }),
  // Student study sessions for storing uploaded content and study materials
  studySessions: defineTable({
    title: v.string(),
    studyMode: v.union(
      v.literal("flashcards"),
      v.literal("summary"),
      v.literal("quiz"),
      v.literal("notes"),
      v.literal("mindmap"),
      v.literal("explain")
    ),
    // Store content that students upload
    content: v.object({
      text: v.optional(v.string()),
      links: v.optional(v.array(v.string())),
      imageDescriptions: v.optional(v.array(v.string())),
    }),
    // Generated study materials
    generatedContent: v.optional(v.string()),
    createdAt: v.number(),
  }),
});