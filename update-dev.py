import subprocess
from pathlib import Path

IP_ADDRESS = "SERVER_IP_REDACTED"
REMOTE_REPO_PATH = "/home/ubuntu/GuudeVR"
BRANCH = "main"
SSH_KEY_PATH = Path("~/.ssh/OpenStack").expanduser()


def _run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def _ensure_remote_key() -> None:
    """Copy the GitHub deploy key to the remote host if missing."""
    remote = f"ubuntu@{IP_ADDRESS}"
    base_ssh = ["ssh", "-i", str(SSH_KEY_PATH), "-o", "StrictHostKeyChecking=accept-new"]

    # Ensure ~/.ssh exists
    _run(base_ssh + [remote, "mkdir -p ~/.ssh && chmod 700 ~/.ssh"])

    # Copy key if absent
    result = subprocess.run(
        base_ssh + [remote, "test -f ~/.ssh/OpenStack"],
        check=False,
    )
    if result.returncode != 0:
        _run(
            [
                "scp",
                "-i",
                str(SSH_KEY_PATH),
                "-o",
                "StrictHostKeyChecking=accept-new",
                str(SSH_KEY_PATH),
                f"{remote}:~/.ssh/OpenStack",
            ]
        )
        _run(base_ssh + [remote, "chmod 600 ~/.ssh/OpenStack && chown ubuntu:ubuntu ~/.ssh/OpenStack"])


def main() -> None:
    if not SSH_KEY_PATH.exists():
        raise SystemExit(f"SSH key not found at {SSH_KEY_PATH}")

    _ensure_remote_key()

    remote_cmd = f"""
set -euo pipefail
KEY="${{HOME}}/.ssh/OpenStack"
if [ ! -f "${{KEY}}" ]; then
  echo "Missing GitHub key at ${{KEY}}" >&2
  exit 1
fi
export GIT_SSH_COMMAND="ssh -i ${{KEY}} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
cd {REMOTE_REPO_PATH}
git fetch origin
git checkout {BRANCH}
git reset --hard origin/{BRANCH}
npm ci
npm run build
sudo systemctl restart guudevr
sudo systemctl status --no-pager guudevr
"""

    subprocess.run(
        [
            "ssh",
            "-i",
            str(SSH_KEY_PATH),
            "-o",
            "StrictHostKeyChecking=accept-new",
            f"ubuntu@{IP_ADDRESS}",
            "bash",
            "-lc",
            remote_cmd,
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
