import {
  RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
  RASTER_HEALTHCARE_HORROR_OUTER_ARTWORK_FRAC,
} from '@/lib/customization/packAssetCatalog';

export function healthcareHorrorRingTraceRadius(
  box: number,
  innerOpeningFrac: number = RASTER_HEALTHCARE_HORROR_INNER_OPENING_FRAC,
  strokeWidth = 2,
  photoDiameter?: number,
): number {
  const innerR = (box * innerOpeningFrac) / 2;
  const visibleOuterR = (box / 2) * RASTER_HEALTHCARE_HORROR_OUTER_ARTWORK_FRAC;

  if (photoDiameter != null && photoDiameter > 0) {
    const photoR = photoDiameter / 2;
    const bandOuter = Math.min(visibleOuterR, photoR + photoDiameter * 0.14);
    const bandInner = photoR + Math.max(2, photoDiameter * 0.025);
    const traceR = bandInner + (bandOuter - bandInner) * 0.58;
    return Math.max(traceR - strokeWidth * 0.2, innerR + strokeWidth * 0.5);
  }

  const traceR = innerR + (visibleOuterR - innerR) * 0.58;
  return Math.max(traceR - strokeWidth * 0.35, innerR + strokeWidth);
}
