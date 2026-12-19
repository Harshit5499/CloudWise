
'use client';

import { useCallback, useEffect, useState } from 'react';

const navigation = [
  { name: 'Overview', icon: 'grid' },
  { name: 'Workload Analyzer', icon: 'sliders' },
  { name: 'Cost Comparison', icon: 'chart' },
  { name: 'Elasticity Simulator', icon: 'activity' },
  { name: 'Saved Scenarios', icon: 'folder' },
  { name: 'How We Decide', icon: 'book' },
];

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    sliders: (
      <>
        <path d="M4 7h9m4 0h3M4 17h3m4 0h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 4 3 6-7" />
      </>
    ),
    activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
    folder: (
      <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
        <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7" />
      </>
    ),
    cloud: (
      <path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8.5 4.5 4.5 0 0 0 7 18Z" />
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    rupee: (
      <>
        <path d="M5 5h14M5 9h14M7 5c7 0 7 8 0 8h-2l10 8" />
      </>
    ),
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

function MetricCard({ icon, label, value, note, trend }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-icon">
          <Icon name={icon} size={19} />
        </span>
        <span className="metric-trend">{trend}</span>
      </div>

      <p className="metric-label">{label}</p>
      <h3>{value}</h3>
      <p className="metric-note">{note}</p>
    </div>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return '—';

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function HomePage() {
  const [active, setActive] = useState('Overview');
  const [notice, setNotice] = useState('');

  const [scenarios, setScenarios] = useState([]);
  const [latestWorkload, setLatestWorkload] = useState(null);
  const [traffic, setTraffic] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      // Fetch actual saved scenarios from the database.
      const response = await fetch('/api/estimate', {
        cache: 'no-store',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to load saved scenarios.'
        );
      }

      const savedScenarios = Array.isArray(data.scenarios)
        ? data.scenarios
        : [];

      setScenarios(savedScenarios);

      // No saved scenarios: show a clean empty dashboard.
      if (savedScenarios.length === 0) {
        setLatestWorkload(null);
        setTraffic([]);
        return;
      }

      // Fetch the most recently saved scenario's full details.
      const latestScenario = savedScenarios[0];

      const detailResponse = await fetch(
        `/api/estimate?id=${encodeURIComponent(latestScenario.id)}`,
        { cache: 'no-store' }
      );

      const detailData = await detailResponse.json();

      if (!detailResponse.ok || !detailData.success) {
        throw new Error(
          detailData.message || 'Unable to load the latest workload.'
        );
      }

      setLatestWorkload(detailData.workload || null);

      const savedTraffic = detailData.workload?.traffic;

      setTraffic(
        Array.isArray(savedTraffic) && savedTraffic.length === 24
          ? savedTraffic
          : []
      );
    } catch (err) {
      console.error('Overview loading error:', err);
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function selectPage(name) {
  const routes = {
    "Overview": "/",
    "Workload Analyzer": "/analyzer",
    "Cost Comparison": "/cost-comparison",
    "Elasticity Simulator": "/elasticity",
    "Saved Scenarios": "/saved-scenarios",
    "How We Decide": "/how-we-decide",
  };

  const route = routes[name];

  if (route) {
    window.location.href = route;
  }
}

  function newWorkload() {
    window.location.href = '/analyzer';
  }

  const lowestCost = scenarios.length
    ? Math.min(
        ...scenarios.map((scenario) =>
          Number(scenario.recommendation?.estimated_monthly_total) || 0
        )
      )
    : null;

  const peakTraffic = traffic.length
    ? Math.max(...traffic)
    : 0;

  const averageTraffic = traffic.length
    ? (
        traffic.reduce((sum, value) => sum + value, 0) /
        traffic.length
      ).toFixed(1)
    : 0;

  const recentScenarios = scenarios.slice(0, 3);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="cloud" size={25} />
          </div>

          <div>
            <h1>CloudWise</h1>
            <span>CLOUD COST ADVISOR</span>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                active === item.name ? 'active' : ''
              }`}
              onClick={() => selectPage(item.name)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.name}</span>

              {item.name === 'Overview' && (
                <span className="nav-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <Icon name="cloud" size={19} />
            </div>

            <strong>Cloud made simpler.</strong>

            <p>
              Make smarter infrastructure decisions with CloudWise.
            </p>
          </div>

          <div className="profile">
            <div className="avatar">CW</div>

            <div className="profile-text">
              <strong>CloudWise User</strong>
              <span>Personal workspace</span>
            </div>

            <span className="profile-menu">•••</span>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="crumb-divider">/</span>
            <strong>{active}</strong>
          </div>

          <div className="top-actions">
            <button
              className="icon-button"
              aria-label="Refresh dashboard"
              onClick={loadDashboard}
              title="Refresh dashboard"
            >
              <Icon name="clock" />
            </button>

            <button
              className="icon-button notification"
              aria-label="Notifications"
              onClick={() => setNotice('You are all caught up!')}
            >
              <Icon name="bell" />
              <i />
            </button>

            <div className="top-avatar">CW</div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                CLOUD INTELLIGENCE PLATFORM
              </div>

              <h2>Good to see you.</h2>

              <p className="welcome-subtitle">
                Understand your workload. Choose the right cloud. Control
                your costs.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={newWorkload}
            >
              <Icon name="plus" size={18} />
              New workload
            </button>
          </div>

          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>

              <button
                onClick={() => setNotice('')}
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="notice" role="alert">
              <span>{error}</span>
              <button onClick={loadDashboard}>
                Retry
              </button>
            </div>
          )}

          <div className="section-heading">
            <div>
              <h3>Platform overview</h3>
              <p>Your live cloud planning snapshot</p>
            </div>

            <span className="demo-tag">LIVE DATA</span>
          </div>

          <div className="metrics-grid">
            <MetricCard
              icon="folder"
              label="Saved scenarios"
              value={
                loading ? '...' : String(scenarios.length).padStart(2, '0')
              }
              note="Stored in Neon database"
              trend="Database"
            />

            <MetricCard
              icon="rupee"
              label="Lowest estimated cost"
              value={
                loading
                  ? '...'
                  : lowestCost === null
                    ? '—'
                    : formatCurrency(lowestCost)
              }
              note="Lowest option among saved workloads"
              trend="Calculated"
            />

            <MetricCard
              icon="cloud"
              label="Service models"
              value="3"
              note="IaaS · PaaS · SaaS"
              trend="Available"
            />

            <MetricCard
              icon="activity"
              label="Simulation window"
              value="24 hrs"
              note="Hourly traffic analysis"
              trend="Available"
            />
          </div>

          <div className="dashboard-grid">
            <section className="panel traffic-panel">
              <div className="panel-heading">
                <div>
                  <h3>Workload traffic preview</h3>
                  <p>
                    {latestWorkload
                      ? `Latest workload: ${latestWorkload.name}`
                      : 'Traffic from your latest saved workload'}
                  </p>
                </div>

                <span className="small-select">
                  24 hours <span>⌄</span>
                </span>
              </div>

              <div className="traffic-summary">
                <div>
                  <strong>
                    {loading
                      ? '...'
                      : traffic.length
                        ? `${peakTraffic} RPS`
                        : '—'}
                  </strong>
                  <span>Peak traffic</span>
                </div>

                <div>
                  <strong>
                    {loading
                      ? '...'
                      : traffic.length
                        ? traffic.length
                        : '—'}
                  </strong>
                  <span>Hourly data points</span>
                </div>

                <div>
                  <strong>70%</strong>
                  <span>Target utilisation</span>
                </div>
              </div>

              {traffic.length === 24 ? (
                <>
                  <div className="traffic-chart">
                    {traffic.map((value, index) => {
                      const percentage =
                        peakTraffic > 0
                          ? (value / peakTraffic) * 100
                          : 0;

                      return (
                        <div className="bar-column" key={index}>
                          <div className="bar-track">
                            <div
                              className={`traffic-bar ${
                                value >= peakTraffic * 0.85
                                  ? 'peak'
                                  : ''
                              }`}
                              style={{
                                height: `${percentage}%`,
                              }}
                              title={`${index}:00 - ${value} RPS`}
                            />
                          </div>

                          {index % 3 === 0 && (
                            <span>
                              {String(index).padStart(2, '0')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="chart-legend">
                    <span />
                    <p>
                      Actual hourly traffic · Average {averageTraffic} RPS
                    </p>
                  </div>
                </>
              ) : (
                <div className="empty-state">
                  {loading
                    ? 'Loading workload traffic...'
                    : 'No traffic data available. Create and save a workload to see its 24-hour traffic preview.'}
                </div>
              )}
            </section>

            <section className="panel recommendation-panel">
              <div className="panel-heading">
                <div>
                  <h3>Cloud decision guide</h3>
                  <p>Available service models</p>
                </div>

                <span className="guide-icon">
                  <Icon name="cloud" size={20} />
                </span>
              </div>

              <div className="model-list">
                <div className="model-row">
                  <div className="model-symbol iaas">I</div>

                  <div className="model-info">
                    <strong>IaaS</strong>
                    <span>Infrastructure as a Service</span>
                  </div>

                  <span className="model-arrow">↗</span>
                </div>

                <div className="model-row">
                  <div className="model-symbol paas">P</div>

                  <div className="model-info">
                    <strong>PaaS</strong>
                    <span>Platform as a Service</span>
                  </div>

                  <span className="model-arrow">↗</span>
                </div>

                <div className="model-row">
                  <div className="model-symbol saas">S</div>

                  <div className="model-info">
                    <strong>SaaS</strong>
                    <span>Software as a Service</span>
                  </div>

                  <span className="model-arrow">↗</span>
                </div>
              </div>

              <button
                className="text-button"
                onClick={() => {
                  window.location.href = '/analyzer';
                }}
              >
                Explore workload analysis
                <Icon name="arrow" size={16} />
              </button>
            </section>
          </div>

          <section className="panel scenarios-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent scenarios</h3>
                <p>
                  Your latest saved workloads from the database
                </p>
              </div>

              <button
                className="view-all"
                onClick={() => {
                  window.location.href = '/analyzer';
                }}
              >
                View scenarios
                <Icon name="arrow" size={15} />
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SCENARIO</th>
                    <th>SERVICE MODEL</th>
                    <th>DEPLOYMENT</th>
                    <th>MONTHLY COST</th>
                    <th>CREATED</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5">Loading saved scenarios...</td>
                    </tr>
                  ) : recentScenarios.length > 0 ? (
                    recentScenarios.map((scenario) => (
                      <tr key={scenario.id}>
                        <td>
                          <div className="scenario-name">
                            <span className="scenario-file">
                              <Icon name="folder" size={17} />
                            </span>

                            <strong>{scenario.name}</strong>
                          </div>
                        </td>

                        <td>
                          <span className="type-pill">
                            {scenario.recommendation?.serviceModel || '—'}
                          </span>
                        </td>

                        <td>
                          {scenario.recommendation?.deploymentModel || '—'}
                        </td>

                        <td className="cost-cell">
                          {formatCurrency(
                            scenario.recommendation?.estimated_monthly_total
                          )}
                        </td>

                        <td>{formatDate(scenario.createdAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">
                        No saved scenarios yet. Create your first workload
                        using the Workload Analyzer.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="demo-footnote">
              Data is retrieved from your CloudWise Neon PostgreSQL database.
            </p>
          </section>

          <footer className="footer">
            <span>
              © 2026 CloudWise · Cloud cost and service model advisor
            </span>

            <span>Built for smarter cloud decisions</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
