import { pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const pbkdf2Async = promisify(pbkdf2);

/** Valida hashes no formato padrão pbkdf2_sha256 usado pelo Django. */
export async function verifyDjangoPassword(password, encoded) {
  if (typeof password !== "string" || typeof encoded !== "string") return false;
  const [algorithm, iterationsText, salt, digest] = encoded.split("$");
  if (algorithm !== "pbkdf2_sha256" || !iterationsText || !salt || !digest) return false;
  const iterations = Number(iterationsText);
  if (!Number.isSafeInteger(iterations) || iterations < 1 || iterations > 2_000_000) return false;
  const expected = Buffer.from(digest, "base64");
  if (expected.length !== 32) return false;
  const actual = await pbkdf2Async(password, salt, iterations, 32, "sha256");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
