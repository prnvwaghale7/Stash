"""Stash - run with python app.py."""

from urllib.parse import urlencode
from flask import redirect
from datetime import date
from pathlib import Path
import os, re, secrets, sqlite3
from flask import Flask, abort, g, jsonify, request, session, render_template
from werkzeug.security import generate_password_hash, check_password_hash
from suggest import suggest
from preview import preview, web_url

root = Path(__file__).resolve().parent
app = Flask(__name__)
app.config.update(
    DATABASE=root / "instance" / "stash.db",
    SECRET_KEY=os.getenv("STASH_SECRET") or secrets.token_hex(32),
    SESSION_COOKIE_SAMESITE="Strict",
    MAX_CONTENT_LENGTH=750000,
    TRUSTED_HOSTS=["localhost", "127.0.0.1"],
)


def db():
    if "conn" not in g:
        path = Path(app.config["DATABASE"])
        path.parent.mkdir(parents=True, exist_ok=True)
        g.conn = sqlite3.connect(path)
        g.conn.row_factory = sqlite3.Row
        g.conn.executescript((root / "schema.sql").read_text())
    return g.conn


@app.teardown_appcontext
def close(error):
    if "conn" in g:
        g.conn.close()


def rows(query, *args):
    return [dict(row) for row in db().execute(query, args)]


def field(key, limit, optional=False):
    value = g.body.get(key, "")
    if (
        not isinstance(value, str)
        or len(value) > limit
        or (not optional and not value.strip())
    ):
        abort(400, "Check the " + key + " field.")
    return value.strip()


@app.before_request
def prepare():
    g.uid = session.get("uid")
    if request.method == "POST" and request.endpoint != "share":
        if request.headers.get("X-Stash") != "1" or not request.is_json:
            abort(403)
        g.body = request.get_json()
        if not isinstance(g.body, dict):
            abort(400)
    if (
        request.path.startswith("/api/")
        and request.path not in ("/api/login", "/api/register")
        and not g.uid
    ):
        abort(401, "Sign in again.")


@app.after_request
def headers(response):
    response.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://img.youtube.com; frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://www.instagram.com; object-src 'none'; base-uri 'none'; form-action 'self'",
        }
    )
    return response


from werkzeug.exceptions import HTTPException


@app.errorhandler(HTTPException)
def problem(error):
    return jsonify(error=error.description), error.code


@app.errorhandler(sqlite3.IntegrityError)
def duplicate(error):
    return (
        jsonify(error="Already exists. Try another username, collection name or link."),
        409,
    )


@app.get("/sw.js")
def service_worker():
    return app.send_static_file("sw.js")


@app.post("/share")
def share():
    # Only accept a small, text-only share. No account or database changes.
    if request.mimetype not in ("multipart/form-data", "application/x-www-form-urlencoded"):
        abort(415)
    if request.content_length and request.content_length > 65536:
        abort(413)
    if request.files:
        abort(415)
    if request.headers.get("Sec-Fetch-Site") == "cross-site" and request.headers.get("Origin") not in (None, "null"):
        abort(403)
    fields = {k: request.form.get(k, "")[:4096] for k in ("url", "text", "title")}
    return redirect("/#" + urlencode({"capture": fields["url"], "text": fields["text"], "title": fields["title"]}), code=303)


@app.get("/")
def home():
    return render_template("index.html" if g.uid else "auth.html")


@app.post("/api/logout")
def logout():
    session.clear()
    return {}


