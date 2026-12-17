declare module "cloudflare:workers" {
  export const env: {
    HYPERDRIVE?: {
      connectionString: string;
    };
    BETTER_AUTH_SECRET?: string;
    BETTER_AUTH_URL?: string;
    NEXT_PUBLIC_SITE_URL?: string;
  };
}
