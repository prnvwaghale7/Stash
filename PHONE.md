# Send a link from Android to Stash

The normal launcher still works on the laptop. For Android, install the web app from an HTTPS address reachable by your phone. A laptop's 127.0.0.1 address points to a different computer when opened on the phone.

## One private setup option for Windows

1. Extract the complete new Stash folder. Stop the old Stash server. Copy the old instance folder beside the new app.py before starting. Keep the old folder as a backup.
2. Install Tailscale from https://tailscale.com/download on Windows and Android. Connect both to your own private network. Use only a personal network whose members you trust. Serve makes the app reachable to devices allowed by your Tailscale access policy. Do not use Funnel or expose the development server to the public internet.
3. Run Start-Phone.bat instead of Start-Stash.bat. It starts the same Stash database, keeps the server on loopback and allows the HTTPS hostname reported by Tailscale. Keep this window open.
4. In a separate Windows terminal run `tailscale serve 5000`. If Tailscale prompts to enable HTTPS, review its instructions. The HTTPS certificate name may appear in public certificate logs. Use a non-personal computer name. Keep the Serve window open.
5. On your Android phone open the HTTPS address printed by Serve in Chrome. Sign in to your existing Stash account. Use Chrome's menu > Add to Home screen > Install. If Chrome offers only a shortcut, the system share target may not be registered. You need a full web app installation. If already installed before this release, uninstall the old web app and install the new version from this address.
6. Try Share on a public video or webpage. Choose Stash in the system share sheet, sometimes under More. Review the link, title, tags and suggested category, then tap Save. The laptop and phone use one database. Refresh your laptop page to see the result.

## Later

Keep the laptop awake and Tailscale connected on both devices. To stop, press Ctrl+C in the Serve terminal first, then in Stash. Next time repeat steps 3 and 4. Use the same HTTPS address to keep the installed app working. A restart may require another sign-in. If the server was off, share again after it starts.

## Limitations

Only web links are accepted. Stash cannot read private in-app content or receive an uploaded video. If the sender shares several links, choose one. A share opens a draft. It never saves automatically. Preview requests contact the shared site and may contact its thumbnail provider. Only share links you trust. Manual paste is still available.

The Android share target depends on the browser, full web app installation and source app. If a private HTTPS site only installs as a shortcut, the Android share sheet may require a supported HTTPS deployment. This package does not deploy Stash, include a native APK or provide offline syncing.
