# Fellowsheap iOS (SwiftUI)

Native app. Same Supabase backend as the website. No Homebrew needed.

```bash
cd ~
git clone https://github.com/leobattiste/Fellowsheap-.git Fellowsheap
open Fellowsheap/ios-native/Fellowsheap.xcodeproj
```

In Xcode: wait for "Resolving packages" to finish, click the Fellowsheap target, Signing & Capabilities, pick your Team.
Pick an iPhone simulator (or your iPhone) at the top, press Run (Cmd+R).

Later updates: `cd ~/Fellowsheap && git pull`.

If you add or rename Swift files, regenerate the project: `python3 gen_xcodeproj.py` (run inside ios-native).
