/**
 * Rescue scoring system with duplicate-scoring protection and dock offload bonuses.
 */
export class ScoreTracker {
  constructor() {
    this.score = 0;
    this.rescuedIds = new Set();
    this.offloadedIds = new Set();
  }

  reset() {
    this.score = 0;
    this.rescuedIds.clear();
    this.offloadedIds.clear();
  }

  awardPickup(survivorId, points = 100) {
    if (this.rescuedIds.has(survivorId)) return 0;
    this.rescuedIds.add(survivorId);
    this.score += points;
    return points;
  }

  awardDockOffload(survivors, basePoints = 150, multiBonus = 50) {
    let gained = 0;
    let count = 0;
    for (const s of survivors) {
      if (this.offloadedIds.has(s.id)) continue;
      this.offloadedIds.add(s.id);
      count += 1;
    }
    if (count > 0) {
      gained = count * basePoints + Math.max(0, count - 1) * multiBonus;
      this.score += gained;
    }
    return gained;
  }
}
