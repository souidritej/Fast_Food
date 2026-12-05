import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useRouterState } from "@tanstack/react-router";
import {
  ChartNoAxesCombined,
  Globe2,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingCart,
  Sun,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MatbakhProvider } from "./context";
import { useMatbakh } from "./hooks";
import { canAccessPage, homePath, navigation } from "@/lib/roles";
import { LoadingState } from "./shared";
import { errorKey } from "@/lib/errors";
import type { Language, TranslationKey } from "@/lib/matbakh";
import type { UserRole } from "@/lib/database.types";

const icons = {
  dashboard: LayoutDashboard,
  sales: ChartNoAxesCombined,
  products: Package,
  staff: UsersRound,
  pos: ShoppingCart,
} as const;

const publicRoutes = new Set(["/login", "/signup"]);

function NavIcon({ name }: { name: keyof typeof icons }) {
  const Icon = icons[name];
  return <Icon />;
}

function initials(name: string | null | undefined) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase() ?? "")
      .join("") || "?"
  );
}

function FullPageError({ message }: { message: TranslationKey }) {
  const { t, user, signOut } = useMatbakh();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="max-w-lg space-y-4 rounded-md border border-destructive/30 bg-card p-5 text-sm">
        <p role="alert" className="text-destructive">
          {t(message)}
        </p>
        {user && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void signOut().catch(() => window.location.reload())}
          >
            <LogOut size={14} />
            {t("signOut")}
          </Button>
        )}
      </div>
    </main>
  );
}

function AppFrame({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, profile, authLoading, authError } = useMatbakh();

  if (publicRoutes.has(pathname)) {
    if (user && !authLoading && authError) return <FullPageError message={authError} />;
    if (user && !authLoading && profile) return <Navigate to={homePath(profile.role)} replace />;
    return <>{children}</>;
  }
  if (authLoading)
    return (
      <div className="min-h-screen bg-background p-6">
        <LoadingState />
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (authError || !profile) return <FullPageError message={authError ?? "profileMissing"} />;
  if (!canAccessPage(profile.role, pathname))
    return <Navigate to={homePath(profile.role)} replace />;

  return <Shell role={profile.role}>{children}</Shell>;
}

export function MatbakhShell({ children }: { children: ReactNode }) {
  return (
    <MatbakhProvider>
      <AppFrame>{children}</AppFrame>
    </MatbakhProvider>
  );
}

function Shell({ role, children }: { role: UserRole; children: ReactNode }) {
  const { t, lang, setLang, dark, setDark, profile, user, signOut } = useMatbakh();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navItems = navigation[role];
  const current = navItems.find((item) => item.to === pathname) ?? navItems[0];
  const userName = profile?.full_name?.trim() || profile?.email || user?.email || "";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("dark", dark);
  }, [lang, dark]);

  async function handleSignOut() {
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      setSignOutError(t(errorKey(error, "authUnexpectedError")));
    }
  }

  const toggle = () => {
    if (window.innerWidth <= 700) setMobile((value) => !value);
    else setCollapsed((value) => !value);
  };

  return (
    <div className={`app-shell ${dark ? "dark" : ""}`} dir={lang === "ar" ? "rtl" : "ltr"}>
      {mobile && <div className="mobile-overlay" onClick={() => setMobile(false)} />}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
        <Link to={homePath(role)} className="brand" aria-label="Matbakh">
          <svg className="brand-symbol" viewBox="0 0 36 40" fill="none" aria-hidden="true">
            <path
              d="M8 15c-6-1-7-10-1-12 4-2 7 0 9 3 3-6 12-5 13 1 7-1 11 8 4 12v11H8V15Z"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M8 31h25M13 22v8m7-8v8m7-8v8"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
          <span className="brand-name sidebar-text">
            matbakh<span className="text-warning">.</span>
          </span>
        </Link>
        <nav>
          <div className="nav-group">
            <div className="nav-label">{t("workspace")}</div>
            {navItems.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                className={`nav-link ${pathname === item.to ? "active" : ""}`}
                title={t(item.key)}
                onClick={() => setMobile(false)}
              >
                <NavIcon name={item.key} />
                <span className="sidebar-text">{t(item.key)}</span>
                {pathname === item.to && <span className="sidebar-text ms-auto text-lg">·</span>}
              </Link>
            ))}
          </div>
        </nav>
        <div className="sidebar-bottom">
          <div className="user-block">
            <span className="avatar">{initials(userName)}</span>
            <div className="sidebar-text min-w-0 flex-1">
              <strong className="block truncate text-[11px]">{userName}</strong>
              <p className="mt-1 text-[10px] text-muted-foreground">{t(role)}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title={t("signOut")}
              aria-label={t("signOut")}
              onClick={() => void handleSignOut()}
            >
              <LogOut size={14} />
            </Button>
          </div>
        </div>
      </aside>
      <div className={`main-shell ${collapsed ? "mini" : ""}`}>
        <header className="topbar">
          <div className="topbar-crumb">
            <Button
              variant="ghost"
              size="icon"
              title={collapsed ? "Expand navigation" : "Collapse navigation"}
              aria-label="Toggle navigation"
              onClick={toggle}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </Button>
            <strong className="text-[11px] font-medium">{t(current.key)}</strong>
          </div>
          <div className="topbar-actions">
            <div className="flex items-center gap-1.5">
              <Globe2 size={14} className="text-muted-foreground" />
              <select
                aria-label={t("language")}
                className="language-select"
                value={lang}
                onChange={(event) => setLang(event.target.value as Language)}
              >
                <option value="fr">FR</option>
                <option value="en">EN</option>
                <option value="ar">عربي</option>
              </select>
            </div>
            <span className="h-5 border-s" />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("darkMode")}
              title={t("darkMode")}
              onClick={() => setDark((value) => !value)}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <span className="avatar ms-2" aria-label={userName}>
              {initials(userName)}
            </span>
          </div>
        </header>
        {signOutError && (
          <p role="alert" className="mx-6 mt-3 text-sm text-destructive">
            {signOutError}
          </p>
        )}
        <main className="main-content">
          {children}
          <footer className="page-footer">
            <span>
              © {new Date().getFullYear()} {t("copyright")}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
