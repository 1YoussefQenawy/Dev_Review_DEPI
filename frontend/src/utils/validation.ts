/**
 * Validates an email address using strict format rules matching the backend.
 */
export function validateEmail(email: string): string | null {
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

/**
 * Validates a username (3-30 chars, alphanumeric plus '.', '_', '-').
 */
export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (!trimmed) {
    return "Username is required";
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,29}$/.test(trimmed)) {
    return "Username must be 3-30 characters, start with a letter or number, and contain only letters, numbers, '.', '_', or '-'.";
  }
  return null;
}
