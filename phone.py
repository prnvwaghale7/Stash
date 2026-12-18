"""Optional private Android access via the user's own Tailscale Serve."""
import json
import re
import shutil
import subprocess
from app import app

def main():
    cli = shutil.which("tailscale")
    if not cli:
        print("Install Tailscale on this PC and phone first. See PHONE.md.")
        return
    try:
        status = json.loads(subprocess.check_output([cli, "status", "--json"], timeout=12))
        host = status["Self"]["DNSName"].lower().rstrip(".")
        if status["BackendState"] != "Running" or not re.fullmatch(r"[a-z0-9-]+\.[a-z0-9-]+\.ts\.net",host):
            raise ValueError()
    except (ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError):
        print("Connect Tailscale and enable MagicDNS. See PHONE.md.")
        return
    app.config["TRUSTED_HOSTS"] = ["127.0.0.1","localhost",host]
    print("Start Tailscale Serve in a separate terminal with: tailscale serve 5000")
    print("Use Android Chrome to open https://" + host + "/")
    print("Keep both windows open. Stop Serve with Ctrl+C before closing Stash.")
    app.run(host="127.0.0.1",port=5000)

if __name__=="__main__":
    main()
