"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BriefcaseIcon,
  ChartIcon,
  CloseIcon,
  MenuIcon,
  MessageIcon,
  SettingsIcon,
  UsersIcon,
} from "../ui/icons";
import { APP_NAME, COMPANY_NAME } from "@/config/branding";
import { useAuth } from "@/context/AuthContext";
import { Card } from "../ui/card";

type AppShellProps = {
  children: React.ReactNode;
};

const navItems = [
  { label: "Jobs", href: "/jobs", icon: BriefcaseIcon },
  { label: "Candidates", href: "/candidates", icon: UsersIcon },
  { label: "Clarification Q&A", href: "/clarification", icon: MessageIcon },
  { label: "Analytics", href: "/analytics", icon: ChartIcon },
  { label: "Settings", href: "/settings", icon: SettingsIcon },
];

export function AppShell({ children }: AppShellProps) {
  const { user, isLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"none" | "notifications" | "workspace" | "profile">(
    "none",
  );
  const headerRef = useRef<HTMLDivElement | null>(null);
  const isOnLogin = pathname === "/login";

  const activeHref = useMemo(() => {
    const match = navItems.find((item) =>
      pathname?.startsWith(item.href.replace(/\/$/, "")),
    );
    return match?.href;
  }, [pathname]);

  useEffect(() => {
    if (isLoading) return;
    if (!user && !isOnLogin) {
      router.replace("/login");
    } else if (user && isOnLogin) {
      router.replace("/jobs");
    }
  }, [isLoading, isOnLogin, user, pathname, router]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!headerRef.current) return;
      if (!headerRef.current.contains(event.target as Node)) {
        setOpenMenu("none");
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu("none");
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (isOnLogin) {
    return <div className="min-h-screen bg-gradient-to-b from-white to-[#F8FAFC]">{children}</div>;
  }

  if (isLoading || (!user && !isOnLogin)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-white to-[#F8FAFC]">
        <Card className="p-4 text-sm text-gray-700">Loading workspace…</Card>
      </div>
    );
  }

  const toggleMenu = (menu: "notifications" | "workspace" | "profile") => {
    setOpenMenu((prev) => (prev === menu ? "none" : menu));
  };

  const closeMenus = () => setOpenMenu("none");

  return (
    <div className="min-h-screen bg-[var(--background)] text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-gray-200/80 bg-white px-4 py-6 shadow-md transition-transform duration-200 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:block lg:translate-x-0 lg:shadow-none`}
      >
        <div className="flex items-center justify-between gap-3 px-2">
          <div>
            <p className="text-sm font-semibold text-gray-500">{APP_NAME}</p>
            <p className="text-lg font-semibold text-gray-900">Dashboard</p>
          </div>
          <button
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close menu"
          >
            <CloseIcon className="h-5 w-5 text-slate-600" />
          </button>
        </div>
        <p className="mt-6 px-2 text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
          Navigation
        </p>
        <div className="mt-2 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-5 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border border-gray-200/70 bg-blue-50 text-gray-900 shadow-sm"
                    : "text-gray-600 hover:bg-gray-100/70 hover:text-gray-900"
                }`}
                onClick={() => setIsMobileOpen(false)}
              >
                <Icon
                  className={`h-5 w-5 ${
                    isActive ? "text-blue-700" : "text-gray-500 group-hover:text-gray-700"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>

      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      ) : null}

      <div className="flex min-h-screen flex-col lg:ml-72">
        <header
          ref={headerRef}
          className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-gray-200/60 bg-white px-4 py-3 shadow-sm lg:px-8"
        >
          <div className="flex items-center gap-3">
            <button
              className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
              onClick={() => setIsMobileOpen(true)}
              aria-label="Open menu"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="space-y-0.5">
              <p className="text-[22px] font-semibold text-gray-900">{APP_NAME}</p>
              <p className="text-sm text-gray-500">Hiring workspace</p>
            </div>
          </div>
          <div className="relative flex items-center gap-3">
            <button
              className="rounded-full p-2 text-slate-600 transition hover:bg-slate-100"
              onClick={() => toggleMenu("notifications")}
              aria-label="Notifications"
              aria-expanded={openMenu === "notifications"}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.4-1.4a2 2 0 0 1-.6-1.4V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0h-6"
                />
              </svg>
            </button>
            <button
              className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
              onClick={() => toggleMenu("workspace")}
              aria-expanded={openMenu === "workspace"}
            >
              {user?.companyName || COMPANY_NAME}
            </button>
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700 ring-1 ring-blue-100 transition hover:bg-blue-100"
              onClick={() => toggleMenu("profile")}
              aria-expanded={openMenu === "profile"}
            >
              {user?.name?.slice(0, 2).toUpperCase() ?? "HR"}
            </button>
            <button
              onClick={() => logout()}
              className="rounded-full border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Sign out
            </button>

            {openMenu !== "none" ? (
              <div className="absolute right-0 top-[calc(100%+10px)] w-72 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
                {openMenu === "notifications" ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-900">Notifications</p>
                    <p className="text-sm text-gray-600">
                      You’re all caught up. Alerts about candidates and jobs will show up here.
                    </p>
                  </div>
                ) : null}

                {openMenu === "workspace" ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-gray-400">Workspace</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {user?.companyName || COMPANY_NAME}
                      </p>
                    </div>
                    <button
                      className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-gray-800 transition hover:border-blue-200 hover:bg-blue-50"
                      onClick={() => {
                        router.push("/settings");
                        closeMenus();
                      }}
                    >
                      Open workspace settings
                    </button>
                    <p className="text-xs text-gray-500">
                      Switching workspaces is coming soon.
                    </p>
                  </div>
                ) : null}

                {openMenu === "profile" ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {user?.name ?? "HR partner"}
                      </p>
                      {user?.email ? <p className="text-xs text-gray-500">{user.email}</p> : null}
                    </div>
                    <button
                      className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-gray-800 transition hover:border-blue-200 hover:bg-blue-50"
                      onClick={() => {
                        router.push("/settings");
                        closeMenus();
                      }}
                    >
                      Account & settings
                    </button>
                    <button
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 transition hover:border-red-200 hover:bg-red-50"
                      onClick={() => {
                        closeMenus();
                        logout();
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>
        <main className="flex-1 bg-gradient-to-b from-white to-[#F8FAFC]">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
