# Cineplex

Séances Cineplex du jour, prochaine séance et nouveaux films.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Cineplex** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Cineplex est une chaîne de cinémas canadienne : l'intégration est limitée au Canada et utilise le cloud Cineplex (connexion internet requise). Renseignez :

- **Clé d'API** : votre clé d'abonnement à l'API Cineplex (Cineplex ne publie pas officiellement son API : la clé vient de votre propre abonnement) ;
- **Identifiant du cinéma** : l'identifiant numérique Cineplex de votre cinéma ;
- **Langue des titres**, **Fuseau horaire du cinéma** (par défaut `America/Toronto`) et **Intervalle de rafraîchissement** (5 minutes minimum).

Utilisez **Tester la connexion Cineplex** pour vérifier la clé et le cinéma, puis ajoutez l'appareil trouvé dans l'onglet Découverte.

## Scènes et tableaux de bord

L'appareil du cinéma a deux fonctionnalités : la **prochaine séance** (film et heure) et les **minutes avant celle-ci**. Les scènes peuvent utiliser :

- le déclencheur **Nouveau film à l'affiche** : un film apparaît au programme du jour (variables : titre, durée, première séance, nombre de séances). La première lecture après un démarrage apprend seulement le programme et ne déclenche rien ;
- l'action **Rafraîchir les séances** : lit le programme maintenant, renvoie le nombre de films et de séances restantes aujourd'hui ;
- le widget **Séances du jour** : les films du jour avec leurs horaires, et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-cineplex/issues).
