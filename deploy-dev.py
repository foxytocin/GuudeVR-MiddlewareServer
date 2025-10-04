#!/usr/bin/env python3
# LibCloud deploy with full flow (hardcoded config), robust SG handling, idempotent node create
# - Löscht vorhandene VM gleichen Namens vorab (wartet bis wirklich entfernt)
# - Security Group+Port-Regeln (robust für Objekt/Dict)
# - Netzwerk, Keypair
# - optional Floating IP
# - lädt lokales install.sh + lokalen PRIVATEN Deploy-Key (~/.ssh/OpenStack) in $HOME des SSH-Users
# - startet install.sh sicher mit sudo und loggt nach /var/log/guudevr-install.log

from pathlib import Path
from datetime import datetime
import time

from libcloud.compute.types import Provider
from libcloud.compute.providers import get_driver
from libcloud.compute.deployment import ScriptDeployment, FileDeployment, MultiStepDeployment
from libcloud.common.types import InvalidCredsError

def ts(msg):  # timestamped print
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)


# ================================
# CONFIG –> HIER DEINE WERTE PFLEGEN
# ================================
CONFIG = {
    "auth": {
        "auth_url": "https://h-da.cloud:13000",
        "username": "hda11173",
        "password": "V]dy(Z%6W/MZW<\"Zcw",
        "project_name": "guudevr",
        "user_domain_name": "h-da.de",
        "project_domain_name": "h-da.de",
        "region": "eu-central",
    },
    "node": {
        "name":    "guudevr-dev",
        "image":   "Ubuntu 22.04 LTS (Jammy Jellyfish) Cloud Image",   # Name oder ID
        "flavor":  "m1.medium",             # Name oder ID
        "network": "guudevr-network",       # Name oder ID
        "keypair": "OpenStack",             # OpenStack Keypair (PUBLIC key)
    },
    "security": {
        "secgroup": "guudevr-sg",
        "create_if_missing": True,
        "open_ports": [22, 80, 443, 3000, 3306],  # TCP ingress 0.0.0.0/0
    },
    "floating_ip": {
        "enabled": True,                                      # False => komplett überspringen
        "preferred_pools": ["Public-5", "Public", "public"],  # Reihenfolge beachten; leer => egal
    },
    "deploy": {
        "flags": "-i ssh -i server -i node -i mysql -i apache -i ssl",
        "ssh_user": "ubuntu",
        "ssh_key": str(Path.home() / ".ssh" / "OpenStack"),  # LOKALER privater Deploy-Key
        "install": str(Path.cwd() / "install.sh"),           # lokales install.sh
        "remote_log": "/var/log/guudevr-install.log",        # Server-Logdatei
        "remote_install_path": None, 
    },
}

# ================================


def _driver():
    a = CONFIG["auth"]
    OpenStack = get_driver(Provider.OPENSTACK)

    auth_url = a["auth_url"]
    region = a.get("region")

    app_id = a.get("app_cred_id")
    app_secret = a.get("app_cred_secret")
    if app_id and app_secret:
        ts(f"Auth: application credentials gegen {auth_url}")
        return OpenStack(
            app_id, app_secret,
            ex_force_auth_url=auth_url,
            ex_force_auth_version="3.x_appcred",
            ex_tenant_name=a["project_name"],
            ex_force_service_region=region,
        )

    ts(f"Auth: username/password gegen {auth_url}")
    return OpenStack(
        a["username"], a["password"],
        ex_force_auth_url=auth_url,
        ex_force_auth_version="3.x_password",
        ex_tenant_name=a["project_name"],
        ex_force_service_region=region,
        ex_domain_name=a["user_domain_name"],
        ex_tenant_domain_name=a["project_domain_name"],
    )

def _val(x, *names):
    """Lies Feld/Attribut aus Objekt oder dict."""
    if isinstance(x, dict):
        for n in names:
            if n in x:
                return x[n]
        return None
    for n in names:
        if hasattr(x, n):
            return getattr(x, n)
    return None

