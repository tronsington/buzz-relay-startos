import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.3.0:2',
  releaseNotes: {
    en_US:
      'Adds a Configure Push Notifications action to turn mobile push on or off and choose the push gateway (the public Buzz gateway by default). Push stays off until you enable it.',
    es_ES:
      'Añade la acción Configurar notificaciones push para activar o desactivar el push móvil y elegir la pasarela (por defecto, la pasarela pública de Buzz). El push sigue desactivado hasta que lo actives.',
    de_DE:
      'Fügt die Aktion Push-Benachrichtigungen konfigurieren hinzu, um mobiles Push ein- oder auszuschalten und das Gateway zu wählen (standardmäßig das öffentliche Buzz-Gateway). Push bleibt aus, bis Sie es aktivieren.',
    pl_PL:
      'Dodaje akcję Skonfiguruj powiadomienia push do włączania i wyłączania mobilnych powiadomień push oraz wyboru bramki (domyślnie publiczna bramka Buzz). Push pozostaje wyłączony, dopóki go nie włączysz.',
    fr_FR:
      "Ajoute l'action Configurer les notifications push pour activer ou désactiver le push mobile et choisir la passerelle (la passerelle publique de Buzz par défaut). Le push reste désactivé tant que vous ne l'activez pas.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
