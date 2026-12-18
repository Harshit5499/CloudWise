
import { getDb } from '@/lib/db';
import { randomUUID } from 'node:crypto';

const RATE_CARD = {
  monthHours: 720,
  days: 30,
  targetUtilisation: 0.70,

  iaas: [
    { name: 'IaaS Small', rate: 4, capacity: 100 },
    { name: 'IaaS Medium', rate: 8, capacity: 200 },
    { name: 'IaaS Large', rate: 16, capacity: 400 },
  ],

  reservedDiscount: 0.40,
  paas: { name: 'PaaS', rate: 6, capacity: 150 },
  saas: { name: 'SaaS', ratePerUser: 150 },

  onPremise: {
    capitalCost: 240000,
    amortisationMonths: 36,
    monthlyUpkeep: 3000,
    capacity: 400,
  },

  storagePerGB: 0,
  transferPerGB: 0,
};

function number(value, fallback = 0) {
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

// Normalize saved and incoming workload data.
function normalizeWorkload(workload) {
  const data =
    typeof workload === 'string'
      ? JSON.parse(workload)
      : workload;

  if (!data || typeof data !== 'object') {
    throw new Error('Invalid saved workload.');
  }

  const traffic = Array.isArray(data.traffic)
    ? data.traffic.map((value) => number(value, -1))
    : [];

  if (
    traffic.length !== 24 ||
    traffic.some((value) => value < 0)
  ) {
    throw new Error(
      'Saved workload must contain exactly 24 valid traffic values.'
    );
  }

  return {
    ...data,
    name: String(data.name || 'Unnamed application'),
    users: number(data.users),
    storage: number(data.storage),
    dataOut: number(data.dataOut),
    traffic,
    osControl: Boolean(data.osControl),
    campusData: Boolean(data.campusData),
  };
}

function requiredInstances(rps, capacity) {
  return Math.max(
    1,
    Math.ceil(
      rps / (capacity * RATE_CARD.targetUtilisation)
    )
  );
}

function calculateCosts(workload) {
  const traffic = workload.traffic;
  const users = workload.users;

  const storageCost =
    workload.storage * RATE_CARD.storagePerGB;

  const transferCost =
    workload.dataOut * RATE_CARD.transferPerGB;

  // On-demand IaaS.
  const iaasOptions = RATE_CARD.iaas.map((vm) => {
    const hourlyInstances = traffic.map((rps) =>
      requiredInstances(rps, vm.capacity)
    );

    const computeCost =
      hourlyInstances.reduce((sum, count) => sum + count * vm.rate, 0) *
      RATE_CARD.days;

    return { vm, hourlyInstances, computeCost };
  });

  iaasOptions.sort((a, b) => a.computeCost - b.computeCost);

  const bestIaas = iaasOptions[0];

  const iaasCost = {
    serviceType: 'On-demand IaaS',
    computeCost: bestIaas.computeCost,
    storageCost,
    transferCost,
    totalCost: bestIaas.computeCost + storageCost + transferCost,
    configuration: bestIaas.vm.name,
  };

  // Reserved IaaS.
  const peakRps = Math.max(...traffic);

  const reservedOptions = RATE_CARD.iaas.map((vm) => {
    const instances = requiredInstances(peakRps, vm.capacity);

    return {
      vm,
      computeCost:
        instances *
        vm.rate *
        RATE_CARD.monthHours *
        (1 - RATE_CARD.reservedDiscount),
    };
  });

  reservedOptions.sort((a, b) => a.computeCost - b.computeCost);

  const bestReserved = reservedOptions[0];

  const reservedCost = {
    serviceType: 'Reserved IaaS',
    computeCost: bestReserved.computeCost,
    storageCost,
    transferCost,
    totalCost: bestReserved.computeCost + storageCost + transferCost,
    configuration: bestReserved.vm.name,
  };

  // PaaS.
  const paasInstances = traffic.map((rps) =>
    requiredInstances(rps, RATE_CARD.paas.capacity)
  );

  const paasCompute =
    paasInstances.reduce((sum, count) => sum + count, 0) *
    RATE_CARD.paas.rate *
    RATE_CARD.days;

  const paasCost = {
    serviceType: 'PaaS',
    computeCost: paasCompute,
    storageCost,
    transferCost,
    totalCost: paasCompute + storageCost + transferCost,
    configuration: 'PaaS app instances',
  };

  // SaaS.
  const saasCompute = users * RATE_CARD.saas.ratePerUser;

  const saasCost = {
    serviceType: 'SaaS',
    computeCost: saasCompute,
    storageCost,
    transferCost,
    totalCost: saasCompute + storageCost + transferCost,
    configuration: 'Per-user subscription',
  };

  // On-premise.
  const onPremCompute =
    RATE_CARD.onPremise.capitalCost /
      RATE_CARD.onPremise.amortisationMonths +
    RATE_CARD.onPremise.monthlyUpkeep;

  const onPremCost = {
    serviceType: 'On-premise',
    computeCost: onPremCompute,
    storageCost: 0,
    transferCost: 0,
    totalCost: onPremCompute,
    configuration: 'One Large-equivalent server',
  };

  return {
    costs: [
      iaasCost,
      reservedCost,
      paasCost,
      saasCost,
      onPremCost,
    ],
    paasInstances,
    bestIaas,
  };
}

function makeRecommendation(workload) {
  const reasons = [];

  const serviceModel = workload.osControl ? 'IaaS' : 'PaaS';

  reasons.push(
    workload.osControl
      ? 'IaaS is recommended because the workload requires OS-level control.'
      : 'PaaS is recommended because managed application instances reduce infrastructure administration.'
  );

  const deploymentModel = workload.campusData
    ? 'Private Cloud'
    : 'Public Cloud';

  reasons.push(
    workload.campusData
      ? 'Private Cloud is recommended because the data must remain on campus.'
      : 'Public Cloud is suitable because campus-only data residency is not required.'
  );

  return {
    serviceModel,
    deploymentModel,
    reasons,
  };
}

function makeElasticity(traffic, instances) {
  const peakInstances = Math.max(...instances);

  const requiredCapacityHours = instances.reduce(
    (sum, count) => sum + count,
    0
  );

  const fixedCapacityHours = peakInstances * 24;

  const overProvisioningWaste =
    fixedCapacityHours === 0
      ? 0
      : Math.max(
          0,
          ((fixedCapacityHours - requiredCapacityHours) /
            fixedCapacityHours) * 100
        );

  const fixedMonthlyCost =
    peakInstances * RATE_CARD.paas.rate * 24 * RATE_CARD.days;

  const scaledMonthlyCost =
    requiredCapacityHours * RATE_CARD.paas.rate * RATE_CARD.days;

  const breachHours = [];

  for (let hour = 0; hour < 24; hour++) {
    const availableInstances =
      hour === 0 ? 1 : instances[hour - 1];

    const availableCapacity =
      availableInstances *
      RATE_CARD.paas.capacity *
      RATE_CARD.targetUtilisation;

    if (traffic[hour] > availableCapacity) {
      breachHours.push(hour);
    }
  }

  return {
    hourlyTraffic: traffic,
    hourlyInstances: instances,
    fixedInstances: peakInstances,
    overProvisioningWaste: Number(overProvisioningWaste.toFixed(2)),
    fixedMonthlyCost: Number(fixedMonthlyCost.toFixed(2)),
    scaledMonthlyCost: Number(scaledMonthlyCost.toFixed(2)),
    moneySaved: Number(
      Math.max(0, fixedMonthlyCost - scaledMonthlyCost).toFixed(2)
    ),
    slaBreachHours: breachHours,
    slaBreachCount: breachHours.length,
  };
}

// GET: Retrieve one saved scenario or the latest ten scenarios.
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const scenarioId = searchParams.get('id');

    const sql = getDb();

    if (scenarioId) {
      const scenarios = await sql`
        SELECT id, name, workload, recommendation, created_at
        FROM scenarios
        WHERE id = ${scenarioId}
        LIMIT 1
      `;

      if (scenarios.length === 0) {
        return Response.json(
          { success: false, message: 'Scenario not found.' },
          { status: 404 }
        );
      }

      const saved = scenarios[0];
      const workload = normalizeWorkload(saved.workload);

      const recommendation =
        typeof saved.recommendation === 'string'
          ? JSON.parse(saved.recommendation)
          : saved.recommendation;

      const savedCosts = await sql`
        SELECT
          service_type,
          compute_cost,
          storage_cost,
          transfer_cost,
          total_cost
        FROM scenario_costs
        WHERE scenario_id = ${scenarioId}
        ORDER BY id
      `;

      const calculated = calculateCosts(workload);

      const costs = savedCosts.map((item, index) => ({
        serviceType: item.service_type,
        computeCost: number(item.compute_cost),
        storageCost: number(item.storage_cost),
        transferCost: number(item.transfer_cost),
        totalCost: number(item.total_cost),
        configuration:
          calculated.costs[index]?.configuration || 'Cloud service',
      }));

      const elasticity = makeElasticity(
        workload.traffic,
        calculated.paasInstances
      );

      return Response.json({
        success: true,
        scenarioId: saved.id,
        name: saved.name,
        createdAt: saved.created_at,
        workload,
        recommendation,
        costs,
        elasticity,
      });
    }

    const scenarios = await sql`
      SELECT id, name, workload, recommendation, created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT 10
    `;

    const results = scenarios.map((item) => {
      const workload = normalizeWorkload(item.workload);

      const recommendation =
        typeof item.recommendation === 'string'
          ? JSON.parse(item.recommendation)
          : item.recommendation;

      const calculated = calculateCosts(workload);

      return {
        id: item.id,
        name: item.name,
        recommendation: {
          ...recommendation,
          estimated_monthly_total: Math.min(
            ...calculated.costs.map((cost) => cost.totalCost)
          ),
        },
        createdAt: item.created_at,
      };
    });

    return Response.json({
      success: true,
      scenarios: results,
    });

  } catch (error) {
    console.error('CloudWise scenario retrieval error:', error);

    return Response.json(
      {
        success: false,
        message: error.message || 'Unable to retrieve saved scenarios.',
      },
      { status: 500 }
    );
  }
}

