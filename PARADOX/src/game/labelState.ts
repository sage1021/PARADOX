/**
 * Shared switch so NPC name tags and speech bubbles can be skipped while the
 * world is rasterised into the low-res pixel buffer, then redrawn crisply on top.
 */
export const labelState = {
  suppressInWorld: false,
};
