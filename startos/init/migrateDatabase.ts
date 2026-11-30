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
  await postgresDaemons(effects, password, { initContext: true })
    .addOneshot('migrate', {
      subcontainer: migrateSub,
      exec: {
        // Init drops exec.env (see envFileCommand), so pass it via a file.
        fn: async () =>
          envFileCommand(
            migrateSub,
            { DATABASE_URL: postgresUrl(password) },
            ['/usr/local/bin/buzz-admin', 'migrate'],
            'buzz:buzz',
          ),
      },
      requires: ['postgres'],
    })
    .runUntilSuccess(300_000)
})
