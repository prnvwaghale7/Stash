# Stash

Save links, organize them into visual collections and find them again. This is a local Flask application for a laptop demo. It uses Python, SQLite, HTML, CSS and JavaScript. No paid service or API key is required.

## Start on Windows

1. Install Python 3.10 or newer with pip. Python 3.12 was used for testing.
2. Extract the entire ZIP to a writable folder. Open the Stash folder containing app.py.
3. Double-click Start-Stash.bat. On the first run it creates a private Python environment and installs Flask from PyPI. Internet access is required for that step.
4. Keep the terminal open. The browser should open automatically. Otherwise visit http://127.0.0.1:5000 in your browser.
5. Create an account with a new password. Leave the sample option selected to see six illustrated bookmarks. Sign in with that username on later visits.
6. Press Ctrl+C in the terminal to stop the server. Run the same launcher next time. Reuse the same folder to keep your data.

## Manual setup in VS Code

Open the folder containing app.py and use Terminal > New Terminal. In Windows PowerShell run these commands one by one.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

On macOS or Linux use the following commands.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

If port 5000 is occupied, stop the previous instance or run the command below using your virtual environment's Python and visit http://127.0.0.1:5050 manually.

```sh
python -m flask --app app run --port 5050
```

## Try a two-minute demo

1. Paste https://www.python.org into the dashboard. The save form opens. Enter Learn Python as the title.
2. Check the recommended category and optionally click Suggest tags. Check the suggested Learning collection. Save and tap the heart.
3. Search for "my favorite python links this month" without quotes. Clear search, switch to list view and toggle dark mode.
4. Use the three dots to edit the title or upload a cover. Use the plus beside Categories to create a new folder. Empty folders can be deleted from Manage & share.
5. Create a second account in a private browser window on the same computer. In the first account, open a collection, select Manage & share and enter the second username. Refresh the second window. Add a bookmark there and refresh the first window. Remove access when finished.
6. Sign out and sign back in to demonstrate persistent storage.

## Behavior and limits

- SQLite creates instance/stash.db automatically. Stop Stash before copying that file for a backup. Anyone with access to the file can read bookmarks. Passwords are hashed. There is no email recovery.
- Every new account starts with eleven categories. Favorites are personal. Members can view and add links, and edit or delete their own contributions. Owners can moderate all links. Revoking membership leaves contributed links with the collection. Refresh to load changes from another window.
- The category recommender compares word counts using cosine similarity against starter examples and previously saved content in unshared personal collections. It suggests a nearest match, with frequent words as tags. Suggestions may be wrong. Search matches keywords, favorites and the date phrases this month and last month. There is no external AI service.
- Pasting a URL in the link field or on the dashboard starts a preview automatically. Typing a URL manually lets you save without fetching. Use Fetch preview or Retry preview in the edit form for older bookmarks. The preview sends a request from your computer to the public HTTPS address and potentially its image host. Avoid sensitive URLs. Some sites require login, block automated requests or provide no metadata. Stash checks public image metadata and YouTube thumbnails, then resizes browser-readable images up to 4 MiB for storage. If no thumbnail is available the card shows the site name. Add a custom title and cover if needed.
- The six sample covers are illustrative. Your browser-only prototype and this database are separate. There is no cloud sync, public hosting or external sharing in this version.
- The server accepts loopback connections only. Keep it local. For a public deployment, use a production server, persistent storage, HTTPS, a permanent secret, security review and abuse protection.
- No environment variables are required. By default a new session key is generated on each server start, so you sign in again. To persist sessions, set STASH_SECRET in the process environment to a private random value. The example file documents this optional setting. The application does not load .env automatically.

## Project files

| File | Responsibility |
| --- | --- |
| app.py | Routes, accounts, access checks and database operations |
| schema.sql | Users, collections, members, links and favorites |
| templates/auth.html | Sign-up and login |
| templates/index.html | Dashboard structure |
| static/style.css | Layout, responsive rules and themes |
| static/script.js | Interface events, search and API requests |
| static/photos.png | Six sample illustrations |
| suggest.py | Local recommendations |
| preview.py | Optional page title and image lookup |
| test_stash.py | Tests using a temporary database |

## Tests

From the project folder run `.venv\Scripts\python.exe -m unittest -v` on Windows or `.venv/bin/python -m unittest -v` on macOS or Linux. The metadata test uses a simulated page so it works offline.

