"use client";

export const dynamic = 'force-static';
export const revalidate = 3600;

import { useState, useEffect } from "react";
import { Search, Plus, Pencil, Trash2, Map, MapPin, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { State } from '@prisma/client';
import { toast } from 'sonner';

const States = () => {
  const [items, setItems] = useState<State[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<State | null>(null);

  // Edit form states
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editActive, setEditActive] = useState(false);

  // Add form states
  const [addName, setAddName] = useState('');
  const [addCode, setAddCode] = useState('');
  const [addSlug, setAddSlug] = useState('');

  // Fetch states from DB on mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await fetch('/api/states');
        if (!response.ok) {
          throw new Error('Failed to fetch states');
        }
        const data = await response.json();
        setItems(data);
      } catch (err: any) {
        toast.error(err.message || 'Failed to load states');
      } finally {
        setLoading(false);
      }
    }
    fetchStates();
  }, []);

  const filteredItems = items.filter((item) => {
    const matchSearch = search === '' || item.name.toLowerCase().includes(search.toLowerCase()) || item.code.toLowerCase().includes(search.toLowerCase());
    
    let matchStatus = true;
    if (statusFilter === 'active') matchStatus = item.isActive === true;
    else if (statusFilter === 'inactive') matchStatus = item.isActive === false;
    
    return matchSearch && matchStatus;
  });

  const handleToggleActive = async (id: string, active: boolean) => {
    // Optimistic update
    setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: active } : item));
    try {
      const response = await fetch('/api/states', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update state status');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update state status');
      // Revert status
      setItems(prev => prev.map(item => item.id === id ? { ...item, isActive: !active } : item));
    }
  };

  const handleOpenEdit = (item: State) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditCode(item.code);
    setEditActive(item.isActive);
    setEditDialogOpen(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const response = await fetch('/api/states', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          name: editName,
          code: editCode,
          isActive: editActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update state');
      }
      setItems(prev => prev.map(item => item.id === selectedItem.id ? data : item));
      toast.success('State updated successfully');
      setEditDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update state');
    } finally {
      setSaving(false);
    }
  };

  const handleAddState = async () => {
    if (!addName.trim() || !addCode.trim()) {
      toast.error('State Name and Code are required');
      return;
    }
    const computedSlug = addSlug.trim() || addName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setCreating(true);
    try {
      const response = await fetch('/api/states', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addName,
          code: addCode.toUpperCase(),
          slug: computedSlug,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create state');
      }
      setItems(prev => [...prev, data]);
      toast.success('State created successfully');
      setAddName('');
      setAddCode('');
      setAddSlug('');
      setAddDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create state');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteState = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/states?id=${selectedItem.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete state');
      }
      setItems(prev => prev.filter(item => item.id !== selectedItem.id));
      toast.success('State deleted successfully');
      setDeleteDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete state');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2"><Map className="h-6 w-6 text-indigo-500" /> States</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage states and union territories for job browsing</p>
        </div>
        <Button className="h-9 gap-2" onClick={() => setAddDialogOpen(true)}><Plus className="h-4 w-4" /> Add State</Button>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search states..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-9" />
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
              Loading states...
            </div>
          </div>
        ) : (
          filteredItems.map((item) => (
            <Card key={item.id} className="sch-card transition-all">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/10 text-indigo-500 shadow-inner">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground text-sm truncate">{item.name}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-bold bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{item.code}</span>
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
        {!loading && filteredItems.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground">No states found</div>}
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit State</DialogTitle><DialogDescription>Update state information.</DialogDescription></DialogHeader>
          {selectedItem && (
            <div className="space-y-3 mt-2">
              <div>
                <Label htmlFor="editName">State Name</Label>
                <Input 
                  id="editName" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                  className="mt-1" 
                  disabled={saving}
                />
              </div>
              <div>
                <Label htmlFor="editCode">Code</Label>
                <Input 
                  id="editCode" 
                  value={editCode} 
                  onChange={(e) => setEditCode(e.target.value)} 
                  className="mt-1" 
                  maxLength={2} 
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
          <DialogHeader><DialogTitle>Delete State</DialogTitle><DialogDescription>Are you sure you want to delete "{selectedItem?.name}"?</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteState} disabled={deleting}>{deleting ? "Deleting..." : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add New State</DialogTitle><DialogDescription>Add a new state or union territory.</DialogDescription></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label htmlFor="addName">State Name *</Label>
              <Input 
                id="addName"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g., Puducherry" 
                className="mt-1" 
                disabled={creating}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="addCode">Code *</Label>
                <Input 
                  id="addCode"
                  value={addCode}
                  onChange={(e) => setAddCode(e.target.value)}
                  placeholder="e.g., PY" 
                  maxLength={2} 
                  className="mt-1" 
                  disabled={creating}
                />
              </div>
              <div>
                <Label htmlFor="addSlug">Slug</Label>
                <Input 
                  id="addSlug"
                  value={addSlug}
                  onChange={(e) => setAddSlug(e.target.value)}
                  placeholder="e.g., puducherry" 
                  className="mt-1" 
                  disabled={creating}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} disabled={creating}>Cancel</Button>
            <Button onClick={handleAddState} disabled={creating}>{creating ? "Creating..." : "Create State"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default States;
