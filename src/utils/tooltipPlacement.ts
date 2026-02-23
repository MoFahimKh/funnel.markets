export type VerticalTooltipPlacement = 'above' | 'below';

type ResolveVerticalTooltipOptions = {
  /**
   * Space to keep between the anchor point and the tooltip
   */
  gap?: number;
  /**
   * Approximate tooltip height used to decide whether we have enough room
   */
  approxHeight?: number;
  /**
   * Preferred placement when both directions have room
   */
  prefer?: VerticalTooltipPlacement;
  /**
   * Lower bound for the tooltip container (defaults to 0)
   */
  minY?: number;
  /**
   * Upper bound for the tooltip container (defaults to container height)
   */
  maxY?: number;
};

export type ResolvedVerticalTooltipPlacement = {
  top: number;
  transform: string;
  placement: VerticalTooltipPlacement;
};

export function resolveVerticalTooltipPlacement(
  anchorY: number,
  containerHeight: number,
  options: ResolveVerticalTooltipOptions = {},
): ResolvedVerticalTooltipPlacement {
  const {
    gap = 12,
    approxHeight = 64,
    prefer = 'above',
    minY = 0,
    maxY = containerHeight,
  } = options;

  if (!Number.isFinite(containerHeight) || containerHeight <= 0) {
    return {
      top: anchorY,
      transform: 'translate(-50%, -100%)',
      placement: 'above',
    };
  }

  const lower = Number.isFinite(minY) ? minY : 0;
  const upper = Number.isFinite(maxY) ? maxY : containerHeight;
  const effectiveMin = Math.min(lower, upper);
  const effectiveMax = Math.max(lower, upper, containerHeight);

  const safeAnchor = Number.isFinite(anchorY)
    ? Math.max(effectiveMin, Math.min(effectiveMax, anchorY))
    : effectiveMin;

  const spaceAbove = safeAnchor - effectiveMin - gap;
  const spaceBelow = effectiveMax - safeAnchor - gap;

  let placement: VerticalTooltipPlacement = prefer;

  const otherPlacement: VerticalTooltipPlacement =
    placement === 'above' ? 'below' : 'above';

  const spaceFor = {
    above: spaceAbove,
    below: spaceBelow,
  } as const;

  if (spaceFor[placement] < approxHeight && spaceFor[otherPlacement] > spaceFor[placement]) {
    placement = otherPlacement;
  }

  if (spaceFor[placement] < 0 && spaceFor[otherPlacement] >= spaceFor[placement]) {
    placement = otherPlacement;
  }

  let top: number;
  let transform: string;

  if (placement === 'below') {
    top = safeAnchor + gap;
    top = Math.min(Math.max(top, effectiveMin + gap), effectiveMax - gap);
    transform = 'translate(-50%, 0)';
  } else {
    top = safeAnchor - gap;
    top = Math.max(Math.min(top, effectiveMax - gap), effectiveMin + gap);
    transform = 'translate(-50%, -100%)';
  }

  return { top, transform, placement };
}
