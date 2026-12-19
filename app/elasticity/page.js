
"use client";

import { useEffect, useState } from "react";
import WorkspaceNav from "@/components/WorkspaceNav";

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ElasticityPage() {
  const [scenarios, setScenarios] = useState([]);
  const [selected, setSelected] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/estimate", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load scenarios.");
        }

        setScenarios(data.scenarios || []);
        if (data.scenarios?.length) setSelected(data.scenarios[0].id);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  useEffect(() => {
    if (!selected) {
      setDetails(null);
      return;
    }

    let cancelled = false;

    async function loadDetails() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/estimate?id=${encodeURIComponent(selected)}`,
          { cache: "no-store" }
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load simulation.");
        }

        if (!cancelled) setDetails(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const simulation = details?.elasticity;
  const traffic = simulation?.hourlyTraffic || [];
  const instances = simulation?.hourlyInstances || [];
  const maxTraffic = Math.max(1, ...traffic);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <WorkspaceNav current="Elasticity Simulator" />

      <header>
        <p className="text-sm font-semibold uppercase text-blue-700">
          CloudWise Workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold">Elasticity Simulator</h1>
        <p className="mt-2 text-gray-600">
          Understand how workload demand changes throughout a 24-hour
          period and how application instances scale.
        </p>
      </header>

      {loading && <p>Loading simulation...</p>}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {!loading && scenarios.length === 0 && (
        <section className="rounded-xl border p-6">
          <h2 className="text-xl font-semibold">No workload to simulate</h2>
          <p className="mt-2 text-gray-600">
            Save a workload first using the analyzer.
          </p>
          <a href="/analyzer" className="mt-4 inline-block underline">
            Open Workload Analyzer
          </a>
        </section>
      )}

      {scenarios.length > 0 && (
        <>
          <section className="rounded-xl border p-5">
            <label className="block">
              <span className="mb-2 block font-semibold">
                Select a saved scenario
              </span>
              <select
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
                className="w-full rounded-lg border p-3"
              >
                {scenarios.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name} — {scenario.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {simulation && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border p-5">
                  <p className="text-sm text-gray-500">Fixed monthly cost</p>
                  <h2 className="mt-2 text-2xl font-bold">
                    {money(simulation.fixedMonthlyCost)}
                  </h2>
                </div>

                <div className="rounded-xl border p-5">
                  <p className="text-sm text-gray-500">Scaled monthly cost</p>
                  <h2 className="mt-2 text-2xl font-bold">
                    {money(simulation.scaledMonthlyCost)}
                  </h2>
                </div>

                <div className="rounded-xl border p-5">
                  <p className="text-sm text-gray-500">Potential savings</p>
                  <h2 className="mt-2 text-2xl font-bold">
                    {money(simulation.moneySaved)}
                  </h2>
                </div>

                <div className="rounded-xl border p-5">
                  <p className="text-sm text-gray-500">SLA breach hours</p>
                  <h2 className="mt-2 text-2xl font-bold">
                    {simulation.slaBreachCount}
                  </h2>
                </div>
              </section>

              <section className="rounded-xl border p-5">
                <h2 className="text-xl font-bold">24-hour traffic profile</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Traffic in requests per second (RPS).
                </p>

                <div className="mt-6 grid grid-cols-12 gap-2 sm:grid-cols-24">
                  {traffic.map((value, hour) => (
                    <div key={hour} className="flex flex-col items-center gap-2">
                      <div className="flex h-40 w-full items-end rounded bg-gray-100">
                        <div
                          className="w-full rounded-t bg-blue-600"
                          style={{
                            height: `${(value / maxTraffic) * 100}%`,
                          }}
                          title={`${hour}:00 — ${value} RPS`}
                        />
                      </div>
                      <span className="text-xs text-gray-500">
                        {String(hour).padStart(2, "0")}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border p-5">
                <h2 className="text-xl font-bold">Hourly scaling details</h2>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-3">Hour</th>
                        <th className="p-3">Traffic (RPS)</th>
                        <th className="p-3">Required instances</th>
                      </tr>
                    </thead>
                    <tbody>
                      {traffic.map((value, hour) => (
                        <tr key={hour} className="border-t">
                          <td className="p-3">
                            {String(hour).padStart(2, "0")}:00
                          </td>
                          <td className="p-3">{value}</td>
                          <td className="p-3 font-semibold">
                            {instances[hour] ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-xl border p-5">
                <h2 className="text-lg font-bold">Simulation interpretation</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Fixed capacity maintains {simulation.fixedInstances} instances
                  throughout the day. The scaled model adjusts capacity according
                  to the hourly demand calculated by CloudWise.
                </p>
                <p className="mt-2 text-sm text-gray-600">
                  The current model assumes a one-hour scale-up delay when
                  checking SLA breach hours. Review the breach count before
                  making a deployment decision.
                </p>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
