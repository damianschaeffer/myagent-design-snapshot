import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react';

interface MissingField {
  key: string;
  label: string;
  category: string;
  isFilled: boolean;
  priority: 'required' | 'recommended' | 'optional';
}

interface MissingFieldsCardProps {
  fields: MissingField[];
  onFieldClick?: (key: string, category: string) => void;
}

export function MissingFieldsCard({ fields, onFieldClick }: MissingFieldsCardProps) {
  const missingRequired = fields.filter(f => !f.isFilled && f.priority === 'required');
  const missingRecommended = fields.filter(f => !f.isFilled && f.priority === 'recommended');
  const completed = fields.filter(f => f.isFilled);

  if (missingRequired.length === 0 && missingRecommended.length === 0) {
    return (
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium text-primary">All set!</p>
              <p className="text-sm text-muted-foreground">
                You've provided all the information we need.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          What we still need
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {missingRequired.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Required</p>
            <div className="space-y-1">
              {missingRequired.map(field => (
                <button
                  key={field.key}
                  onClick={() => onFieldClick?.(field.key, field.category)}
                  className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-muted text-left transition-colors"
                >
                  <Circle className="h-3 w-3 text-destructive" />
                  <span className="text-sm flex-1">{field.label}</span>
                  <Badge variant="outline" className="text-xs">{field.category}</Badge>
                </button>
              ))}
            </div>
          </div>
        )}

        {missingRecommended.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Recommended</p>
            <div className="space-y-1">
              {missingRecommended.slice(0, 5).map(field => (
                <button
                  key={field.key}
                  onClick={() => onFieldClick?.(field.key, field.category)}
                  className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-muted text-left transition-colors"
                >
                  <Circle className="h-3 w-3 text-muted-foreground" />
                  <span className="text-sm flex-1 text-muted-foreground">{field.label}</span>
                  <Badge variant="outline" className="text-xs">{field.category}</Badge>
                </button>
              ))}
              {missingRecommended.length > 5 && (
                <p className="text-xs text-muted-foreground pl-5">
                  +{missingRecommended.length - 5} more optional fields
                </p>
              )}
            </div>
          </div>
        )}

        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground">
            <CheckCircle2 className="h-3 w-3 inline mr-1 text-primary" />
            {completed.length} of {fields.length} fields completed
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
