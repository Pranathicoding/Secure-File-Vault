import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useListFiles, useDeleteFile, getListFilesQueryKey, getGetDashboardQueryKey, getListCategoriesQueryKey, type FileItem } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatBytes } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UploadDialog } from "@/components/UploadDialog";
import { UnlockDialog } from "@/components/UnlockDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Folder, File as FileIcon, Lock, Download, Trash2, Plus, Loader2, FilterX } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function Files() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const categoryFilter = searchParams.get("category") || undefined;
  
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(q);
  
  const [uploadOpen, setUploadOpen] = useState(false);
  const [unlockFile, setUnlockFile] = useState<FileItem | null>(null);
  const [deleteFile, setDeleteFileItem] = useState<FileItem | null>(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useListFiles(
    { category: categoryFilter, q: debouncedQ || undefined },
    { query: { queryKey: getListFilesQueryKey({ category: categoryFilter, q: debouncedQ || undefined }) } }
  );

  const deleteMutation = useDeleteFile({
    mutation: {
      onSuccess: () => {
        toast.success("File deleted");
        queryClient.invalidateQueries({ queryKey: getListFilesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        setDeleteFileItem(null);
      },
      onError: () => {
        toast.error("Failed to delete file");
      }
    }
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedQ(q);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-primary tracking-tight">
            {categoryFilter ? `${categoryFilter} Files` : "All Files"}
          </h1>
          <p className="text-muted-foreground mt-1">Browse, search, and manage your organized documents.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Upload File
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <form onSubmit={handleSearch} className="flex-1 relative max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name..." 
            className="pl-9 bg-card"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>
        {categoryFilter && (
          <Link href="/files">
            <Button variant="outline" className="text-muted-foreground">
              <FilterX className="h-4 w-4 mr-2" />
              Clear Filter
            </Button>
          </Link>
        )}
      </div>

      <div className="bg-card border border-card-border rounded-xl overflow-hidden shadow-sm flex-1">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
          </div>
        ) : data?.files.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="bg-muted p-4 rounded-full mb-4">
              <Folder className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No files found</h3>
            <p className="text-muted-foreground mt-1 max-w-sm">
              {categoryFilter || debouncedQ ? "Try adjusting your search or filters." : "Your vault is empty. Upload a file to get started."}
            </p>
            {!categoryFilter && !debouncedQ && (
              <Button className="mt-6" onClick={() => setUploadOpen(true)}>Upload your first file</Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground bg-muted/30 uppercase border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium hidden md:table-cell">Category</th>
                  <th className="px-6 py-4 font-medium hidden sm:table-cell">Size</th>
                  <th className="px-6 py-4 font-medium hidden lg:table-cell">Uploaded</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.files.map((file) => (
                  <tr key={file.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4 font-medium text-foreground flex items-center gap-3">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${file.locked ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-primary/10 text-primary'}`}>
                        {file.locked ? <Lock className="h-4 w-4" /> : <FileIcon className="h-4 w-4" />}
                      </div>
                      <span className="truncate max-w-[200px] sm:max-w-sm">{file.name}</span>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                        {file.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground hidden sm:table-cell">{formatBytes(file.size)}</td>
                    <td className="px-6 py-4 text-muted-foreground hidden lg:table-cell">
                      {format(new Date(file.uploadedAt), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {file.locked ? (
                          <Button size="icon" variant="ghost" className="text-amber-600 hover:text-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/30" onClick={() => setUnlockFile(file)}>
                            <Lock className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button size="icon" variant="ghost" className="text-primary hover:text-primary hover:bg-primary/10" asChild>
                            <a href={file.downloadUrl} download={file.name} target="_blank" rel="noreferrer">
                              <Download className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteFileItem(file)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <UnlockDialog file={unlockFile} open={!!unlockFile} onOpenChange={(open) => !open && setUnlockFile(null)} />
      
      <AlertDialog open={!!deleteFile} onOpenChange={(open) => !open && setDeleteFileItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deleteFile?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteFile && deleteMutation.mutate({ id: deleteFile.id })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
