import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "cbec0afbdbd48e5b5a6f9c19c7ce71bf",
  worker: defineWorker({
    name: "dpedrosolucoes-erp",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-17",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      HYPERDRIVE: process.env.HYPERDRIVE_ID
        ? bindings.hyperdrive({ id: process.env.HYPERDRIVE_ID })
        : undefined,
      BETTER_AUTH_SECRET: bindings.secret(),
      ERP_INITIAL_ADMIN_SETUP_TOKEN: bindings.secret(),
      BETTER_AUTH_URL: bindings.text("https://dpedrosolucoes-erp.dpedrosolucoes-oficial.workers.dev"),
      NEXT_PUBLIC_SITE_URL: bindings.text("https://dpedrosolucoes-erp.dpedrosolucoes-oficial.workers.dev"),
    },
  }),
});
