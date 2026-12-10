import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

// Upstream's public gateway, the same URL its compose template ships.
const DEFAULT_GATEWAY = 'https://push.buzz.xyz/v1/deliveries/apns'

// Mirrors upstream's parse_push_gateway_delivery_url: exact /v1/deliveries (or
// the older /v1/deliveries/apns) path, no credentials, query or fragment.
const GATEWAY_REGEX = '^https?://[^/?#@\\s]+/v1/deliveries(/apns)?$'

const inputSpec = InputSpec.of({
  enabled: Value.toggle({
    name: i18n('Enable Push Notifications'),
    description: i18n(
      "Lets the relay ask a push gateway to wake members' phones when they have new messages. Off by default.",
    ),
    default: false,
  }),
  gatewayUrl: Value.text({
    name: i18n('Push Gateway URL'),
    description: i18n(
      'The exact HTTPS delivery URL of the push gateway, ending in /v1/deliveries or /v1/deliveries/apns. The default is the public Buzz gateway. The relay holds no Apple or Google push keys; the gateway does.',
    ),
    required: true,
    masked: false,
    default: DEFAULT_GATEWAY,
    patterns: [
      {
        regex: GATEWAY_REGEX,
        description: i18n(
          'Must be an http(s) URL ending in /v1/deliveries or /v1/deliveries/apns, with no credentials, query or fragment',
        ),
      },
    ],
    minLength: null,
    maxLength: null,
  }),
})

// No `only-stopped` and no `effects.restart()`: pushEnabled and pushGatewayUrl
// are inside main's `.const()` store projection, so writing them re-runs
// setupMain with the new env (same reactive path as setOwnerPubkey).
export const configurePush = sdk.Action.withInput(
  'configure-push',
  async () => ({
    name: i18n('Configure Push Notifications'),
    description: i18n(
      'Turn mobile push notifications on or off, and choose which push gateway the relay uses.',
    ),
    warning: i18n(
      'If the relay is running, saving this restarts it. Upstream advises that turning push off again means every relay process must be replaced, and that any queued notifications be reviewed before you re-enable it.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => {
    const s = await storeJson
      .read((x) => ({ on: x.pushEnabled, url: x.pushGatewayUrl }))
      .once()
    return {
      enabled: s?.on ?? false,
      gatewayUrl: s?.url ?? DEFAULT_GATEWAY,
    }
  },
  async ({ effects, input }) => {
    const url = input.gatewayUrl.trim()
    if (!new RegExp(GATEWAY_REGEX).test(url)) {
      throw new Error(
        i18n(
          'Must be an http(s) URL ending in /v1/deliveries or /v1/deliveries/apns, with no credentials, query or fragment',
        ),
      )
    }
    await storeJson.merge(effects, {
      pushEnabled: input.enabled,
      pushGatewayUrl: url,
    })
  },
)
