import { Platform, requireOptionalNativeModule } from 'expo';

/**
 * Whether this build can play the video tutorials itself. Builds made before
 * the in-app player (DOC-11) have no video module, so they keep opening each
 * video in the phone's browser. An update can't reach them anyway (the
 * runtime fingerprint changes with a new native package), but the check
 * keeps the screen safe if one ever does.
 */
export function canPlayVideosInApp(): boolean {
  if (Platform.OS === 'web') return true;
  try {
    return requireOptionalNativeModule('ExpoVideo') != null;
  } catch {
    return false;
  }
}
