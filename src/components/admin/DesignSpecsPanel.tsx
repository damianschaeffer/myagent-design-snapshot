import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Palette, Type, Move, Box, Sparkles } from 'lucide-react';

interface DesignSpec {
  id: string;
  category: string;
  key: string;
  value: any;
  description: string | null;
  updated_at: string;
}

interface GroupedSpecs {
  [category: string]: DesignSpec[];
}

const categoryIcons: Record<string, React.ElementType> = {
  SmartCallButton: Sparkles,
  CardsUnified: Box,
  TierColors: Palette,
  Typography: Type,
  Layout: Move,
};

const categoryColors: Record<string, string> = {
  SmartCallButton: '#0EA5E9',
  CardsUnified: '#8B5CF6',
  TierColors: '#F59E0B',
  Typography: '#10B981',
  Layout: '#EF4444',
};

/**
 * DesignSpecsPanel - Displays design specifications from the database
 * 
 * Fetches from the design_config table and displays specs grouped by category
 * with live values and descriptions.
 */
const DesignSpecsPanel = () => {
  const [specs, setSpecs] = useState<GroupedSpecs>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSpecs = async () => {
      try {
        const { data, error } = await supabase
          .from('design_config')
          .select('*')
          .order('category', { ascending: true })
          .order('key', { ascending: true });

        if (error) throw error;

        // Group by category
        const grouped = (data || []).reduce((acc: GroupedSpecs, spec: DesignSpec) => {
          if (!acc[spec.category]) {
            acc[spec.category] = [];
          }
          acc[spec.category].push(spec);
          return acc;
        }, {});

        setSpecs(grouped);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSpecs();
  }, []);

  const formatValue = (value: any): string => {
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  };

  const isColorValue = (value: any): boolean => {
    if (typeof value === 'string') {
      return value.startsWith('#') || value.startsWith('rgb') || value.startsWith('hsl');
    }
    return false;
  };

  if (loading) {
    return (
      <div className="p-4 bg-muted/50 rounded-lg border border-border animate-pulse">
        <div className="h-4 bg-muted rounded w-1/3 mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-muted rounded w-full" />
          <div className="h-3 bg-muted rounded w-2/3" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/30">
        <p className="text-sm text-destructive">Failed to load design specs: {error}</p>
      </div>
    );
  }

  const categories = Object.keys(specs);

  if (categories.length === 0) {
    return (
      <div className="p-4 bg-muted/50 rounded-lg border border-border">
        <p className="text-sm text-muted-foreground">No design specs found in database.</p>
      </div>
    );
  }

  return (
    <div className="bg-muted/50 rounded-lg border border-border overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-muted/30">
        <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
          <Palette className="w-4 h-4" />
          Design Specifications
          <Badge variant="secondary" className="text-[10px] ml-2">
            {categories.reduce((sum, cat) => sum + specs[cat].length, 0)} specs
          </Badge>
        </h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          Live values from design_config table
        </p>
      </div>

      <ScrollArea className="max-h-[400px]">
        <div className="p-3 space-y-4">
          {categories.map((category) => {
            const Icon = categoryIcons[category] || Box;
            const color = categoryColors[category] || '#6B7280';

            return (
              <div key={category} className="space-y-2">
                {/* Category Header */}
                <div className="flex items-center gap-2">
                  <div 
                    className="w-6 h-6 rounded-md flex items-center justify-center"
                    style={{ backgroundColor: color }}
                  >
                    <Icon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">{category}</span>
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                    {specs[category].length}
                  </Badge>
                </div>

                {/* Specs Grid */}
                <div className="grid gap-1.5 pl-8">
                  {specs[category].map((spec) => (
                    <div 
                      key={spec.id}
                      className="bg-background rounded-md border border-border/50 p-2 hover:border-border transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <code className="text-[10px] font-mono text-primary bg-primary/10 px-1 py-0.5 rounded">
                            {spec.key}
                          </code>
                          {spec.description && (
                            <p className="text-[9px] text-muted-foreground mt-0.5 truncate">
                              {spec.description}
                            </p>
                          )}
                        </div>
                        
                        {/* Color swatch for color values */}
                        {isColorValue(spec.value) && (
                          <div 
                            className="w-4 h-4 rounded border border-border flex-shrink-0"
                            style={{ backgroundColor: spec.value.replace(/"/g, '') }}
                            title={spec.value}
                          />
                        )}
                      </div>

                      {/* Value display */}
                      <div className="mt-1.5">
                        {typeof spec.value === 'object' ? (
                          <pre className="text-[9px] font-mono text-foreground/80 bg-muted/50 rounded p-1.5 overflow-x-auto">
                            {formatValue(spec.value)}
                          </pre>
                        ) : (
                          <span className="text-[10px] font-medium text-foreground">
                            {formatValue(spec.value).replace(/"/g, '')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};

export default DesignSpecsPanel;
