import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProjectsPage from "../app/projects/page";
import type { Project } from "../lib/projects";

const { getProjects } = vi.hoisted(() => ({ getProjects: vi.fn() }));
vi.mock("../lib/projects", () => ({ getProjects }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const project: Project = {
  id: "project-1",
  user_id: "user-1",
  title: "CareerLM Demo Project",
  description: "Built a sample career planning web app.",
  skills_demonstrated: ["TypeScript", "React", "SQL"],
  project_urls: [],
  status: "completed",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ProjectsPage add project action", () => {
  it("links to the add project form from the page header", async () => {
    getProjects.mockResolvedValue([project]);
    render(<ProjectsPage />);

    expect(await screen.findByText("CareerLM Demo Project")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add project" })).toHaveAttribute(
      "href",
      "/projects/new",
    );
  });

  it("offers a next step from the empty state", async () => {
    getProjects.mockResolvedValue([]);
    render(<ProjectsPage />);

    expect(await screen.findByText("No projects yet")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Add your first project" }),
    ).toHaveAttribute("href", "/projects/new");
  });

  it("keeps the add project action available when loading fails", async () => {
    getProjects.mockRejectedValue(new Error("Unable to retrieve projects."));
    render(<ProjectsPage />);

    expect(
      await screen.findByText("Unable to retrieve projects."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add project" })).toHaveAttribute(
      "href",
      "/projects/new",
    );
  });
});

describe("ProjectsPage status messages", () => {
  it("announces loading as a status message", () => {
    getProjects.mockReturnValue(new Promise(() => {}));
    render(<ProjectsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading projects...");
  });

  it("announces a loading failure as an alert", async () => {
    getProjects.mockRejectedValue(new Error("Unable to retrieve projects."));
    render(<ProjectsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to retrieve projects.",
    );
  });
});
