import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";

export class AuthError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function validateEmail(email: string): string | null {
  if (!email || typeof email !== "string") {
    return "Email is required";
  }
  const trimmed = email.trim();
  if (!trimmed) {
    return "Email is required";
  }
  if (trimmed.length > 254 || /\s/.test(trimmed)) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  const parts = trimmed.split("@");
  if (parts.length !== 2) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  const [local, domain] = parts;
  if (
    local.length < 2 ||
    local.length > 64 ||
    local.includes("..") ||
    !/^[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?$/.test(local)
  ) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  if (domain.length < 4 || domain.length > 253 || domain.includes("..")) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  const labels = domain.split(".");
  if (labels.length < 2) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  const tld = labels[labels.length - 1];
  const primaryDomain = labels[0];
  if (
    primaryDomain.length < 2 ||
    !/^[A-Za-z]{2,24}$/.test(tld) ||
    labels.some((label) => !/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label))
  ) {
    return "Please enter a valid email address (e.g., name@example.com).";
  }

  return null;
}

export function validateUsername(username: string): string | null {
  if (!username || typeof username !== "string" || !username.trim()) {
    return "Username is required";
  }
  const trimmed = username.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,29}$/.test(trimmed)) {
    return "Username must be 3-30 characters, start with a letter or number, and contain only letters, numbers, '.', '_', or '-'.";
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  const missing: string[] = [];
  if (!/[A-Z]/.test(password)) missing.push("uppercase letter (A-Z)");
  if (!/[a-z]/.test(password)) missing.push("lowercase letter (a-z)");
  if (!/[0-9]/.test(password)) missing.push("number (0-9)");
  if (!/[^A-Za-z0-9\s]/.test(password)) missing.push("special character (e.g. !@#$%)");

  if (missing.length === 0) return null;

  return `Password must contain uppercase letters, lowercase letters, numbers, and special characters. Missing: ${missing.join(", ")}.`;
}

function signToken(userId: number): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AuthError(500, "JWT_SECRET is not set");
  }
  return jwt.sign({ userId }, secret, { expiresIn: "1d" });
}

export async function registerUser(
  email: string,
  password: string,
  name?: string,
  username?: string,
) {
  const emailError = validateEmail(email);
  if (emailError) {
    throw new AuthError(400, emailError);
  }
  const usernameError = validateUsername(username ?? "");
  if (usernameError) {
    throw new AuthError(400, usernameError);
  }
  if (!password || typeof password !== "string") {
    throw new AuthError(400, "Password is required");
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    throw new AuthError(400, passwordError);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const cleanUsername = username!.trim();
  const cleanName = typeof name === "string" ? name.trim() || undefined : undefined;

  const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existingEmail) {
    throw new AuthError(409, "Email is already in use");
  }

  const existingUsername = await prisma.user.findFirst({
    where: { username: { equals: cleanUsername, mode: "insensitive" } },
  });
  if (existingUsername) {
    throw new AuthError(409, "Username is already taken");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email: normalizedEmail, username: cleanUsername, passwordHash, name: cleanName },
  });

  const token = signToken(user.id);
  return {
    token,
    user: { id: String(user.id), email: user.email, username: user.username, name: user.name },
  };
}

export async function loginUser(identifier: string, password: string) {
  const cleanIdentifier = typeof identifier === "string" ? identifier.trim() : "";
  if (!cleanIdentifier) {
    throw new AuthError(400, "Email or username is required");
  }
  if (!password || typeof password !== "string") {
    throw new AuthError(400, "Password is required");
  }

  if (cleanIdentifier.includes("@")) {
    const emailError = validateEmail(cleanIdentifier);
    if (emailError) {
      throw new AuthError(400, emailError);
    }
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: cleanIdentifier, mode: "insensitive" } },
        { username: { equals: cleanIdentifier, mode: "insensitive" } },
      ],
    },
  });
  if (!user) {
    throw new AuthError(401, "Invalid email/username or password");
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new AuthError(401, "Invalid email/username or password");
  }

  const token = signToken(user.id);
  return {
    token,
    user: { id: String(user.id), email: user.email, username: user.username, name: user.name },
  };
}
