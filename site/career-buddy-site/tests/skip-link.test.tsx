import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppShell from "../components/AppShell";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard",
}));

vi.mock("../lib/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
  }),
}));

afterEach(() => {
  cleanup();
});

describe("skip to main content link", () => {
  it("is the first link on the page and points at the page content", () => {
    render(
      <AppShell>
        <main>Page content</main>
      </AppShell>,
    );

    const links = screen.getAllByRole("link");

    expect(links[0]).toHaveTextContent("Skip to main content");
    expect(links[0]).toHaveAttribute("href", "#main-content");
  });

  it("targets a focusable wrapper around the page", () => {
    render(
      <AppShell>
        <main>Page content</main>
      </AppShell>,
    );

    const target = document.getElementById("main-content");

    expect(target).toHaveAttribute("tabindex", "-1");
    expect(target).toContainElement(screen.getByRole("main"));
  });

  it("is hidden until it gets keyboard focus", () => {
    render(
      <AppShell>
        <main>Page content</main>
      </AppShell>,
    );

    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveClass("sr-only", "focus:not-sr-only");
  });
});
