/** Limits shared by the browser and the API, so both sides always agree. */
export const MIN_CHARS = 200;
export const MAX_CHARS = 90_000; // ≈ 22 pages
export const MAX_FILE_MB = 25;

export const MAX_CARDS = 100; // per deck
export const TITLE_MAX = 120;
export const FRONT_MAX = 300;
export const BACK_MAX = 1000;

export const SESSION_SIZE = 30; // due cards per study session
