import { randomUUID } from "node:crypto";

export function generateUUID() {
  return randomUUID();
}

export function getDate(date) {
  return date ? new Date(date) : new Date();
}

export function stringifyDate(date) {
  return getDate(date).toISOString();
}
