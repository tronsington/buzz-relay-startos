import { SubContainer, T } from '@start9labs/start-sdk'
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

// /tmp, not /: a non-root command (buzz-admin runs as buzz) can only delete
// its own file in a sticky world-writable dir.
const ENV_FILE = '/tmp/.startos-init-env'

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

/**
 * StartOS init contexts currently start subcontainer commands without their
 * environment (observed on winter-shelf: only HOME LANG PATH PWD SHLVL reach
 * the process, so the image's PGDATA and every `exec.env` value are missing).
 * Work around it by writing the environment to a 0600 file in the
 * subcontainer and sourcing it from a wrapper that deletes the file before
 * exec'ing the real command, so values never appear on a command line.
 */
export async function envFileCommand(
  subcontainer: SubContainer<any>,
  env: Record<string, string>,
  command: [string, ...string[]],
  owner?: string,
): Promise<{ command: [string, ...string[]] }> {
  const body = Object.entries(env)
    .map(([k, v]) => `export ${k}=${shellQuote(v)}`)
    .join('\n')
  await subcontainer.writeFile(ENV_FILE, body + '\n', { mode: 0o600 })
  if (owner) {
    await subcontainer.execFail(['chown', owner, ENV_FILE], { user: 'root' })
  }
  return {
    command: [
      'sh',
      '-c',
      `. ${ENV_FILE} && { rm -f ${ENV_FILE}; exec "$@"; }`,
      'startos-env',
      ...command,
    ],
  }
}

export function postgresDaemons(
  effects: T.Effects,
  password: string,
  { initContext = false }: { initContext?: boolean } = {},
) {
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

  const env = { POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD: password }

  return sdk.Daemons.of(effects).addDaemon('postgres', {
    subcontainer,
    exec: initContext
      ? {
          fn: async () =>
            envFileCommand(
              subcontainer,
              { ...env, PGDATA: `${POSTGRES_PATH}/data` },
              [
                'docker-entrypoint.sh',
                'postgres',
                '-c',
                'listen_addresses=127.0.0.1',
              ],
            ),
        }
      : {
          command: sdk.useEntrypoint(['-c', 'listen_addresses=127.0.0.1']),
          env,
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
