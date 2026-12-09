import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppShell from "../components/AppShell";
import Button from "../components/ui/Button";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/projects",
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

const focusClasses = [
  "focus-visible:outline-2",
  "focus-visible:outline-offset-2",
  "focus-visible:outline-accent",
];

afterEach(() => {
  cleanup();
});

describe("visible keyboard focus", () => {
  it("shows a focus outline on the shared button", () => {
    render(<Button type="button">Save</Button>);

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      ...focusClasses,
    );
  });

  it("shows a focus outline on the shared button used as a link", () => {
    render(<Button href="/projects/new">Add project</Button>);

    expect(screen.getByRole("link", { name: "Add project" })).toHaveClass(
      ...focusClasses,
    );
  });

  it("shows a focus outline on every main navigation link", () => {
    render(
      <AppShell>
        <p>Page content</p>
      </AppShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    const links = within(nav).getAllByRole("link");

    expect(links).toHaveLength(6);
    for (const link of links) {
      expect(link).toHaveClass(...focusClasses);
    }
  });
});