## GitHub submission

Create an empty repository called Stash, then open the extracted project in VS Code. Initialize the repository in Source Control, review the staged files, commit and publish to your GitHub account. Include this README, requirements.txt, .gitignore and .env.example. Never upload instance, .venv, private keys or passwords. Check repository visibility with your instructor before submitting. The local address works only on the computer running the app.

## Updating an older installation

Extract this complete version to a new folder. Stop both copies of Stash. To restore data before the first run, copy the old instance folder containing stash.db next to app.py. Keep a separate backup. Never overwrite a database with new saves. If the old folder was deleted, restore it from the Recycle Bin first. A downloaded ZIP does not contain personal accounts.

For a YouTube video with no saved cover, the browser can load a thumbnail directly from YouTube's image hosts. This sends the video ID and requires internet access. You can upload a custom cover instead. Existing saved covers take priority.

## Stash 2.0

Keep the old app folder as a backup. Stop its server before copying its instance folder into the new Stash folder next to app.py. Start the new copy using Start-Stash.bat. SQLite adds a personal table automatically. The old accounts and bookmark records remain in place.

- Pin a card to put it first in the default view. Use the Pinned filter to show only pins.
- Click the note icon to keep a searchable private note or schedule a revisit, including on shared cards. Open Revisit to see the earliest dates first. Its count includes overdue items and items due today in the selected collection. Dates are shown inside the app only.
- Use Videos for YouTube and Vimeo links. Notes shows cards with written notes.
- Rediscover picks due bookmarks first, then older saves. Another changes the suggestion.
- Grid or list layout and light or dark theme are remembered per browser.

## Stash 3.0 · Categories and platforms

Paste a link to see a proposed destination. Stash uses the URL, title, tags, examples and previous private saves to suggest a category. Choose another category to override the suggestion. If no topic matches, Stash uses your private Inbox. If you renamed, deleted or shared Inbox, choose a category yourself when no recommendation is available. Confirm with Save. Existing shared categories are available for manual selection.

Open a category in the sidebar to see saved cards automatically grouped by the destination website with a count for each platform. For example, a YouTube URL copied from a message still goes under YouTube. Unrecognized domains appear under Others. Existing cards are classified when displayed. The All saves dashboard keeps your combined feed. New starter categories are added once per account on sign-in.

## Stash 3.1 · In-app playback

Run the application through Start-Stash.bat or Flask. Select Videos and click the play symbol or title on a saved YouTube video, Short or standard Vimeo video. Opening a player contacts the original provider and requires internet. Press Play in the player if autoplay is blocked. The player supports fullscreen where allowed. Close with × or Escape to remove the player. The original link stays available for videos that cannot be embedded. Other websites still open externally. Watch history and video files are not stored locally by Stash.

To keep existing bookmarks, stop Stash, copy the previous instance folder into the freshly extracted Stash directory before first launch, and keep your old folder as a backup.

## Stash 3.2 · Instagram Reels

Open Videos and click a saved Reel's thumbnail or title. Press Play inside the portrait Instagram player. Direct links such as https://www.instagram.com/reel/SHORTCODE/ are recognized, including links with sharing parameters. Existing direct Reel links are recognized without saving again. If you only have a share redirect, open the Reel on Instagram first and copy its direct address. Profile, audio and regular post links remain external.

When you choose playback, Instagram receives a request for the embedded Reel. The app does not download the video or ask for your Instagram password. If embedding is unavailable, use Open on Instagram. Internet access is required.

## Stash 3.3 · My order

Open the Newest menu and select My order. Drag the numbered handle onto another card, or tap the handle and choose a position. Click Move. The order is saved automatically for your account in SQLite. New bookmarks appear first until you move them. All saves lets you arrange links across platforms. Categories preserve their platform sections, so you move links inside the same platform. Changing a filtered list changes only those items' positions in your personal order. The sort preference is remembered in this browser. Newest, Oldest and A–Z do not erase your custom sequence. Pinning affects the default view, not the sequence you choose. Ordering does not start automatic playback.

## Stash 3.4 · Share to Stash

For Android installation and private laptop connectivity read PHONE.md. The web app manifest declares an incoming link share target. The /share endpoint passes the draft to the same save dialog used for manual pasting. No new Python packages are required. Start-Phone.bat is optional. Start-Stash.bat remains the laptop-only launcher.
