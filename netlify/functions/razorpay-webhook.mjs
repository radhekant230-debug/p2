import { handleWebhook } from '../lib/payments.mjs'

export default async (req) => handleWebhook(req)
