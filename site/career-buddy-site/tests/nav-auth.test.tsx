import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppShell from "../components/AppShell";

const { session, pathname } = vi.hoisted(() => ({
  session: { current: null as object | null },
  pathname: { current: "/" },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => pathname.current,
}));

vi.mock("../lib/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: session.current } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
  }),
}));

afterEach(() => {
  cleanup();
  session.current = null;
  pathname.current = "/";
});

function navLinkNames() {
  const nav = screen.getByRole("navigation", { name: "Main navigation" });
  return within(nav)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

describe("main navigation and sign-in state", () => {
  it("only shows public pages when signed out", async () => {
    render(<AppShell><main>Page</main></AppShell>);

    await screen.findAllByRole("link", { name: "Sign in" });

    expect(navLinkNames()).toEqual(["Resume", "Jobs"]);
  });

  it("shows every page when signed in", async () => {
    session.current = { user: { id: "user-1" } };
    render(<AppShell><main>Page</main></AppShell>);

    await screen.findAllByRole("button", { name: "Sign out" });

    expect(navLinkNames()).toEqual([
      "Dashboard",
      "Profile",
      "Resume",
      "Jobs",
      "Portfolio",
      "Roadmap",
    ]);
  });

  it("shows every page while sign-in is still being checked", () => {
    render(<AppShell><main>Page</main></AppShell>);

    expect(navLinkNames()).toHaveLength(6);
  });

  it("still marks the current page when signed out", async () => {
    pathname.current = "/jobs/123";
    render(<AppShell><main>Page</main></AppShell>);

    await waitFor(() => expect(navLinkNames()).toHaveLength(2));

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).getByRole("link", { name: "Jobs" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
