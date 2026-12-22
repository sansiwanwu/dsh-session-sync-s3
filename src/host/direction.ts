/** The direction one sync pass transfers in; this module holds no runtime code. */

/**
 * - `auto` reconciles both sides: the changed copy replaces the unchanged one, and a change on
 *   both sides preserves the loser under a conflicts location.
 * - `push` replaces every differing remote copy with the local copy, preserving the remote loser.
 * - `pull` replaces every differing local copy with the remote copy, preserving the local loser.
 */
export type SyncDirection = 'auto' | 'push' | 'pull'
