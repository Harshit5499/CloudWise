
"use client";

const links = [
  ["Overview", "/"],
  ["Workload Analyzer", "/analyzer"],
  ["Cost Comparison", "/cost-comparison"],
  ["Elasticity Simulator", "/elasticity"],
  ["Saved Scenarios", "/saved-scenarios"],
  ["How We Decide", "/how-we-decide"],
];

export default function WorkspaceNav({ current }) {
  return (
    <nav className="flex flex-wrap gap-2 border-b pb-4">
      {links.map(([label, href]) => (
        <a
          key={href}
          href={href}
          aria-current={current === label ? "page" : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-medium ${
            current === label
              ? "bg-black text-white"
              : "border hover:bg-gray-100"
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
