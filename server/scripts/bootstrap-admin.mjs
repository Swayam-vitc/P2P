/**
 * One-time secure Admin Bootstrap / Promotion Script.
 * Never hardcodes credentials. Reads SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * ADMIN_EMAIL, and ADMIN_PASSWORD (if creating) from environment or interactive prompt.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node server/scripts/bootstrap-admin.mjs
 */
import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
    process.exit(1);
  }

  const rl = readline.createInterface({ input, output });
  const email = process.env.ADMIN_EMAIL?.trim() || (await rl.question('Admin email to promote or create: ')).trim();
  const password = process.env.ADMIN_PASSWORD?.trim() || (await rl.question('Admin password (leave blank to promote existing user): ')).trim();
  rl.close();

  if (!email) {
    console.error('Admin email is required.');
    process.exit(1);
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  let userId = null;

  if (password) {
    const createRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { role: 'student', full_name: 'Platform Admin' },
      }),
    });
    const created = await createRes.json();
    if (!createRes.ok) {
      console.error('Failed to create auth user:', created?.msg || created?.message || createRes.status);
      process.exit(1);
    }
    userId = created.id;
    console.log(`Created auth user ${email} (${userId}).`);
  }

  // Promote profile to admin
  const query = userId ? `id=eq.${userId}` : `email=eq.${encodeURIComponent(email)}`;
  const patchRes = await fetch(`${supabaseUrl}/rest/v1/profiles?${query}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ role: 'admin' }),
  });
  const updated = await patchRes.json();
  if (!patchRes.ok || !Array.isArray(updated) || updated.length === 0) {
    console.error('Could not promote profile to admin. Ensure the user exists in public.profiles.');
    process.exit(1);
  }

  console.log(`Success: ${updated[0].email} now has role='admin'.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
