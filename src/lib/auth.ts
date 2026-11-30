import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { twoFactor } from "better-auth/plugins";
import prisma from "./prisma";
import { getSettings } from "./settings-db";

const getTrustedOrigins = () => {
  const origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
  ];
  if (process.env.BETTER_AUTH_URL) {
    origins.push(process.env.BETTER_AUTH_URL);
  }
  if (process.env.NEXT_PUBLIC_BETTER_AUTH_URL) {
    origins.push(process.env.NEXT_PUBLIC_BETTER_AUTH_URL);
  }
  if (process.env.FRONTEND_URL) {
    origins.push(process.env.FRONTEND_URL);
  }
  if (process.env.NEXT_PUBLIC_FRONTEND_URL) {
    origins.push(process.env.NEXT_PUBLIC_FRONTEND_URL);
  }
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    origins.push(process.env.NEXT_PUBLIC_SITE_URL);
  }
  return Array.from(new Set(origins.filter(Boolean)));
};

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  trustedOrigins: () => getTrustedOrigins(),
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["cf-connecting-ip", "x-real-ip", "x-forwarded-for"],
    },
  },
  plugins: [
    twoFactor({
      issuer: "SCH Admin",
    }),
  ],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (_user, context) => {
          const count = await prisma.user.count();

          // If initial user count > 0, check if new user registration is enabled
          if (count > 0) {
            try {
              const settings = await getSettings();

              if (settings.allowUserRegistration === false) {
                let isAdminRequest = false;
                if (context?.headers) {
                  try {
                    const session = await auth.api.getSession({ headers: context.headers });
                    if (session?.user && (session.user as any).role === "admin") {
                      isAdminRequest = true;
                    }
                  } catch (e) {
                    // Ignore session parse error
                  }
                }

                if (!isAdminRequest) {
                  throw new APIError("FORBIDDEN", {
                    message: "New user registration is currently disabled by the administrator.",
                  });
                }
              }
            } catch (err: any) {
              if (err instanceof APIError) {
                throw err;
              }
            }
          }
        },
        after: async (user) => {
          // First registered user automatically becomes admin
          const count = await prisma.user.count();
          if (count === 1) {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "admin" },
            });
          }
        },
      },
    },
  },
});
