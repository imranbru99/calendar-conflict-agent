import { loadEnvFile } from "../src/lib/load-env";

async function main() {
  loadEnvFile();
  const { processPendingJobs } = await import("../src/lib/jobs");
  const { prisma } = await import("../src/lib/prisma");
  try {
    const summary = await processPendingJobs();
    if (summary.jobs.length === 0) console.log("No pending jobs.");
    for (const job of summary.jobs) {
      console.log(`${job.status.toUpperCase()} ${job.type} ${job.id} ${job.detail}`);
    }
    console.log(`Processed ${summary.processed} job(s).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