@app.post("/api/register")
@app.post("/api/login")
def auth():
    name = field("username", 24)
    password = g.body.get("password")
    if not re.fullmatch(r"[A-Za-z0-9_]{3,24}", name):
        abort(400, "Use 3–24 letters, digits or underscores.")
    if not isinstance(password, str) or not 8 <= len(password) <= 128:
        abort(400, "Use 8–128 characters for your password.")
    if request.path.endswith("register"):
        with db() as conn:
            uid = conn.execute(
                "INSERT INTO users(username,password_hash) VALUES(?,?)",
                (name, generate_password_hash(password)),
            ).lastrowid
            ids = [
                conn.execute(
                    "INSERT INTO collections(owner,name) VALUES(?,?)", (uid, n)
                ).lastrowid
                for n in [
                    "Travel",
                    "Wishlist",
                    "Interiors",
                    "Recipes",
                    "Photography",
                    "Learning",
                    "Inbox",
                ]
            ]
            if g.body.get("samples") is True:
                samples = [
                    ("Mount Fuji in spring", "www.japan.travel/en/fuji-guide/", 0),
                    ("AirPods Max", "www.apple.com/airpods-max/", 1),
                    ("Mid-century living rooms", "www.dezeen.com/interiors/", 2),
                    (
                        "Rigatoni with tomato and basil",
                        "www.bbcgoodfood.com/search?q=rigatoni",
                        3,
                    ),
                    ("A weekend in Capri", "www.capri.com/", 0),
                    (
                        "The Leica Q series",
                        "leica-camera.com/en-int/photography/cameras/q",
                        4,
                    ),
                ]
                for p in reversed(range(6)):
                    title, url, i = samples[p]
                    link = conn.execute(
                        "INSERT INTO links(folder,author,title,url,p,tags) VALUES(?,?,?,?,?,?)",
                        (ids[i], uid, title, "https://" + url, p, ""),
                    ).lastrowid
                    if p in (1, 4):
                        conn.execute("INSERT INTO favorites VALUES(?,?)", (uid, link))
    else:
        user = rows("SELECT * FROM users WHERE username=?", name)
        if not user or not check_password_hash(user[0]["password_hash"], password):
            abort(401, "Incorrect username or password.")
        uid = user[0]["id"]
    # Add new starter categories once, preserving user edits on future logins.
    with db() as conn:
        if conn.execute("INSERT OR IGNORE INTO category_setup VALUES(?)", (uid,)).rowcount:
            conn.executemany(
                "INSERT OR IGNORE INTO collections(owner,name) VALUES(?,?)",
                [(uid, n) for n in ("Fitness", "Technology", "Entertainment", "Inspiration", "Inbox")],
            )
    session.clear()
    session["uid"] = uid
    return {}


def folders():
    return rows(
        """SELECT c.id,c.name,u.username AS owner,c.owner=? AS mine
 FROM collections c JOIN users u ON u.id=c.owner
 WHERE c.owner=? OR c.id IN (SELECT collection FROM members WHERE user=?)
 ORDER BY mine DESC,c.id""",
        g.uid,
        g.uid,
        g.uid,
    )


def access(fid, owner=False):
    for f in folders():
        if f["id"] == fid and (not owner or f["mine"]):
            return f
    abort(403, "You do not have access to that collection.")


def library():
    groups = folders()
    for f in groups:
        if f["mine"]:
            f["members"] = [
                r["username"]
                for r in rows(
                    "SELECT username FROM members JOIN users ON user=id WHERE collection=?",
                    f["id"],
                )
            ]
    items = rows(
        """SELECT l.*, o.position AS position, COALESCE(p.note,'') AS note,
 COALESCE(p.revisit,'') AS revisit, COALESCE(p.pinned,0) AS pinned, f.user IS NOT NULL AS fav, l.author=? AS own FROM links l
 LEFT JOIN bookmark_order o ON o.link=l.id AND o.user=?
 LEFT JOIN personal p ON p.link=l.id AND p.user=?
 LEFT JOIN favorites f ON l.id=f.link AND f.user=?
 WHERE folder IN (SELECT id FROM collections WHERE owner=? UNION SELECT collection FROM members WHERE user=?)
 ORDER BY l.id DESC""",
        *[g.uid] * 6
    )
    return dict(
        username=rows("SELECT username FROM users WHERE id=?", g.uid)[0]["username"],
        folders=groups,
        items=items,
    )


@app.get("/api/library")
def get_library():
    return library()


@app.post("/api/folders")
def change_folder():
    action = field("action", 12)
    fid = g.body.get("id")
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        if action == "create":
            fid = conn.execute(
                "INSERT INTO collections(owner,name) VALUES(?,?)",
                (g.uid, field("name", 22)),
            ).lastrowid
        else:
            access(fid, True)
            if action == "rename":
                conn.execute(
                    "UPDATE collections SET name=? WHERE id=?", (field("name", 22), fid)
                )
            elif action == "delete":
                if rows("SELECT id FROM links WHERE folder=?", fid):
                    abort(400, "Move or delete the links first.")
                if sum(f["mine"] for f in folders()) <= 1:
                    abort(400, "Keep at least one personal collection.")
                conn.execute("DELETE FROM collections WHERE id=?", (fid,))
            elif action in ("share", "revoke"):
                users = rows(
                    "SELECT id FROM users WHERE username=? AND id!=?",
                    field("username", 24),
                    g.uid,
                )
                if not users:
                    abort(400, "Enter another registered Stash username.")
                sql = (
                    "INSERT OR IGNORE INTO members VALUES(?,?)"
                    if action == "share"
                    else "DELETE FROM members WHERE collection=? AND user=?"
                )
                conn.execute(sql, (fid, users[0]["id"]))
            else:
                abort(400)
    return dict(library(), selected=fid)


