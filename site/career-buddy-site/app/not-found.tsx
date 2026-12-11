import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import StateMessage from "../components/ui/StateMessage";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <PageHeader eyebrow="Error 404" title="Page not found" />

      <StateMessage
        title="We couldn't find that page"
        description="The link may be broken, or the page may have moved."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button href="/dashboard">Go to dashboard</Button>
            <Button href="/jobs" variant="secondary">
              Browse jobs
            </Button>
          </div>
        }
      />
    </main>
  );
}
