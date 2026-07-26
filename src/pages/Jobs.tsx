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
  Briefcase,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { statusColors, statusLabels, jobStatusOptions } from '@/data/constants';
import type { JobPost } from '@prisma/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Label } from "@/components/ui/label";

import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";

const Jobs = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get('search') || '' : '';
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get('search') || '' : '');
  }, [searchParams]);

  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>('all');
  const [sortField, setSortField] = useState<keyof JobPost>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<JobPost | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);

  const [itemsPerPage, setItemsPerPage] = useState(15);

  useEffect(() => {
    const fetchJobsAndLookups = async () => {
      try {
        const [jobsRes, catRes, stateRes] = await Promise.all([
          fetch('/api/jobs'),
          fetch('/api/categories'),
          fetch('/api/states'),
        ]);

        if (jobsRes.ok) {
          const data = await jobsRes.json();
          setJobs(data);
        } else {
          throw new Error('Failed to fetch jobs');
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
        toast.error(err.message || 'Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };
    fetchJobsAndLookups();
  }, []);

  const handleDeleteJob = async () => {
    if (!selectedJob) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/jobs?id=${selectedJob.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete job");
      }
      toast.success("Job post deleted successfully");
      setJobs(jobs.filter(j => j.id !== selectedJob.id));
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete job");
    } finally {
      setDeleting(false);
    }
  };

  const counts = getPublishStateCounts(jobs);

  const filteredJobs = filterByPublishState(jobs, publishStatusFilter)
    .filter((job) => {
      const matchSearch =
        search === '' ||
        job.title.toLowerCase().includes(search.toLowerCase()) ||
        job.education.toLowerCase().includes(search.toLowerCase());
      const matchCategory = categoryFilter === 'all' || job.category === categoryFilter;
      const matchStatus = statusFilter === 'all' || (job.status && job.status.toUpperCase() === statusFilter.toUpperCase());
      const matchState = stateFilter === 'all' || job.state === stateFilter;
      return matchSearch && matchCategory && matchStatus && matchState;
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

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const toggleSort = (field: keyof JobPost) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const hasActiveFilters = categoryFilter !== 'all' || statusFilter !== 'all' || stateFilter !== 'all' || publishStatusFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-blue-500" />
            Job Posts
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage all government job postings on the platform
          </p>
        </div>
        <Button onClick={() => router.push('/jobs/create')} className="h-9 gap-2">
          <Plus className="h-4 w-4" />
          Add Job
        </Button>
      </div>

      {/* Filters Card */}
      <Card className="border-border/60">
        <CardContent className="p-4 space-y-3">
          {/* Quick Publish Status Pills/Tabs */}
          <PublishStatusTabs
            value={publishStatusFilter}
            onChange={setPublishStatusFilter}
            counts={counts}
          />

          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title or education..."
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
                <SelectTrigger className="w-[150px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoriesList.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {jobStatusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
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
                  {statesList.filter(s => s.slug !== 'all-india').map((s) => (
                    <SelectItem key={s.id} value={s.slug}>{s.name}</SelectItem>
                  ))}
                  <SelectItem value="all-india">All India</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2 text-muted-foreground"
                  onClick={() => {
                    setCategoryFilter('all');
                    setStatusFilter('all');
                    setStateFilter('all');
                    setPublishStatusFilter('all');
                  }}
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Clear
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
                  <th className="text-left font-semibold text-foreground py-3 px-4">Job Details</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Publish State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">Category</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2">State</th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('status')}>
                    <div className="flex items-center gap-1">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('lastDate')}>
                    <div className="flex items-center gap-1">
                      Last Date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-right font-semibold text-foreground py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading job posts...
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedJobs.map((job) => (
                    <tr key={job.id} className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200">
                      <td className="py-3 px-4">
                        <div className="max-w-[280px]">
                          <p className="font-medium text-foreground truncate">{job.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{job.education}</p>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <PublishStatusBadge item={job} />
                      </td>
                      <td className="py-3 px-2">
                        <Badge variant="outline" className="bg-secondary/45 border-border/40 text-foreground/80 font-medium text-[11px] px-2.5 py-1 rounded-lg group-hover:border-primary/20 group-hover:bg-secondary/60 transition-all">{job.category}</Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs">{job.state}</td>
                      <td className="py-3 px-2">
                        <div className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-current/10 shadow-sm', statusColors[job.status?.toUpperCase() || 'NEW'])}>
                          <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                          {statusLabels[job.status?.toUpperCase()] || job.status || 'New'}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs">
                        {job.lastDate || "N/A"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => { setSelectedJob(job); setViewDialogOpen(true); }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => { setSelectedJob(job); setDeleteDialogOpen(true); }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                {!loading && paginatedJobs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      No jobs found matching your criteria
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredJobs.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border">
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                  {Math.min(currentPage * itemsPerPage, filteredJobs.length)} of {filteredJobs.length} entries
                </span>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>Per page:</span>
                  <Select
                    value={String(itemsPerPage)}
                    onValueChange={(val) => {
                      setItemsPerPage(Number(val));
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className="h-7 w-[65px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="15">15</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? 'default' : 'outline'}
                    size="icon"
                    className="h-7 w-7 text-xs"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg">{selectedJob?.title}</DialogTitle>
            <DialogDescription>{selectedJob?.education}</DialogDescription>
          </DialogHeader>
          {selectedJob && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Total Posts</p>
                  <p className="text-lg font-bold text-foreground">{selectedJob.totalPosts}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Age Limit</p>
                  <p className="text-sm font-semibold text-foreground">{selectedJob.ageLimit}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">Salary</p>
                  <p className="text-sm font-semibold text-foreground">{selectedJob.salary}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Qualification</Label>
                  <p className="text-sm text-foreground mt-0.5">{selectedJob.qualification}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Application Fee</Label>
                  <p className="text-sm text-foreground mt-0.5">{selectedJob.applicationFee}</p>
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Selection Process</Label>
                <p className="text-sm text-foreground mt-0.5">{selectedJob.selectionProcess}</p>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">How to Apply</Label>
                <p className="text-sm text-foreground mt-0.5">{selectedJob.howToApply}</p>
              </div>

              <div className="rounded-lg border border-border p-3">
                <p className="text-xs font-semibold text-foreground mb-2">Important Dates</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Notification:</span>
                    <span className="font-medium">{selectedJob.notificationDate || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Online Start:</span>
                    <span className="font-medium">{selectedJob.onlineFormStart || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Date:</span>
                    <span className="font-medium">{selectedJob.lastDate || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Admit Card:</span>
                    <span className="font-medium">{selectedJob.admitCard}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Exam Date:</span>
                    <span className="font-medium">{selectedJob.examDate}</span>
                  </div>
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
            <DialogTitle>Delete Job Post</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedJob?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteJob} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

export default Jobs;
