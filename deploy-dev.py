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
import socket
import os

from libcloud.compute.types import Provider
from libcloud.compute.providers import get_driver
from libcloud.compute.ssh import ParamikoSSHClient

def _load_env_file(path):
    env_path = Path(path)
    if not env_path.exists():
        return
    for raw_line in env_path.read_text().splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip("\"'")
        if key and key not in os.environ:
            os.environ[key] = value

def _require_env(key):
    value = os.environ.get(key, "").strip()
    if not value:
        raise SystemExit(f"Pflichtvariable fehlt: {key} (in lokaler .env oder Prozess-ENV setzen).")
    return value

def _env_bool(key, default=True):
    value = os.environ.get(key)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}

_load_env_file(Path(__file__).with_name(".env"))

# -----------------------------------------------------------------------------
# Konfiguration (OpenStack-Auth aus lokaler .env / Prozess-ENV)
# -----------------------------------------------------------------------------
CONFIG = {
    "openstack": {
        "auth_url": _require_env("OPENSTACK_AUTH_URL"),
        "username": _require_env("OPENSTACK_USERNAME"),
        "password": _require_env("OPENSTACK_PASSWORD"),
        "project_name": _require_env("OPENSTACK_PROJECT_NAME"),
        "user_domain_name": _require_env("OPENSTACK_USER_DOMAIN_NAME"),
        "project_domain_name": _require_env("OPENSTACK_PROJECT_DOMAIN_NAME"),
        "region": _require_env("OPENSTACK_REGION"),
        "verify_ssl": _env_bool("OPENSTACK_VERIFY_SSL", True),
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
        "preferred_pools": ["public-5", "Public", "public"],
    },
    "deploy": {
        "ssh_user": "ubuntu",
        "ssh_key_private_local": str(Path.home() / ".ssh" / "OpenStack"),  # privater Key zum DEPLYEN
        "install_script_local":  str(Path(__file__).with_name("install.sh")),
        "deploy_env_local": str(Path(__file__).with_name(".env.deploy")),
        "remote_log": "/var/log/guudevr-install.log",
        # SSL vorerst deaktiviert (Let's Encrypt Rate-Limit)
        "install_flags": ["python", "node", "mysql", "apache", "server"],
    },
}

# ------------------ Logging ------------------
def ts(msg, level="INFO"):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{now}] {msg}" if level == "INFO" else f"[{now}] [{level}] {msg}", flush=True)

def info(msg): ts(msg, "INFO")
def warn(msg): ts(msg, "WARN")
def err(msg):  ts(msg, "ERROR")

# ------------------ Helpers ------------------
def _driver_from_config(cfg):
    o = cfg["openstack"]
    OpenStack = get_driver(Provider.OPENSTACK)
    return OpenStack(
        o["username"], o["password"],
        ex_force_auth_url=o["auth_url"],
        ex_force_auth_version="3.x_password",
        ex_tenant_name=o["project_name"],
        ex_domain_name=o["user_domain_name"],
        ex_project_domain_name=o["project_domain_name"],
        ex_user_domain_name=o["user_domain_name"],
        ex_force_service_region=o["region"],
        ex_verify_ssl=o.get("verify_ssl", True),
    )

def _find_by_name_or_id(items, name_or_id):
    for it in items:
        iid = getattr(it, "id", None)
        nm  = getattr(it, "name", None)
        if name_or_id in (iid, nm):
            return it
    for it in items:
        nm  = getattr(it, "name", None)
        if nm and str(nm).strip().lower() == str(name_or_id).strip().lower():
            return it
    raise RuntimeError(f"Resource not found: {name_or_id}")

def _val(obj, *keys):
    if obj is None:
        return None
    for k in keys:
        if hasattr(obj, k):
            return getattr(obj, k)
        if isinstance(obj, dict) and k in obj:
            return obj[k]
    return None

def _pool_name(pool):
    return getattr(pool, "name", None) or _val(pool, "name") or str(pool)

def _upload_file(client, local_path, remote_path, mode="wb", chmod=None):
    path = Path(local_path)
    data = path.read_bytes() if "b" in mode else path.read_text()
    return client.put(remote_path, contents=data, chmod=chmod, mode=mode)

def _run_checked(client, cmd, desc=None):
    out, err, status = client.run(cmd)
    if status != 0:
        message = desc or cmd
        raise RuntimeError(
            f"Remote command fehlgeschlagen ({message}, exit={status}): {err or out}"
        )
    return out, err

