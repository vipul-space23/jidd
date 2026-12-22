import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';

/**
 * Keeps the installed app on the latest EAS Update.
 * - expo-updates checks and downloads on launch (checkAutomatically: ON_LOAD).
 * - We also check whenever the app comes back to the foreground.
 * - Once an update is downloaded, the user is asked to restart to apply it.
 */
export function useOtaUpdates() {
  const { isUpdatePending } = Updates.useUpdates();
  const prompted = useRef(false);

  // Re-check for updates each time the app returns to the foreground.
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return;
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // Offline or server unreachable — try again next time.
      }
    });
    return () => sub.remove();
  }, []);

  // Ask to restart once a downloaded update is ready.
  useEffect(() => {
    if (!isUpdatePending || prompted.current) return;
    prompted.current = true;

    Alert.alert('Update ready', 'A new version of JIDD has been downloaded. Restart now to apply it?', [
      { text: 'Later', style: 'cancel' },
      { text: 'Restart', onPress: () => Updates.reloadAsync() },
    ]);
  }, [isUpdatePending]);
}
