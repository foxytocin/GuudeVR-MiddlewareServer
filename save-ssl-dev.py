import subprocess
import os

ip_address = 'SERVER_IP_REDACTED'
subfix = 'dev'

# Get the path of the current script
script_dir = os.path.dirname(os.path.realpath(__file__))

# Append the filename to the script path
local_path = os.path.join(script_dir, 'ssl-backups')

# Create directory if it doesn't exist
if not os.path.exists(local_path):
    os.makedirs(local_path)


# letsencrypt
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo tar czf /tmp/letsencrypt-backup-{subfix}.tar.gz -C /etc/letsencrypt .'])
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}:/tmp/letsencrypt-backup-{subfix}.tar.gz', local_path])

# sites-available
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo tar czf /tmp/apache2-sites-available-backup-{subfix}.tar.gz -C /etc/apache2/sites-available .'])
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}:/tmp/apache2-sites-available-backup-{subfix}.tar.gz', local_path])

# sites-enabled
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo tar czf /tmp/apache2-sites-enabled-backup-{subfix}.tar.gz -C /etc/apache2/sites-enabled .'])
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}:/tmp/apache2-sites-enabled-backup-{subfix}.tar.gz', local_path])