def _connect_ssh(ip, ssh_user, keyfile):
    try:
        client = ParamikoSSHClient(
            hostname=ip,
            port=22,
            username=ssh_user,
            key_files=keyfile,
            timeout=20,
        )
        client.connect()
        # Test: einmal `uname -a` absetzen
        out, err, status = client.run("uname -a")
        if status != 0:
            raise RuntimeError(f"SSH-Befehl fehlgeschlagen: {err}")
        return client
    except Exception as e:
        raise SystemExit(f"SSH-Login mit {keyfile} auf {ip} fehlgeschlagen: {e}")
    
# ---------------- Security Group ---------------
def _ensure_secgroup_and_rules(drv, name, open_ports, create_if_missing=True):
    try:
        sgs = drv.ex_list_security_groups()
    except Exception:
        sgs = []
    sg = None
    for g in sgs:
        if getattr(g, "name", None) == name:
            sg = g
            break
    if not sg and create_if_missing:
        sg = drv.ex_create_security_group(name, "autocreated by deploy script")
    if not sg:
        raise RuntimeError(f"Security group '{name}' nicht gefunden")

    try:
        existing_rules = drv.ex_list_security_group_rules(sg)
    except Exception:
        existing_rules = []

    needed = set((int(p), "TCP", "0.0.0.0/0") for p in open_ports)
    have   = set()
    for r in existing_rules or []:
        proto = (_val(r, "protocol") or "TCP").upper()
        fromp = int(_val(r, "from_port", "port_range_min") or 0)
        top   = int(_val(r, "to_port", "port_range_max") or 0)
        cidr  = _val(r, "cidr", "remote_ip_prefix") or "0.0.0.0/0"
        if proto=="TCP" and fromp==top and (fromp, proto, cidr) in needed:
            have.add((fromp, proto, cidr))

    to_add = needed - have
    for (port, _, cidr) in sorted(to_add):
        try:
            drv.ex_create_security_group_rule(
                sg, ip_protocol="TCP", from_port=port, to_port=port, cidr=cidr
            )
        except Exception as e:
            msg = str(e)
            if "already exists" in msg or "Rule id is" in msg:
                info(f"Regel {port}/TCP existiert bereits.")
            else:
                warn(f"Konnte Regel {port}/TCP nicht anlegen: {e}")
    return sg

# ---------------- Floating IP ----------------
def _is_fip_free(fip):
    status = (_val(fip, "status") or "").upper()
    node_id = _val(fip, "node_id", "instance_id")
    port_id = _val(fip, "port_id")
    fixed_ip = _val(fip, "fixed_ip_address", "fixed_ip")
    attached = _val(fip, "attached")
    if status in ("DOWN", "AVAILABLE"):
        return True
    if attached is False:
        return True
    if not any([node_id, port_id, fixed_ip]):
        return True
    return False

def _find_free_fip(driver, preferred_pools=None):
    try:
        ips = driver.ex_list_floating_ips()
    except Exception:
        return None
    if not ips:
        return None
    if preferred_pools:
        def pool_weight(fip):
            pool = (_val(fip, "pool") or _val(fip, "floating_network") or "").lower()
            for i, p in enumerate(preferred_pools):
                if str(pool) == str(p).lower():
                    return i
            return len(preferred_pools)+1
        ips = sorted(ips, key=pool_weight)
    for ip in ips:
        if _is_fip_free(ip):
            return ip
    return None

def _allocate_fip(driver, preferred_pools=None):
    pools = driver.ex_list_floating_ip_pools()
    tried = []
    ordered = []
    if preferred_pools:
        for want in preferred_pools:
            for p in pools:
                if _pool_name(p) == want:
                    ordered.append(p)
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
            if hasattr(p, "create_floating_ip"):
                return p.create_floating_ip()
            try:
                return driver.ex_create_floating_ip(name)
            except TypeError:
                return driver.ex_create_floating_ip(pool=name)
        except Exception as e:
            last_err = e
            continue
    raise SystemExit(
        f"Keine Floating-IP verfügbar (Pools versucht: {', '.join(tried)}; letzter Fehler: {last_err})"
    )

def _node_current_fip(driver, node):
    try:
        fips = driver.ex_list_floating_ips()
    except Exception:
        fips = []
    node_id = getattr(node, "id", None)
    node_fixed_ips = set(getattr(node, "private_ips", []) or [])
    addrs = getattr(node, "extra", {}).get("addresses") if hasattr(node, "extra") else None
    if isinstance(addrs, dict):
        for nets in addrs.values():
            for entry in nets or []:
                ip = entry.get("addr") if isinstance(entry, dict) else None
                if ip:
                    node_fixed_ips.add(ip)
    for f in fips:
        if _val(f, "node_id", "instance_id") == node_id:
            return f
        if _val(f, "fixed_ip_address", "fixed_ip") in node_fixed_ips:
            return f
    for pip in getattr(node, "public_ips", []) or []:
        for f in fips:
            if _val(f, "ip_address", "floating_ip_address", "address") == pip:
                return f
    return None

