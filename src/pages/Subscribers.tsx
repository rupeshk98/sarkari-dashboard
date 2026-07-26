"use client";

export const dynamic = 'force-static';
export const revalidate = 3600;

import { useState, useEffect } from "react";
import { Search, Filter, Download, Users, ChevronLeft, ChevronRight, ArrowUpDown, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Subscriber } from '@prisma/client';
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

const Subscribers = () => {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user;
  const router = useRouter();

  useEffect(() => {
    if (!sessionLoading && (!currentUser || (currentUser as any).role !== "admin")) {
      router.push("/");
    }
  }, [currentUser, sessionLoading, router]);

  const [items, setItems] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);

  useEffect(() => {
    const fetchSubscribersAndLookups = async () => {
      try {
        const [subRes, catRes, stateRes] = await Promise.all([
          fetch('/api/subscribers'),
          fetch('/api/categories'),
          fetch('/api/states'),
        ]);
        if (subRes.ok) {
          const data = await subRes.json();
          setItems(data);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategoriesList(catData);
        }
        if (stateRes.ok) {
          const stateData = await stateRes.json();
          setStatesList(stateData);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (!sessionLoading && currentUser && (currentUser as any).role === "admin") {
      fetchSubscribersAndLookups();
    } else if (!sessionLoading && !currentUser) {
      setLoading(false);
    }
  }, [currentUser, sessionLoading]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<keyof Subscriber>('subscribedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  if (sessionLoading || loading || (!currentUser || (currentUser as any).role !== "admin")) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const filteredItems = items
    .filter((item) => {
      const matchSearch = search === '' || item.name.toLowerCase().includes(search.toLowerCase()) || item.email.toLowerCase().includes(search.toLowerCase());
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchState = stateFilter === 'all' || item.state === stateFilter;
      const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? item.isActive : !item.isActive);
      return matchSearch && matchCategory && matchState && matchStatus;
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
  const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const toggleSort = (field: keyof Subscriber) => { if (sortField === field) { setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); } else { setSortField(field); setSortDir('desc'); } };
  const hasActiveFilters = categoryFilter !== 'all' || stateFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2"><Users className="h-6 w-6 text-cyan-500" /> Subscribers</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage subscriber list and preferences</p>
        </div>
        <Button variant="outline" className="h-9 gap-2"><Download className="h-4 w-4" /> Export CSV</Button>
      </div>
      <Card className="border-border/60"><CardContent className="p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-9" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[140px] h-9 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Categories</SelectItem>{categoriesList.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger className="w-[140px] h-9 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="State" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All States</SelectItem>{statesList.map((s) => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] h-9 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Status</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent>
            </Select>
            {hasActiveFilters && <Button variant="ghost" size="sm" className="h-9 px-2" onClick={() => { setCategoryFilter('all'); setStateFilter('all'); setStatusFilter('all'); }}><X className="h-3.5 w-3.5 mr-1" /> Clear</Button>}
          </div>
        </div>
      </CardContent></Card>
      <Card className="border-border/60"><CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border bg-muted/30">
              <th className="text-left font-semibold text-foreground py-3 px-4">Subscriber</th>
              <th className="text-left font-semibold text-foreground py-3 px-2">Category</th>
              <th className="text-left font-semibold text-foreground py-3 px-2">State</th>
              <th className="text-left font-semibold text-foreground py-3 px-2">Education</th>
              <th className="text-left font-semibold text-foreground py-3 px-2">Status</th>
              <th className="text-right font-semibold text-foreground py-3 px-2 cursor-pointer" onClick={() => toggleSort('subscribedAt')}><div className="flex items-center gap-1 justify-end">Joined <ArrowUpDown className="h-3 w-3" /></div></th>
            </tr></thead>
            <tbody>
              {paginatedItems.map((item) => (
                <tr key={item.id} className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200">
                  <td className="py-3 px-4"><div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-violet-500 text-xs font-bold text-white">{item.name.split(' ').map(n => n[0]).join('')}</div>
                    <div><p className="font-medium text-foreground text-sm">{item.name}</p><p className="text-xs text-muted-foreground">{item.email}</p></div>
                  </div></td>
                  <td className="py-3 px-2"><Badge variant="outline" className="bg-secondary/45 border-border/40 text-foreground/80 font-medium text-[11px] px-2.5 py-1 rounded-lg group-hover:border-primary/20 group-hover:bg-secondary/60 transition-all">{item.category}</Badge></td>
                  <td className="py-3 px-2 text-muted-foreground text-xs">{item.state}</td>
                  <td className="py-3 px-2"><Badge variant="outline" className="bg-secondary/20 border-border/20 text-muted-foreground font-medium text-[11px] px-2 py-0.5 rounded-md">{item.education}</Badge></td>
                  <td className="py-3 px-2">
                    {item.isActive ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-emerald-500/10 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                        Active
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-red-500/10 bg-red-500/10 text-red-600 dark:text-red-400 shadow-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-current" />
                        Inactive
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right text-muted-foreground text-xs">{new Date(item.subscribedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                </tr>
              ))}
              {paginatedItems.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">No subscribers found</td></tr>}
            </tbody>
          </table>
        </div>
        {filteredItems.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-xs text-muted-foreground">Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} entries</span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}><ChevronLeft className="h-3.5 w-3.5" /></Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="icon" className="h-7 w-7 text-xs" onClick={() => setCurrentPage(page)}>{page}</Button>)}
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}><ChevronRight className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        )}
      </CardContent></Card>
    </div>
  );
}

export default Subscribers;