@app.post("/api/links")
def change_link():
    action = field("action", 12)
    lid = g.body.get("id")
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        old = None
        if lid is not None:
            result = rows("SELECT * FROM links WHERE id=?", lid)
            if not result:
                abort(404, "Bookmark no longer available.")
            old = result[0]
            source = access(old["folder"])
            if action != "favorite" and not source["mine"] and old["author"] != g.uid:
                abort(403)
        if action == "save":
            fid = g.body.get("folder")
            access(fid)
            if old and old["author"] != g.uid and fid != old["folder"]:
                abort(403, "Only the original author can move this link.")
            url = field("url", 2048)
            if not web_url(url):
                abort(400, "Use a valid HTTP or HTTPS link.")
            cover = field("cover", 600000, True)
            if cover and not re.fullmatch(
                "data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+", cover
            ):
                abort(400, "Unsupported cover.")
            values = (fid, url, field("title", 200), field("tags", 300, True), cover)
            if old:
                conn.execute(
                    "UPDATE links SET folder=?,url=?,title=?,tags=?,cover=?,p=CASE WHEN url=? AND length(?)=0 THEN p END WHERE id=?",
                    values + (url, cover, lid),
                )
            else:
                conn.execute(
                    "INSERT INTO links(folder,url,title,tags,cover,author) VALUES(?,?,?,?,?,?)",
                    values + (g.uid,),
                )
        elif old and action == "delete":
            conn.execute("DELETE FROM links WHERE id=?", (lid,))
        elif old and action == "favorite":
            if not conn.execute(
                "DELETE FROM favorites WHERE user=? AND link=?", (g.uid, lid)
            ).rowcount:
                conn.execute("INSERT INTO favorites VALUES(?,?)", (g.uid, lid))
        else:
            abort(400)
    return library()


@app.post("/api/order")
def save_order():
    ids = g.body.get("ids")
    if (not isinstance(ids, list) or not all(type(i) is int for i in ids)
            or len(set(ids)) != len(ids)):
        abort(400, "Invalid bookmark order.")
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        visible = rows("""SELECT id FROM links WHERE folder IN
            (SELECT id FROM collections WHERE owner=?
             UNION SELECT collection FROM members WHERE user=?)""", g.uid, g.uid)
        if set(ids) != {item["id"] for item in visible}:
            abort(409, "Your library changed. Refresh and try again.")
        conn.execute("DELETE FROM bookmark_order WHERE user=?", (g.uid,))
        conn.executemany("INSERT INTO bookmark_order(user,link,position) VALUES(?,?,?)",
                         [(g.uid, lid, pos) for pos, lid in enumerate(ids)])
    return {"saved": True}


@app.post("/api/personal")
def personal():
    lid = g.body.get("id")
    if type(lid) is not int:
        abort(400)
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        item = rows("SELECT folder FROM links WHERE id=?", lid)
        if not item:
            abort(404)
        access(item[0]["folder"])
        conn.execute("INSERT OR IGNORE INTO personal(user,link) VALUES(?,?)", (g.uid,lid))
        action = field("action", 10)
        if action == "pin":
            conn.execute("UPDATE personal SET pinned=1-pinned WHERE user=? AND link=?", (g.uid,lid))
        elif action == "note":
            revisit = field("revisit", 10, True)
            try:
                if revisit and date.fromisoformat(revisit).isoformat() != revisit:
                    raise ValueError()
            except ValueError:
                abort(400, "Choose a valid date.")
            conn.execute("UPDATE personal SET note=?, revisit=? WHERE user=? AND link=?",
                         (field("note", 1000, True), revisit, g.uid, lid))
        else:
            abort(400)
    return library()


@app.post("/api/suggest")
def recommend():
    data = library()
    return suggest(field("text", 2600), data["folders"], data["items"])


@app.post("/api/preview")
def metadata():
    return preview(field("url", 2048))


if __name__ == "__main__":
    import webbrowser, threading

    threading.Timer(1, lambda: webbrowser.open("http://127.0.0.1:5000")).start()
    app.run(host="127.0.0.1", port=5000)
