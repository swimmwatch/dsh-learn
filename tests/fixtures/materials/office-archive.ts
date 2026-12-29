import { crc32 } from 'node:zlib'

/**
 * Write a tiny synthetic archive with stored UTF-8 members and independent ZIP metadata.
 * @param parts The exact local members; omitted members stay absent.
 * @returns Ready fixture bytes; never starts Office or opens a linked part.
 */
export function archive(parts: Record<string, string>) {
  const contents: Buffer[] = []
  const catalog: Buffer[] = []
  let offset = 0
  let catalogSize = 0
  for (const [member, xml] of Object.entries(parts)) {
    const name = Buffer.from(member)
    const text = Buffer.from(xml)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc32(text), 14)
    local.writeUInt32LE(text.length, 18)
    local.writeUInt32LE(text.length, 22)
    local.writeUInt16LE(name.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50)
    entry.writeUInt16LE(20, 4)
    local.copy(entry, 6, 4, 28)
    entry.writeUInt32LE(offset, 42)
    contents.push(local, name, text)
    catalog.push(entry, name)
    offset += local.length + name.length + text.length
    catalogSize += entry.length + name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(catalog.length / 2, 8)
  end.writeUInt16LE(catalog.length / 2, 10)
  end.writeUInt32LE(catalogSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...contents, ...catalog, end])
}
