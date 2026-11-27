import { randomUUID } from "node:crypto";

/**
 * A new order id.
 *
 * @returns {string}
 */
export function generateUUID() {
  return randomUUID();
}

/**
 * Use the given date, or the current time when none was passed.
 *
 * @param {Date | string | number} [date]
 * @returns {Date}
 */
export function getDate(date) {
  return date ? new Date(date) : new Date();
}

/**
 * ISO-8601 form of a date. A missing value means now.
 *
 * @param {Date | string | number} [date]
 * @returns {string}
 */
export function stringifyDate(date) {
  return getDate(date).toISOString();
}
