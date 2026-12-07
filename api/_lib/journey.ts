type JourneyLimits = {
  maxHops: number | null;
  endsAt: Date;
  hideUntilEnd: journey.hideUntilEnd,
};

export function isEnded(journey: JourneyLimits, count: number) {
  if (new Date() > journey.endsAt) return true;
  if (journey.maxHops && count >= journey.maxHops) return true;
  return false;
}