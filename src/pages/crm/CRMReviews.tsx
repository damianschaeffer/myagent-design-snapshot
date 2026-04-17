import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function CRMReviews() {
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["crm-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("google_reviews")
        .select("*, client_profiles(business_name)")
        .order("review_date", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const avgRating = reviews.length > 0
    ? Math.round((reviews.reduce((s: number, r: any) => s + (r.rating || 0), 0) / reviews.length) * 10) / 10
    : null;

  const ratingDist = [5, 4, 3, 2, 1].map(r => ({
    stars: r,
    count: reviews.filter((rv: any) => rv.rating === r).length,
    pct: reviews.length > 0 ? Math.round((reviews.filter((rv: any) => rv.rating === r).length / reviews.length) * 100) : 0,
  }));

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Reviews</h1>
        <p className="text-sm text-muted-foreground">{reviews.length} reviews across all clients</p>
      </div>

      {/* Summary */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-4 border-border/50 flex items-center gap-4">
          <div className="text-center">
            <p className="text-4xl font-bold">{avgRating ?? "—"}</p>
            <div className="flex gap-0.5 justify-center mt-1">
              {[1, 2, 3, 4, 5].map(s => (
                <Star key={s} className={`h-4 w-4 ${s <= (avgRating || 0) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{reviews.length} reviews</p>
          </div>
          <div className="flex-1 space-y-1">
            {ratingDist.map(r => (
              <div key={r.stars} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-right">{r.stars}</span>
                <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${r.pct}%` }} />
                </div>
                <span className="w-6 text-right text-muted-foreground">{r.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 border-border/50">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Quick Stats
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">5-Star</p>
              <p className="font-bold text-green-400">{ratingDist[0].count}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">New (unread)</p>
              <p className="font-bold text-primary">{reviews.filter((r: any) => r.is_new).length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Responded</p>
              <p className="font-bold">{reviews.filter((r: any) => r.response_text).length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Needs Reply</p>
              <p className="font-bold text-yellow-400">{reviews.filter((r: any) => !r.response_text && r.rating <= 3).length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Reviews list */}
      <div className="space-y-3">
        {isLoading && <p className="text-muted-foreground text-center py-8">Loading reviews...</p>}
        {!isLoading && reviews.length === 0 && (
          <Card className="p-8 text-center border-border/50">
            <Star className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-muted-foreground">No reviews yet. Reviews from Google Business will appear here.</p>
          </Card>
        )}
        {reviews.map((review: any) => (
          <Card key={review.id} className="p-4 border-border/50">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium">{review.reviewer_name || "Anonymous"}</p>
                  {review.is_new && <Badge className="text-[10px] bg-primary/20 text-primary border-0">New</Badge>}
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} className={`h-3.5 w-3.5 ${s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
                  ))}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{review.review_date ? format(new Date(review.review_date), "MMM d, yyyy") : "—"}</p>
                <p className="text-[10px] text-muted-foreground">{(review.client_profiles as any)?.business_name || ""}</p>
              </div>
            </div>
            {review.review_text && (
              <p className="text-sm text-muted-foreground">{review.review_text}</p>
            )}
            {review.response_text && (
              <div className="mt-2 pl-3 border-l-2 border-primary/30">
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-primary">Response:</span> {review.response_text}
                </p>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
