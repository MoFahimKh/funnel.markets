import { toast } from 'sonner';

export async function downloadPublicAsset(
  path: string,
  filename: string,
): Promise<void> {
  try {
    const response = await fetch(path, { cache: 'no-store' });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${path}`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Badge downloaded successfully!');
  } catch (error) {
    console.error('Download failed:', error);
    toast.error('Failed to download badge');
  }
}
