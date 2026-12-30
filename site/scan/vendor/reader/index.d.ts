// Only what site/scan uses. The full types are in the zxing-wasm package.
export interface ReaderModule {
  HEAPU8: Uint8Array;
  _malloc(size: number): number;
  _free(pointer: number): void;
  readBarcodesFromPixmap(pointer: number, width: number, height: number, options: object): { size(): number; get(i: number): any; delete(): void };
}
export function prepareZXingModule(options: { overrides?: { wasmBinary?: ArrayBuffer | Uint8Array }; fireImmediately: true }): Promise<ReaderModule>;
