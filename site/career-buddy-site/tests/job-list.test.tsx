import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import JobList from "../components/job-list";
import type { Job, JobMatchStatus } from "../lib/jobs";

const { getJobs } = vi.hoisted(() => ({ getJobs: vi.fn() }));
vi.mock("../lib/jobs", () => ({ getJobs }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleJobs: Job[] = [
  {
    id: "d3e00000-0000-4000-8000-000000000001",
    title: "Junior Frontend Developer [Demo]",
    description: "Fictional demo role, not an open vacancy. Beginner level.",
    category: "Engineering",
    required_skills: [
      { name: "react" },
      { name: "typescript" },
      { name: "css" },
      { name: "git" },
    ],
    created_at: "2026-01-01",
    updated_at: "2026-01-01",
  },
  {
    id: "d3e00000-0000-4000-8000-000000000004",
    title: "Junior Data Analyst [Demo]",
    description: "Fictional demo role, not an open vacancy. Beginner level.",
    category: "Data",
    required_skills: [{ name: "python" }, { name: "sql" }],
    created_at: "2026-01-01",
    updated_at: "2026-01-01",
  },
];

function renderList(
  matchStatus: JobMatchStatus = "signed_out",
  jobs: Job[] = sampleJobs,
) {
  getJobs.mockResolvedValue({ jobs, matchStatus });
  return render(<JobList />);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("JobList", () => {
  it("shows loading while jobs are being fetched", () => {
    getJobs.mockReturnValue(new Promise(() => {}));
    render(<JobList />);
    expect(screen.getByText("Loading available roles…")).toBeInTheDocument();
  });

  it("shows an error message when loading fails", async () => {
    getJobs.mockRejectedValue(new Error("Unable to load jobs."));
    render(<JobList />);
    expect(await screen.findByText("Unable to load jobs.")).toBeInTheDocument();
  });

  it("shows the sign-in prompt for signed-out users", async () => {
    renderList("signed_out");
    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link).toHaveAttribute("href", "/signin");
  });

  it("prompts users without a profile to complete onboarding", async () => {
    renderList("profile_missing");
    const link = await screen.findByRole("link", {
      name: "Complete onboarding",
    });
    expect(link).toHaveAttribute("href", "/onboarding");
  });

  it("renders jobs, match scores, and links to detail pages", async () => {
    renderList("available", [
      {
        ...sampleJobs[0],
        match: {
          score: 80,
          matched: [
            { name: "React" },
            { name: "TypeScript" },
            { name: "CSS" },
            { name: "Git" },
          ],
          missing: [{ name: "Accessibility" }],
        },
      },
    ]);

    expect(
      await screen.findByText("Junior Frontend Developer [Demo]"),
    ).toBeInTheDocument();
    expect(screen.getByText("80% match")).toBeInTheDocument();
    const cardLink = screen.getByRole("link", {
      name: /Junior Frontend Developer \[Demo\]/i,
    });
    expect(cardLink).toHaveAttribute(
      "href",
      "/jobs/d3e00000-0000-4000-8000-000000000001",
    );
  });

  it("re-queries with the selected category filter", async () => {
    getJobs
      .mockResolvedValueOnce({ jobs: sampleJobs, matchStatus: "signed_out" })
      .mockResolvedValueOnce({
        jobs: [sampleJobs[0]],
        matchStatus: "signed_out",
      });

    render(<JobList />);
    await screen.findByText("Junior Data Analyst [Demo]");

    fireEvent.change(screen.getByLabelText("Filter by category"), {
      target: { value: "Engineering" },
    });

    await waitFor(() => {
      expect(getJobs).toHaveBeenLastCalledWith("Engineering");
    });
  });

  it("shows an empty-category message when no jobs match", async () => {
    renderList("signed_out", []);
    expect(
      await screen.findByText("No roles found in this category."),
    ).toBeInTheDocument();
  });
});