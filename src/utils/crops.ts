import type { CropRecommendation, HexSunCell, SunlightCategory } from '../types/garden';

type CropRule = {
  crop: string;
  preferred: SunlightCategory[];
  note: string;
};

const cropRules: CropRule[] = [
  {
    crop: 'Tomate',
    preferred: ['full-sun'],
    note: 'a besoin de longues heures de soleil direct',
  },
  {
    crop: 'Poivron',
    preferred: ['full-sun'],
    note: 'produit mieux en exposition chaude et lumineuse',
  },
  {
    crop: 'Basilic',
    preferred: ['full-sun', 'partial-sun'],
    note: 'apprécie une forte luminosite quotidienne',
  },
  {
    crop: 'Haricot',
    preferred: ['partial-sun', 'full-sun'],
    note: 'tolere un peu d ombre tout en restant productif',
  },
  {
    crop: 'Laitue',
    preferred: ['partial-sun', 'partial-shade'],
    note: 'evite la montee en graine avec une lumiere moderee',
  },
  {
    crop: 'Epinard',
    preferred: ['partial-shade', 'partial-sun'],
    note: 'se comporte bien dans des zones moins chaudes',
  },
  {
    crop: 'Blette',
    preferred: ['partial-shade', 'partial-sun'],
    note: 'reste vigoureuse en mi-ombre',
  },
  {
    crop: 'Menthe',
    preferred: ['shade', 'partial-shade'],
    note: 'supporte bien les zones fraiches et ombragees',
  },
];

function categoryShare(cells: HexSunCell[], category: SunlightCategory): number {
  if (!cells.length) return 0;
  const count = cells.filter(cell => cell.category === category).length;
  return count / cells.length;
}

export function recommendCrops(cells: HexSunCell[]): CropRecommendation[] {
  if (!cells.length) return [];

  const shares = {
    'full-sun': categoryShare(cells, 'full-sun'),
    'partial-sun': categoryShare(cells, 'partial-sun'),
    'partial-shade': categoryShare(cells, 'partial-shade'),
    shade: categoryShare(cells, 'shade'),
  } as const;

  return cropRules
    .map(rule => {
      const score = rule.preferred.reduce((sum, category) => sum + shares[category], 0) / rule.preferred.length;
      return {
        crop: rule.crop,
        reason: `${rule.note} (${Math.round(score * 100)}% de zones adaptees)`,
        matchScore: score,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);
}
