export const MAX_NAME = 80;
export const MAX_PROMPT = 200;
export const MAX_TEXT = 1000;

// A short single-line field (name, city): trimmed and cut to length, or null if empty
export function clean(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, MAX_NAME) : null;
}

export function countryCode(value: unknown) {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : null;
}

// A required id or token from the request; anything else becomes ""
export function idString(value: unknown) {
  return typeof value === "string" && value.length > 0 && value.length <= 100 ? value : "";
}

// Free text: trimmed, "" if missing or not a string. Callers check the length.
export function longText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
