# Cineplex

Today's Cineplex showtimes, next session and new movies.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Cineplex** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Cineplex is a Canadian cinema chain, so the integration is limited to Canada and talks to the Cineplex cloud (an internet connection is required). Fill in:

- **API key**: your Cineplex API subscription key (Cineplex does not publish its API officially: the key comes from your own subscription);
- **Theatre id**: the numeric Cineplex location id of your theatre;
- **Titles language**, **Theatre time zone** (default `America/Toronto`) and **Refresh interval** (5 minutes minimum).

Use **Test the Cineplex connection** to check the key and the theatre, then add the device found in the Discovery tab.

## Scenes and dashboards

The theatre device has two features: the **next session** (movie and time) and the **minutes before it**. Scenes can use:

- trigger **New movie showing**: a movie appears in today's programme (variables: title, runtime, first session, number of sessions). The first read after a start only learns the programme and fires nothing;
- action **Refresh the showtimes**: reads the programme now, returns the number of movies and of sessions left today;
- widget **Today's sessions**: the movies of the day with their times, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-cineplex/issues).
