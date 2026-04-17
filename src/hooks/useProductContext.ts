import { useState, useCallback, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  ProductContextField, 
  ProductContextFieldValue, 
  UseProductContextReturn,
  FIELD_ICON_MAP 
} from '@/types/productContext';
import * as LucideIcons from 'lucide-react';
import { LucideIcon } from 'lucide-react';

interface UseProductContextProps {
  productId: string | null;
  onFieldUpdate?: (key: string, value: string) => void;
}

/**
 * Hook to load and manage context fields for a specific product.
 * Fields are loaded from the product_context_fields table.
 */
export const useProductContext = ({ 
  productId, 
  onFieldUpdate 
}: UseProductContextProps): UseProductContextReturn => {
  // Fetch fields from database
  const { data: dbFields, isLoading, error } = useQuery({
    queryKey: ['product-context-fields', productId],
    queryFn: async () => {
      if (!productId) return [];
      
      const { data, error } = await supabase
        .from('product_context_fields')
        .select('*')
        .eq('product_id', productId)
        .order('field_order', { ascending: true });
      
      if (error) throw error;
      return data as ProductContextField[];
    },
    enabled: !!productId,
  });

  // State for field values
  const [fieldValues, setFieldValues] = useState<Record<string, string | null>>({});

  // Reset field values when product changes
  useEffect(() => {
    setFieldValues({});
  }, [productId]);

  // Get icon for a field based on its key
  const getIconForField = useCallback((fieldKey: string): LucideIcon | undefined => {
    const iconName = FIELD_ICON_MAP[fieldKey.toLowerCase()];
    if (iconName && iconName in LucideIcons) {
      return (LucideIcons as any)[iconName] as LucideIcon;
    }
    // Try partial match
    for (const [pattern, icon] of Object.entries(FIELD_ICON_MAP)) {
      if (fieldKey.toLowerCase().includes(pattern)) {
        if (icon in LucideIcons) {
          return (LucideIcons as any)[icon] as LucideIcon;
        }
      }
    }
    return undefined;
  }, []);

  // Transform DB fields to runtime fields with values
  const fields: ProductContextFieldValue[] = useMemo(() => {
    if (!dbFields) return [];
    
    return dbFields.map(f => ({
      key: f.field_key,
      label: f.field_label,
      description: f.field_description,
      value: fieldValues[f.field_key] || null,
      required: f.required,
      order: f.field_order,
      icon: getIconForField(f.field_key),
    }));
  }, [dbFields, fieldValues, getIconForField]);

  // All context keys for Gemini tool enum
  const allContextKeys = useMemo(() => {
    return fields.map(f => f.key);
  }, [fields]);

  // Format phone number
  const formatPhoneNumber = useCallback((phone: string): string => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    return phone;
  }, []);

  // Update a field value
  const updateField = useCallback((key: string, value: string) => {
    console.log('[ProductContext] Updating field:', key, '=', value);
    
    // Normalize key for matching
    const normalizedKey = key.toLowerCase().replace(/_/g, '');
    
    // Find matching field
    const matchingField = fields.find(f => 
      f.key.toLowerCase().replace(/_/g, '') === normalizedKey
    );
    
    if (!matchingField) {
      console.warn('[ProductContext] No matching field found for key:', key);
      return;
    }
    
    // Format phone numbers
    let formattedValue = value;
    if (matchingField.key.toLowerCase().includes('phone')) {
      formattedValue = formatPhoneNumber(value);
    }
    
    setFieldValues(prev => ({
      ...prev,
      [matchingField.key]: formattedValue,
    }));
    
    // Callback for external handlers
    if (onFieldUpdate) {
      onFieldUpdate(matchingField.key, formattedValue);
    }
  }, [fields, formatPhoneNumber, onFieldUpdate]);

  // Get a specific field value
  const getFieldValue = useCallback((key: string): string | null => {
    return fieldValues[key] || null;
  }, [fieldValues]);

  // Count captured fields
  const getCapturedCount = useCallback((): number => {
    return fields.filter(f => f.value !== null && f.value !== '').length;
  }, [fields]);

  // Get total field count
  const getTotalCount = useCallback((): number => {
    return fields.length;
  }, [fields]);

  // Check if all required fields are complete
  const isComplete = useCallback((): boolean => {
    return fields
      .filter(f => f.required)
      .every(f => f.value !== null && f.value !== '');
  }, [fields]);

  // Get summary of captured fields
  const getCapturedSummary = useCallback((): Record<string, string> => {
    const summary: Record<string, string> = {};
    for (const field of fields) {
      if (field.value) {
        summary[field.key] = field.value;
      }
    }
    return summary;
  }, [fields]);

  // Reset all fields
  const resetFields = useCallback(() => {
    setFieldValues({});
  }, []);

  return {
    fields,
    isLoading,
    error: error as Error | null,
    updateField,
    getFieldValue,
    getCapturedCount,
    getTotalCount,
    isComplete,
    getCapturedSummary,
    resetFields,
    allContextKeys,
  };
};
