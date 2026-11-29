import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { postgresDaemons, postgresUrl } from '../utils'

export const migrateDatabase = sdk.setupOnInit(async (effects) => {
  const password = await storeJson.read((store) => store.pgPassword).once()
  if (!password) throw new Error('No pgPassword found in store.json')

  // Schema failures must abort init while StartOS can roll back updates.
  await postgresDaemons(effects, password)
    .addOneshot('migrate', {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'buzz-relay' },
        sdk.Mounts.of(),
        'buzz-migrate',
      ),
      exec: {
        command: ['/usr/local/bin/buzz-admin', 'migrate'],
        env: { DATABASE_URL: postgresUrl(password) },
      },
      requires: ['postgres'],
    })
    .runUntilSuccess(300_000)
})
