"use client";

export const dynamic = 'force-static';
export const revalidate = 3600;

import { useState, useEffect } from "react";
import { Search, Plus, Pencil, Trash2, FolderTree, Briefcase, Landmark, GraduationCap, Train, Shield, Wrench, Heart, FileText, Building2, BookOpen, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Category } from '@prisma/client';
import { toast } from 'sonner';

const iconMap: Record<string, React.ElementType> = {
  Briefcase, Landmark, GraduationCap, Train, Shield, Wrench, Heart, FileText, Building2, BookOpen,
};

const Categories = () => {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Category | null>(null);

  // Edit form states
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editActive, setEditActive] = useState(false);

  // Add form states
  const [addName, setAddName] = useState('');
  const [addSlug, setAddSlug] = useState('');
  const [addDescription, setAddDescription] = useState('');

  // Fetch categories from DB on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('/api/categories');
        if (!response.ok) {
          throw new Error('Failed to fetch categories');
        }
        const data = await response.json();
        setItems(data);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load categories');
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const filteredItems = items.filter((item) => {
    const matchSearch = search === '' || item.name.toLowerCase().includes(search.toLowerCase()) || (item.description && item.description.toLowerCase().includes(search.toLowerCase()));

    let matchStatus = true;
    if (statusFilter === 'active') matchStatus = item.isActive === true;
    else if (statusFilter === 'inactive') matchStatus = item.isActive === false;

    return matchSearch && matchStatus;
  });

  const handleToggleActive = async (id: string, active: boolean) => {
    // Optimistic update
    setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: active } : item));
    try {
      const response = await fetch('/api/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update category status');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update category status');
      // Revert status
      setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: !active } : item));
    }
  };

  const handleOpenEdit = (item: Category) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditDescription(item.description);
    setEditActive(item.isActive);
    setEditDialogOpen(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const response = await fetch('/api/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          name: editName,
          description: editDescription,
          isActive: editActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update category');
      }
      setItems(prev => prev.map(item => item.id === selectedItem.id ? data : item));
      toast.success('Category updated successfully');
      setEditDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update category');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async () => {
    if (!addName.trim()) {
      toast.error('Category Name is required');
      return;
    }
    const computedSlug = addSlug.trim() || addName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setCreating(true);
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName,
          slug: computedSlug,
          description: addDescription,
          icon: 'Briefcase',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create category');
      }
      setItems(prev => [...prev, data]);
      toast.success('Category created successfully');
      setAddName('');
      setAddSlug('');
      setAddDescription('');
      setAddDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create category');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/categories?id=${selectedItem.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete category');
      }
      setItems(prev => prev.filter(item => item.id !== selectedItem.id));
      toast.success('Category deleted successfully');
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2"><FolderTree className="h-6 w-6 text-cyan-500" /> Categories</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage job categories and their settings</p>
        </div>
        <Button className="h-9 gap-2" onClick={() => setAddDialogOpen(true)}><Plus className="h-4 w-4" /> Add Category</Button>
      </div>
      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search categories..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-9" />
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            <div className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading categories...
            </div>
          </div>
        ) : (
          filteredItems.map((item) => {
            const Icon = iconMap[item.icon] || Briefcase;
            return (
              <Card key={item.id} className="sch-card transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/10 text-primary shadow-inner">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground text-sm">{item.name}</h3>
                        <p className="text-xs text-muted-foreground">{item.jobCount} jobs</p>
                      </div>
                    </div>
                    <Switch
                      checked={item.isActive}
                      onCheckedChange={(checked) => handleToggleActive(item.id, checked)}
                      className="data-[state=checked]:bg-emerald-500 animate-none"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 line-clamp-2">{item.description}</p>
                  <div className="flex items-center gap-1 mt-3">
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => handleOpenEdit(item)}><Pencil className="h-3 w-3" /> Edit</Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => { setSelectedItem(item); setDeleteDialogOpen(true); }}><Trash2 className="h-3 w-3" /> Delete</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
        {!loading && filteredItems.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground">No categories found</div>}
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Category</DialogTitle><DialogDescription>Update category information.</DialogDescription></DialogHeader>
          {selectedItem && (
            <div className="space-y-3 mt-2">
              <div>
                <Label htmlFor="editName">Category Name</Label>
                <Input
                  id="editName"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1"
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="editDesc">Description</Label>
                <Input
                  id="editDesc"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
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
          <DialogHeader><DialogTitle>Delete Category</DialogTitle><DialogDescription>Are you sure you want to delete "{selectedItem?.name}"? This will affect all jobs in this category.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteCategory} disabled={deleting}>{deleting ? "Deleting..." : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add New Category</DialogTitle><DialogDescription>Create a new job category.</DialogDescription></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label htmlFor="addName">Category Name *</Label>
              <Input
                id="addName"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g., Defence Jobs"
                className="mt-1"
                disabled={creating}
              />
            </div>
            <div>
              <Label htmlFor="addSlug">Slug *</Label>
              <Input
                id="addSlug"
                value={addSlug}
                onChange={(e) => setAddSlug(e.target.value)}
                placeholder="e.g., defence"
                className="mt-1"
                disabled={creating}
              />
            </div>
            <div>
              <Label htmlFor="addDesc">Description</Label>
              <Input
                id="addDesc"
                value={addDescription}
                onChange={(e) => setAddDescription(e.target.value)}
                placeholder="Brief description"
                className="mt-1"
                disabled={creating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} disabled={creating}>Cancel</Button>
            <Button onClick={handleAddCategory} disabled={creating}>{creating ? "Creating..." : "Create Category"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Categories;
