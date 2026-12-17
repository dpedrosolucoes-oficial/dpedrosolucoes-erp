import { betterAuth } from "better-auth";
import { env } from "cloudflare:workers";
import { Pool } from "pg";
import nodemailer from "nodemailer";

type WorkerRuntimeBindings = {
  HYPERDRIVE?: { connectionString?: string };
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
};
const workerBindings = env as unknown as WorkerRuntimeBindings;
const databaseUrl = process.env.DATABASE_URL || workerBindings.HYPERDRIVE?.connectionString;
const usingHyperdrive = !process.env.DATABASE_URL && Boolean(workerBindings.HYPERDRIVE?.connectionString);
const authSecret = process.env.BETTER_AUTH_SECRET || workerBindings.BETTER_AUTH_SECRET;
const authBaseUrl = process.env.BETTER_AUTH_URL || workerBindings.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || workerBindings.NEXT_PUBLIC_SITE_URL;

if (!databaseUrl) throw new Error("DATABASE_URL não está configurada.");
if (!authSecret || authSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET deve ter pelo menos 32 caracteres.");
}

const pool = new Pool({
  connectionString: databaseUrl,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  ...(usingHyperdrive ? {} : { ssl: { rejectUnauthorized: true } }),
});

function sendResetEmail(to: string, url: string) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !password || !from) {
    throw new Error("Configure SMTP_HOST, SMTP_USER, SMTP_PASSWORD e SMTP_FROM para ativar a recuperação por e-mail.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });

  return transporter.sendMail({
    from,
    to,
    subject: "Redefinição da palavra-passe — D.PEDRO SOLUÇÕES ERP",
    text: `Recebemos um pedido para redefinir a sua palavra-passe. Abra este endereço: ${url}\n\nSe não fez este pedido, ignore esta mensagem.`,
    html: `<p>Recebemos um pedido para redefinir a sua palavra-passe.</p><p><a href="${url}">Definir nova palavra-passe</a></p><p>Se não fez este pedido, ignore esta mensagem.</p>`,
  });
}

export const auth = betterAuth({
  appName: "D.PEDRO SOLUÇÕES ERP",
  baseURL: authBaseUrl,
  secret: authSecret,
  database: pool,
  trustedOrigins: [
    authBaseUrl || "http://localhost:3000",
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Create a least-privilege ERP profile for every new Better Auth user.
          // Company association and elevated roles must be provisioned separately.
          await pool.query(
            "insert into public.profiles (user_id, full_name, role, is_active) values ($1, $2, 'staff', true) on conflict (user_id) do nothing",
            [user.id, user.name || null],
          );
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      await sendResetEmail(user.email, url);
    },
  },
});
