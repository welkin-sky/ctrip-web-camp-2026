import 'dotenv/config';
import autocannon from 'autocannon';

const BASE_URL = process.env.QPS_BASE_URL || 'http://localhost:3000/api';
const CONNECTIONS = parseInt(process.env.QPS_CONNECTIONS || '100');
const DURATION = parseInt(process.env.QPS_DURATION || '30');

const LOGIN_CREDENTIALS = {
  username: process.env.QPS_LOGIN_USERNAME || 'customer1',
  password: process.env.QPS_LOGIN_PASSWORD || '123456',
};

let cachedHotelId: string | null = null;

interface TestResult {
  name: string;
  url: string;
  method: string;
  requests: number;
  qps: number;
  latencyP50: number;
  latencyP90: number;
  latencyP99: number;
  errors: number;
  errorRate: number;
  throughput: number;
}

async function getFirstHotelId(): Promise<string> {
  if (cachedHotelId) {
    return cachedHotelId;
  }

  try {
    const response = await fetch(`${BASE_URL}/hotels?limit=1`);
    const data = (await response.json()) as { hotels?: Array<{ id: number }> };

    if (data.hotels && data.hotels.length > 0) {
      cachedHotelId = String(data.hotels[0]?.id);
      console.log(`[INFO] Using hotel ID: ${cachedHotelId}`);
      return cachedHotelId;
    }

    throw new Error('No hotels found in response');
  } catch (error) {
    console.error('[ERROR] Failed to get hotel ID:', error);
    throw error;
  }
}

async function runTest(config: {
  name: string;
  url: string;
  method: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
}): Promise<TestResult> {
  console.log(`\n[TEST] ${config.name}`);
  console.log(`       ${config.method} ${config.url}`);

  const result = await autocannon({
    url: config.url,
    method: config.method,
    body: config.body,
    headers: {
      'Content-Type': 'application/json',
      ...config.headers,
    },
    connections: CONNECTIONS,
    duration: DURATION,
    pipelining: 1,
    bailout: 400,
  });

  const testResult: TestResult = {
    name: config.name,
    url: config.url,
    method: config.method,
    requests: result.requests.total,
    qps: Math.round(result.requests.mean),
    latencyP50: Math.round(result.latency.p50),
    latencyP90: Math.round(result.latency.p90),
    latencyP99: Math.round(result.latency.p99),
    errors: result.errors,
    errorRate: result.errors > 0 ? (result.errors / result.requests.total) * 100 : 0,
    throughput: Math.round(result.throughput.mean),
  };

  return testResult;
}

function printResult(result: TestResult): void {
  console.log(`\n========================================`);
  console.log(`QPS Test Result: ${result.name}`);
  console.log(`========================================`);
  console.log(`API: ${result.method} ${result.url}`);
  console.log(`Duration: ${DURATION}s`);
  console.log(`Connections: ${CONNECTIONS}`);
  console.log(`----------------------------------------`);
  console.log(`Requests:   ${result.requests.toLocaleString()}`);
  console.log(`QPS:        ${result.qps.toLocaleString()}`);
  console.log(`----------------------------------------`);
  console.log(`Latency:`);
  console.log(`  P50:      ${result.latencyP50}ms`);
  console.log(`  P90:      ${result.latencyP90}ms`);
  console.log(`  P99:      ${result.latencyP99}ms`);
  console.log(`----------------------------------------`);
  console.log(`Errors:     ${result.errors} (${result.errorRate.toFixed(2)}%)`);
  console.log(`Throughput: ${(result.throughput / 1024 / 1024).toFixed(2)} MB/s`);
  console.log(`========================================\n`);
}

async function testHotelList(): Promise<TestResult> {
  return runTest({
    name: 'Hotel List',
    url: `${BASE_URL}/hotels`,
    method: 'GET',
  });
}

async function testHotelDetail(): Promise<TestResult> {
  const hotelId = await getFirstHotelId();

  return runTest({
    name: 'Hotel Detail',
    url: `${BASE_URL}/hotels/${hotelId}`,
    method: 'GET',
  });
}

async function testLogin(): Promise<TestResult> {
  const body = JSON.stringify(LOGIN_CREDENTIALS);

  return runTest({
    name: 'User Login',
    url: `${BASE_URL}/users/login`,
    method: 'POST',
    body,
  });
}

async function main(): Promise<void> {
  console.log('========================================');
  console.log('E-Su QPS Performance Test');
  console.log('========================================');
  console.log(`Base URL:   ${BASE_URL}`);
  console.log(`Duration:   ${DURATION}s`);
  console.log(`Connections: ${CONNECTIONS}`);
  console.log(`----------------------------------------`);

  const results: TestResult[] = [];

  try {
    results.push(await testHotelList());
    results.push(await testHotelDetail());
    results.push(await testLogin());
  } catch (error) {
    console.error('[ERROR] Test failed:', error);
    process.exit(1);
  }

  console.log('\n========================================');
  console.log('Summary');
  console.log('========================================');
  console.log('| API                  | QPS    | P50  | P90  | P99  | Errors |');
  console.log('|---------------------|--------|------|------|------|--------|');

  for (const result of results) {
    const name = result.name.padEnd(20);
    const qps = String(result.qps).padStart(6);
    const p50 = `${result.latencyP50}ms`.padStart(5);
    const p90 = `${result.latencyP90}ms`.padStart(5);
    const p99 = `${result.latencyP99}ms`.padStart(5);
    const errors = String(result.errors).padStart(7);

    console.log(`| ${name} | ${qps} | ${p50} | ${p90} | ${p99} | ${errors} |`);
  }

  console.log('========================================\n');
}

export { main, testHotelList, testHotelDetail, testLogin };

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
