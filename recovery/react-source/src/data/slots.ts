/** Exact slot ordering extracted from the preserved runtime. */
export const F2L_SLOTS = [`Front Right`,`Front Left`,`Back Right`,`Back Left`] as const;
export type F2LSlot = (typeof F2L_SLOTS)[number];
