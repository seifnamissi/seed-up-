# Mobile Navigation Stability Note (iOS / Android)

## Status
The mobile tab navigation is currently stable after reverting to a simple native Expo Router tabs setup.

## Critical files
- app/_layout.tsx
- app/(tabs)/_layout.tsx

## Do not change without full mobile validation
Do not modify the following behavior unless you test on real iOS and Android devices:
1. Root navigation wrappers and root redirects in app/_layout.tsx
2. Tab route names/order in app/(tabs)/_layout.tsx
3. Tab bar implementation strategy (native tabs vs custom tab bar)

## Why
Past changes caused iOS-only regressions:
- Tab buttons not clickable
- Extra tab icons appearing
- Unexpected redirects back to home
- Not Found screen (Oops go home) due to invalid tab root route

## Required validation checklist before merge
1. Launch with clean cache: npx expo start -c --lan --port 8085
2. Test on iPhone Expo Go: all tabs are clickable
3. Test on Android: all tabs are clickable
4. Verify no extra tab icons
5. Verify login redirect lands on /(tabs)/home

## Rule
If tabs break again on iOS, first revert to the current simple native tabs structure before trying advanced role-based tab logic.
