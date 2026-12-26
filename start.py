"""Launch the local Omnidash development servers from one terminal."""
import argparse
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parent
WINDOWS = os.name == "nt"
ENV = ROOT / ".venv"
PYTHON = ENV / ("Scripts/python.exe" if WINDOWS else "bin/python")
VITE = ROOT / "node_modules/vite/bin/vite.js"
HOST = "127.0.0.1"


def check_frontend():
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if WINDOWS else "npm")
    if not node or not npm:
        raise SystemExit("Node or npm is missing from PATH. See RUNBOOK.md.")
    missing = []
    for name in ("vite", "tsc"):
        shim = ROOT / "node_modules/.bin" / (name + ".cmd" if WINDOWS else name)
        if not shim.is_file():
            missing.append(shim.name)
    if missing:
        print("Missing local launchers:", ", ".join(missing), flush=True)
    result = subprocess.run([npm, "ls", "--depth=0"], cwd=ROOT)
    if missing or result.returncode or not VITE.is_file():
        raise SystemExit(
            "Frontend check failed. Save the diagnostics above before repair.\n"
            "After stopping any existing servers, rebuild node_modules with:\n"
            "  npm.cmd ci --include=dev --ignore-scripts" if WINDOWS else
            "Frontend check failed. Save diagnostics, then run npm ci --include=dev --ignore-scripts."
        )
    return node


def check_ports():
    for port in (8000, 5173):
        with socket.socket() as probe:
            if WINDOWS:
                probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            else:
                probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                probe.bind((HOST, port))
            except OSError as exc:
                raise SystemExit(f"Port {port} unavailable. Stop any previous server and retry. {exc}")


def serve(node, uvicorn, app):
    server = uvicorn.Server(uvicorn.Config(app, host=HOST, port=8000))
    print("Starting http://127.0.0.1:5173/  (Ctrl+C stops both servers)", flush=True)
    # Launch Node directly so we own the server process, not a shell wrapper.
    frontend = subprocess.Popen([node, str(VITE)], cwd=ROOT)
    stopping = threading.Event()

    def watch():
        frontend.wait()
        if not stopping.is_set():
            server.should_exit = True

    threading.Thread(target=watch, daemon=True).start()
    try:
        server.run()
        if frontend.poll() is not None:
            raise SystemExit("Vite exited. Check the output above.")
    finally:
        stopping.set()
        if frontend.poll() is None:
            frontend.terminate()
            try:
                frontend.wait(timeout=5)
            except subprocess.TimeoutExpired:
                frontend.kill()
                frontend.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check dependencies without starting servers")
    args = parser.parse_args()
    os.chdir(ROOT)
    if not PYTHON.is_file():
        raise SystemExit("Missing .venv. Follow Windows setup in RUNBOOK.md.")
    if Path(sys.prefix).resolve() != ENV.resolve():
        if os.environ.get("OMNIDASH_LAUNCHING"):
            raise SystemExit("Invalid .venv. Check the Python installation.")
        os.environ["OMNIDASH_LAUNCHING"] = "1"
        child = subprocess.Popen([str(PYTHON), str(ROOT / "start.py"), *sys.argv[1:]])
        try:
            return child.wait()
        except KeyboardInterrupt:
            # Console Ctrl+C reaches the child too. Allow its cleanup to finish.
            return child.wait()
    try:
        import uvicorn
        from api import app
    except ImportError as exc:
        raise SystemExit(f"Backend import failed: {exc}. Check requirements.txt and RUNBOOK.md.")
    node = check_frontend()
    print("Dependency checks passed.", flush=True)
    if not args.check:
        check_ports()
        serve(node, uvicorn, app)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        pass
