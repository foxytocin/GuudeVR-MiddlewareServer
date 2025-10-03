# import getpass
# import os

import getpass
import time
from libcloud.compute.providers import get_driver
from libcloud.compute.types import Provider

# Please use 1-29 for X in the following variable to specify your group number. (will be used for the username,
# project etc., as coordinated in the lab sessions)

# https://developers.digitalocean.com/documentation/metadata/
# https://developers.digitalocean.com/documentation/metadata/#floating_ip-index

# https://h-da.cloud/dashboard/auth/login/?next=/dashboard/

# web service endpoint of the private cloud infrastructure
auth_url = 'https://h-da.cloud:13000' # 'https://private-cloud.informatik.hs-fulda.de:5000'
auth_username = 'hda11173'  # your username in OpenStack
project_name = 'guudevr' # your project in OpenStack
project_network = 'guudevr-network' # A network in the project the started instance will be attached to

# The image to look for and use for the started instance
ubuntu_image_name = "Ubuntu 22.04 LTS (Jammy Jellyfish) Cloud Image"

# The public key to be used for SSH connection, please make sure, that you have the corresponding private key
# id_rsa.pub should look like this (standard sshd pubkey format):
# ssh-rsa AAAAB3NzaC1yc2EAAAABIwAAAQEAw+J...F3w2mleybgT1w== user@HOSTNAME
keypair_name = 'OpenStack'
pub_key_file = '~/.ssh/OpenStack.pub'

flavor_name = 'm1.medium'


# default region
region_name = 'eu-central'
domain_name = "h-da.de" # domain to use, "default" for local accounts, "h-da.de" for RZ LDAP, e.g., using hdaXXXXX as auth_username


