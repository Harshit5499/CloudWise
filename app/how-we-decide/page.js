
import WorkspaceNav from "@/components/WorkspaceNav";

const rules = [
  {
    title: "1. Service model selection",
    heading: "IaaS or PaaS",
    points: [
      "If OS-level control is required, CloudWise recommends IaaS.",
      "If OS-level control is not required, CloudWise recommends PaaS.",
      "SaaS is also evaluated as a monthly subscription cost option.",
    ],
  },
  {
    title: "2. Deployment model selection",
    heading: "Public or Private Cloud",
    points: [
      "If data must remain on campus, Private Cloud is recommended.",
      "Otherwise, Public Cloud is recommended.",
      "The current recommendation logic does not yet select Hybrid or Community Cloud.",
    ],
  },
  {
    title: "3. Monthly cost estimation",
    heading: "Five cloud options",
    points: [
      "On-demand IaaS: hourly VM requirements based on workload traffic.",
      "Reserved IaaS: reserved capacity with a 40% rate discount.",
      "PaaS: application instances scaled according to traffic.",
      "SaaS: ₹150 per user per month.",
      "On-premise: capital cost amortised over 36 months plus monthly upkeep.",
    ],
  },
  {
    title: "4. Elasticity analysis",
    heading: "24-hour workload simulation",
    points: [
      "The workload is represented using 24 hourly traffic values.",
      "Target utilisation is 70%.",
      "At least one instance is maintained.",
      "The model checks a one-hour scale-up delay when calculating SLA breach hours.",
      "Fixed and dynamically scaled monthly costs are compared.",
    ],
  },
  {
    title: "5. Pricing assumptions",
    heading: "Rate-card based estimates",
    points: [
      "The monthly calculation uses 30 days or 720 hours.",
      "Storage and data-transfer charges are currently ₹0 because rates were not supplied.",
      "The estimates use the project's configured rate card, not live cloud-provider pricing.",
    ],
  },
];

export default function HowWeDecidePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <WorkspaceNav current="How We Decide" />

      <header>
        <p className="text-sm font-semibold uppercase text-blue-700">
          CloudWise Methodology
        </p>
        <h1 className="mt-2 text-3xl font-bold">How We Decide</h1>
        <p className="mt-2 text-gray-600">
          Understand how CloudWise evaluates your workload and
          generates cloud recommendations.
        </p>
      </header>

      <section className="rounded-xl border bg-gray-50 p-5">
        <h2 className="text-xl font-bold">Our decision process</h2>
        <p className="mt-2 text-gray-600">
          CloudWise evaluates infrastructure control requirements,
          data location requirements, estimated monthly costs, and
          hourly workload demand to help identify a suitable cloud
          service and deployment model.
        </p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {rules.map((rule) => (
          <section key={rule.title} className="rounded-xl border p-5">
            <p className="text-sm font-semibold text-blue-700">
              {rule.title}
            </p>
            <h2 className="mt-2 text-xl font-bold">{rule.heading}</h2>

            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-600">
              {rule.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="rounded-xl border p-5">
        <h2 className="text-xl font-bold">Important limitations</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-600">
          <li>
            Recommendations are rule-based and do not use machine learning.
          </li>
          <li>
            Actual cloud-provider prices may differ from the configured
            project rate card.
          </li>
          <li>
            Hybrid and Community deployment recommendations are not
            currently implemented.
          </li>
          <li>
            This tool provides planning estimates, not production
            infrastructure guarantees.
          </li>
        </ul>
      </section>
    </main>
  );
}
