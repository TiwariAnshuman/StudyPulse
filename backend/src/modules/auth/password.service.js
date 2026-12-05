import argon2 from "argon2";

export function hashPassword(password) {
  return argon2.hash(password, {
    type: argon2.argon2id,
  });
}

export function verifyPassword(user, candidatePassword) {
  return user.comparePassword(candidatePassword);
}
