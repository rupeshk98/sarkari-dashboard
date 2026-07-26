"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Filter, Plus, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, ArrowUpDown, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { statusColors } from '@/data/constants';
import { cn, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import type { BlogPost } from '@prisma/client';
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";

const Blogs = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get('search') || '' : '';
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get('search') || '' : '');
  }, [searchParams]);

  const [items, setItems] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>('all');
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof BlogPost>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<BlogPost | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    const fetchBlogsAndStates = async () => {
      try {
        const [blogRes, stateRes] = await Promise.all([
          fetch('/api/blogs'),
          fetch('/api/states'),
        ]);

        if (blogRes.ok) {
          const data = await blogRes.json();
          setItems(data);
        } else {
          throw new Error('Failed to fetch blogs');
        }

        if (stateRes.ok) {
          const stateData = await stateRes.json();
          setStatesList(stateData);
        }
      } catch (err: any) {
        toast.error(err.message || 'Failed to load blogs');
      } finally {
        setLoading(false);
      }
    };
    fetchBlogsAndStates();
  }, []);

  const handleDeleteBlog = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/blogs?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete blog post");
      }
      toast.success("Blog post deleted successfully");
      setItems(items.filter(i => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete blog post");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push('/blogs/create');
  };

  const handleOpenEdit = (item: BlogPost) => {
    router.push(`/blogs/${item.slug}/edit`);
  };

  const [itemsPerPage, setItemsPerPage] = useState(15);

  const counts = getPublishStateCounts(items);

  const filteredItems = filterByPublishState(items, publishStatusFilter)
    .filter((item) => {
      const matchSearch = search === '' || item.title.toLowerCase().includes(search.toLowerCase()) || (item.category && item.category.toLowerCase().includes(search.toLowerCase()));
      const matchCategory = categoryFilter === 'all' || (item.category && item.category.toUpperCase() === categoryFilter.toUpperCase());
      const matchState = stateFilter === 'all' || item.state === stateFilter;
      return matchSearch && matchCategory && matchState;
    })
    .sort((a, b) => {
      const valA = a[sortField] ?? '';
      const valB = b[sortField] ?? '';
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const toggleSort = (field: keyof BlogPost) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  // Get distinct categories
  const categories = Array.from(new Set(items.map(item => item.category).filter(Boolean)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <FileText className="h-6 w-6 text-sky-500" /> Blog Posts
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create, update, and manage blogs, schemes, and yojana guides</p>
        </div>
        <Button onClick={handleOpenAdd} className="h-9 gap-2">
          <Plus className="h-4 w-4" /> Add Blog Post
        </Button>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-4 space-y-3">
          <PublishStatusTabs
            value={publishStatusFilter}
            onChange={setPublishStatusFilter}
            counts={counts}
          />
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <PublishStatusSelect
                value={publishStatusFilter}
                onChange={setPublishStatusFilter}
                counts={counts}
              />
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[160px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={stateFilter} onValueChange={setStateFilter}>
                <SelectTrigger className="w-[150px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  <SelectItem value="all-india">All India</SelectItem>
                  {statesList.filter(s => s.slug !== 'all-india').map((s) => (
                    <SelectItem key={s.id} value={s.slug}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {(categoryFilter !== 'all' || stateFilter !== 'all' || publishStatusFilter !== 'all') && (
                <Button variant="ghost" size="sm" className="h-9 px-2" onClick={() => {
                  setCategoryFilter('all');
                  setStateFilter('all');
                  setPublishStatusFilter('all');
                }}>
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-semibold text-foreground py-3 px-4">Blog Details</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Publish State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('category')}>
                    <div className="flex items-center gap-1">Category <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('createdAt')}>
                    <div className="flex items-center gap-1">Created Date <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Status</th>
                  <th className="text-right font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('views')}>
                    <div className="flex items-center gap-1 justify-end">Views <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-right font-semibold text-foreground py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading blog posts...
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200">
                      <td className="py-3 px-4" onClick={() => handleOpenEdit(item)}>
                        <div className="max-w-[300px]">
                          <p className="font-medium text-foreground truncate">{item.title}</p>
                          <p className="text-xs text-muted-foreground truncate">/blog/{item.slug}</p>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <PublishStatusBadge item={item} />
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs font-semibold capitalize" onClick={() => handleOpenEdit(item)}>
                        {item.category}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {item.state === 'all-india' ? 'All India' : (statesList.find(s => s.slug === item.state)?.name || item.state || '—')}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="py-3 px-2" onClick={() => handleOpenEdit(item)}>
                        <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-current/10 shadow-sm', statusColors[item.status?.toUpperCase() || 'NEW'])}>
                          <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                          {item.status}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {formatNumber(item.views)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSelectedItem(item); setViewDialogOpen(true); }}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenEdit(item)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => { setSelectedItem(item); setDeleteDialogOpen(true); }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                {!loading && paginatedItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">No blog posts found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filteredItems.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-xs text-muted-foreground">Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} entries</span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="icon" className="h-7 w-7 text-xs" onClick={() => setCurrentPage(page)}>
                    {page}
                  </Button>
                ))}
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{selectedItem?.title}</DialogTitle>
            <div className="flex gap-2 items-center mt-1 text-xs text-muted-foreground">
              <span className="capitalize px-2 py-0.5 rounded bg-muted font-semibold">{selectedItem?.category}</span>
              <span>•</span>
              <span>{selectedItem && new Date(selectedItem.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span>•</span>
              <span>{selectedItem?.views} views</span>
            </div>
          </DialogHeader>
          <div className="mt-4 border-t border-border pt-4">
            {selectedItem?.description ? (
              <div
                className="prose prose-sm max-w-none text-foreground dark:prose-invert prose-headings:font-bold prose-a:text-sky-500"
                dangerouslySetInnerHTML={{ __html: selectedItem.description }}
              />
            ) : (
              <p className="text-sm text-muted-foreground italic">No content description drafted.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Blog Post</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedItem?.title}"? This action cannot be undone and will delete the post permanently from the website.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteBlog} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Blogs;
