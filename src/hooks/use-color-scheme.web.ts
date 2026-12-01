import { useEffect, useState } from 'react';
import { useColorScheme as useReactNativeColorScheme } from 'react-native';

/**
 * Dark is the default. Static rendering does not know the system theme, so the
 * server HTML uses dark and the client reads the device setting after hydration.
 */
export function useColorScheme() {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    // The static page is rendered as dark. Read the device theme after hydration
    // so the server HTML and the first client render stay in agreement.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot hydration flag
    setHasHydrated(true);
  }, []);

  const colorScheme = useReactNativeColorScheme();
  if (!hasHydrated) return 'dark';
  return colorScheme === 'light' ? 'light' : 'dark';
}
