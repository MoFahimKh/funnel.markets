export function openTweet({
  text,
  url,
  hashtags,
  via,
  related,
}: {
  text: string;
  url?: string;
  hashtags?: string[];
  via?: string;
  related?: string[];
}) {
  const params = new URLSearchParams();
  if (text) params.set('text', text);
  if (url) params.set('url', url);
  if (hashtags?.length) params.set('hashtags', hashtags.join(','));
  if (via) params.set('via', via);
  if (related?.length) params.set('related', related.join(','));

  const intentUrl = `https://x.com/intent/tweet?${params.toString()}`;
  window.open(intentUrl, '_blank', 'noopener,noreferrer');
}
