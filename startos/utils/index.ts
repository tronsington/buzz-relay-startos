import { T } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { POSTGRES_DB, POSTGRES_PATH, POSTGRES_USER } from './constants'

export * from './buzzAdmin'
export * from './constants'
export * from './nostr'
export * from './pubkey'

export function postgresUrl(password: string): string {
  return `postgres://${POSTGRES_USER}:${password}@127.0.0.1:5432/${POSTGRES_DB}`
}

export function postgresDaemons(effects: T.Effects, password: string) {
  const subcontainer = sdk.SubContainer.of(
    effects,
    { imageId: 'postgres' },
    sdk.Mounts.of().mountVolume({
      volumeId: 'db',
      subpath: null,
      mountpoint: POSTGRES_PATH,
      readonly: false,
    }),
    'postgres',
  )

  return sdk.Daemons.of(effects).addDaemon('postgres', {
    subcontainer,
    exec: {
      // DIAGNOSTIC ONLY: log env var NAMES (never values) reaching postgres.
      command: [
        'sh',
        '-c',
        "echo \"[pg-diag] uid=$(id -u) PGDATA=[${PGDATA:+set}] env-keys: $(env | cut -d= -f1 | sort | tr '\\n' ' ')\"; exec docker-entrypoint.sh postgres -c listen_addresses=127.0.0.1",
      ],
      env: {
        // Explicit: the image's ENV is not applied when this daemon runs in
        // init (pre-migrate), leaving PGDATA empty and crash-looping postgres.
        PGDATA: `${POSTGRES_PATH}/data`,
        POSTGRES_DB,
        POSTGRES_USER,
        POSTGRES_PASSWORD: password,
      },
    },
    ready: {
      display: null,
      fn: async () => {
        const result = await subcontainer.exec([
          'pg_isready',
          '-q',
          '-h',
          '127.0.0.1',
          '-U',
          POSTGRES_USER,
          '-d',
          POSTGRES_DB,
        ])
        return result.exitCode === 0
          ? { result: 'success', message: i18n('PostgreSQL is ready') }
          : {
              result: 'loading',
              message: i18n('Waiting for PostgreSQL to be ready'),
            }
      },
    },
    requires: [],
  })
}
