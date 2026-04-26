import { useState } from "react";
import { Link } from "wouter";
import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { Folder, HardDrive, Lock, File as FileIcon, ArrowRight, Loader2, Plus } from "lucide-react";
import { UploadDialog } from "@/components/UploadDialog";

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard({
    query: { queryKey: getGetDashboardQueryKey() }
  });
  const [uploadOpen, setUploadOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
      </div>
    );
  }

  if (!dashboard) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-primary tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back. Here is your vault at a glance.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="shadow-md">
          <Plus className="h-4 w-4 mr-2" />
          Upload File
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-card border-card-border hover:border-primary/30 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Files</CardTitle>
            <FileIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{dashboard.totalFiles}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-card-border hover:border-primary/30 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Storage Used</CardTitle>
            <HardDrive className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{formatBytes(dashboard.totalSize)}</div>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border hover:border-primary/30 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Secured</CardTitle>
            <Lock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{dashboard.lockedCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-serif text-primary">Recent Uploads</h2>
            <Link href="/files">
              <Button variant="ghost" size="sm" className="text-primary">
                View all <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          
          <Card className="border-card-border overflow-hidden">
            {dashboard.recentFiles.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Folder className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p>No files uploaded yet.</p>
                <Button variant="outline" className="mt-4" onClick={() => setUploadOpen(true)}>Upload your first file</Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {dashboard.recentFiles.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${file.locked ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-primary/10 text-primary'}`}>
                        {file.locked ? <Lock className="h-4 w-4" /> : <FileIcon className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{file.category}</span>
                          <span>•</span>
                          <span>{formatBytes(file.size)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-serif text-primary">Categories</h2>
            <Link href="/categories">
              <Button variant="ghost" size="sm" className="text-primary">
                All <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {dashboard.categories.slice(0, 5).map((category) => (
              <Link key={category.name} href={`/files?category=${encodeURIComponent(category.name)}`}>
                <div className="group flex items-center justify-between p-3 rounded-xl border border-transparent hover:border-border hover:bg-card transition-all cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${category.autoCreated ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                      <Folder className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{category.name}</p>
                      <p className="text-xs text-muted-foreground">{category.count} files</p>
                    </div>
                  </div>
                  <div className="text-xs font-medium text-muted-foreground">
                    {formatBytes(category.totalSize)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
