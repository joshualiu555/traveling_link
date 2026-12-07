type JourneyLimits = {
  maxHops: number | null;
  endsAt: Date | null;
};

export function isEnded(journey: JourneyLimits, count: number) {
  if (journey.endsAt && new Date() > journey.endsAt) return true;
  if (journey.maxHops && count >= journey.maxHops) return true;
  return false;
}