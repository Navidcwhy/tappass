# Serverns tester för Wallet (databasen och Edge Function `wallet`)

Allt körs lokalt med en PGlite-kopia av produktionens tabeller och funktioner och en låtsad Google och Apple. Inget anrop når produktion, och här finns inga nycklar.

- `test/sql-v20.mjs` … `test/sql-v25.mjs` – migreringarna, var och en ovanpå den förra
- `test/web.ts` – webbens API, Google-kortet, `/sync` och `/app/*`
- `test/appleweb.ts`, `test/applepass.ts` – Apples webbtjänst, push, kortet och signaturen (kräver `openssl`)
- `test/boot.ts` – startar `index.ts` som Supabase gör det
- `test/prod/` – tabellerna och fingeravtrycken från produktionen (2026-12-16)

Testerna räknar med att repot ligger i `/home/claude/tappass` (grenen med koden som ska testas) och att den här mappen heter `/home/claude/wallet-spike`, med `prod-v21/` som `prod/v21/` och en kopia av `supabase/functions/wallet` i `supabase/functions/wallet`:

```bash
cp -r dev/wallet-server /home/claude/wallet-spike && cd /home/claude/wallet-spike
mkdir -p prod supabase/functions && mv prod-v21 prod/v21
cp /home/claude/tappass/supabase_migration_v20_wallet_kort.sql supabase/migration_v20_wallet_kort.sql
cp -r /home/claude/tappass/supabase/functions/wallet supabase/functions/
npm install
node test/sql-v25.mjs                    # 37 kontroller
deno run -A test/web.ts                  # 116
deno run -A test/appleweb.ts             # 54
deno run -A test/applepass.ts            # 52
deno run -A test/boot.ts
```
