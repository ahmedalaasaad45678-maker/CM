import 'dotenv/config';

let repoPromise = null;

export function getRepo() {
  if (!repoPromise) {
    repoPromise = (async () => {
      const supabaseUrl = process.env.SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseKey) {
        const { createSupabaseRepo } = await import('./supabaseRepo.js');
        return createSupabaseRepo(supabaseUrl, supabaseKey);
      }

      const { createSqliteRepo } = await import('./sqliteRepo.js');
      return createSqliteRepo();
    })();
  }
  return repoPromise;
}
