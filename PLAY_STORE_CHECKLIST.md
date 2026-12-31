# Running Boy — Google Play Store Publishing Guide

Package ID: `com.runningboy.game`  
Target SDK: Android 16 (API 36) · Min SDK: Android 7.0 (API 24)

## 1. Create Your Release Upload Keystore (One-Time)
Run on your computer (with JDK installed):

```bash
keytool -genkey -v -keystore release-keystore.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias runningboy
```

Convert to Base64 for GitHub Actions (Linux/macOS):
```bash
base64 -w 0 release-keystore.jks
```
*(On Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release-keystore.jks"))`)*

## 2. Configure GitHub Secrets & Variables (for Signed `.aab`)
In your GitHub repo → **Settings → Secrets and variables → Actions**:

**Secrets (for Signing):**
- `ANDROID_KEYSTORE_BASE64` — base64 string of `release-keystore.jks`
- `ANDROID_KEYSTORE_PASSWORD` — your keystore password
- `ANDROID_KEY_ALIAS` — e.g. `runningboy`
- `ANDROID_KEY_PASSWORD` — your key password

**Secrets & Variables (for Live AdMob Ads — replace test ads before Play Store release):**
- Secret `ADMOB_ANDROID_APP_ID` — e.g. `ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy`
- Secret `VITE_ADMOB_ANDROID_BANNER` — Banner Ad Unit ID
- Secret `VITE_ADMOB_ANDROID_INTERSTITIAL` — Interstitial Ad Unit ID
- Secret `VITE_ADMOB_ANDROID_REWARDED` — Rewarded Ad Unit ID
- Variable `VITE_ADMOB_TEST_MODE` = `false`
- Variable `ANDROID_VERSION_CODE` = `1` (increment on every upload: `2`, `3`, ...)
- Variable `ANDROID_VERSION_NAME` = `1.0.0`

Push to `main` (or run the **Build Running Boy APK and Play Store AAB** workflow manually) and download **`running-boy-playstore-aab`** (`app-release.aab`).

## 3. Google Play Console Setup
1. Open [Google Play Console](https://play.google.com/console) ($25 one-time registration fee if new).
2. Click **Create app**:
   - **App name**: `Running Boy`
   - **App or game**: `Game` · **Free or paid**: `Free`
3. Under **App content**:
   - **Privacy Policy URL**: `https://<your-deployed-domain>/privacy.html` (included in `/public/privacy.html`, plus in-app viewer).
   - **Ads**: Select **Yes, my app contains ads**.
   - **Advertising ID**: Select **Yes** → check **Advertising or marketing** & **Analytics**.
   - **Data safety**: Declare **Device or other IDs** (Advertising ID collected by Google AdMob SDK, encrypted in transit, used for advertising).
   - **Content rating (IARC)**: Complete questionnaire (Arcade endless runner, no violence/gambling).
   - **Target audience**: Recommended `13+` (or `13–15, 16–17, 18+`) unless you configure AdMob child-directed treatment.
4. Under **Store listing**:
   - **App icon**: `512 × 512` PNG (use `/public/pwa-512x512.png`).
   - **Feature graphic**: `1024 × 500` PNG/JPEG banner.
   - **Screenshots**: At least 2 phone screenshots (`16:9` or `9:16` captures from the live game).
5. Under **Testing / Production**:
   - New personal developer accounts created after Nov 2023 must run a **Closed testing** track with at least **12 testers opted in for 14 consecutive days** before unlocking Production release.
   - Upload your signed `app-release.aab` and click **Send for review**.