def _is_fip_free(fip):
    """Bestimme robust, ob Floating IP frei ist (OpenStack variiert je nach Treiberversion)."""
    status = (_val(fip, "status") or "").upper()
    node_id = _val(fip, "node_id", "instance_id")
    port_id = _val(fip, "port_id")
    fixed_ip = _val(fip, "fixed_ip_address", "fixed_ip")
    attached = _val(fip, "attached")
    # viele Clouds markieren freie IPs mit DOWN/AVAILABLE, außerdem ohne Zuordnung/Port
    if status in ("DOWN", "AVAILABLE"):
        return True
    if attached is False:
        return True
    if not any([node_id, port_id, fixed_ip]):
        return True
    return False

def _pool_name(pool):
    return _val(pool, "name", "pool", "id")

def _ip_addr(fip):
    return _val(fip, "ip_address", "address", "floating_ip_address", "ip")

def _find_free_fip(driver, preferred_pools=None):
    """Suche vorhandene, *freie* Floating IP – optional zuerst in preferred_pools."""
    fips = driver.ex_list_floating_ips()
    if preferred_pools:
        # zuerst aus bevorzugten Pools
        for p in preferred_pools:
            for f in fips:
                if _is_fip_free(f) and (_pool_name(f) == p or _val(f, "pool") == p):
                    return f
    # sonst irgendeine freie
    for f in fips:
        if _is_fip_free(f):
            return f
    return None

def _allocate_fip(driver, preferred_pools=None):
    """Lege neue Floating-IP an – versuche bevorzugte Pools; sonst erste verfügbare."""
    pools = driver.ex_list_floating_ip_pools()
    tried = []
    # sortiere: bevorzugte Pools zuerst
    ordered = []
    if preferred_pools:
        for want in preferred_pools:
            for p in pools:
                if _pool_name(p) == want:
                    ordered.append(p)
        # Rest anhängen (die noch nicht in preferred)
        for p in pools:
            if p not in ordered:
                ordered.append(p)
    else:
        ordered = pools

    last_err = None
    for p in ordered:
        name = _pool_name(p)
        tried.append(name)
        try:
            return driver.ex_create_floating_ip(pool=name)
        except Exception as e:
            last_err = e
            continue
    raise SystemExit(f"Keine Floating-IP verfügbar (Pools versucht: {', '.join(tried)}; letzter Fehler: {last_err})")

def _ensure_fip_attached(driver, node, preferred_pools=None):
    """Nimm freie FIP oder allokiere neue; dann an Node hängen. Gibt IP-String zurück."""
    # 1) vorhandene freie IP suchen
    fip = _find_free_fip(driver, preferred_pools=preferred_pools)
    if not fip:
        # 2) neue IP anfordern
        fip = _allocate_fip(driver, preferred_pools=preferred_pools)

    # 3) anhängen
    driver.ex_attach_floating_ip_to_node(node, fip)
    return _ip_addr(fip) or "(unknown)"

def _find_by_name_or_id(items, value):
    for x in items:
        name = getattr(x, "name", None)
        _id  = getattr(x, "id", None)
        if name == value or _id == value:
            return x
        if isinstance(x, dict) and (x.get("name") == value or x.get("id") == value):
            return x
    return None


def _get(obj_or_dict, *keys):
    if isinstance(obj_or_dict, dict):
        for k in keys:
            if k in obj_or_dict:
                return obj_or_dict[k]
        return None
    for k in keys:
        if hasattr(obj_or_dict, k):
            return getattr(obj_or_dict, k)
    return None


def _rule_key(rule):
    proto = (_get(rule, "ip_protocol", "protocol") or "tcp")
    fp = _get(rule, "from_port", "fromPort", "from_port_range", "fromPortRange")
    tp = _get(rule, "to_port",   "toPort",   "to_port_range",   "toPortRange")
    cidr = _get(rule, "cidr", "ip_range", "cidr_ip", "range", "ipRange")
    if isinstance(cidr, dict):
        cidr = cidr.get("cidr") or cidr.get("address") or cidr.get("ip")
    try: fp = int(fp)
    except Exception: fp = -1
    try: tp = int(tp)
    except Exception: tp = -1
    if not cidr: cidr = "0.0.0.0/0"
    return (proto, fp, tp, cidr)


