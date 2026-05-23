import { Star, MapPin, Bookmark, BookmarkCheck } from "lucide-react";
import { formatRange, formatINR } from "@/lib/format";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toggleSaveCollege } from "@/lib/user.functions";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

type College = {
  id: string; slug: string; name: string; city: string; state: string;
  type: string; category: string; fees_min: number; fees_max: number;
  rating: number; rating_count: number; ranking: number | null;
  hero_image_url: string | null; official_website_url: string | null; avg_package: number | null;
};

export function CollegeCard({
  college, saved, compact, selectable, selected, onToggleSelect,
}: {
  college: College;
  saved?: boolean;
  compact?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toggle = useServerFn(toggleSaveCollege);
  const m = useMutation({
    mutationFn: () => toggle({ data: { collegeId: college.id } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["savedIds"] });
      qc.invalidateQueries({ queryKey: ["saved"] });
      toast.success(r.saved ? "Saved" : "Removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <article className={`group relative h-full bg-card border border-border rounded-lg overflow-hidden hover:border-foreground/40 transition-colors ${compact ? "" : ""}`}>
      <a href={college.official_website_url ?? "/"} target="_blank" rel="noreferrer" className="flex h-full flex-col">
        <div className="aspect-[16/9] shrink-0 bg-surface-2 overflow-hidden">
          {college.hero_image_url && (
            <img src={college.hero_image_url} alt={college.name} loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
          )}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{college.category} · {college.type}</div>
              <h3 className="font-display text-xl mt-1 leading-tight line-clamp-2 min-h-[3rem]">{college.name}</h3>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 line-clamp-1 min-h-[1rem]">
                <MapPin className="size-3 shrink-0" /> <span>{college.city}, {college.state}</span>
              </div>
            </div>
            {college.ranking && (
              <span className="text-[10px] uppercase tracking-wider bg-foreground text-primary-foreground px-2 py-1 rounded shrink-0 whitespace-nowrap">
                #{college.ranking} NIRF
              </span>
            )}
          </div>
          <div className="mt-auto pt-4 border-t border-border text-sm flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-1 shrink-0">
              <Star className="size-3.5 fill-ember text-ember" />
              <strong>{college.rating}</strong>
              <span className="text-muted-foreground text-xs">({college.rating_count})</span>
            </span>
            <span className="text-muted-foreground text-xs shrink-0">{formatRange(college.fees_min, college.fees_max)}</span>
            {college.avg_package ? (
              <span className="text-xs shrink-0"><span className="text-muted-foreground">avg </span>{formatINR(college.avg_package)}</span>
            ) : null}
          </div>
        </div>
      </a>
      <div className="absolute top-3 right-3 flex gap-2">
        {selectable && (
          <button
            onClick={(e) => { e.preventDefault(); onToggleSelect?.(); }}
            className={`text-[11px] uppercase tracking-wider px-2.5 py-1 rounded ${selected ? "bg-ember text-ember-foreground" : "bg-card border border-border"}`}>
            {selected ? "Added" : "Compare"}
          </button>
        )}
        {user && (
          <button
            onClick={(e) => { e.preventDefault(); m.mutate(); }}
            aria-label="Save"
            className="bg-card border border-border rounded p-1.5 hover:border-ember">
            {saved ? <BookmarkCheck className="size-4 text-ember" /> : <Bookmark className="size-4" />}
          </button>
        )}
      </div>
    </article>
  );
}
