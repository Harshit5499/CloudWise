
"use client";

import { useEffect, useState } from "react";
import WorkspaceNav from "@/components/WorkspaceNav";

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CostComparisonPage() {
  const [scenarios, setScenarios] = useState([]);
  const [selected, setSelected] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadScenarios() {
      try {
        const response = await fetch("/api/estimate", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load scenarios.");
        }

        setScenarios(data.scenarios || []);

        if (data.scenarios?.length) {
          setSelected(data.scenarios[0].id);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadScenarios();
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
          throw new Error(data.message || "Unable to load cost details.");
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

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <WorkspaceNav current="Cost Comparison" />

      <header>
        <p className="text-sm font-semibold uppercase text-blue-700">
          CloudWise Workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold">Cost Comparison</h1>
        <p className="mt-2 text-gray-600">
          Compare estimated monthly costs across five cloud options
          using your saved workload.
        </p>
      </header>

      {loading && <p>Loading cost information...</p>}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {!loading && scenarios.length === 0 && (
        <div className="rounded-xl border p-6">
          <h2 className="text-xl font-semibold">No saved workloads yet</h2>
          <p className="mt-2 text-gray-600">
            Create a workload before viewing its cost comparison.
          </p>
          <a className="mt-4 inline-block underline" href="/analyzer">
            Open Workload Analyzer
          </a>
        </div>
      )}

      {scenarios.length > 0 && (
        <section className="space-y-5 rounded-xl border p-5">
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

          {details && (
            <>
              <div>
                <h2 className="text-xl font-bold">
                  {details.name || details.workload?.name}
                </h2>
                <p className="text-sm text-gray-500">
                  Estimated monthly costs · INR
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3">Cloud option</th>
                      <th className="p-3">Configuration</th>
                      <th className="p-3">Compute</th>
                      <th className="p-3">Storage</th>
                      <th className="p-3">Transfer</th>
                      <th className="p-3">Monthly total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.costs?.map((cost) => (
                      <tr key={cost.serviceType} className="border-t">
                        <td className="p-3 font-semibold">
                          {cost.serviceType}
                        </td>
                        <td className="p-3">{cost.configuration}</td>
                        <td className="p-3">{money(cost.computeCost)}</td>
                        <td className="p-3">{money(cost.storageCost)}</td>
                        <td className="p-3">{money(cost.transferCost)}</td>
                        <td className="p-3 font-bold">
                          {money(cost.totalCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-xs text-gray-500">
                Storage and transfer rates are currently ₹0 because
                those rates were not included in the supplied rate card.
                These are estimates, not live cloud-provider quotations.
              </p>
            </>
          )}
        </section>
      )}
    </main>
  );
}
