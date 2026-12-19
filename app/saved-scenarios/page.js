
"use client";

import { useEffect, useState } from "react";
import WorkspaceNav from "@/components/WorkspaceNav";

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function SavedScenariosPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadScenarios() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/estimate", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to retrieve scenarios.");
      }

      setScenarios(data.scenarios || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScenarios();
  }, []);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <WorkspaceNav current="Saved Scenarios" />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase text-blue-700">
            CloudWise Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold">Saved Scenarios</h1>
          <p className="mt-2 text-gray-600">
            View workloads saved in your Neon PostgreSQL database.
          </p>
        </div>

        <button
          onClick={loadScenarios}
          disabled={loading}
          className="rounded-lg border px-4 py-2 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading saved scenarios...</p>
      ) : scenarios.length === 0 ? (
        <section className="rounded-xl border p-6">
          <h2 className="text-xl font-semibold">No scenarios saved</h2>
          <p className="mt-2 text-gray-600">
            Use the analyzer to create and save your first workload.
          </p>
          <a href="/analyzer" className="mt-4 inline-block underline">
            Create a workload
          </a>
        </section>
      ) : (
        <section className="overflow-x-auto rounded-xl border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4">Scenario</th>
                <th className="p-4">Service model</th>
                <th className="p-4">Deployment</th>
                <th className="p-4">Estimated monthly cost</th>
                <th className="p-4">Created</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((scenario) => (
                <tr key={scenario.id} className="border-t">
                  <td className="p-4 font-semibold">{scenario.name}</td>
                  <td className="p-4">
                    {scenario.recommendation?.serviceModel || "—"}
                  </td>
                  <td className="p-4">
                    {scenario.recommendation?.deploymentModel || "—"}
                  </td>
                  <td className="p-4 font-semibold">
                    {money(scenario.recommendation?.estimated_monthly_total)}
                  </td>
                  <td className="p-4">
                    {scenario.createdAt
                      ? new Date(scenario.createdAt).toLocaleDateString("en-IN")
                      : "—"}
                  </td>
                  <td className="p-4">
                    <a
                      href={`/scenario/${scenario.id}`}
                      className="font-semibold text-blue-700 underline"
                    >
                      Open scenario
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <p className="text-xs text-gray-500">
        Each record links to its individual saved scenario report.
      </p>
    </main>
  );
}