def _wait_for_network_ready(drv, node, timeout=180, poll=3):
    ts("Auf Netzwerk/Private-IP warten …")
    start = time.time()
    while time.time() - start < timeout:
        node = drv.ex_get_node_details(node)
        if getattr(node, "private_ips", None):
            return node
        addrs = getattr(node, "extra", {}).get("addresses") if hasattr(node, "extra") else None
        if addrs:
            return node
        time.sleep(poll)
    raise TimeoutError("Private IP wurde nicht rechtzeitig zugewiesen.")


def _ensure_fip_attached(driver, node, preferred_pools=None, retries=10, sleep_s=3):
    existing = _node_current_fip(driver, node)
    if existing:
        return existing

    fip = _find_free_fip(driver, preferred_pools=preferred_pools)
    if not fip:
        fip = _allocate_fip(driver, preferred_pools=preferred_pools)

    ip_addr = _val(fip, "ip_address", "floating_ip_address", "address")
    last_err = None
    for _ in range(retries):
        try:
            # Attach versuchen
            try:
                driver.ex_attach_floating_ip_to_node(node, fip)
            except TypeError:
                driver.ex_attach_floating_ip_to_node(node, ip_addr)

            # Nach dem Attach warten, bis die IP wirklich am Node hängt
            for _ in range(10):
                node = driver.ex_get_node_details(node)
                all_pub = list(getattr(node, "public_ips", []) or [])
                if ip_addr and ip_addr in all_pub:
                    return fip
                time.sleep(2)
            return fip  # notfalls zurück, auch wenn noch nicht sichtbar
        except Exception as e:
            msg = str(e)
            if "already has a floating IP" in msg or "Cannot associate floating IP" in msg:
                exist = _node_current_fip(driver, node)
                if exist:
                    return exist
            last_err = e
            time.sleep(sleep_s)
    raise last_err


# --------------- Node lifecycle ---------------
def _delete_existing_node_by_name(drv, name):
    nodes = drv.list_nodes()
    for n in nodes:
        if getattr(n, "name", None) == name:
            ts(f"Bestehende VM '{name}' gefunden – lösche …")
            drv.destroy_node(n)
            for _ in range(60):
                time.sleep(2)
                if not any(getattr(x, "name", None)==name for x in drv.list_nodes()):
                    break
            break

def _wait_for_ssh(host, port=22, timeout=300, poll=3):
    ts("Auf SSH (22) warten …")
    start = time.time()
    while time.time() - start < timeout:
        try:
            with socket.create_connection((host, port), timeout=5):
                return
        except Exception as e:
            warn(f"SSH noch nicht erreichbar: {e}")
            time.sleep(poll)
    raise TimeoutError(f"SSH auf {host}:{port} nicht erreichbar.")

# --------------- Deployment (ohne deploy_node) ---------------
def _upload_and_run(ip, ssh_user, local_key_path, install_local, deploy_env_local, remote_log, install_flags=None):
    remote_home = f"/home/{ssh_user}"
    client = _connect_ssh(ip, ssh_user, local_key_path)

    # .ssh vorbereiten
    _run_checked(
        client,
        f"mkdir -p {remote_home}/.ssh && chmod 700 {remote_home}/.ssh",
        desc=".ssh vorbereiten",
    )

    # PRIVATEN Key hochladen (wie von dir gewünscht)
    remote_key_path = f"{remote_home}/.ssh/OpenStack"
    _upload_file(client, local_key_path, remote_key_path, mode="wb", chmod=0o600)
    _run_checked(
        client,
        f"chmod 600 {remote_key_path}",
        desc="Berechtigungen privater Schlüssel",
    )

    # install.sh hochladen + ausführen
    _upload_file(client, install_local, f"{remote_home}/install.sh", mode="w")
    _run_checked(
        client,
        f"chmod +x {remote_home}/install.sh",
        desc="install.sh ausführbar machen",
    )
    deploy_env_path = Path(deploy_env_local)
    if not deploy_env_path.exists():
        raise SystemExit(
            f"Deploy-ENV nicht gefunden: {deploy_env_path}. "
            f"Lege lokal eine .env.deploy an (siehe .env.deploy.example)."
        )
    remote_env_file = f"{remote_home}/.guudevr-deploy.env"
    _upload_file(client, deploy_env_path, remote_env_file, mode="w")
    _run_checked(
        client,
        f"chmod 600 {remote_env_file}",
        desc="Deploy-ENV Berechtigungen setzen",
    )

    # Log-Verzeichnis + Start
    remote_log_dir = Path(remote_log).parent.as_posix()
    flags = install_flags or []
    flags_str = "".join(f" -i {flag}" for flag in flags)

    run_cmd = (
        "sudo bash -lc 'set -euo pipefail; "
        f"mkdir -p {remote_log_dir}; "
        f"touch {remote_log}; "
        f"chown {ssh_user}:{ssh_user} {remote_log}; "
        f"trap \"rm -f {remote_env_file}\" EXIT; "
        "set -a; "
        f"source {remote_env_file}; "
        "set +a; "
        f"{remote_home}/install.sh{flags_str}'"
    )

    out, err = _run_checked(client, run_cmd, desc="install.sh ausführen")
    if out and out.strip():
        info(f"install.sh stdout (erste 500 Zeichen): {out.strip()[:500]}")
    if err and err.strip():
        warn(f"install.sh stderr (erste 500 Zeichen): {err.strip()[:500]}")

