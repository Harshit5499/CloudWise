
"use client";

import { useEffect, useState } from "react";

const INITIAL_FORM = {
  name: "Campus Portal API",
  peakReqPerSec: 180,
  users: 400,
  storage: 500,
  dataOut: 300,
  deploymentPref: "public",
  osControl: "no",
};

const TRAFFIC_PROFILE = [
  0.08, 0.05, 0.04, 0.03, 0.04, 0.08,
  0.21, 0.47, 0.74, 0.89, 0.95, 0.84,
  0.68, 0.79, 0.95, 1.0, 0.84, 0.63,
  0.47, 0.37, 0.26, 0.19, 0.14, 0.11,
];

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getScenarioName(scenario) {
  return scenario?.workload?.name || scenario?.name || "Unnamed Scenario";
}

function getCostValue(item, field) {
  const snakeCase = field.replace(
    /[A-Z]/g,
    (letter) => `_${letter.toLowerCase()}`
  );

  return Number(item?.[field] ?? item?.[snakeCase] ?? 0);
}

export default function AnalyzerPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Saved scenario comparison states
  const [savedScenarios, setSavedScenarios] = useState([]);
  const [selectedFirst, setSelectedFirst] = useState("");
  const [selectedSecond, setSelectedSecond] = useState("");
  const [comparison, setComparison] = useState(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonError, setComparisonError] = useState("");
  const [scenariosLoading, setScenariosLoading] = useState(true);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Load saved scenarios from Neon through the existing API.
  async function loadSavedScenarios() {
    setScenariosLoading(true);
    setComparisonError("");

    try {
      const response = await fetch("/api/estimate");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load saved scenarios."
        );
      }

      const scenarios = Array.isArray(data.scenarios)
        ? data.scenarios
        : [];

      setSavedScenarios(scenarios);

      setSelectedFirst((previous) =>
        scenarios.some((item) => item.id === previous)
          ? previous
          : scenarios[0]?.id || ""
      );

      setSelectedSecond((previous) =>
        scenarios.some((item) => item.id === previous) &&
        previous !== (scenarios[0]?.id || "")
          ? previous
          : scenarios.find(
              (item) => item.id !== (scenarios[0]?.id || "")
            )?.id || ""
      );
    } catch (err) {
      setComparisonError(err.message);
    } finally {
      setScenariosLoading(false);
    }
  }

  useEffect(() => {
    loadSavedScenarios();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setResult(null);

    if (!form.name.trim()) {
      setError("Please enter an application name.");
      return;
    }

    if (
      !Number.isFinite(form.peakReqPerSec) ||
      !Number.isFinite(form.users) ||
      !Number.isFinite(form.storage) ||
      !Number.isFinite(form.dataOut) ||
      form.peakReqPerSec < 0 ||
      form.users < 1 ||
      form.storage < 0 ||
      form.dataOut < 0
    ) {
      setError("Please enter valid, non-negative workload values.");
      return;
    }

    const traffic = TRAFFIC_PROFILE.map((factor) =>
      Math.round(form.peakReqPerSec * factor)
    );

    const requestBody = {
      name: form.name.trim(),
      users: Number(form.users),
      storage: Number(form.storage),
      dataOut: Number(form.dataOut),
      template: "College ERP",
      traffic,
      osControl: form.osControl,
      campusData:
        form.deploymentPref === "private" ? "yes" : "no",
    };

    setLoading(true);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to analyse this workload."
        );
      }

      setResult(data);

      // Refresh saved scenarios after successfully saving a new one.
      await loadSavedScenarios();

      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth",
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Compare two complete saved scenarios.
  async function handleCompareScenarios() {
    if (!selectedFirst || !selectedSecond) {
      setComparisonError("Please select two scenarios.");
      return;
    }

    if (selectedFirst === selectedSecond) {
      setComparisonError("Please select two different scenarios.");
      return;
    }

    setComparisonLoading(true);
    setComparisonError("");
    setComparison(null);

    try {
      const [responseA, responseB] = await Promise.all([
        fetch(`/api/estimate?id=${encodeURIComponent(selectedFirst)}`),
        fetch(`/api/estimate?id=${encodeURIComponent(selectedSecond)}`),
      ]);

      const [dataA, dataB] = await Promise.all([
        responseA.json(),
        responseB.json(),
      ]);

      if (!responseA.ok || !dataA.success) {
        throw new Error(
          dataA.message || "Unable to load the first scenario."
        );
      }

      if (!responseB.ok || !dataB.success) {
        throw new Error(
          dataB.message || "Unable to load the second scenario."
        );
      }

      // Supports the existing API's direct scenario response.
      const scenarioA = dataA.scenario || dataA;
      const scenarioB = dataB.scenario || dataB;

      if (
        !Array.isArray(scenarioA.costs) ||
        !Array.isArray(scenarioB.costs)
      ) {
        throw new Error(
          "Scenario cost information is missing from the API response."
        );
      }

      setComparison({
        first: scenarioA,
        second: scenarioB,
      });
    } catch (err) {
      setComparisonError(err.message);
    } finally {
      setComparisonLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">

      {/* PAGE HEADER */}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">
          ABES Cloud Cost Analyzer
        </h1>

        <p className="text-sm text-gray-600">
          Analyse your workload, compare five cloud options,
          and save your scenario to Neon PostgreSQL.
        </p>
      </header>

      {/* WORKLOAD FORM */}
      <form
        onSubmit={handleSubmit}
        className="grid gap-5 rounded-xl border p-6 sm:grid-cols-2 lg:grid-cols-3"
      >

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Application / Scenario Name
          </span>

          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            className="rounded-lg border px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Peak Requests / Second
          </span>

          <input
            type="number"
            min="0"
            required
            value={form.peakReqPerSec}
            onChange={(e) =>
              updateField("peakReqPerSec", Number(e.target.value))
            }
            className="rounded-lg border px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Number of Users
          </span>

          <input
            type="number"
            min="1"
            required
            value={form.users}
            onChange={(e) =>
              updateField("users", Number(e.target.value))
            }
            className="rounded-lg border px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Storage (GB)
          </span>

          <input
            type="number"
            min="0"
            required
            value={form.storage}
            onChange={(e) =>
              updateField("storage", Number(e.target.value))
            }
            className="rounded-lg border px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Data Transfer Out (GB)
          </span>

          <input
            type="number"
            min="0"
            required
            value={form.dataOut}
            onChange={(e) =>
              updateField("dataOut", Number(e.target.value))
            }
            className="rounded-lg border px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Deployment Preference
          </span>

          <select
            value={form.deploymentPref}
            onChange={(e) =>
              updateField("deploymentPref", e.target.value)
            }
            className="rounded-lg border px-3 py-2"
          >
            <option value="public">Public Cloud</option>
            <option value="private">Private Cloud</option>
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">
            Do You Need Full OS Control?
          </span>

          <select
            value={form.osControl}
            onChange={(e) =>
              updateField("osControl", e.target.value)
            }
            className="rounded-lg border px-3 py-2"
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>

        <div className="flex items-end sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
          >
            {loading
              ? "Calculating and Saving..."
              : "Calculate & Save to Neon"}
          </button>
        </div>
      </form>

      <p className="text-xs text-gray-500">
        The 24-hour traffic profile is generated automatically
        using your peak requests-per-second value. Monthly
        calculations use the API's 720-hour month.
      </p>

      {/* SAVED SCENARIO COMPARISON */}
      <section className="space-y-5 rounded-xl border p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">
              Compare Saved Scenarios
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Compare recommendations and monthly costs
              for two previously saved workloads.
            </p>
          </div>

          <button
            type="button"
            onClick={loadSavedScenarios}
            disabled={scenariosLoading}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            {scenariosLoading ? "Refreshing..." : "Refresh Scenarios"}
          </button>
        </div>

        {scenariosLoading ? (
          <p className="text-sm text-gray-500">
            Loading saved scenarios...
          </p>
        ) : savedScenarios.length < 2 ? (
          <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
            At least two saved scenarios are required.
            Currently available: {savedScenarios.length}.
            Save another workload to enable comparison.
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2">

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-semibold">
                  First Scenario
                </span>

                <select
                  value={selectedFirst}
                  onChange={(e) => {
                    setSelectedFirst(e.target.value);
                    setComparison(null);
                    setComparisonError("");
                  }}
                  className="rounded-lg border px-3 py-3"
                >
                  {savedScenarios.map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {getScenarioName(scenario)} (
                      {scenario.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2 text-sm">
                <span className="font-semibold">
                  Second Scenario
                </span>

                <select
                  value={selectedSecond}
                  onChange={(e) => {
                    setSelectedSecond(e.target.value);
                    setComparison(null);
                    setComparisonError("");
                  }}
                  className="rounded-lg border px-3 py-3"
                >
                  {savedScenarios.map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {getScenarioName(scenario)} (
                      {scenario.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
              </label>

            </div>

            <button
              type="button"
              onClick={handleCompareScenarios}
              disabled={comparisonLoading}
              className="w-full rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-50"
            >
              {comparisonLoading
                ? "Comparing Scenarios..."
                : "Compare Selected Scenarios"}
            </button>
          </>
        )}

        {comparisonError && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {comparisonError}
          </p>
        )}

        {/* COMPARISON RESULTS */}
        {comparison && (
          <div className="space-y-5">

            <h3 className="text-xl font-bold">
              Scenario Comparison Results
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">

              {[comparison.first, comparison.second].map(
                (scenario, index) => (
                  <div
                    key={scenario.scenarioId || scenario.id || index}
                    className="rounded-xl border p-4"
                  >
                    <p className="text-sm text-gray-500">
                      {index === 0 ? "First Scenario" : "Second Scenario"}
                    </p>

                    <h4 className="mt-1 text-lg font-bold">
                      {getScenarioName(scenario)}
                    </h4>

                    <div className="mt-4 space-y-3 text-sm">

                      <div>
                        <p className="text-gray-500">
                          Recommended Service
                        </p>
                        <p className="font-semibold">
                          {scenario.recommendation?.serviceModel || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">
                          Deployment Model
                        </p>
                        <p className="font-semibold">
                          {scenario.recommendation?.deploymentModel || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">
                          Number of Users
                        </p>
                        <p className="font-semibold">
                          {scenario.workload?.users ?? "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-gray-500">
                          Estimated Monthly Total
                        </p>
                        <p className="text-xl font-bold">
                          {formatINR(
                            scenario.recommendation?.estimated_monthly_total
                            ?? scenario.recommendation?.estimatedMonthlyTotal
                          )}
                        </p>
                      </div>

                    </div>
                  </div>
                )
              )}

            </div>

            {/* COST COMPARISON TABLE */}
            <div>
              <h4 className="mb-3 text-lg font-bold">
                Monthly Cost Comparison
              </h4>

              <div className="overflow-x-auto rounded-xl border">

                <table className="w-full text-left text-sm">

                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3">Cloud Option</th>
                      <th className="p-3">First Scenario</th>
                      <th className="p-3">Second Scenario</th>
                      <th className="p-3">Difference</th>
                    </tr>
                  </thead>

                  <tbody>
                    {comparison.first.costs.map((costA, index) => {
                      const costB = comparison.second.costs.find(
                        (item) =>
                          item.serviceType === costA.serviceType
                      );

                      const firstCost = getCostValue(
                        costA,
                        "totalCost"
                      );

                      const secondCost = getCostValue(
                        costB,
                        "totalCost"
                      );

                      const difference = secondCost - firstCost;

                      return (
                        <tr key={costA.serviceType || index} className="border-t">

                          <td className="p-3 font-medium">
                            {costA.serviceType}
                          </td>

                          <td className="p-3">
                            {formatINR(firstCost)}
                          </td>

                          <td className="p-3">
                            {costB ? formatINR(secondCost) : "N/A"}
                          </td>

                          <td className="p-3 font-semibold">
                            {costB
                              ? `${difference > 0 ? "+" : difference < 0 ? "-" : ""}${formatINR(Math.abs(difference))}`
                              : "N/A"}
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>

                </table>
              </div>
            </div>

            <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-950">
              <p className="font-semibold">
                Understanding the Difference
              </p>

              <p className="mt-1">
                A positive difference means the second scenario
                costs more. A negative difference means the
                second scenario costs less. Zero means both
                scenarios have the same monthly cost.
              </p>
            </div>

          </div>
        )}

      </section>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ANALYSIS RESULTS */}
      {result && (
        <section className="space-y-5">

          {/* RECOMMENDATION */}
          <div className="rounded-xl border border-green-300 bg-green-50 p-5">

            <p className="text-xs font-semibold uppercase text-green-800">
              Workload Analysis Successful
            </p>

            <h2 className="mt-2 text-2xl font-bold text-green-950">
              Recommended: {result.recommendation.serviceModel}
            </h2>

            <p className="mt-1 text-sm text-green-900">
              Deployment Model: {result.recommendation.deploymentModel}
            </p>

            {result.recommendation.reasons?.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-green-900">
                {result.recommendation.reasons.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            )}

            <p className="mt-3 text-xs text-green-800">
              Scenario ID: {result.scenarioId}
            </p>

            <a
              href={result.scenarioUrl}
              className="mt-3 inline-block font-semibold text-green-900 underline"
            >
              Open Saved Scenario
            </a>
          </div>

          {/* COST COMPARISON */}
          <div className="space-y-3">

            <h2 className="text-xl font-bold">
              Monthly Cloud Cost Comparison
            </h2>

            <div className="overflow-x-auto rounded-xl border">

              <table className="w-full text-left text-sm">

                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3">Cloud Option</th>
                    <th className="p-3">Configuration</th>
                    <th className="p-3">Compute Cost</th>
                    <th className="p-3">Storage Cost</th>
                    <th className="p-3">Transfer Cost</th>
                    <th className="p-3">Monthly Total</th>
                  </tr>
                </thead>

                <tbody>
                  {result.costs.map((item, index) => (
                    <tr key={index} className="border-t">

                      <td className="p-3 font-medium">
                        {item.serviceType}
                      </td>

                      <td className="p-3">
                        {item.configuration}
                      </td>

                      <td className="p-3">
                        {formatINR(item.computeCost)}
                      </td>

                      <td className="p-3">
                        {formatINR(item.storageCost)}
                      </td>

                      <td className="p-3">
                        {formatINR(item.transferCost)}
                      </td>

                      <td className="p-3 font-semibold">
                        {formatINR(item.totalCost)}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            <p className="text-xs text-gray-500">
              Storage and data-transfer charges are currently
              ₹0 because their rates were not specified in the
              supplied rate-card details.
            </p>
          </div>

          {/* ELASTICITY SIMULATION */}
          {result.elasticity && (
            <div className="rounded-xl border p-5">

              <h2 className="text-xl font-bold">
                Elasticity Simulation
              </h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <div>
                  <p className="text-sm text-gray-500">
                    Fixed Monthly Cost
                  </p>
                  <p className="text-lg font-bold">
                    {formatINR(result.elasticity.fixedMonthlyCost)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Scaled Monthly Cost
                  </p>
                  <p className="text-lg font-bold">
                    {formatINR(result.elasticity.scaledMonthlyCost)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    Money Saved
                  </p>
                  <p className="text-lg font-bold">
                    {formatINR(result.elasticity.moneySaved)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">
                    SLA Breach Hours
                  </p>
                  <p className="text-lg font-bold">
                    {result.elasticity.slaBreachCount}
                  </p>
                </div>

              </div>
            </div>
          )}

        </section>
      )}

    </main>
  );
}
