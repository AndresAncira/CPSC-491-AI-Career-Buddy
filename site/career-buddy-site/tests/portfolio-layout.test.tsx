import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AddProjectPage from "../app/projects/new/page";
import ProjectsPage from "../app/projects/page";

const { getProjects, createProject } = vi.hoisted(() => ({
  getProjects: vi.fn(),
  createProject: vi.fn(),
}));
vi.mock("../lib/projects", () => ({ getProjects, createProject }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const pages: Array<[string, () => ReactElement]> = [
  ["Portfolio Projects", () => <ProjectsPage />],
  ["Add Project", () => <AddProjectPage />],
];

describe("Portfolio pages use the shared page layout", () => {
  it.each(pages)("%s has one page title with the Portfolio label", async (title, page) => {
    getProjects.mockResolvedValue([]);
    render(page());

    expect(
      screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent),
    ).toEqual([title]);
    expect(screen.getByText("Portfolio", { selector: "p" })).toBeInTheDocument();
  });

  it.each(pages)("%s uses the standard page width and spacing", (_title, page) => {
    getProjects.mockResolvedValue([]);
    render(page());

    expect(screen.getByRole("main")).toHaveClass("max-w-6xl", "px-6", "py-12");
  });
});