def main():
    ts("OpenStack-Driver initialisieren …")
    drv = _driver_from_config(CONFIG)

    n = CONFIG["node"]
    d = CONFIG["deploy"]

    _delete_existing_node_by_name(drv, n["name"])

    ts("Ressourcen auflösen (Images/Sizes/Networks) …")
    image   = _find_by_name_or_id(drv.list_images(),      n["image"])
    size    = _find_by_name_or_id(drv.list_sizes(),       n["flavor"])
    network = _find_by_name_or_id(drv.ex_list_networks(), n["network"])
    keypair = n["keypair"]

    ts("Security Group sicherstellen …")
    sg_obj = _ensure_secgroup_and_rules(
        drv,
        name=CONFIG["security"]["secgroup"],
        open_ports=CONFIG["security"]["open_ports"],
        create_if_missing=CONFIG["security"]["create_if_missing"],
    )

    ts("Node erstellen …")
    node = drv.create_node(
        name=n["name"], image=image, size=size,
        networks=[network], ex_keyname=keypair,
        ex_security_groups=[sg_obj],
    )

    # Netzwerk bereit?
    node = _wait_for_network_ready(drv, node, timeout=180, poll=3)

    # Floating IP (falls gewünscht)
    public_ip = None
    if CONFIG["floating_ip"]["enabled"]:
        ts("Floating IP: freie IP suchen oder neue anfordern …")
        try:
            fip = _ensure_fip_attached(
                drv, node,
                preferred_pools=CONFIG["floating_ip"]["preferred_pools"],
                retries=CONFIG["floating_ip"].get("attach_retries", 10),
                sleep_s=CONFIG["floating_ip"].get("attach_sleep_s", 3),
            )
            public_ip = _val(fip, "ip_address", "floating_ip_address", "address")
            if not public_ip:
                # noch mal node fragen
                node = drv.ex_get_node_details(node)
                if node.public_ips:
                    public_ip = node.public_ips[0]
            if not public_ip:
                raise SystemExit("Floating IP konnte zugewiesen werden, aber keine Adresse sichtbar.")
            ts(f"Floating IP zugewiesen: {public_ip}")
        except Exception as e:
            raise SystemExit(f"Floating IP konnte nicht zugewiesen werden: {e}")

    # Ziel-IP für SSH bestimmen
    ssh_target = public_ip or (node.public_ips[0] if node.public_ips else None)
    if not ssh_target:
        # notfalls private IP (nur wenn du aus dem gleichen Netz zugreifst)
        ssh_target = node.private_ips[0] if node.private_ips else None
    if not ssh_target:
        raise SystemExit("Keine erreichbare IP für SSH gefunden (weder public noch private).")

    ts("Deploy-Dateien übertragen & install.sh starten …")
    priv_key_local = Path(d["ssh_key_private_local"])
    install_local  = Path(d["install_script_local"])
    deploy_env_local = Path(d["deploy_env_local"])
    remote_log     = d["remote_log"]

    if not priv_key_local.exists():
        warn(f"Lokaler privater Schlüssel nicht gefunden: {priv_key_local}")
    if not install_local.exists():
        warn(f"Lokales install.sh nicht gefunden: {install_local}")
    if not deploy_env_local.exists():
        warn(f"Lokale Deploy-ENV nicht gefunden: {deploy_env_local}")

    _wait_for_ssh(ssh_target, 22, timeout=600, poll=5)
    _upload_and_run(
        ssh_target,
        d["ssh_user"],
        str(priv_key_local),
        str(install_local),
        str(deploy_env_local),
        remote_log,
        install_flags=d.get("install_flags"),
    )

    ts("Deployment abgeschlossen.")
    ts(f"Server-Log ansehen: sudo tail -F {remote_log}")
    ts("Cloud-Init-Log (Ubuntu Images): sudo tail -F /var/log/cloud-init-output.log")

if __name__ == "__main__":
    main()
