export interface PhotoStore {
  put(id: string, photo: Blob): Promise<void>;
  get(id: string): Promise<Blob | undefined>;
  delete(id: string): Promise<void>;
}
