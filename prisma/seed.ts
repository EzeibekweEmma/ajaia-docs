import { hash } from "bcryptjs";

import { prisma } from "../src/lib/db/prisma";
import { DEMO_USERS } from "../src/lib/auth/demo-credentials";

async function main() {
  for (const demoUser of DEMO_USERS) {
    const passwordHash = await hash(demoUser.password, 12);

    await prisma.user.upsert({
      where: { email: demoUser.email },
      create: {
        name: demoUser.name,
        email: demoUser.email,
        passwordHash,
      },
      update: {
        name: demoUser.name,
        passwordHash,
      },
    });
  }

  console.info(`Seeded ${DEMO_USERS.length} demo users.`);
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
