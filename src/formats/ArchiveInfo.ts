import { BinaryReader } from "@/utils/binary";

/** A file entry within a .dat archive. */
export interface ArchiveEntry {
  name: string;
  offset: number;
  size: number;
}

/**
 * Parse a .dat archive's table of contents.
 *
 * Ported from ArchiveInfo.cs Read.
 * Header: uint32 count (+1 includes terminator), then per-entry: uint32 offset + 13-byte null-terminated filename.
 */
export function parseArchive(buffer: ArrayBuffer): ArchiveEntry[] {
  const reader = new BinaryReader(buffer);
  const count = reader.readUint32(true) - 1;

  const offsets: number[] = [];
  const names: string[] = [];

  for (let i = 0; i < count; i++) {
    offsets.push(reader.readUint32(true));
    const nameBytes = reader.readBytes(13);
    // Trim at null terminator
    const nullIdx = nameBytes.indexOf(0);
    const nameSlice = nullIdx >= 0 ? nameBytes.subarray(0, nullIdx) : nameBytes;
    names.push(String.fromCharCode(...nameSlice));
  }

  const entries: ArchiveEntry[] = [];
  for (let i = 0; i < count; i++) {
    const size =
      i < count - 1
        ? offsets[i + 1]! - offsets[i]!
        : buffer.byteLength - offsets[i]!;
    entries.push({ name: names[i]!, offset: offsets[i]!, size });
  }

  return entries;
}

/** Extract a file's data from an archive buffer given its entry. */
export function extractArchiveFile(
  buffer: ArrayBuffer,
  entry: ArchiveEntry,
): ArrayBuffer {
  return buffer.slice(entry.offset, entry.offset + entry.size);
}
