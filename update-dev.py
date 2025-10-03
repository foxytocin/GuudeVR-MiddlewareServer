import subprocess

ip_address = '141.100.233.97'
subfix = 'dev'
killService = 'npm run start';

subprocess.run(['ssh', '-i', '~/.ssh/OpenStack', f'ubuntu@{ip_address}', 'cd fuels-Web && sudo git pull && sudo npm i && sudo npm run build && sudo reboot'])