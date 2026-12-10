"use client";

import { useEffect } from "react";

import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import StateMessage from "../components/ui/StateMessage";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <PageHeader eyebrow="Error" title="Something went wrong" />

      <div role="alert">
        <StateMessage
          title="This page couldn't load"
          description="Try again. If it keeps happening, go back to the dashboard."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button type="button" onClick={() => retry()}>
                Try again
              </Button>
              <Button href="/dashboard" variant="secondary">
                Go to dashboard
              </Button>
            </div>
          }
        />
      </div>
    </main>
  );
}
