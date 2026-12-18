
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

function ScenarioContent() {
  const params = useParams();
  const id = params.id;

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    async function fetchScenario() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/estimate?id=${encodeURIComponent(id)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load this scenario."
          );
        }

        const savedScenario = data.scenario || data;

        if (!savedScenario.workload) {
          throw new Error("Scenario details were not found.");
        }

        setScenario(savedScenario);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    fetchScenario();
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen p-8 flex items-center justify-center">
        <p className="text-lg">Loading scenario...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen p-8">
        <div className="max-w-3xl mx-auto rounded-xl border border-red-300 bg-red-50 p-6">
          <h1 className="text-xl font-bold text-red-700">
            Unable to Load Scenario
          </h1>
          <p className="mt-2 text-red-600">{error}</p>
          <a
            href="/analyzer"
            className="inline-block mt-4 text-blue-600 underline"
          >
            Back to Analyzer
          </a>
        </div>
      </main>
    );
  }

  const workload = scenario.workload || {};
  const recommendation = scenario.recommendation || {};
  const costs = scenario.costs || [];
  const elasticity = scenario.elasticity || {};

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8">
          <a
            href="/analyzer"
            className="text-blue-600 hover:underline"
          >
            ← Back to Analyzer
          </a>

          <h1 className="mt-4 text-3xl font-bold">
            {workload.name || "Saved Cloud Scenario"}
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Scenario ID: {id}
          </p>
        </div>

        {/* Workload Details */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Workload Details
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Application" value={workload.name} />
            <Detail label="Users" value={workload.users} />
            <Detail label="Storage" value={`${workload.storage ?? 0} GB`} />
            <Detail label="Data Transfer" value={`${workload.dataOut ?? 0} GB`} />
            <Detail label="Template" value={workload.template} />
            <Detail
              label="OS-level Control"
              value={workload.osControl ? "Required" : "Not Required"}
            />
            <Detail
              label="Campus-only Data"
              value={workload.campusData ? "Yes" : "No"}
            />
          </div>
        </section>

        {/* Recommendation */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            CloudWise Recommendation
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-blue-50 p-5">
              <p className="text-sm text-gray-600">
                Recommended Service Model
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-700">
                {recommendation.serviceModel || "Not available"}
              </p>
            </div>

            <div className="rounded-lg bg-green-50 p-5">
              <p className="text-sm text-gray-600">
                Recommended Deployment Model
              </p>
              <p className="mt-2 text-2xl font-bold text-green-700">
                {recommendation.deploymentModel || "Not available"}
              </p>
            </div>
          </div>

          {Array.isArray(recommendation.reasons) &&
            recommendation.reasons.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-3 font-semibold">
                  Why this recommendation?
                </h3>

                <ul className="list-disc space-y-2 pl-6 text-gray-700">
                  {recommendation.reasons.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
        </section>

        {/* Cost Comparison */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Monthly Cost Comparison
          </h2>

          {costs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b bg-gray-100">
                    <th className="p-3">Service Model</th>
                    <th className="p-3">Compute Cost</th>
                    <th className="p-3">Storage Cost</th>
                    <th className="p-3">Transfer Cost</th>
                    <th className="p-3">Total Monthly Cost</th>
                  </tr>
                </thead>

                <tbody>
                  {costs.map((cost, index) => (
                    <tr key={cost.service_type || index} className="border-b">
                      <td className="p-3 font-medium">
                        {cost.service_type || "N/A"}
                      </td>
                      <td className="p-3">
                        {formatCurrency(cost.compute_cost)}
                      </td>
                      <td className="p-3">
                        {formatCurrency(cost.storage_cost)}
                      </td>
                      <td className="p-3">
                        {formatCurrency(cost.transfer_cost)}
                      </td>
                      <td className="p-3 font-semibold">
                        {formatCurrency(cost.total_cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">
              Cost comparison data is not available.
            </p>
          )}
        </section>

        {/* Elasticity */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Elasticity Simulation
          </h2>

          {Object.keys(elasticity).length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail
                label="Fixed Capacity Cost"
                value={formatCurrency(elasticity.fixedCost)}
              />
              <Detail
                label="Elastic Capacity Cost"
                value={formatCurrency(elasticity.elasticCost)}
              />
              <Detail
                label="Cost Savings"
                value={formatCurrency(elasticity.savings)}
              />
              <Detail
                label="Waste"
                value={`${elasticity.waste ?? 0}%`}
              />
              <Detail
                label="SLA Breach Hours"
                value={elasticity.breachHours ?? 0}
              />
            </div>
          ) : (
            <p className="text-gray-500">
              Elasticity simulation data is not available.
            </p>
          )}
        </section>

        {/* Pricing Note */}
        {scenario.pricingNote && (
          <section className="rounded-xl bg-yellow-50 p-5">
            <h2 className="font-bold">Pricing Note</h2>
            <p className="mt-2 text-sm text-gray-700">
              {scenario.pricingNote}
            </p>
          </section>
        )}

      </div>
    </main>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 font-semibold text-gray-900">
        {value ?? "N/A"}
      </p>
    </div>
  );
}

export default function ScenarioPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p className="text-lg">Loading scenario...</p>
        </main>
      }
    >
      <ScenarioContent />
    </Suspense>
  );
}