def main():
    ###########################################################################
    #
    # get credentials
    #
    ###########################################################################

    # if "OS_PASSWORD" in os.environ:
    #     auth_password = os.environ["OS_PASSWORD"]
    # else:
    #     auth_password = getpass.getpass("Enter your OpenStack password:")
    auth_password = getpass.getpass("Enter your OpenStack password:")


    ###########################################################################
    #
    # create connection
    #
    ###########################################################################
    provider = get_driver(Provider.OPENSTACK)
    conn = provider(auth_username,
                    auth_password,
                    ex_force_auth_url=auth_url,
                    ex_force_auth_version='3.x_password',
                    ex_tenant_name=project_name,
                    ex_force_service_region=region_name,
                    ex_domain_name=domain_name
                    )


    ###########################################################################
    #
    # get image, flavor, network for instance creation
    #
    ###########################################################################
    images = conn.list_images()
    image = ''
    for img in images:
        print(img.name)
        if img.name == ubuntu_image_name:
            image = img

    flavors = conn.list_sizes()
    flavor = ''
    for flav in flavors:
        print(flav.name)
        if flav.name == flavor_name:
            flavor = conn.ex_get_size(flav.id)

    networks = conn.ex_list_networks()
    network = ''
    for net in networks:
        print(net.name)
        if net.name == project_network:
            network = net


    ###########################################################################
    #
    # create keypair dependency
    #
    ###########################################################################
    print('Checking for existing SSH key pair...')
    keypair_exists = False
    for keypair in conn.list_key_pairs():
        if keypair.name == keypair_name:
            keypair_exists = True

    if keypair_exists:
        print('Keypair ' + keypair_name + ' already exists. Skipping import.')
    else:
        print('adding keypair...')
        conn.import_key_pair_from_file(keypair_name, pub_key_file)

    for keypair in conn.list_key_pairs():
        print(keypair)


   ###########################################################################
    #
    # clean up resources from previous demos
    #
    ###########################################################################
    # destroy running demo instances
    for instance in conn.list_nodes():
        if instance.name in ['guudevr-server-dev', 'guudevr-client']:
            print('Destroying Instance: %s' % instance.name)
            conn.destroy_node(instance)

    # wait until all nodes are destroyed to be able to remove depended security groups
    nodes_still_running = True
    while nodes_still_running:
        nodes_still_running = False
        time.sleep(3)
        instances = conn.list_nodes()
        for instance in instances:
            # if we see any demo instances still running continue to wait for them to stop
            if instance.name in ['guudevr-server-dev', 'guudevr-client',]:
                nodes_still_running = True
        print('There are still instances running, waiting for them to be destroyed...')

    # delete security groups
    for group in conn.ex_list_security_groups():
        if group.name in ['guudevr-dev']:
            print('Deleting security group: %s' % group.name)
            conn.ex_delete_security_group(group)


    ###########################################################################
    #
    # create security group dependency
    #
    ###########################################################################
    print('Checking for existing security group...')
    security_group_name = 'guudevr-dev'
    security_group_exists = False
    all_in_one_security_group = ''
    for security_group in conn.ex_list_security_groups():
        if security_group.name == security_group_name:
            all_in_one_security_group = security_group
            security_group_exists = True

    if security_group_exists:
        print('Security Group ' + all_in_one_security_group.name + ' already exists. Skipping creation.')
    else:
        all_in_one_security_group = conn.ex_create_security_group(security_group_name, 'network access for all-in-one application')
        conn.ex_create_security_group_rule(all_in_one_security_group, 'TCP', 80, 80)
        conn.ex_create_security_group_rule(all_in_one_security_group, 'TCP', 3000, 3000)
        conn.ex_create_security_group_rule(all_in_one_security_group, 'TCP', 22, 22)
        conn.ex_create_security_group_rule(all_in_one_security_group, 'TCP', 443, 443)

    for security_group in conn.ex_list_security_groups():
        print(security_group)


    ###########################################################################
    #
    # get floating ip helper function
    #
    ###########################################################################
    def get_floating_ip(connection):
        """A helper function to re-use available Floating IPs"""
        unused_floating_ip = None
        for float_ip in connection.ex_list_floating_ips():
            if not float_ip.node_id:
                unused_floating_ip = float_ip
                break
        if not unused_floating_ip:
            pool = connection.ex_list_floating_ip_pools()[0]
            unused_floating_ip = pool.create_floating_ip()
        return unused_floating_ip


    ###########################################################################
    #
    # create server (worker) instance
    #
    ###########################################################################
    userdata = '''#!/usr/bin/env bash
        curl -L -s https://raw.githubusercontent.com/foxytocin/GuudeVR/refs/heads/main/install_scripts/install.sh?token=GHSAT0AAAAAADLXGS4W7QT6QHCQTARW2BSU2HAMOQQ | bash -s -- \
        -i node -i mysql -i server -i apache -i ssl
    '''

    print('Checking for existing instance...')
    instance_name = 'guudevr-server-dev'
    instance_exists = False
    testing_instance = ''
    for instance in conn.list_nodes():
        if instance.name == instance_name:
            testing_instance = instance
            instance_exists = True

    if instance_exists:
        print('Instance ' + testing_instance.name + ' already exists. Skipping creation.')
    else:
        print('Starting new ' + instance_name + ' instance and wait until it is running...')
        testing_instance = conn.create_node(name=instance_name,
                                            image=image,
                                            size=flavor,
                                            networks=[network],
                                            ex_keyname=keypair_name,
                                            ex_userdata=userdata,
                                            ex_security_groups=[all_in_one_security_group])
        conn.wait_until_running(nodes=[testing_instance], timeout=120, ssh_interface='private_ips')

    ###########################################################################
    #
    # assign all-in-one instance floating ip
    #
    ###########################################################################

    private_ip = None
    if len(testing_instance.private_ips):
        private_ip = testing_instance.private_ips[0]
        print('Private IP found: {}'.format(private_ip))

    public_ip = None
    if len(testing_instance.public_ips):
        public_ip = testing_instance.public_ips[0]
        print('Public IP found: {}'.format(public_ip))

    print('Checking for unused Floating IP...')
    unused_floating_ip = None
    for floating_ip in conn.ex_list_floating_ips():
        if not floating_ip.node_id:
            unused_floating_ip = floating_ip
            break

    if not unused_floating_ip and len(conn.ex_list_floating_ip_pools()):
        pool = conn.ex_list_floating_ip_pools()[0]
        print('Allocating new Floating IP from pool: {}'.format(pool))
        unused_floating_ip = pool.create_floating_ip()

    if public_ip:
        print('Instance ' + testing_instance.name + ' already has a public ip. Skipping attachment.')
    elif unused_floating_ip:
        conn.ex_attach_floating_ip_to_node(testing_instance, unused_floating_ip)

    actual_ip_address = None
    if public_ip:
        actual_ip_address = public_ip
    elif unused_floating_ip:
        actual_ip_address = unused_floating_ip.ip_address
    elif private_ip:
        actual_ip_address = private_ip


    print('The GuudeVR-MiddlewareServer will be deployed to http://{}:3000'.format(actual_ip_address))


if __name__ == '__main__':
    main()