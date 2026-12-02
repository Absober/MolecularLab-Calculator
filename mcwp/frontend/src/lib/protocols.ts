import type { Protocol } from './types'

/** Human-readable label that always keeps the manufacturer visible. */
export function protocolLabel(protocol: Protocol): string {
  const manufacturer = protocol.manufacturer || 'Manufacturer not recorded'
  const product = protocol.product_name || protocol.name
  return `${manufacturer} · ${product}`
}

export function protocolVersionLabel(protocol: Protocol): string {
  return `${protocol.name} · ${protocol.version}`
}
