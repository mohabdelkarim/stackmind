# Recipe: Prisma client singleton

Create `lib/db.ts`:

```ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

The import path is the `output` of the `prisma-client` generator in `schema.prisma`. Run `prisma generate` after schema changes.

Then review `prisma/schema.prisma` and create a migration before shipping model changes.
