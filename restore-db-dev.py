#!/usr/bin/env python3
import subprocess
import os
import sys

# Configuration (adjust as needed)
ip_address = 'SERVER_IP_REDACTED'  # server IP/hostname
ssh_user = 'ubuntu'             # SSH user
ssh_key = os.path.expanduser('~/.ssh/OpenStack')  # private key file
subfix = 'dev'                  # label used in naming (optional)
db_name = 'guudevr'             # MySQL database name to restore into
remote_tmp_dir = f"/home/{ssh_user}/tmp"  # upload location on server

# Find backup file
script_dir = os.path.dirname(os.path.realpath(__file__))
local_dir = os.path.join(script_dir, 'db-backups')
backup_path = None

if len(sys.argv) > 1:
    backup_path = sys.argv[1]
else:
    # pick the newest matching backup in db-backups
    if os.path.isdir(local_dir):
        candidates = [
            os.path.join(local_dir, f)
            for f in os.listdir(local_dir)
            if f.startswith(f"mysql-backup-{db_name}-{subfix}-") and f.endswith('.sql.gz')
        ]
        if candidates:
            candidates.sort(key=lambda p: os.path.getmtime(p), reverse=True)
            backup_path = candidates[0]

if not backup_path or not os.path.isfile(backup_path):
    print("Usage: restore-db-dev.py <path-to-backup.sql.gz>")
    print(f"Or place backups under: {local_dir}")
    sys.exit(1)

remote_backup = f"{remote_tmp_dir}/{os.path.basename(backup_path)}"
print(f"Ensuring remote directory {remote_tmp_dir} exists ...")
subprocess.run(['ssh', '-i', ssh_key, f'{ssh_user}@{ip_address}', f'mkdir -p {remote_tmp_dir}'], check=True)

print(f"Uploading {backup_path} to {ip_address}:{remote_backup} ...")
subprocess.run(['scp', '-i', ssh_key, backup_path, f'{ssh_user}@{ip_address}:{remote_backup}'], check=True)

print("Restoring database on server (this may take a while)...")
restore_cmd = (
    f"sudo sh -lc \"gunzip -c {remote_backup} | mysql --binary-mode=1 --defaults-extra-file=/etc/mysql/debian.cnf {db_name}\""
)
subprocess.run(['ssh', '-i', ssh_key, f'{ssh_user}@{ip_address}', restore_cmd], check=True)

print("Restore completed.")
