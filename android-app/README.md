# OmniStudy AI — Android Companion App

Kotlin + Jetpack Compose Android wrapper (`com.example.omnistudyapp`) that renders the OmniStudy AI web workspace inside a full-screen `WebView` with JavaScript and `localStorage` enabled.

## Project Details

- **Min / Target / Compile SDK**: `24` / `36` / `36`
- **JDK**: Java 17 (`jvmToolchain(17)`)
- **UI**: Jetpack Compose + Material 3 (`MainActivity.kt` hosts `StudyWebView`)
- **Default Endpoint**: `http://10.0.2.2:5173` (Android emulator loopback to host `localhost:5173`)

## Running Locally

1. Start the OmniStudy AI [`frontend/`](../frontend) dev server on port `5173` (`npm run dev`) and optionally the [`backend/`](../backend) Flask server on port `5000`.
2. Open the `android-app/` folder in Android Studio.
3. Run the `app` configuration on an Android emulator (or update the URL in `app/src/main/java/com/example/omnistudyapp/MainActivity.kt` to point to your LAN/deployed frontend URL for physical devices).

## Gradle Commands

```bash
# Run local unit tests
./gradlew testDebugUnitTest

# Build debug APK
./gradlew assembleDebug
```