def _get_or_create_secgroup(driver, name, ports, create_if_missing=True):
    ts(f"Security Group prüfen/erstellen: {name}")
    sgs = driver.ex_list_security_groups()
    sg = None
    for g in sgs:
        g_name = _get(g, "name")
        g_id   = _get(g, "id")
        if g_name == name or g_id == name:
            sg = g
            break

    if not sg:
        if not create_if_missing:
            raise SystemExit(f"Security group '{name}' not found and creation disabled.")
        ts(f"→ Security Group fehlt. Erstelle '{name}' …")
        sg = driver.ex_create_security_group(name=name, description="GuudeVR auto SG")

    rules = _get(sg, "rules") or []
    if not rules:
        try:
            rules = driver.ex_list_security_group_rules(sg)
        except Exception:
            rules = []
    existing = {_rule_key(r) for r in rules}

    for p in ports:
        desired = ("tcp", int(p), int(p), "0.0.0.0/0")
        if desired not in existing:
            ts(f"→ Regel öffnen: TCP {p}")
            try:
                driver.ex_create_security_group_rule(
                    sg, ip_protocol="tcp", from_port=int(p), to_port=int(p),
                    cidr="0.0.0.0/0", direction="ingress"
                )
            except TypeError:
                driver.ex_create_security_group_rule(
                    sg, ip_protocol="tcp", from_port=int(p), to_port=int(p),
                    cidr="0.0.0.0/0"
                )
    return sg


def _delete_existing_node_by_name(driver, name, timeout=600):
    nodes = driver.list_nodes()
    target = None
    for n in nodes:
        if getattr(n, "name", None) == name:
            target = n
            break
    if not target:
        return

    ts(f"Vorhandene VM '{name}' gefunden → Löschen …")
    # Floating IPs ggf. automatisch vom Treiber mit entfernt; ansonsten ignorieren
    driver.destroy_node(target)

    # Warten bis sie wirklich weg ist
    start = time.time()
    while time.time() - start < timeout:
        time.sleep(5)
        nodes = driver.list_nodes()
        if not any(getattr(n, "name", None) == name for n in nodes):
            ts(f"VM '{name}' erfolgreich gelöscht.")
            return
    raise SystemExit(f"Löschen der VM '{name}' hat das Timeout überschritten.")


