import type { PlaybackStatus } from "@/types/audio";

/**
 * Resolve a pause event against the media element's current state.
 * HTMLMediaElement events can be queued: an old pause event may be delivered
 * after a newer source has already started playing.
 */
export function resolvePauseEventStatus(
  currentStatus: PlaybackStatus,
  audioIsPaused: boolean,
  userPauseWasRequested: boolean
): PlaybackStatus {
  if (!audioIsPaused || currentStatus === "error") return currentStatus;
  if (userPauseWasRequested || currentStatus === "playing") return "paused";
  return currentStatus;
}
