Stash
Stash is a personal bookmark manager for links, videos and articles. Save a link, review the suggested category and find it later by title, platform, tag or private note.
For example, a Python tutorial can go into Learning alongside articles and reference pages. Stash groups the tutorial under YouTube within that category. You can pin it, add a timestamp to a note or set a date to revisit it.
Features
Link previews fetch a title and cover image when available. You can edit the title or add your own cover.
Category suggestions use word frequencies and cosine similarity to compare a link with starter examples and previous saves in private categories. You can change the suggestion before saving.
Organization includes favorites, pins, custom ordering, grid and list views, and light and dark themes.
Revisit displays due bookmarks inside the app. Rediscover brings back older saves.
Video playback uses embedded players for supported YouTube videos, Shorts, Instagram Reels and Vimeo videos. Some providers restrict playback. You can always open the original link.
Shared categories let other registered users on the same server view links and add their own. Notes, favorites and custom ordering remain personal.
Technology
Layer	Tools
Frontend	HTML, CSS, JavaScript
Backend	Python, Flask
Database	SQLite
Recommendations	Python text processing and cosine similarity
Run locally
Use Python 3.10 or newer with pip. The first installation requires an internet connection. No paid API key is required.
Windows
On the repository page, choose Code → Download ZIP.
Extract the ZIP and open the folder containing `app.py`.
Double-click `Start-Stash.bat`. It creates a virtual environment and installs Flask.
Keep the terminal open. If the browser does not open automatically, visit http://127.0.0.1:5000.
Create a local account. Select the sample bookmarks option to explore the dashboard.
Press Ctrl+C in the terminal to stop the server. Run the same launcher to start it again.
Manual setup
Open a terminal in the folder containing `app.py`. Run the commands for your operating system.
Windows PowerShell
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```
macOS or Linux
```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```
Open http://127.0.0.1:5000 and create an account or sign in.
Configuration and storage
No environment variables are required for local use. The optional `STASH_SECRET` environment variable sets the Flask session signing key. If omitted, Stash generates a new key at startup. You may need to sign in again after restarting. The app reads the process environment and does not load a `.env` file automatically.
Stash creates `instance/stash.db` for account and bookmark data. Keep this database, the virtual environment and any real secrets out of version control. Link previews and embedded media contact external websites. Category recommendations run locally.
Android sharing
The web app includes a share target for compatible Android installations. The phone needs a working HTTPS connection to the running server. See PHONE.md for the optional setup and limitations.
Project structure
Path	Purpose
`app.py`	Flask routes, authentication, access checks and database operations
`schema.sql`	SQLite tables and relationships
`preview.py`	Page metadata and thumbnail retrieval
`suggest.py`	Category and tag suggestions
`templates/`	Login and dashboard pages
`static/`	Styles, scripts, images and web app configuration
`phone.py`	Optional phone access configuration
`test_*.py`	Automated tests
Run the tests
After setup, stop the server and run the appropriate command from the project folder.
Windows PowerShell
```powershell
.\.venv\Scripts\python.exe -m unittest -v
```
macOS or Linux
```bash
.venv/bin/python -m unittest -v
```
The tests use temporary data and simulated responses for external metadata. Live playback and Android share-menu availability depend on the provider and device.
