# Fellowsheap iOS (SwiftUI)

Native app. Same Supabase backend as the website.

```bash
brew install xcodegen      # once
cd ios-native
xcodegen                   # generates Fellowsheap.xcodeproj
open Fellowsheap.xcodeproj
```

In Xcode: target Fellowsheap, Signing & Capabilities, pick your Team. Choose your iPhone or a simulator, press Run.

Command-line build check:
```bash
xcodebuild -project Fellowsheap.xcodeproj -scheme Fellowsheap -destination 'generic/platform=iOS Simulator' build
```
