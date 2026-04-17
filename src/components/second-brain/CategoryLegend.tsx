import { motion } from 'framer-motion';
import { BRAIN_CATEGORY_COLORS, getCategoryLabel } from '@/hooks/useSecondBrainData';

interface CategoryLegendProps {
  categoryCounts: Record<string, number>;
  activeCategory: string | null;
  onCategoryClick: (category: string | null) => void;
}

export function CategoryLegend({ categoryCounts, activeCategory, onCategoryClick }: CategoryLegendProps) {
  // Sort categories by count, descending
  const sortedCategories = Object.entries(categoryCounts)
    .sort(([, a], [, b]) => b - a)
    .map(([cat]) => cat);

  return (
    <div className="flex flex-wrap gap-1.5 justify-center">
      {sortedCategories.map((cat, i) => {
        const config = BRAIN_CATEGORY_COLORS[cat];
        const color = config?.color ?? '#6B7280';
        const isActive = activeCategory === cat;
        const count = categoryCounts[cat];

        return (
          <motion.button
            key={cat}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => onCategoryClick(isActive ? null : cat)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium transition-all border"
            style={{
              backgroundColor: isActive ? `${color}20` : 'transparent',
              borderColor: isActive ? `${color}60` : 'hsl(0 0% 15%)',
              color: isActive ? color : 'hsl(0 0% 60%)',
              boxShadow: isActive ? `0 0 8px ${color}30` : 'none',
            }}
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: color }}
            />
            {getCategoryLabel(cat)}
            <span className="opacity-60">({count})</span>
          </motion.button>
        );
      })}
    </div>
  );
}
