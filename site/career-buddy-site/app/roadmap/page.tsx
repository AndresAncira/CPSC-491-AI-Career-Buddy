"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getRoadmap, type Roadmap, type Status } from "../../lib/roadmap";
export default function RoadmapPage() {
  const [data, setData] = useState<Roadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function load() { setLoading(true); setError(""); try { setData(await getRoadmap()); } catch (e) { setError(String(e instanceof Error ? e.message : e)); } finally { setLoading(false); } }
  useEffect(() => {
  let cancelled = false;

  getRoadmap()
    .then((result) => {
      if (!cancelled) {
        setData(result);
      }
    })
    .catch((e) => {
      if (!cancelled) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })
    .finally(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

  return () => {
    cancelled = true;
  };
}, []);
  async function update(id: string, status: Status) { setBusy(true); setError(""); try { setData(await getRoadmap({ id, status })); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }
  return <main className="mx-auto w-full max-w-3xl space-y-5 px-6 py-12"><h1 className="text-2xl font-semibold">Your Roadmap</h1>
    {loading ? <p role="status">Loading roadmap…</p> : <>{error && <div role="alert">{error} <button onClick={() => void load()}>Retry</button> <Link href="/signin">Sign in</Link></div>}
    {!data && !error && <p>Complete your <Link className="underline" href="/onboarding">onboarding</Link> to generate a roadmap.</p>}
    {data && <><p>Target: {data.target}</p>{!data.hasJobData ? <p>No matching job data for this career yet.</p> : <><p role="status">{data.completed} of {data.total} milestones complete</p><progress className="w-full" value={data.completed} max={data.total} />{data.noGaps && <p>No skill gaps found for your target career.</p>}<ol className="space-y-3">{data.milestones.map(m => <li key={m.id} className="rounded-xl border border-line bg-card p-4"><h2 className="font-semibold">{m.title}</h2><p>{m.description}</p><p>{m.satisfied ? "Satisfied by your skills" : ""}</p><label>Status <select className="border border-line bg-background" disabled={busy || m.satisfied} value={m.status} onChange={e => void update(m.id, e.target.value as Status)}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label></li>)}</ol></>}</> }</>}
    <Link className="underline" href="/profile">Back to Career Profile</Link></main>;
}
