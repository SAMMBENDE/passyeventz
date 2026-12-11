import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  createAdminSessionToken,
  verifyAdminPasswordHash,
  verifyAdminEmail,
  verifyAdminSessionToken,
} from "@/lib/admin-auth-crypto";

const sessionCookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-passyeventz-admin"
    : "passyeventz-admin";
const sessionDurationSeconds = 8 * 60 * 60;

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

export async function verifyAdminCredentials(email: string, password: string): Promise<boolean> {
  const configuredAccounts = process.env.ADMIN_ACCOUNTS;
  let accounts: { email: string; passwordHash: string }[];

  if (configuredAccounts !== undefined) {
    let parsedAccounts: unknown;
    try {
      parsedAccounts = JSON.parse(configuredAccounts);
    } catch {
      throw new Error("ADMIN_ACCOUNTS must contain a valid JSON array.");
    }

    if (!Array.isArray(parsedAccounts) || parsedAccounts.length === 0) {
      throw new Error("ADMIN_ACCOUNTS must contain at least one account.");
    }

    accounts = parsedAccounts.map((account) => {
      if (
        typeof account !== "object" ||
        account === null ||
        !("email" in account) ||
        typeof account.email !== "string" ||
        !account.email.trim() ||
        !("passwordHash" in account) ||
        typeof account.passwordHash !== "string" ||
        !account.passwordHash
      ) {
        throw new Error("ADMIN_ACCOUNTS contains an invalid account.");
      }

      return { email: account.email, passwordHash: account.passwordHash };
    });

    const normalizedEmails = accounts.map((account) => account.email.trim().toLowerCase());
    if (new Set(normalizedEmails).size !== normalizedEmails.length) {
      throw new Error("ADMIN_ACCOUNTS cannot contain duplicate email addresses.");
    }
  } else {
    const configuredEmail = process.env.ADMIN_EMAIL;
    const passwordHash = process.env.ADMIN_PASSWORD_HASH;
    if (!configuredEmail || !passwordHash) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD_HASH must be configured.");
    }

    accounts = [{ email: configuredEmail, passwordHash }];
  }

  let matchingAccount: (typeof accounts)[number] | undefined;
  for (const account of accounts) {
    if (verifyAdminEmail(email, account.email)) matchingAccount = account;
  }

  const passwordMatches = await verifyAdminPasswordHash(
    password,
    matchingAccount?.passwordHash ?? accounts[0].passwordHash,
  );
  return matchingAccount !== undefined && passwordMatches;
}

export function createAdminSessionCookieValue(): string {
  return createAdminSessionToken(getSessionSecret());
}

export async function getAdminSession() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return null;
  return verifyAdminSessionToken(token, getSessionSecret());
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    redirect("/admin/login");
  }
  return session;
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: sessionDurationSeconds,
  };
}

export function getAdminSessionCookieName() {
  return sessionCookieName;
}
