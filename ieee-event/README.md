# Circuit Quest: IEEE event website

Next.js + Supabase. The 3-page PDF guide has the same steps with explanations.

Use the **Command Prompt** terminal in VS Code, inside this folder.

1. Install Node.js (LTS). Then run `npm install`.
2. Create a free project at supabase.com (region: Mumbai).
3. Create the tables:
   ```
   npx supabase login
   npx supabase link
   npm run db:push
   ```
4. Run `copy .env.example .env.local` and fill in the URL and the two keys.
5. Edit `people.csv` (names, emails, passwords, teams). Then run `npm run accounts`.
6. Run `npm run dev` and open http://localhost:3000
7. Make yourself an organiser, in the Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'organiser@example.com');
   ```
   Then log in and open http://localhost:3000/admin

To go online: push this folder to a private GitHub repository, import it in Vercel,
and paste the contents of `.env.local` as environment variables.

Never publish `.env.local` or `people.csv`. Git ignores both.

`npm run db:push` changes the **hosted** project. Running fully on your own computer
instead (`npx supabase start`) needs Docker Desktop.

`load/` holds k6 load tests. Run them only against a local copy or a staging project, not Vercel.
