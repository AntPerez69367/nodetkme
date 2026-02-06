/**
 * Sequential binary reader wrapping a DataView.
 * Tracks a read cursor so callers don't need to manage offsets.
 */
export class BinaryReader {
  private view: DataView;
  private _offset: number;

  constructor(buffer: ArrayBuffer, offset = 0) {
    this.view = new DataView(buffer);
    this._offset = offset;
  }

  get offset(): number {
    return this._offset;
  }

  get length(): number {
    return this.view.byteLength;
  }

  seek(offset: number): void {
    this._offset = offset;
  }

  skip(bytes: number): void {
    this._offset += bytes;
  }

  readUint8(): number {
    const val = this.view.getUint8(this._offset);
    this._offset += 1;
    return val;
  }

  readInt16(littleEndian = true): number {
    const val = this.view.getInt16(this._offset, littleEndian);
    this._offset += 2;
    return val;
  }

  readUint16(littleEndian = true): number {
    const val = this.view.getUint16(this._offset, littleEndian);
    this._offset += 2;
    return val;
  }

  readInt32(littleEndian = true): number {
    const val = this.view.getInt32(this._offset, littleEndian);
    this._offset += 4;
    return val;
  }

  readUint32(littleEndian = true): number {
    const val = this.view.getUint32(this._offset, littleEndian);
    this._offset += 4;
    return val;
  }

  readBytes(count: number): Uint8Array {
    const bytes = new Uint8Array(this.view.buffer, this._offset, count);
    this._offset += count;
    return bytes;
  }

  readChars(count: number): string {
    const bytes = this.readBytes(count);
    return String.fromCharCode(...bytes);
  }
}

/**
 * Sequential binary writer that grows an internal buffer.
 */
export class BinaryWriter {
  private buffer: Uint8Array;
  private view: DataView;
  private _offset: number;

  constructor(initialSize = 4096) {
    this.buffer = new Uint8Array(initialSize);
    this.view = new DataView(this.buffer.buffer);
    this._offset = 0;
  }

  get offset(): number {
    return this._offset;
  }

  private ensureCapacity(needed: number): void {
    if (this._offset + needed <= this.buffer.length) return;
    let newSize = this.buffer.length * 2;
    while (newSize < this._offset + needed) newSize *= 2;
    const newBuffer = new Uint8Array(newSize);
    newBuffer.set(this.buffer);
    this.buffer = newBuffer;
    this.view = new DataView(this.buffer.buffer);
  }

  writeUint8(value: number): void {
    this.ensureCapacity(1);
    this.view.setUint8(this._offset, value);
    this._offset += 1;
  }

  writeInt16(value: number, littleEndian = true): void {
    this.ensureCapacity(2);
    this.view.setInt16(this._offset, value, littleEndian);
    this._offset += 2;
  }

  writeUint16(value: number, littleEndian = true): void {
    this.ensureCapacity(2);
    this.view.setUint16(this._offset, value, littleEndian);
    this._offset += 2;
  }

  writeUint16BE(value: number): void {
    this.writeUint16(value, false);
  }

  writeInt16BE(value: number): void {
    this.writeInt16(value, false);
  }

  writeChars(str: string): void {
    this.ensureCapacity(str.length);
    for (let i = 0; i < str.length; i++) {
      this.buffer[this._offset++] = str.charCodeAt(i);
    }
  }

  writeBytes(bytes: Uint8Array): void {
    this.ensureCapacity(bytes.length);
    this.buffer.set(bytes, this._offset);
    this._offset += bytes.length;
  }

  /** Returns a trimmed copy of the written data. */
  toArrayBuffer(): ArrayBuffer {
    return this.buffer.buffer.slice(0, this._offset);
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buffer.buffer, 0, this._offset);
  }
}
