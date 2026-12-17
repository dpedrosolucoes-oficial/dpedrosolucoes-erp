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
    },
  }),
});
