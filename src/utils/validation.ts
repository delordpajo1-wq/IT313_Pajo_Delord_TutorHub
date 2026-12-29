export function isValidStudentId(value: string): boolean {
  return /^\d{10}$/.test(value);
}

export function isValidTopic(value: string): boolean {
  return value.trim().length >= 5;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}