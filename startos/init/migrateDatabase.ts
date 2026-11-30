import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { envFileCommand, postgresDaemons, postgresUrl } from '../utils'

export const migrateDatabase = sdk.setupOnInit(async (effects) => {
  const password = await storeJson.read((store) => store.pgPassword).once()
  if (!password) throw new Error('No pgPassword found in store.json')

  // Schema failures must abort init while StartOS can roll back updates.
  const migrateSub = sdk.SubContainer.of(
    effects,
    { imageId: 'buzz-relay' },
    sdk.Mounts.of(),
    'buzz-migrate',
  )
  // Run migrate exactly once. A oneshot that exits non-zero is restarted until
  // runUntilSuccess times out, which hides the migration's own error (e.g. the
  // 0083 duplicate-channel-name message) behind a generic 5-minute timeout.
  // So the oneshot always "succeeds" and we fail init ourselves afterwards.
  const result: { failure: string | null } = { failure: null }
  await postgresDaemons(effects, password, { initContext: true })
    .addOneshot('migrate', {
      subcontainer: migrateSub,
      exec: {
        fn: async () => {
          // Init drops exec.env (see envFileCommand), so pass it via a file.
          const { command } = await envFileCommand(
            migrateSub,
            { DATABASE_URL: postgresUrl(password) },
            ['/usr/local/bin/buzz-admin', 'migrate'],
            'buzz:buzz',
          )
          const res = await migrateSub.exec(command, { timeout: null })
          // exec captures output; echo it so it still reaches the service logs.
          if (res.stdout) console.log(String(res.stdout))
          if (res.stderr) console.error(String(res.stderr))
          if (res.exitCode !== 0) {
            const out = `${String(res.stderr)}\n${String(res.stdout)}`
            const line = out
              .split('\n')
              .reverse()
              .find((l) => /error/i.test(l))
            result.failure = (line ?? out).trim().slice(0, 2000)
          }
          return null
        },
      },
      requires: ['postgres'],
    })
    .runUntilSuccess(300_000)
  if (result.failure)
    throw new Error(`Database migration failed: ${result.failure}`)
})
