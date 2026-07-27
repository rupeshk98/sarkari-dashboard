"use client";

export const dynamic = 'force-static';
export const revalidate = 3600;

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  FileCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { statusColors } from '@/data/constants';
import type { AdmitCard } from '@prisma/client';
import { cn, formatNumber } from '@/lib/utils';
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { toast } from 'sonner';
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";


const AdmitCards = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get('search') || '' : '';
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get('search') || '' : '');
  }, [searchParams]);

  const [items, setItems] = useState<AdmitCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>('all');
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof AdmitCard>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  // Dialog Open/Close States
  const [selectedItem, setSelectedItem] = useState<AdmitCard | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    const fetchAdmitCardsAndLookups = async () => {
      try {
        const [admRes, catRes, stateRes] = await Promise.all([
          fetch('/api/admit-cards'),
          fetch('/api/categories'),
          fetch('/api/states'),
        ]);

        if (admRes.ok) {
          const data = await admRes.json();
          setItems(data);
        } else {
          throw new Error('Failed to fetch admit cards');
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
        toast.error(err.message || 'Failed to load admit cards');
      } finally {
        setLoading(false);
      }
    };
    fetchAdmitCardsAndLookups();
  }, []);

  const handleDeleteAdmitCard = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admit-cards?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete admit card");
      }
      toast.success("Admit card deleted successfully");
      setItems(items.filter(i => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admit card");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push('/admit-cards/create');
  };

  const handleOpenEdit = (item: AdmitCard) => {
    router.push(`/admit-cards/${item.slug}/edit`);
  };

  const itemsPerPage = 6;

  const counts = getPublishStateCounts(items);

  const filteredItems = filterByPublishState(items, publishStatusFilter)
    .filter((item) => {
      const matchSearch =
        search === '' ||
        item.title.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || (item.status && item.status.toUpperCase() === statusFilter.toUpperCase());
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchState = stateFilter === 'all' || item.state === stateFilter;
      return matchSearch && matchStatus && matchCategory && matchState;
    })
    .sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if ((valA === undefined || valA === null) && (valB === undefined || valB === null)) return 0;
      if (valA === undefined || valA === null) return sortDir === 'asc' ? 1 : -1;
      if (valB === undefined || valB === null) return sortDir === 'asc' ? -1 : 1;
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleSort = (field: keyof AdmitCard) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <FileCheck className="h-6 w-6 text-emerald-500" />
            Admit Cards
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage admit card announcements and download links
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="h-9 gap-2">
          <Plus className="h-4 w-4" />
          Add Admit Card
        </Button>
      </div>

      {/* Filters */}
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
                placeholder="Search by title..."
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
                  <SelectItem value="OUT">Out</SelectItem>
                  <SelectItem value="DATE">Date</SelectItem>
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

              {(statusFilter !== 'all' || categoryFilter !== 'all' || stateFilter !== 'all' || publishStatusFilter !== 'all') && (
                <Button variant="ghost" size="sm" className="h-9 px-2" onClick={() => {
                  setStatusFilter('all');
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

      {/* Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-semibold text-foreground py-3 px-4">Admit Card Details</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Publish State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Category</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Release Date</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('examDate')}>
                    <div className="flex items-center gap-1">Exam Date <ArrowUpDown className="h-3 w-3" /></div>
                  </th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Status</th>
                  <th className="text-right font-semibold text-foreground py-3 px-2">Views</th>
                  <th className="text-right font-semibold text-foreground py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading admit cards...
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200">
                      <td className="py-3 px-4" onClick={() => handleOpenEdit(item)}>
                        <div className="max-w-[300px]">
                          <p className="font-medium text-foreground truncate">{item.title}</p>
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
                      <td className="py-3 px-2 text-muted-foreground text-xs font-medium" onClick={() => handleOpenEdit(item)}>
                        {item.releaseDate || item.examDate || "N/A"}
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {item.examDate && !isNaN(Date.parse(item.examDate)) ? new Date(item.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : (item.examDate || "N/A")}
                      </td>
                      <td className="py-3 px-2" onClick={() => handleOpenEdit(item)}>
                        <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-current/10 shadow-sm', statusColors[item.status?.toUpperCase() || 'NEW'])}>
                          <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                          {item.status || 'New'}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right text-muted-foreground text-xs" onClick={() => handleOpenEdit(item)}>
                        {formatNumber(item.views || 0)}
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
                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                      No admit cards found matching your criteria
                    </td>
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
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="icon" className="h-7 w-7 text-xs" onClick={() => setCurrentPage(page)}>{page}</Button>
                ))}
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedItem?.title}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-3 mt-2">
              <div className="rounded-lg bg-muted/50 p-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Exam Date</p>
                  <p className="text-sm font-semibold">{selectedItem.examDate && !isNaN(Date.parse(selectedItem.examDate)) ? new Date(selectedItem.examDate).toLocaleDateString('en-IN') : "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase', statusColors[selectedItem.status?.toUpperCase() || 'NEW'])}>{selectedItem.status}</span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Views</p>
                  <p className="text-sm font-semibold">{formatNumber(selectedItem.views)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Download Link</p>
                  <p className="text-sm font-semibold text-primary">Available</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Admit Card</DialogTitle>
            <DialogDescription>Are you sure you want to delete "{selectedItem?.title}"? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteAdmitCard} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

export default AdmitCards;
