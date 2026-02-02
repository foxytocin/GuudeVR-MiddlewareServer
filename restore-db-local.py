#!/usr/bin/env python3
"""
Restore a local MySQL database from a backup file contained in ./db-backups.
The script mirrors restore-db-dev.py but targets the local database that the
app uses via DATABASE_URL (env var or .env file fallback).
"""
import os
import subprocess
import sys
from typing import Optional
from urllib.parse import urlparse, unquote


SCRIPT_DIR = os.path.dirname(os.path.realpath(__file__))
BACKUP_DIR = os.path.join(SCRIPT_DIR, 'db-backups')


def load_database_url() -> str:
    """Return DATABASE_URL from environment or a local .env file."""
    value = os.environ.get('DATABASE_URL')
    if value:
        return value

    env_path = os.path.join(SCRIPT_DIR, '.env')
    if os.path.isfile(env_path):
        with open(env_path, 'r', encoding='utf-8') as env_file:
            for raw_line in env_file:
                line = raw_line.strip()
                if not line or line.startswith('#'):
                    continue
                if line.startswith('DATABASE_URL'):
                    _, _, remainder = line.partition('=')
                    return remainder.strip().strip('"').strip("'")

    raise SystemExit(
        "DATABASE_URL is not set. Export it or place it inside a local .env file."
    )


def parse_database_url(url: str) -> dict:
    """Parse MySQL connection parameters from a Prisma-style URL."""
    parsed = urlparse(url)
    if not parsed.scheme.startswith('mysql'):
        raise SystemExit(f"Unsupported DATABASE_URL scheme: {parsed.scheme}")

    db_name = parsed.path.lstrip('/')
    if not db_name:
        raise SystemExit("DATABASE_URL is missing the database name.")

    return {
        'host': parsed.hostname or 'localhost',
        'port': str(parsed.port or 3306),
        'user': unquote(parsed.username or 'root'),
        'password': unquote(parsed.password) if parsed.password else None,
        'database': db_name,
    }


def locate_backup(path_arg: Optional[str]) -> str:
    """Select a backup file either via CLI arg or by picking the newest in db-backups."""
    if path_arg:
        if not os.path.isfile(path_arg):
            raise SystemExit(f"Backup file not found: {path_arg}")
        return path_arg

    if not os.path.isdir(BACKUP_DIR):
        raise SystemExit("No db-backups directory found. Provide a backup file path.")

    candidates = [
        os.path.join(BACKUP_DIR, name)
        for name in os.listdir(BACKUP_DIR)
        if name.endswith(('.sql', '.sql.gz'))
    ]
    if not candidates:
        raise SystemExit("No backup files detected in db-backups/. Provide a file path.")

    candidates.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    return candidates[0]


def run_restore(backup_path: str, conn: dict) -> None:
    """Stream the backup into the local MySQL instance."""
    print(f"Restoring backup {backup_path} into database {conn['database']} ...")

    reader_cmd = ['gunzip', '-c', backup_path] if backup_path.endswith('.gz') else ['cat', backup_path]
    mysql_cmd = [
        'mysql',
        '--binary-mode=1',  # required for raw BLOB restores (images)
        '-h',
        conn['host'],
        '-P',
        conn['port'],
        '-u',
        conn['user'],
        conn['database'],
    ]

    env = os.environ.copy()
    if conn['password']:
        env['MYSQL_PWD'] = conn['password']

    reader = subprocess.Popen(reader_cmd, stdout=subprocess.PIPE)
    try:
        restore = subprocess.Popen(mysql_cmd, stdin=reader.stdout, env=env)
    finally:
        if reader.stdout:
            reader.stdout.close()

    reader_return = reader.wait()
    restore_return = restore.wait()

    if reader_return != 0:
        raise SystemExit(f"Backup read command failed with exit code {reader_return}.")
    if restore_return != 0:
        raise SystemExit(f"mysql restore command failed with exit code {restore_return}.")

    print("Restore completed successfully.")


def main() -> None:
    backup_path = locate_backup(sys.argv[1] if len(sys.argv) > 1 else None)
    db_url = load_database_url()
    conn = parse_database_url(db_url)
    run_restore(backup_path, conn)


if __name__ == '__main__':
    main()
