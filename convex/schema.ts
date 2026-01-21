import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  gatePasses: defineTable({
    gatepassNo: v.string(),
    destination: v.string(),
    items: v.array(
      v.object({
        slNo: v.number(),
        description: v.string(),
        model: v.string(),
        qty: v.number(),
      })
    ),
    createdBy: v.string(),
    createdAt: v.number(),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_gatepass_no", ["gatepassNo"])
    .index("by_created_at", ["createdAt"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