def main():
    try:
        drv = _driver()
    except InvalidCredsError:
        raise SystemExit(
            "InvalidCredsError: Prüfe CONFIG['auth']:\n"
            "  - auth_url (exakt /v3)\n"
            "  - username/password ODER app_cred_id/app_cred_secret\n"
            "  - project_name, user_domain_name, project_domain_name\n"
            "  - region\n"
        )

    n = CONFIG["node"]
    d = CONFIG["deploy"]

    # Idempotenz: alte VM löschen
    _delete_existing_node_by_name(drv, n["name"])

    ts("Ressourcen auflösen (Images/Sizes/Networks) …")
    image   = _find_by_name_or_id(drv.list_images(),      n["image"])
    size    = _find_by_name_or_id(drv.list_sizes(),       n["flavor"])
    network = _find_by_name_or_id(drv.ex_list_networks(), n["network"])
    if not image:   raise SystemExit(f"Image not found: {n['image']}")
    if not size:    raise SystemExit(f"Flavor not found: {n['flavor']}")
    if not network: raise SystemExit(f"Network not found: {n['network']}")

    s = CONFIG["security"]
    sg = _get_or_create_secgroup(drv, s["secgroup"], s["open_ports"], create_if_missing=s["create_if_missing"])
    sg_name = _get(sg, "name") or s["secgroup"]
    sg_obj = None
    for g in drv.ex_list_security_groups():
        if _get(g, "name") == sg_name:
            sg_obj = g
            break
    if sg_obj is None:
        raise SystemExit(f"Security group object not found for '{sg_name}'")

    install_path = Path(d["install"])
    local_private_key = Path(d["ssh_key"])
    if not install_path.exists():
        raise SystemExit(f"install.sh not found: {install_path}")
    if not local_private_key.exists():
        raise SystemExit(f"LOCAL private key not found: {local_private_key}")

    ssh_user = d["ssh_user"]
    remote_install = d["remote_install_path"] or f"/home/{ssh_user}/install.sh"
    remote_key = f"/home/{ssh_user}/.ssh/OpenStack"
    remote_log = d["remote_log"]

    ts("Deployment-Steps vorbereiten (Dateien hochladen + Rechte setzen) …")
    # Upload ins HOME des Users (hier haben wir sicher Schreibrechte)
    fd_install = FileDeployment(str(install_path), target=remote_install)
    fd_privkey = FileDeployment(str(local_private_key), target=remote_key)

    # Rechte + known_hosts + Logdatei + Start
    sd_permissions = ScriptDeployment(f"""set -e
    install -d -m 700 -o {ssh_user} -g {ssh_user} /home/{ssh_user}/.ssh
    # privater Key absichern
    chmod 600 {remote_key}
    chown {ssh_user}:{ssh_user} {remote_key}

    # known_hosts für GitHub
    ssh-keyscan -t rsa,ecdsa,ed25519 github.com >> /home/{ssh_user}/.ssh/known_hosts || true
    chmod 644 /home/{ssh_user}/.ssh/known_hosts
    chown {ssh_user}:{ssh_user} /home/{ssh_user}/.ssh/known_hosts

    # Installer ausführbar
    chmod 755 {remote_install}

    # LOGDATEI UNTER /var/log MIT ROOT-RECHTEN ANLEGEN
    sudo sh -lc "touch {remote_log} && chmod 644 {remote_log}"

    echo "===== $(date -Is) START {remote_install} {d['flags']} =====" | sudo tee -a {remote_log} >/dev/null
    """)

    sd_run = ScriptDeployment(f"""set -e
    set -o pipefail
    sudo bash -lc '
    # geeignetes Konsolen-Gerät ermitteln (je nach Cloud /dev/console oder /dev/ttyS0)
    SERIAL_DEV="/dev/console"
    [ -w /dev/ttyS0 ] && SERIAL_DEV="/dev/ttyS0"

    echo "===== $(date -Is) START {remote_install} {d['flags']} =====" \
        | tee -a {remote_log} "$SERIAL_DEV" > /dev/null

    bash -x {remote_install} {d['flags']} 2>&1 \
        | tee -a {remote_log} "$SERIAL_DEV" > /dev/null

    echo "===== $(date -Is) END install =====" \
        | tee -a {remote_log} "$SERIAL_DEV" > /dev/null
    '
    """)

    msd = MultiStepDeployment([fd_install, fd_privkey, sd_permissions, sd_run])

    ts("VM wird erstellt & Deployment gestartet …")
    node = drv.deploy_node(
        name=n["name"],
        image=image,
        size=size,
        networks=[network],
        ex_keyname=n["keypair"],
        ex_security_groups=[sg_obj],
        deploy=msd,
        ssh_username=ssh_user,
        ssh_key=str(local_private_key),
        timeout=3600,
    )
    ts(f"VM bereit: {node.name} ({node.id})")

    fi_cfg = CONFIG["floating_ip"]
    if fi_cfg.get("enabled", True):
        try:
            ts("Floating IP: freie IP suchen oder neue anfordern …")
            ip = _ensure_fip_attached(drv, node, preferred_pools=fi_cfg.get("preferred_pools"))
            ts(f"Floating IP zugewiesen: {ip}")
        except Exception as e:
            ts(f"[WARN] Floating IP konnte nicht zugewiesen werden: {e}")
            
    ts("Deployment abgeschlossen.")
    ts(f"Server-Log ansehen: sudo tail -F {remote_log}")
    ts("Cloud-Init-Log (Ubuntu Images): sudo tail -F /var/log/cloud-init-output.log")

if __name__ == "__main__":
    main()