import { createKvStoreFromEnv, createSyncHandler } from '../lib/sync-core.mjs'

const handler = createSyncHandler(createKvStoreFromEnv())

export default handler
