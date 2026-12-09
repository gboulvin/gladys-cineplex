# Cineplex

Cineplex-Vorstellungen von heute, nächste Vorstellung und neue Filme.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Cineplex** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

Cineplex ist eine kanadische Kinokette, daher ist die Integration auf Kanada beschränkt und nutzt die Cineplex-Cloud (Internetverbindung nötig). Tragen Sie ein:

- **API-Schlüssel**: Ihr Abonnement-Schlüssel der Cineplex-API (Cineplex veröffentlicht die API nicht offiziell: der Schlüssel stammt aus Ihrem eigenen Abonnement);
- **Kino-ID**: die numerische Cineplex-ID Ihres Kinos;
- **Sprache der Titel**, **Zeitzone des Kinos** (Standard `America/Toronto`) und **Aktualisierungsintervall** (mind. 5 Minuten).

Mit **Cineplex-Verbindung testen** prüfen Sie Schlüssel und Kino; fügen Sie dann das gefundene Gerät im Tab Erkennung hinzu.

## Szenen und Dashboards

Das Kino-Gerät hat zwei Funktionen: die **nächste Vorstellung** (Film und Uhrzeit) und die **Minuten bis dahin**. Szenen können nutzen:

- den Auslöser **Neuer Film im Programm**: Ein Film erscheint im heutigen Programm (Variablen: Titel, Dauer, erste Vorstellung, Anzahl der Vorstellungen). Das erste Lesen nach dem Start lernt nur das Programm und löst nichts aus;
- die Aktion **Vorstellungen aktualisieren**: liest das Programm jetzt und liefert die Zahl der Filme und der heute verbleibenden Vorstellungen;
- das Widget **Heutige Vorstellungen**: die Filme des Tages mit Zeiten und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-cineplex/issues).
