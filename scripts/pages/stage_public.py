#!/usr/bin/env python3
"""Stage only reviewed, tracked public files; never initialize submodules.

The report stays outside the public site. The archive audit checks every file
and hash without extracting an untrusted tar archive.
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = Path(__file__).with_name("public-files.json")
GENERATED_FILES = {"DFplan/index.html": "scripts/pages/templates/dfplan-redirect.html"}
DFPLAN_REQUIRED = {"dfplan/index.html", "DFplan/index.html"}
REQUIRED = {
    "index.html", "CNAME", ".nojekyll", "DeepFamily/.nojekyll",
    "DeepFamily/index.html", "deepfamily/index.html",
    "DeepFamily/en/index.html", "DeepFamily/zh/index.html",
    "DeepFamily/en/privacy/index.html", "DeepFamily/zh/privacy/index.html",
    "DeepFamily/brand/deepfamily-logo.png",
}
PRIVATE_PARTS = {".git", ".github", ".aws", ".claude", ".ssh", "node_modules", "__pycache__",
                 "backend", "backend-cq", "dfplan-backend", "scripts", "platform-sg", "SG-CN", "src", "tests"}
PRIVATE_SUFFIXES = {".py", ".pyc", ".ts", ".tsx", ".toml", ".ini", ".yml", ".yaml",
                    ".db", ".sqlite", ".sqlite3", ".pem", ".key", ".map"}
SECRET_PATTERNS = (
    rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----",
    rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b",
    rb"\bAKIA[0-9A-Z]{16}\b",
    rb"\bsk-(?:proj-|or-v1-)[A-Za-z0-9_-]{35,}\b",
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def safe_path(name, directory=False):
    p = PurePosixPath(name)
    require(not p.is_absolute() and ".." not in p.parts and "\\" not in name, "Unsafe path: " + name)
    # DFplan build inputs are selected by exact manifest paths.
    runtime_module = (p.parts[:2] == ("dfplan", "src") and p.suffix == ".mjs" and
                      (p.parts == ("dfplan", "src", "app.mjs") or
                       (len(p.parts) >= 4 and p.parts[2] in {"domain", "application", "adapters", "ui"})))
    runtime_directory = directory and p.parts in {
        ("dfplan", "src"),
        *(("dfplan", "src", layer) for layer in ("domain", "application", "adapters", "ui")),
        ("dfplan", "src", "ui", "views"), ("dfplan", "src", "ui", "dialogs"),
    }
    inspected_parts = p.parts[:1] + p.parts[2:] if runtime_module or runtime_directory else p.parts
    require(p.parts and all(part.casefold() not in {s.casefold() for s in PRIVATE_PARTS} for part in inspected_parts), "Private/source path: " + name)
    require(all(not part.startswith(".") or part == ".nojekyll" for part in p.parts), "Hidden file: " + name)
    require(p.suffix.lower() not in PRIVATE_SUFFIXES, "Non-public file type: " + name)
    require(not p.name.lower().startswith(("env.", "credentials", "id_rsa", "id_ed25519")), "Sensitive filename: " + name)
    return p


def scan_content(name, data):
    for pattern in SECRET_PATTERNS:
        # Never include matched credential contents in logs.
        require(not re.search(pattern, data), "Potential private credential in allowlisted file: " + name)


def tracked_entries():
    raw = subprocess.check_output(["git", "ls-files", "--stage", "-z"], cwd=ROOT)
    entries = {}
    for record in raw.split(b"\0"):
        if not record:
            continue
        metadata, name = record.split(b"\t", 1)
        mode, oid, stage = metadata.decode().split()
        require(stage == "0", "Unmerged index entry")
        entries[name.decode()] = (mode, oid)
    return entries


def selected_files(entries):
    config = json.loads(MANIFEST.read_text())
    files = set(config["files"])
    require(all(name.split("/")[0] == "dfplan" for name in entries if name.split("/")[0].casefold() == "dfplan"),
            "DFplan source paths must use lowercase dfplan/; keep the legacy redirect in templates")
    # New media is allowed only by exact reviewed path AND content hash. Do not
    # broaden the static-tree extensions to arbitrary MP4 or subtitle files.
    media = config.get("approved_media", {})
    for name, digest in media.items():
        media_path = safe_path(name)
        require(name.startswith("DeepFamily/media/") and media_path.suffix.lower() in {".mp4", ".vtt"}, "Invalid approved media path: " + name)
        require(isinstance(digest, str) and re.fullmatch(r"[0-9a-f]{64}", digest), "Invalid approved media hash: " + name)
    for tree, suffixes in config["static_trees"].items():
        safe_path(tree)
        for name in entries:
            if name.startswith(tree + "/"):
                path = safe_path(name)
                require(path.suffix.lower() in suffixes or path.name == ".nojekyll" or name in media, "Unexpected static-tree file: " + name)
                files.add(name)
    require(set(media) <= files, "Approved media absent from tracked static tree")
    require(REQUIRED <= files, "Required production files absent from allowlist")
    require(any(n.startswith("DeepFamily/_next/") and n.endswith(".js") for n in files), "Missing Next JavaScript")
    require(any(n.startswith("DeepFamily/_next/") and n.endswith(".css") for n in files), "Missing Next stylesheets")
    for name in files:
        safe_path(name)
        require(name in entries and entries[name][0] in {"100644", "100755"}, "Not a tracked regular file: " + name)
        target = ROOT / name
        require(not target.is_symlink() and all(not parent.is_symlink() for parent in target.parents if parent != ROOT.parent), "Symlink in public path: " + name)
        require(target.resolve().is_relative_to(ROOT), "Path escapes repository: " + name)
        if name in media:
            require(sha256(target.read_bytes()) == media[name], "Approved media hash mismatch: " + name)
    return sorted(files)


def generated_files(entries, files):
    generated = json.loads(MANIFEST.read_text()).get("generated_files", {})
    require(generated == GENERATED_FILES, "Unexpected generated file mapping")
    for name, source in generated.items():
        safe_path(name)
        require(name not in files, "Generated path also selected as source: " + name)
        require(source in entries and entries[source][0] in {"100644", "100755"},
                "Not a tracked regular template: " + source)
        target = ROOT / source
        require(not target.is_symlink() and all(not parent.is_symlink() for parent in target.parents if parent != ROOT.parent),
                "Symlink in template path: " + source)
        require(target.resolve().is_relative_to(ROOT), "Template escapes repository: " + source)
    require(DFPLAN_REQUIRED <= set(files) | set(generated), "Missing DFplan production entry points")
    return generated


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def prepare_output(output):
    output.mkdir(parents=True)
    # Both URLs are required in production. Never merge them on Windows/macOS.
    (output / "dfplan").mkdir()
    require(not (output / "DFplan").exists(), "Pages output requires a case-sensitive filesystem (for example Linux RUNNER_TEMP)")


def stage(output, report_path):
    output, report_path = output.resolve(), report_path.resolve()
    require(not output.is_relative_to(ROOT), "Stage outside the checkout, preferably RUNNER_TEMP")
    require(not report_path.is_relative_to(output), "Audit report must not be publicly staged")
    require(not output.exists(), "Output already exists; use a fresh staging directory")
    entries = tracked_entries()
    files = selected_files(entries)
    generated = generated_files(entries, files)
    sources = {name: name for name in files} | generated
    hashes = {}
    for name, source in sources.items():
        data = (ROOT / source).read_bytes()
        scan_content(name, data)
        # Compare to index blobs without relying on checkout autocrlf settings.
        require(data == subprocess.check_output(["git", "cat-file", "blob", entries[source][1]], cwd=ROOT), "Working file differs from tracked blob: " + source)
        hashes[name] = sha256(data)
    require((ROOT / "CNAME").read_text().strip() == "dcdeeptech.com", "Unexpected custom domain; do not change it automatically")
    logo = (ROOT / "DeepFamily/brand/deepfamily-logo.png").read_bytes()
    require(logo.startswith(b"\x89PNG\r\n\x1a\n"), "Brand logo is not PNG")
    prepare_output(output)
    for name, source in sources.items():
        destination = output / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / source, destination)
        require(sha256(destination.read_bytes()) == hashes[name], "Copy changed bytes: " + name)
    # Build exclusively from the allowlisted, blob-verified runtime inputs.
    with tempfile.TemporaryDirectory() as temp:
        subprocess.run(["node", str(ROOT / "dfplan-backend/scripts/build-web.mjs"),
                        str(output / "dfplan"), temp], check=True)
        for name in list(hashes):
            if name.startswith("dfplan/"):
                (output / name).unlink()
                del hashes[name]
        for file in Path(temp).iterdir():
            name = "dfplan/" + file.name
            safe_path(name)
            require(file.suffix in {".js", ".css", ".svg"} or file.name == "index.html", "Unexpected bundle")
            data = file.read_bytes()
            scan_content(name, data)
            hashes[name] = sha256(data)
            (output / name).write_bytes(data)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps({"source_commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip(), "generated_files": generated, "files": hashes}, indent=2) + "\n")
    print("PASS: staged", len(hashes), "reviewed static files; tracked bytes preserved; no submodule command executed.")


def audit_tar(archive, report_path):
    report = json.loads(report_path.read_text())
    require(report.get("generated_files") == GENERATED_FILES, "Unexpected generated file provenance")
    expected = report["files"]
    actual = {}
    with tarfile.open(archive) as tar:
        for member in tar.getmembers():
            require(not member.issym() and not member.islnk(), "Link in Pages artifact: " + member.name)
            if member.isdir():
                if str(PurePosixPath(member.name)) != ".":
                    safe_path(str(PurePosixPath(member.name)), directory=True)
                continue
            require(member.isfile(), "Non-regular archive entry: " + member.name)
            name = str(PurePosixPath(member.name))
            safe_path(name)
            require(name in expected and name not in actual, "Unexpected or duplicate archive file: " + name)
            data = tar.extractfile(member).read()
            scan_content(name, data)
            actual[name] = sha256(data)
    require(actual == expected, "Artifact files/hashes differ from audited stage (including .nojekyll)")
    require(REQUIRED | DFPLAN_REQUIRED <= set(actual), "Artifact missing required site files")
    print("PASS: actual Pages tar has exactly", len(actual), "audited files; .nojekyll and all _next assets retained.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--report", required=True, type=Path)
    parser.add_argument("--audit-tar", type=Path)
    args = parser.parse_args()
    if args.audit_tar:
        audit_tar(args.audit_tar, args.report)
    else:
        require(args.output is not None, "--output is required when staging")
        stage(args.output, args.report)


if __name__ == "__main__":
    main()