// POST: Analyse workload and save scenario.
export async function POST(request) {
  try {
    const body = await request.json();

    const name = String(body.name || '').trim();
    const users = number(body.users, -1);
    const storage = number(body.storage, -1);
    const dataOut = number(body.dataOut, -1);

    const traffic = Array.isArray(body.traffic)
      ? body.traffic.map((value) => number(value, -1))
      : [];

    const osControl = body.osControl === 'yes';
    const campusData = body.campusData === 'yes';

    if (!name || name.length > 150) {
      return Response.json(
        { success: false, message: 'Enter a valid application name.' },
        { status: 400 }
      );
    }

    if (
      users < 1 ||
      storage < 0 ||
      dataOut < 0 ||
      traffic.length !== 24 ||
      traffic.some((value) => value < 0)
    ) {
      return Response.json(
        {
          success: false,
          message: 'Please provide valid workload details and 24 traffic values.',
        },
        { status: 400 }
      );
    }

    const workload = {
      name,
      users,
      storage,
      dataOut,
      template: String(body.template || 'Custom'),
      traffic,
      osControl,
      campusData,
    };

    const recommendation = makeRecommendation(workload);
    const { costs, paasInstances } = calculateCosts(workload);
    const elasticity = makeElasticity(traffic, paasInstances);

    const scenarioId = randomUUID();
    const sql = getDb();

    const queries = [
      sql`
        INSERT INTO scenarios (
          id, name, workload, recommendation
        )
        VALUES (
          ${scenarioId},
          ${name},
          ${JSON.stringify(workload)}::jsonb,
          ${JSON.stringify(recommendation)}::jsonb
        )
      `,
      ...costs.map((cost) => sql`
        INSERT INTO scenario_costs (
          scenario_id,
          service_type,
          compute_cost,
          storage_cost,
          transfer_cost,
          total_cost
        )
        VALUES (
          ${scenarioId},
          ${cost.serviceType},
          ${cost.computeCost},
          ${cost.storageCost},
          ${cost.transferCost},
          ${cost.totalCost}
        )
      `),
    ];

    await sql.transaction(queries);

    return Response.json(
      {
        success: true,
        message: 'Workload analysed and scenario saved successfully.',
        scenarioId,
        scenarioUrl: `/scenario/${scenarioId}`,
        workload,
        recommendation,
        costs,
        elasticity,
        pricingNote:
          'Storage and data-transfer prices were not specified in the supplied rate-card details; these components are currently shown as ₹0.',
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('CloudWise estimate error:', error);

    return Response.json(
      {
        success: false,
        message: 'Unable to analyse and save this workload.',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
