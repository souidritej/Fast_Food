import type { UserRole } from "@/lib/database.types";

// Sidebar pages per role: owners get four pages; sellers (shown as "Serveur") only the till.
export const navigation = {
  owner: [
    { key: "dashboard", to: "/" },
    { key: "sales", to: "/sales" },
    { key: "products", to: "/products" },
    { key: "staff", to: "/staff" },
  ],
  seller: [{ key: "pos", to: "/pos" }],
} as const;

// Owners can open every page, the till included (it is just not in their sidebar).
// Sellers can only open the till; any other address sends them back to it.
const allowedPaths: Record<UserRole, ReadonlySet<string>> = {
  owner: new Set([...navigation.owner.map((item) => item.to), "/pos"]),
  seller: new Set(navigation.seller.map((item) => item.to)),
};

export function canAccessPage(role: UserRole, path: string) {
  return allowedPaths[role].has(path);
}

export function homePath(role: UserRole) {
  return navigation[role][0].to;
}
