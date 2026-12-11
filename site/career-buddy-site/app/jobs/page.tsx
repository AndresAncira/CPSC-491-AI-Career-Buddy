import JobList from "../../components/job-list";

export default function JobsPage() {
  return (
    <main className="page-shell">
      <header className="section-heading">
        <h1>Browse jobs</h1>
      </header>
      <JobList />
    </main>
  );
}
