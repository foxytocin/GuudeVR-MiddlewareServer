import subprocess
import os

ip_address = 'SERVER_IP_REDACTED'
subfix = 'dev'

# Get the path of the current script
script_dir = os.path.dirname(os.path.realpath(__file__))

# Append the filename to the script path
local_path = os.path.join(script_dir, 'ssl-backups')

# letsencrypt
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', os.path.join(local_path, f'letsencrypt-backup-{subfix}.tar.gz'), f'ubuntu@{ip_address}:/tmp'])
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo mkdir -p /etc/letsencrypt && sudo tar xzf /tmp/letsencrypt-backup-{subfix}.tar.gz -C /etc/letsencrypt'])

# sites-available
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', os.path.join(local_path, f'apache2-sites-available-backup-{subfix}.tar.gz'), f'ubuntu@{ip_address}:/tmp'])
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo mkdir -p /etc/apache2/sites-available && sudo tar xzf /tmp/apache2-sites-available-backup-{subfix}.tar.gz -C /etc/apache2/sites-available'])

# sites-enabled
subprocess.run(['scp', '-i', '~/.ssh/OpenStack', os.path.join(local_path, f'apache2-sites-enabled-backup-{subfix}.tar.gz'), f'ubuntu@{ip_address}:/tmp'])
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', f'sudo mkdir -p /etc/apache2/sites-enabled && sudo tar xzf /tmp/apache2-sites-enabled-backup-{subfix}.tar.gz -C /etc/apache2/sites-enabled'])

# Restart Apache on the server
subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', 'sudo service apache2 restart'])