import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { canAccessPage, homePath } from "@/lib/roles";
import { routeTree } from "@/routeTree.gen";

const ownerPaths = ["/", "/sales", "/products", "/staff"];

describe("role-based navigation access", () => {
  it("lets owners open every page, the till included", () => {
    for (const path of [...ownerPaths, "/pos"]) expect(canAccessPage("owner", path)).toBe(true);
    expect(homePath("owner")).toBe("/");
  });

  it("limits sellers to the till", () => {
    for (const path of ownerPaths) expect(canAccessPage("seller", path)).toBe(false);
    expect(canAccessPage("seller", "/pos")).toBe(true);
    expect(homePath("seller")).toBe("/pos");
  });

  it("redirects the typed-in aliases /dashboard and /team to real pages", async () => {
    for (const [alias, target] of [
      ["/dashboard", "/"],
      ["/team", "/staff"],
    ] as const) {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
      const match = router.matchRoutes(alias).at(-1);
      expect(match?.routeId).toBe(alias);
      let thrown: unknown;
      try {
        await (
          router.routesById[alias].options.beforeLoad as ((ctx: never) => unknown) | undefined
        )?.({} as never);
      } catch (error) {
        thrown = error;
      }
      expect((thrown as { options?: { to?: string } }).options?.to).toBe(target);
      // A seller landing on the target is then sent to the till.
      expect(canAccessPage("seller", target)).toBe(false);
    }
  });
});
