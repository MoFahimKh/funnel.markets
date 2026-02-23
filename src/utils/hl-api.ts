const HL_BASE_URL = 'https://api-ui.hyperliquid.xyz/info';

export async function getMetadata() {
  const response = await fetch(HL_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'metaAndAssetCtxs' }),
  });
  return response.json();
}
