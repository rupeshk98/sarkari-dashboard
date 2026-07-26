"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Filter, Plus, Pencil, Trash2, Eye, ChevronLeft, ChevronRight, ArrowUpDown, X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { statusColors } from '@/data/constants';
import { cn, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";

interface Scholarship {
  id: string;
  title: string;
  slug: string;
  provider: string;
  lastDate: string;
  status: string;
  applyLink: string;
  views: number;
  description: string | null;
  officialWebsite: string | null;
  telegramLink: string | null;
  whatsappLink: string | null;
  notificationPdf: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  category?: string;
  state?: string;
  isDraft?: boolean;
  publishedAt?: Date | string | null;
  createdAt: string;
  updatedAt: string;
}

const Scholarships = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get('search') || '' : '';
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get('search') || '' : '');
  }, [searchParams]);

  const [items, setItems] = useState<Scholarship[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>('all');
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof Scholarship>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<Scholarship | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [itemsPerPage, setItemsPerPage] = useState(15);

  useEffect(() => {
    const fetchScholarshipsAndLookups = async () => {
      try {
        const [schRes, catRes, stateRes] = await Promise.all([
          fetch('/api/scholarships'),
          fetch('/api/categories'),
          fetch('/api/states'),
        ]);

        if (schRes.ok) {
          const data = await schRes.json();
          setItems(data);
        } else {
          throw new Error('Failed to fetch scholarships');
        }

        if (catRes.ok) {
          const catData = await catRes.json();
          setCategoriesList(catData);
        }

        if (stateRes.ok) {
          const stateData = await stateRes.json();
          setStatesList(stateData);
        }
      } catch (err: any) {
        toast.error(err.message || 'Failed to load scholarships');
      } finally {
        setLoading(false);
      }
    };
    fetchScholarshipsAndLookups();
  }, []);

  const handleDeleteScholarship = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/scholarships?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete scholarship post");
      }
      toast.success("Scholarship post deleted successfully");
      setItems(items.filter(i => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete scholarship post");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push('/scholarships/create');
  };

  const handleOpenEdit = (item: Scholarship) => {
    router.push(`/scholarships/${item.slug}/edit`);
  };

  const counts = getPublishStateCounts(items);

  const filteredItems = filterByPublishState(items, publishStatusFilter)
    .filter((item) => {
      const matchSearch = search === '' || 
        item.title.toLowerCase().includes(search.toLowerCase()) || 
        item.provider.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || item.status.toUpperCase() === statusFilter.toUpperCase();
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchState = stateFilter === 'all' || item.state === stateFilter;
      return matchSearch && matchStatus && matchCategory && matchState;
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

  const toggleSort = (field: keyof Scholarship) => {
    if (sortField === field) { 
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); 
    } else { 
      setSortField(field); 
      setSortDir('desc'); 
    }
  };

  const hasActiveFilters = statusFilter !== 'all' || categoryFilter !== 'all' || stateFilter !== 'all' || publishStatusFilter !== 'all';

  const clearFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setStateFilter('all');
    setPublishStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-sky-500" /> Scholarships
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create, update, and manage national, state, and institutional scholarship schemes</p>
        </div>
        <Button onClick={handleOpenAdd} className="h-9 gap-2">
          <Plus className="h-4 w-4" /> Add Scholarship
        </Button>
      </div>

      {/* Filters Card */}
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
                placeholder="Search by title or provider..." 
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
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="OUT">Out / Released</SelectItem>
                  <SelectItem value="SOON">Soon / Upcoming</SelectItem>
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[150px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoriesList.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {cat.name}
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

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" className="h-9 px-2" onClick={clearFilters}>
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-semibold text-foreground py-3 px-4">Scholarship Details</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Publish State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Category</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Provider</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('lastDate')}>
                    <div className="flex items-center gap-1">Last Date <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('status')}>
                    <div className="flex items-center gap-1">Status <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-right font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('views')}>
                    <div className="flex items-center gap-1 justify-end">Views <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-right font-semibold text-foreground py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading scholarships...
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200">
                      <td className="py-3 px-4" onClick={() => handleOpenEdit(item)}>
                        <div className="max-w-[260px]">
                          <p className="font-medium text-foreground truncate">{item.title}</p>
                          <p className="text-xs text-muted-foreground truncate">/scholarship/{item.slug}</p>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <PublishStatusBadge item={item} />
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {categoriesList.find(c => c.slug === item.category)?.name || item.category || '—'}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {item.state === 'all-india' ? 'All India' : (statesList.find(s => s.slug === item.state)?.name || item.state || '—')}
                      </td>
                      <td className="py-3 px-2" onClick={() => handleOpenEdit(item)}>
                        <Badge variant="outline" className="bg-secondary/45 border-border/40 text-foreground/80 font-medium text-[11px] px-2.5 py-1 rounded-lg group-hover:border-primary/20 group-hover:bg-secondary/60 transition-all">
                          {item.provider}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs font-semibold" onClick={() => handleOpenEdit(item)}>
                        {item.lastDate}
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
                    <td colSpan={8} className="py-12 text-center text-muted-foreground">No scholarships found</td>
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
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{selectedItem?.title}</DialogTitle>
            <div className="flex flex-wrap gap-2 items-center mt-1 text-xs text-muted-foreground">
              <span className="px-2 py-0.5 rounded bg-muted font-semibold">{selectedItem?.provider}</span>
              <span>•</span>
              <span>Last Date: {selectedItem?.lastDate}</span>
              <span>•</span>
              <span>{selectedItem && new Date(selectedItem.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span>•</span>
              <span>{selectedItem?.views} views</span>
            </div>
          </DialogHeader>
          <div className="mt-4 border-t border-border pt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-muted-foreground">Apply Link</p>
                <a href={selectedItem?.applyLink || "#"} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline break-all">{selectedItem?.applyLink || "N/A"}</a>
              </div>
              <div>
                <p className="font-semibold text-muted-foreground">Official Website</p>
                <a href={selectedItem?.officialWebsite || "#"} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline break-all">{selectedItem?.officialWebsite || "N/A"}</a>
              </div>
              <div>
                <p className="font-semibold text-muted-foreground">Notification PDF</p>
                <a href={selectedItem?.notificationPdf || "#"} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline break-all">{selectedItem?.notificationPdf || "N/A"}</a>
              </div>
            </div>
            
            <div className="border-t border-border pt-4">
              <p className="font-semibold text-xs text-muted-foreground mb-2">Description Content</p>
              {selectedItem?.description ? (
                <div 
                  className="prose prose-sm max-w-none text-foreground dark:prose-invert prose-headings:font-bold prose-a:text-sky-500"
                  dangerouslySetInnerHTML={{ __html: selectedItem.description }} 
                />
              ) : (
                <p className="text-sm text-muted-foreground italic">No content description drafted.</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Scholarship Post</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedItem?.title}"? This action cannot be undone and will delete the post permanently from the website.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteScholarship} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Scholarships;
