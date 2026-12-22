import { useObjectUrl } from '../hooks';

export function BlobImage({ blob, alt }: { blob: Blob; alt: string }) {
  const url = useObjectUrl(blob);
  return url === null ? null : <img src={url} alt={alt} />;
}
