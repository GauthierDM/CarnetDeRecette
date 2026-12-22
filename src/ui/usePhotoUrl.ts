import { useAsync, useObjectUrl } from './hooks';
import { useServices } from './services';

/** L'URL d'affichage d'une photo du carnet. */
export function usePhotoUrl(id: string | null): string | null {
  const { book } = useServices();
  const [photo] = useAsync(async () => (id === null ? undefined : book.photo(id)), [id]);
  return useObjectUrl(photo.state === 'ready' ? photo.data : null);
}
