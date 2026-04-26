import { Link } from "wouter";
import { useListCategories, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatBytes } from "@/lib/format";
import { Folder, FolderTree, ArrowRight, Loader2, Sparkles } from "lucide-react";

export default function Categories() {
  const { data, isLoading } = useListCategories({
    query: { queryKey: getListCategoriesQueryKey() }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
      </div>
    );
  }

  const categories = data?.categories || [];
  const builtIn = categories.filter(c => !c.autoCreated);
  const autoCreated = categories.filter(c => c.autoCreated);

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-serif text-primary tracking-tight">Categories</h1>
        <p className="text-muted-foreground mt-1">Smart folders automatically organize your uploads.</p>
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-2">
          <FolderTree className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-medium text-foreground">Standard Folders</h2>
        </div>
        
        {builtIn.length === 0 ? (
          <p className="text-muted-foreground text-sm italic">No standard folders active yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {builtIn.map((category) => (
              <CategoryCard key={category.name} category={category} />
            ))}
          </div>
        )}
      </div>

      {autoCreated.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-2 mt-8">
            <Sparkles className="h-5 w-5 text-accent-foreground" />
            <h2 className="text-lg font-medium text-foreground">Auto-Detected Folders</h2>
            <span className="ml-2 text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full">AI Sorted</span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {autoCreated.map((category) => (
              <CategoryCard key={category.name} category={category} isAuto />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryCard({ category, isAuto = false }: { category: any, isAuto?: boolean }) {
  return (
    <Link href={`/files?category=${encodeURIComponent(category.name)}`}>
      <Card className={`group cursor-pointer transition-all hover:shadow-md ${
        isAuto 
          ? 'bg-gradient-to-br from-card to-accent/20 border-accent/30 hover:border-accent' 
          : 'bg-card border-card-border hover:border-primary/40'
      }`}>
        <CardContent className="p-6 space-y-4">
          <div className={`p-3 rounded-xl inline-flex ${
            isAuto ? 'bg-accent/50 text-accent-foreground' : 'bg-primary/10 text-primary'
          }`}>
            <Folder className="h-6 w-6" />
          </div>
          
          <div>
            <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
              {category.name}
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
              <span>{category.count} items</span>
              <span>•</span>
              <span>{formatBytes(category.totalSize)}</span>
            </div>
          </div>

          <div className="flex items-center text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0 duration-300">
            View files <ArrowRight className="ml-1 h-3 w-3" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
