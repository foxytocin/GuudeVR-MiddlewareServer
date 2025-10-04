#!/usr/bin/env python3
# LibCloud deploy with full flow preserved, plus private SSH repo clone support.
# - benutzt OpenStack (libcloud.compute.providers.get_driver(OPENSTACK))
# - nutzt/deckt Security Group ab (Ports öffnen), Netzwerk, Keypair
# - optional Floating IP
# - lädt lokales install.sh + lokalen PRIVATEN Deploy-Key (~/.ssh/OpenStack) hoch
# - startet dein install.sh mit Flags (z.B. -i ssh -i server -i node -i mysql -i apache -i ssl)

import argparse
from pathlib import Path

from libcloud.compute.types import Provider
from libcloud.compute.providers import get_driver
from libcloud.compute.deployment import ScriptDeployment, FileDeployment, MultiStepDeployment

def parse_args():
    ap = argparse.ArgumentParser()
    # Auth
    ap.add_argument("--auth-url", required=True)
    ap.add_argument("--username", required=True)
    ap.add_argument("--password", required=True)
    ap.add_argument("--project-name", required=True)
    ap.add_argument("--user-domain-name", default="Default")
    ap.add_argument("--project-domain-name", default="Default")
    ap.add_argument("--region", default=None)

    # Node params
    ap.add_argument("--name", required=True)
    ap.add_argument("--image", required=True)
    ap.add_argument("--flavor", required=True)
    ap.add_argument("--network", required=True)
    ap.add_argument("--keypair", required=True, help="OpenStack keypair name (public key injected)")

    # Security groups / Ports
    ap.add_argument("--secgroup", default="guudevr-sg", help="Security group name to use/create")
    ap.add_argument("--no-create-sg", action="store_true", help="Do not create security group if missing")
    ap.add_argument("--open-ports", default="22,80,443,3000,3306", help="Comma-separated TCP ports to open (ingress 0.0.0.0/0)")

    # Floating IP optional
    ap.add_argument("--fip-network", help="External network name for floating IP (optional)")

    # Deployment artifacts
    ap.add_argument("--flags", default="-i ssh -i server", help="Flags for install.sh (quoted string)")
    ap.add_argument("--ssh-user", default="ubuntu")
    ap.add_argument("--ssh-key", default=str(Path.home() / ".ssh" / "OpenStack"), help="LOCAL private key used by LibCloud to SSH & uploaded as GitHub deploy key")
    ap.add_argument("--install", default=str(Path.cwd() / "install.sh"), help="Path to local install.sh to upload")
    return ap.parse_args()

def get_driver_conn(args):
    OpenStack = get_driver(Provider.OPENSTACK)
    return OpenStack(
        args.username, args.password,
        ex_force_auth_url=args.auth_url,
        ex_force_auth_version='3.x_password',
        ex_tenant_name=args.project_name,
        ex_force_service_region=args.region,
        ex_domain_name=args.user_domain_name,
    )

def find_by_name_or_id(items, value):
    for x in items:
        if getattr(x, "name", None) == value or getattr(x, "id", None) == value:
            return x
    return None

def get_or_create_secgroup(driver, name, ports, create_if_missing=True):
    # Einige OpenStack-Backends liefern dicts für SGs; Libcloud stellt ex_* bereit.
    sgs = driver.ex_list_security_groups()
    sg = next((g for g in sgs if g.get("name") == name or g.get("id") == name), None)
    if not sg and not create_if_missing:
        raise SystemExit(f"Security group '{name}' not found and creation disabled (--no-create-sg).")
    if not sg:
        sg = driver.ex_create_security_group(name=name, description="GuudeVR auto SG")
    # Regeln prüfen/anlegen
    existing = driver.ex_list_security_group_rules(sg)
    existing_keys = {(r.get("ip_protocol"), r.get("from_port"), r.get("to_port"), r.get("cidr")) for r in existing}
    for p in ports:
        key = ("tcp", int(p), int(p), "0.0.0.0/0")
        if key not in existing_keys:
            driver.ex_create_security_group_rule(
                sg, ip_protocol="tcp",
                from_port=int(p), to_port=int(p),
                cidr="0.0.0.0/0", direction="ingress"
            )
    return sg

def main():
    args = parse_args()
    driver = get_driver_conn(args)

    # Ressourcen auflösen
    image = find_by_name_or_id(driver.list_images(), args.image)
    if not image:
        raise SystemExit(f"Image not found: {args.image}")
    size = find_by_name_or_id(driver.list_sizes(), args.flavor)
    if not size:
        raise SystemExit(f"Flavor not found: {args.flavor}")
    network = find_by_name_or_id(driver.ex_list_networks(), args.network)
    if not network:
        raise SystemExit(f"Network not found: {args.network}")

    # Security group vorbereiten
    ports = [p.strip() for p in args.open_ports.split(",") if p.strip()]
    sg = get_or_create_secgroup(driver, args.secgroup, ports, create_if_missing=(not args.no_create_sg))

    # Artefakte prüfen
    install_path = Path(args.install)
    if not install_path.exists():
        raise SystemExit(f"install.sh not found at {install_path}")
    local_private_key = Path(args.ssh_key)
    if not local_private_key.exists():
        raise SystemExit(f"LOCAL private key not found: {local_private_key}")

    # Deploy-Schritte: install.sh + privater Deploy-Key + run
    fd_install = FileDeployment(str(install_path), target="/usr/local/bin/install.sh", chmod="0755")
    fd_privkey = FileDeployment(str(local_private_key), target=f"/home/{args.ssh_user}/.ssh/OpenStack", chmod="0600")

    script = f"""set -e
install -d -m 700 -o {args.ssh_user} -g {args.ssh_user} /home/{args.ssh_user}/.ssh
chown {args.ssh_user}:{args.ssh_user} /home/{args.ssh_user}/.ssh/OpenStack
chmod 600 /home/{args.ssh_user}/.ssh/OpenStack
sudo -u {args.ssh_user} -H bash -lc "ssh-keyscan -t rsa,ecdsa,ed25519 github.com >> /home/{args.ssh_user}/.ssh/known_hosts || true"
chown {args.ssh_user}:{args.ssh_user} /home/{args.ssh_user}/.ssh/known_hosts
chmod 644 /home/{args.ssh_user}/.ssh/known_hosts

bash /usr/local/bin/install.sh {args.flags}
"""
    sd_run = ScriptDeployment(script)
    msd = MultiStepDeployment([fd_install, fd_privkey, sd_run])

    # Node provisionieren
    node = driver.deploy_node(
        name=args.name,
        image=image,
        size=size,
        networks=[network],
        ex_keyname=args.keypair,
        ex_security_groups=[args.secgroup],
        deploy=msd,
        ssh_username=args.ssh_user,
        ssh_key=str(local_private_key),  # LibCloud nutzt fürs SSH während Deployment
        timeout=1800,
    )
    print(f"Deployed node: {node.name} ({node.id})")

    # Optional Floating IP
    if args.fip_network:
        try:
            fip = driver.ex_create_floating_ip(pool=args.fip_network)
            driver.ex_attach_floating_ip_to_node(node, fip)
            ip = getattr(fip, 'ip_address', getattr(fip, 'address', ''))
            print(f"Attached floating IP {ip}")
        except Exception as e:
            print(f"[WARN] Floating IP failed: {e}")

if __name__ == "__main__":
    main()