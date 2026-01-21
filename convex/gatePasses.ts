import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function getLoggedInUser(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("User not authenticated");
  }
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error("User not found");
  }
  return { userId, user };
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await getLoggedInUser(ctx);
    const gatePasses = await ctx.db
      .query("gatePasses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
    return gatePasses;
  },
});

export const search = query({
  args: {
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await getLoggedInUser(ctx);
    const allGatePasses = await ctx.db
      .query("gatePasses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    if (!args.searchTerm) {
      return allGatePasses;
    }

    const searchLower = args.searchTerm.toLowerCase();
    return allGatePasses.filter((gp) => {
      return (
        gp.gatepassNo.toLowerCase().includes(searchLower) ||
        gp.destination.toLowerCase().includes(searchLower) ||
        gp.createdBy.toLowerCase().includes(searchLower) ||
        gp.items.some(
          (item) =>
            item.description.toLowerCase().includes(searchLower) ||
            item.model.toLowerCase().includes(searchLower)
        )
      );
    });
  },
});

export const getById = query({
  args: {
    id: v.id("gatePasses"),
  },
  handler: async (ctx, args) => {
    const { userId } = await getLoggedInUser(ctx);
    const gatePass = await ctx.db.get(args.id);
    
    if (!gatePass) {
      return null;
    }
    
    if (gatePass.userId !== userId) {
      throw new Error("Unauthorized access to gate pass");
    }
    
    return gatePass;
  },
});

export const create = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    const { userId } = await getLoggedInUser(ctx);
    
    const gatePassId = await ctx.db.insert("gatePasses", {
      gatepassNo: args.gatepassNo,
      destination: args.destination,
      items: args.items,
      createdBy: args.createdBy,
      createdAt: Date.now(),
      userId,
    });
    
    return gatePassId;
  },
});

export const remove = mutation({
  args: {
    id: v.id("gatePasses"),
  },
  handler: async (ctx, args) => {
    const { userId } = await getLoggedInUser(ctx);
    const gatePass = await ctx.db.get(args.id);
    
    if (!gatePass) {
      throw new Error("Gate pass not found");
    }
    
    if (gatePass.userId !== userId) {
      throw new Error("Unauthorized to delete this gate pass");
    }
    
    await ctx.db.delete(args.id);
    return null;
  },
});

export const update = mutation({
  args: {
    id: v.id("gatePasses"),
    gatepassNo: v.optional(v.string()),
    destination: v.optional(v.string()),
    items: v.optional(
      v.array(
        v.object({
          slNo: v.number(),
          description: v.string(),
          model: v.string(),
          qty: v.number(),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    const { userId } = await getLoggedInUser(ctx);
    const gatePass = await ctx.db.get(args.id);
    
    if (!gatePass) {
      throw new Error("Gate pass not found");
    }
    
    if (gatePass.userId !== userId) {
      throw new Error("Unauthorized to update this gate pass");
    }
    
    const updates: any = {};
    if (args.gatepassNo !== undefined) updates.gatepassNo = args.gatepassNo;
    if (args.destination !== undefined) updates.destination = args.destination;
    if (args.items !== undefined) updates.items = args.items;
    
    await ctx.db.patch(args.id, updates);
    return null;
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await getLoggedInUser(ctx);
    const gatePasses = await ctx.db
      .query("gatePasses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    
    const totalItems = gatePasses.reduce(
      (sum, gp) => sum + gp.items.reduce((itemSum, item) => itemSum + item.qty, 0),
      0
    );
    
    return {
      totalGatePasses: gatePasses.length,
      totalItems,
    };
  },
});
