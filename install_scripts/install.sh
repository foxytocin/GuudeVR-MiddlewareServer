#!/bin/bash

# Licensed under the Apache License, Version 2.0 (the "License"); you may
# not use this file except in compliance with the License. You may obtain
# a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
# WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
# License for the specific language governing permissions and limitations
# under the License.

if [[ -e /etc/os-release ]]; then

    # NOTE(berendt): support for CentOS/RHEL/openSUSE/SLES will be added in the future

    source /etc/os-release

    INSTALL_PYTHON=0
    INSTALL_NODE=0
    INSTALL_SERVER=0
    INSTALL_MYSQL=0
    INSTALL_SPACY=0
    INSTALL_APACHE=0
    REQUEST_CERTIFICATE=0
    PRODUCTION_SERVER=false
    DATABASE_URL='mysql://root@localhost:3306/guudevr'
    URL_DATABASE='mysql://ubuntu:ubuntu@localhost:3306/guudevr'
    URL_ENDPOINT='http://127.0.0.1'
    URL_MESSAGING='amqp://guest:guest@localhost:5672/'
    SSL_DOMAIN='guudevr.de'
    SSL_MAIL='info@anfuchs.de'

    while getopts e:m:d:i:r:w:c: FLAG; do
        case $FLAG in
            i)
                case $OPTARG in
                    production)
                        PRODUCTION_SERVER=true
                    ;;
                    python)
                        INSTALL_PYTHON=1
                    ;;
                    node)
                        INSTALL_NODE=1
                    ;;
                    mysql)
                        INSTALL_MYSQL=1
                    ;;
                    server)
                        INSTALL_SERVER=1
                    ;;
                    spacy)
                        INSTALL_SPACY=1
                    ;;
                    apache)
                        INSTALL_APACHE=1
                    ;;
                    ssl)
                        REQUEST_CERTIFICATE=1
                    ;;
                esac
            ;;

            *)
                echo "error: unknown option $FLAG"
                exit 1
            ;;
        esac
    done
    shift $((OPTIND-1))

    if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
        sudo apt update
    elif [[ $ID = 'fedora' ]]; then
        sudo dnf update -y
    fi


    #############################################################################################
    #
    # set SLL_DOMAIN based on PRODUCTION_SERVER or not
    #
    #############################################################################################
    if [[ $PRODUCTION_SERVER = true ]]; then
        SSL_DOMAIN='guudevr.de'
    else
        SSL_DOMAIN='guudevr.de'
    fi


    #############################################################################################
    #
    # install python 3
    #
    #############################################################################################
    if [[ $INSTALL_PYTHON -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            sudo apt update
            sudo apt install software-properties-common -y
            sudo add-apt-repository ppa:deadsnakes/ppa -y
            sudo apt update
            sudo apt install python3.8 -y
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # install spacy
    #
    #############################################################################################
    if [[ $INSTALL_SPACY -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            sudo apt install python3-pip -y
            pip install -U pip setuptools wheel
            pip install -U spacy
            sudo python3 -m spacy download en_core_web_md
            sudo python3 -m spacy download de_core_news_md
            pip install -U textblob==0.15.3
            sudo python3 -m textblob.download_corpora
            pip install -U spacytextblob==4.0.0
            pip install googletrans==4.0.0-rc1
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # install apache2 and config for ssl and reverse proxy
    # allows to use restore-ssl-{dev/prod}.sh to restore ssl certificates and redirect rules
    #
    #############################################################################################
    if [[ $INSTALL_APACHE -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            sudo apt install -y apache2
            sudo a2enmod proxy
            sudo a2enmod proxy_http
            sudo a2enmod ssl
            sudo a2enmod rewrite
            sudo service apache2 restart
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # request new ssl certificate
    #
    #############################################################################################
    if [[ $REQUEST_CERTIFICATE -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            sudo snap install --classic certbot
            sudo ln -s /snap/bin/certbot /usr/bin/certbot
            sudo certbot --apache -n --agree-tos --email ${SSL_MAIL} -d ${SSL_DOMAIN}
            sudo service apache2 restart
            sudo echo "<IfModule mod_ssl.c>
            <VirtualHost *:443>
                ServerAdmin webmaster@localhost
                DocumentRoot /var/www/html

                ErrorLog $APACHE_LOG_DIR/error.log
                CustomLog $APACHE_LOG_DIR/access.log combined

                ServerName $SSL_DOMAIN
                SSLCertificateFile /etc/letsencrypt/live/$SSL_DOMAIN/fullchain.pem
                SSLCertificateKeyFile /etc/letsencrypt/live/$SSL_DOMAIN/privkey.pem
                Include /etc/letsencrypt/options-ssl-apache.conf

                # Add these lines to set up the reverse proxy:
                ProxyPass / http://localhost:3000/
                ProxyPassReverse / http://localhost:3000/
            </VirtualHost>
            </IfModule>" > /etc/apache2/sites-available/000-default-le-ssl.conf
            sudo service apache2 restart
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # install node & npm
    #
    #############################################################################################
    if [[ $INSTALL_NODE -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            cd /
            sudo apt-get purge nodejs -y
            sudo apt-get remove libnode-dev -y
            sudo rm -r /etc/apt/sources.list.d/nodesource.list
            sudo rm -r /etc/apt/keyrings/nodesource.gpg
            sudo DEBIAN_FRONTEND=noninteractive
            sudo apt update
            sudo apt install -y ca-certificates curl gnupg
            sudo mkdir -p /etc/apt/keyrings
            curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
            echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list
            sudo apt update
            sudo apt install nodejs -y
            node -v
            sudo apt install npm -y
            npm -v
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # install mysql
    #
    #############################################################################################
    if [[ $INSTALL_MYSQL -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            sudo apt update
            sudo apt install mysql-server -y
            sudo systemctl start mysql.service
            sudo mysql -e "CREATE USER 'ubuntu'@'localhost' IDENTIFIED BY 'ubuntu';"
            sudo mysql -e "GRANT ALL PRIVILEGES ON * . * TO 'ubuntu'@'localhost';"
            sudo mysql -e "FLUSH PRIVILEGES;"
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi


    #############################################################################################
    #
    # install server
    #
    #############################################################################################
    if [[ $INSTALL_SERVER -eq 1 ]]; then
        if [[ $ID = 'ubuntu' || $ID = 'debian' ]]; then
            cd /home/ubuntu
            echo "@reboot cd /home/ubuntu/GuudeVR-MiddlewareServer && npm run start" > mycron
            crontab mycron
            git clone https://oauth2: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@github.com/foxytocin/fuels-Web.git
            cd /home/ubuntu/GuudeVR-MiddlewareServer
            git checkout main
            cd /home/ubuntu/GuudeVR-MiddlewareServer
            echo "DATABASE_URL=mysql://ubuntu:ubuntu@localhost:3306/guudevr" > .env
            echo "STABLE_DIFFUSION_SERVER=https://sd.anfuchs.de" >> .env
            echo "NEXT_PUBLIC_PRODUCTION_SERVER=$PRODUCTION_SERVER" >> .env
            echo "OPENAI_API_KEY=OPENAI_API_KEY_REDACTED" >> .env
            echo "NEXTAUTH_SECRET=NEXTAUTH_SECRET_REDACTED" >> .env
            echo "NEXTAUTH_URL=https://$SSL_DOMAIN" >> .env
            echo "DOMAIN_BASE=https://$SSL_DOMAIN" >> .env
            npm i
            npx prisma generate
            npx prisma db push --accept-data-loss
            npm run build
            npm run restore
            npm run start
        else
            echo "error: distribution $ID not supported"
            exit 1
        fi
    fi

else
    exit 1
fi