import subprocess

ip_address = 'SERVER_IP_REDACTED'
subfix = 'dev'
killService = 'npm run start';

subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', 'cd GuudeVR-MiddlewareServer && sudo git pull && sudo npm i && sudo npm run build && sudo reboot'])