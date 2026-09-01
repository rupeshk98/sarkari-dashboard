"use client";

export const dynamic = 'force-static';
export const revalidate = 3600;

import { useState, useEffect } from "react";
import { Search, Plus, Pencil, Trash2, GraduationCap, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Education } from '@prisma/client';
import { toast } from 'sonner';

const Educations = () => {
  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Education | null>(null);

  // Edit form states
  const [editName, setEditName] = useState('');
  const [editActive, setEditActive] = useState(false);

  // Add form states
  const [addName, setAddName] = useState('');
  const [addSlug, setAddSlug] = useState('');

  // Fetch educations from DB on mount
  useEffect(() => {
    const fetchEducations = async () => {
      try {
        const response = await fetch('/api/educations');
        if (!response.ok) {
          throw new Error('Failed to fetch educations');
        }
        const data = await response.json();
        setItems(data);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load educations');
      } finally {
        setLoading(false);
      }
    }
    fetchEducations();
  }, []);

  const filteredItems = items.filter((item) => {
    const matchSearch = search === '' || item.name.toLowerCase().includes(search.toLowerCase());

    let matchStatus = true;
    if (statusFilter === 'active') matchStatus = item.isActive === true;
    else if (statusFilter === 'inactive') matchStatus = item.isActive === false;

    return matchSearch && matchStatus;
  });

  const handleToggleActive = async (id: string, active: boolean) => {
    // Optimistic update
    setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: active } : item));
    try {
      const response = await fetch('/api/educations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update education status');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update education status');
      // Revert status
      setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: !active } : item));
    }
  };

  const handleOpenEdit = (item: Education) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditActive(item.isActive);
    setEditDialogOpen(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const computedSlug = editName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const response = await fetch('/api/educations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          name: editName,
          slug: computedSlug,
          isActive: editActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update education');
      }
      setItems(prev => prev.map(item => item.id === selectedItem.id ? data : item));
      toast.success('Education updated successfully');
      setEditDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update education');
    } finally {
      setSaving(false);
    }
  };

  const handleAddEducation = async () => {
    if (!addName.trim()) {
      toast.error('Education Name is required');
      return;
    }
    const computedSlug = addSlug.trim() || addName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setCreating(true);
    try {
      const response = await fetch('/api/educations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName,
          slug: computedSlug,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create education');
      }
      setItems(prev => [...prev, data]);
      toast.success('Education created successfully');
      setAddName('');
      setAddSlug('');
      setAddDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create education');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEducation = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/educations?id=${selectedItem.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete education');
      }
      setItems(prev => prev.filter(item => item.id !== selectedItem.id));
      toast.success('Education deleted successfully');
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete education');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2"><GraduationCap className="h-6 w-6 text-indigo-500" /> Educations</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage education qualifications for job postings</p>
        </div>
        <Button className="h-9 gap-2" onClick={() => setAddDialogOpen(true)}><Plus className="h-4 w-4" /> Add Education</Button>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search educations..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-9" />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px] h-9 text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              {statusFilter !== 'all' && (
                <Button variant="ghost" size="sm" className="h-9 px-2" onClick={() => setStatusFilter('all')}>
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            <div className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading educations...
            </div>
          </div>
        ) : (
          filteredItems.map((item) => (
            <Card key={item.id} className="sch-card transition-all">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/10 text-indigo-500 shadow-inner">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground text-sm truncate">{item.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground">{item.jobCount} jobs</span>
                    </div>
                  </div>
                  <Switch
                    checked={item.isActive}
                    onCheckedChange={(checked) => handleToggleActive(item.id, checked)}
                    className="data-[state=checked]:bg-emerald-500 shrink-0 animate-none"
                  />
                </div>
                <div className="flex items-center gap-1 mt-3 pt-3 border-t border-border/50">
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => handleOpenEdit(item)}><Pencil className="h-3 w-3" /> Edit</Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => { setSelectedItem(item); setDeleteDialogOpen(true); }}><Trash2 className="h-3 w-3" /> Delete</Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
        {!loading && filteredItems.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground">No educations found</div>}
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Education</DialogTitle><DialogDescription>Update education qualification information.</DialogDescription></DialogHeader>
          {selectedItem && (
            <div className="space-y-3 mt-2">
              <div>
                <Label htmlFor="editName">Education Name</Label>
                <Input
                  id="editName"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <Label htmlFor="editActive" className="cursor-pointer">Active</Label>
                <Switch
                  id="editActive"
                  checked={editActive}
                  onCheckedChange={setEditActive}
                  className="data-[state=checked]:bg-emerald-500"
                  disabled={saving}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSaveChanges} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Education</DialogTitle><DialogDescription>Are you sure you want to delete "{selectedItem?.name}"?</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteEducation} disabled={deleting}>{deleting ? "Deleting..." : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add New Education</DialogTitle><DialogDescription>Add a new education qualification.</DialogDescription></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label htmlFor="addName">Education Name *</Label>
              <Input
                id="addName"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g., ITI"
                className="mt-1"
                disabled={creating}
              />
            </div>
            <div>
              <Label htmlFor="addSlug">Slug (Optional)</Label>
              <Input
                id="addSlug"
                value={addSlug}
                onChange={(e) => setAddSlug(e.target.value)}
                placeholder="e.g., iti"
                className="mt-1"
                disabled={creating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} disabled={creating}>Cancel</Button>
            <Button onClick={handleAddEducation} disabled={creating}>{creating ? "Creating..." : "Create Education"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Educations;
