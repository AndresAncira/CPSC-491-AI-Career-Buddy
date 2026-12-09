import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AddProjectPage from "../app/projects/new/page";

const { createProject } = vi.hoisted(() => ({ createProject: vi.fn() }));
vi.mock("../lib/projects", () => ({ createProject }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("Project title"), {
    target: { value: "CareerLM Demo Project" },
  });
  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "Built a sample career planning web app." },
  });
  fireEvent.change(screen.getByLabelText("Skills demonstrated"), {
    target: { value: "TypeScript, React, SQL" },
  });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "completed" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add project" }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AddProjectPage navigation back to portfolio", () => {
  it("links back to the portfolio from the top of the form", () => {
    render(<AddProjectPage />);

    expect(
      screen.getByRole("link", { name: "Back to portfolio" }),
    ).toHaveAttribute("href", "/projects");
  });

  it("offers a link to the portfolio after a project is created", async () => {
    createProject.mockResolvedValue({ title: "CareerLM Demo Project" });
    render(<AddProjectPage />);

    fillAndSubmit();

    expect(
      await screen.findByText(
        'Project "CareerLM Demo Project" was created successfully.',
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View portfolio" }),
    ).toHaveAttribute("href", "/projects");
    expect(createProject).toHaveBeenCalledWith({
      title: "CareerLM Demo Project",
      description: "Built a sample career planning web app.",
      skills_demonstrated: ["TypeScript", "React", "SQL"],
      project_urls: [],
      status: "completed",
    });
  });

  it("does not show the portfolio link when creating fails", async () => {
    createProject.mockRejectedValue(new Error("Title is required."));
    render(<AddProjectPage />);

    fillAndSubmit();

    expect(await screen.findByText("Title is required.")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "View portfolio" }),
    ).not.toBeInTheDocument();
  });
});

describe("AddProjectPage field hints", () => {
  it("reads the comma hint with the skills field", () => {
    render(<AddProjectPage />);

    expect(screen.getByLabelText("Skills demonstrated")).toHaveAccessibleDescription(
      "Separate skills with commas.",
    );
  });

  it("reads the optional hint with the project URLs field", () => {
    render(<AddProjectPage />);

    expect(screen.getByLabelText("Project URLs")).toHaveAccessibleDescription(
      "Optional. Separate multiple URLs with commas.",
    );
  });
});

describe("AddProjectPage status messages", () => {
  it("announces a created project as a status message", async () => {
    createProject.mockResolvedValue({ title: "CareerLM Demo Project" });
    render(<AddProjectPage />);

    fillAndSubmit();

    expect(await screen.findByRole("status")).toHaveTextContent(
      'Project "CareerLM Demo Project" was created successfully.',
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("announces a failed create as an alert", async () => {
    createProject.mockRejectedValue(new Error("Title is required."));
    render(<AddProjectPage />);

    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Title is required.",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
