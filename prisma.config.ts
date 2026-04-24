import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  datasource: {
    // We use DIRECT_URL here because Prisma CLI needs the direct connection 
    // to Supabase to create and modify tables, not the pooled connection.
    url: env('DIRECT_URL'),
  },
});