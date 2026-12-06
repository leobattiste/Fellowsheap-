# Fellowsheap iOS app

The iOS app is a Capacitor shell around https://fellowsheap.vercel.app.
Web deploys reach the app immediately; only native changes need a new App Store build.

## First-time setup (on your Mac)

```bash
git pull
npm install
npx cap add ios        # creates the ios/ Xcode project
npx cap sync ios
npx cap open ios       # opens Xcode
```

In Xcode: select the App target, Signing & Capabilities, choose your Team,
and set the Bundle Identifier (default com.fellowsheap.app, edit capacitor.config.ts to change it).
Pick your iPhone (or a simulator) and press Run.

Commit the generated `ios/` folder so builds are reproducible.
