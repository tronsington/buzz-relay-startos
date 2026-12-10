import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.3.0:2',
  releaseNotes: {
    en_US: 'Enables Buzz mobile push notifications (BUZZ_PUSH_ENABLED) using the default delivery gateway.',
    es_ES: 'Activa las notificaciones push móviles de Buzz (BUZZ_PUSH_ENABLED) con el gateway de entrega predeterminado.',
    de_DE: 'Aktiviert Buzz-Mobile-Push-Benachrichtigungen (BUZZ_PUSH_ENABLED) über das Standard-Zustellgateway.',
    pl_PL: 'Włącza powiadomienia push Buzz na urządzeniach mobilnych (BUZZ_PUSH_ENABLED) przez domyślną bramkę dostarczania.',
    fr_FR: 'Active les notifications push mobiles de Buzz (BUZZ_PUSH_ENABLED) via la passerelle de livraison par défaut.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: async ({ effects }) => {},
  },
})
