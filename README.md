# GuudeVR – Story-Editor (Middleware Server)

**Webbasierter Editor zum Erstellen und Verwalten von VR-Lerngeschichten** | Projekt DaF2L – _Deutsch in virtuellen Welten lehren und lernen_

---

## Über das Projekt

Dieser Middleware-Server ist Teil des Projekts **GuudeVR** – einer Virtual-Reality-Anwendung für immersives Deutschlernen, entstanden im Rahmen des Hochschulprojekts **DaF2L** (_Deutsch als Fremdsprache lehren und lernen_) an der Hochschule Darmstadt.

Der Story-Editor ermöglicht es Lehrenden, interaktive Lerngeschichten für die VR-Anwendung zu erstellen und zu verwalten. Diese Stories definieren Dialogszenarien, in denen Lernende Gespräche mit KI-gestützten 3D-Avataren führen – etwa in einem Restaurant oder auf der Straße. Lehrende können Aufgabenstellungen, Feedback-Texte, Verzweigungen und Sprachniveaus für einzelne Story-Schritte konfigurieren.

Der Story-Editor wurde von **Andreas Fuchs** (Hochschule Darmstadt, Fachbereich Media) entwickelt.

Das Projekt wurde durch das Programm **Freiraum 2023** der _Stiftung Innovation in der Hochschullehre_ gefördert.

---

## Technologie-Stack

| Technologie                      | Zweck                                                |
| -------------------------------- | ---------------------------------------------------- |
| [Next.js](https://nextjs.org/)   | React-Framework (Server-Side Rendering & API-Routen) |
| [Prisma](https://www.prisma.io/) | ORM für den Datenbankzugriff                         |
| MySQL                            | Datenbank                                            |
| NextAuth.js                      | Authentifizierung                                    |

---

## Funktionen

- **Story-Verwaltung** – Lerngeschichten erstellen, bearbeiten und löschen
- **Story-Items** – Einzelne Dialogschritte mit Anweisung, Erfolgs-, Fehler- und Hilfetext
- **Verzweigungen** – Verzweigte Storylines (Branching) für unterschiedliche Dialogpfade
- **Rule Sets** – Wiederverwendbare KI-Regelwerke für Gesprächsbewertung
- **Benutzerverwaltung** – Rollen für Administratoren und Lehrende
- **App-Konfiguration** – Verwaltung unterschiedlicher KI-Endpunkte für Chat, Text-to-Speech und Transkription sowie zugehöriger API-Zugangsdaten
- **Browser-Simulation** – Stories können direkt im Browser mit Sprach-Ein- und -Ausgabe getestet werden; KI-gestützte Unterstützung beim Erstellen und Verfeinern von Inhalten inklusive
- **Bildverwaltung** – Logo- und Umgebungsbilder für Stories

---

## Projekt einrichten

### Voraussetzungen

- Node.js (empfohlen: LTS)
- MySQL-Datenbank

### Installation

1. Repository klonen:

    ```bash
    git clone https://github.com/foxytocin/GuudeVR-MiddlewareServer.git
    cd GuudeVR-MiddlewareServer
    ```

2. Abhängigkeiten installieren:

    ```bash
    npm install
    ```

3. Umgebungsvariablen konfigurieren – `.env`-Datei im Projektroot anlegen:

    ```env
    DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DATABASE"
    NEXTAUTH_SECRET="your-secret"
    NEXTAUTH_URL="http://localhost:3000"
    ```

4. Datenbank einrichten:

    ```bash
    npx prisma generate
    npx prisma db push
    npx prisma db seed
    ```

### Entwicklungsserver starten

```bash
npm run dev
```

Der Server läuft unter [http://localhost:3000](http://localhost:3000).

### Produktions-Build

```bash
npm run build
npm start
```

---

## Projektstruktur

```
src/app/
├── stories/        # Story-Editor (CRUD)
├── admin/          # Administrationsoberfläche
├── user/           # Benutzerverwaltung
├── auth/           # Authentifizierung
├── api/            # Next.js API-Routen
├── live/           # Live-Ansicht
└── demo/           # Demo-Bereich
prisma/
├── schema.prisma   # Datenbankschema
└── seeds/          # Seed-Daten
```

---

## Weiterführende Links

- [GuudeVR – VR-Anwendung (Unity)](https://github.com/foxytocin/GuudeVR)
- [Projektseite h_da – Freiraum 2023](https://sprachen.h-da.de/ueber-uns/aktivitaeten/deutsch-in-virtuellen-welten-lehren-und-lernen-projekt-daf2l/freiraum-2023)
- [Abschlussbericht – impact.h-da.de](https://impact.h-da.de/virtuell-eintauchen-in-andere-sprachwelten)
- [Stiftung Innovation in der Hochschullehre – Freiraum](https://stiftung-hochschullehre.de/foerderung/freiraum/)

---

## Lizenz

Dieses Projekt steht unter der **Creative Commons Namensnennung – Nicht-kommerziell – Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)**.

- **Namensnennung (BY):** Das Projekt, die Hochschule Darmstadt und die LMU München müssen bei jeder Nutzung angemessen genannt werden.
- **Nicht-kommerziell (NC):** Das Material darf nicht für kommerzielle Zwecke verwendet werden.
- **Weitergabe unter gleichen Bedingungen (SA):** Abgeleitete Werke müssen unter derselben Lizenz veröffentlicht werden.

Lizenztext: [https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de)

```
GuudeVR – Story-Editor (Middleware Server)
Copyright (C) 2023–2026 Hochschule Darmstadt, Ludwig-Maximilians-Universität München

Dieses Werk ist lizenziert unter Creative Commons Namensnennung –
Nicht-kommerziell – Weitergabe unter gleichen Bedingungen 4.0 International.

You should have received a copy of the license along with this work.
If not, see <https://creativecommons.org/licenses/by-nc-sa/4.0/>.
```
