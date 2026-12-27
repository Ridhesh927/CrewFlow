"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Loader2, Plus, Users as UsersIcon, Eye, EyeOff, MoreHorizontal, Trash2, Power, Search, UserCog, Upload } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useGetAllUsers, useCreateUser, useToggleUserStatus, useDeleteUser, usePromoteUser, useUpdateUser, useBulkUpdateDepartment, useBulkUploadUsers, useAdminChangeUserPassword, UserRole } from "@/hooks/useUsers";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

import { AccessDenied } from "@/components/AccessDenied";

export default function UsersPage() {
  useDocumentTitle("User Management");
  const currentUser = useAuthStore((state) => state.user);
  const { data, isLoading } = useGetAllUsers(
    currentUser?.role === "ADMIN" ? { scope: "admin-management" } : undefined
  );
  const createUser = useCreateUser();
  const toggleStatus = useToggleUserStatus();
  const deleteUser = useDeleteUser();
  const promoteUser = usePromoteUser();
  const updateUser = useUpdateUser();
  const changeUserPassword = useAdminChangeUserPassword();
  const isMutating = deleteUser.isPending || promoteUser.isPending || updateUser.isPending || toggleStatus.isPending || changeUserPassword.isPending;
  const [open, setOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{ 
    isOpen: boolean; 
    type: 'delete' | 'status' | 'editRole' | 'editUser' | 'changePassword' | null; 
    user: any | null; 
    newRole: UserRole | "";
    editData: any;
  }>({ 
    isOpen: false, 
    type: null, 
    user: null, 
    newRole: "",
    editData: {}
  });
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "INTERN",
    department: "",
    specialId: "",
    phoneNo: "",
  });
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pointsSort, setPointsSort] = useState("DEFAULT");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [bulkDepartment, setBulkDepartment] = useState("");
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const bulkUpdateDepartment = useBulkUpdateDepartment();
  
  const [showCsvDialog, setShowCsvDialog] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const bulkUploadUsers = useBulkUploadUsers();

  const handleSelectUser = (id: number) => {
    setSelectedUserIds(prev => 
      prev.includes(id) ? prev.filter(userId => userId !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedUserIds(filteredUsers.map((u: any) => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleBulkUpdate = () => {
    if (selectedUserIds.length === 0 || !bulkDepartment) return;
    bulkUpdateDepartment.mutate(
      { userIds: selectedUserIds, department: bulkDepartment },
      {
        onSuccess: () => {
          setShowBulkDialog(false);
          setSelectedUserIds([]);
          setBulkDepartment("");
        }
      }
    );
  };

  const handleCsvUpload = () => {
    if (!csvFile) {
      toast.error("Please select a CSV file to upload");
      return;
    }
    const MAX_CSV_SIZE = 5 * 1024 * 1024;
    const isCsv = csvFile.name.toLowerCase().endsWith(".csv") || csvFile.type === "text/csv" || csvFile.type === "application/vnd.ms-excel";
    if (!isCsv) {
      toast.error("Invalid file format. Please upload a CSV file (.csv)");
      return;
    }
    if (csvFile.size > MAX_CSV_SIZE) {
      toast.error("File size exceeds 5MB limit");
      return;
    }
    const formData = new FormData();
    formData.append("file", csvFile);
    bulkUploadUsers.mutate(formData, {
      onSuccess: () => {
        setShowCsvDialog(false);
        setCsvFile(null);
      }
    });
  };

  const PROJECT_GROUPS = [
    "Full Stack",
    "Marketing",
    "Cyber Security",
    "UI/UX",
    "AI/DL",
    "AIDS",
  ] as const;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.role ||
      !formData.department ||
      !formData.specialId.trim() ||
      !formData.phoneNo.trim()
    ) {
      toast.error("Please fill in all required fields");
      return;
    }
    createUser.mutate(
      {
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
        specialId: formData.specialId.trim(),
        phoneNo: formData.phoneNo.trim(),
      },
      {
        onSuccess: () => {
          setOpen(false);
          setFormData({ name: "", email: "", password: "", role: "INTERN", department: "", specialId: "", phoneNo: "" });
        },
      }
    );
  };

  const users = data?.users || [];

  const departments = ["ALL", ...Array.from(new Set(users.map((u: any) => u.department).filter(Boolean)))] as string[];
  const roles = ["ALL", ...Array.from(new Set(users.map((u: any) => u.role).filter(Boolean)))] as string[];
  
  let filteredUsers = users.filter((u: any) => {
    const matchesDept = departmentFilter === "ALL" || u.department === departmentFilter;
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchesStatus = statusFilter === "ALL" || 
      (statusFilter === "ACTIVE" && u.isActive) || 
      (statusFilter === "DISABLED" && !u.isActive);
    const matchesSearch = 
      (u.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
      (u.email || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesRole && matchesStatus && matchesSearch;
  });

  if (pointsSort === "HIGH_TO_LOW") {
    filteredUsers.sort((a: any, b: any) => (b.points || 0) - (a.points || 0));
  } else if (pointsSort === "LOW_TO_HIGH") {
    filteredUsers.sort((a: any, b: any) => (a.points || 0) - (b.points || 0));
  }

  const totalPages = Math.ceil(filteredUsers.length / pageSize);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Reset page when filters change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [departmentFilter, roleFilter, statusFilter, pointsSort, searchQuery]);

  if (currentUser && !["ADMIN", "SENIOR_TL", "TL"].includes(currentUser.role)) {
    return <AccessDenied message="You do not have permission to access User Management. This page is restricted to administrators and team leaders." />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground mt-1">Manage system users, roles, and groups.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-input rounded-md px-3 bg-transparent h-10 w-[180px] focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <Search className="h-4 w-4 text-muted-foreground shrink-0 mr-2" />
            <input
              type="search"
              placeholder="Search users..."
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground w-full h-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={departmentFilter} onValueChange={v => setDepartmentFilter(v || "ALL")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Group" />
            </SelectTrigger>
            <SelectContent>
              {departments.map(dept => (
                <SelectItem key={dept} value={dept}>{dept === "ALL" ? "All Groups" : dept}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roleFilter} onValueChange={v => setRoleFilter(v || "ALL")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              {roles.map(role => (
                <SelectItem key={role} value={role}>{role === "ALL" ? "All Roles" : role}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={v => setStatusFilter(v || "ALL")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="DISABLED">Disabled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={pointsSort} onValueChange={v => setPointsSort(v || "DEFAULT")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort Points" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DEFAULT">Default Sort</SelectItem>
              <SelectItem value="HIGH_TO_LOW">Points: High to Low</SelectItem>
              <SelectItem value="LOW_TO_HIGH">Points: Low to High</SelectItem>
            </SelectContent>
          </Select>

          {currentUser?.role === 'ADMIN' && selectedUserIds.length > 0 && (
            <Dialog open={showBulkDialog} onOpenChange={setShowBulkDialog}>
              <DialogTrigger render={<Button variant="secondary" />}>
                <UserCog className="mr-2 h-4 w-4" /> Bulk Group Update ({selectedUserIds.length})
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Bulk Update Group</DialogTitle>
                  <DialogDescription>
                    Move {selectedUserIds.length} selected users to a new group (department).
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>New Group / Department</Label>
                    <Input 
                      value={bulkDepartment} 
                      onChange={(e) => setBulkDepartment(e.target.value)} 
                      placeholder="e.g. Design Team" 
                    />
                  </div>
                  <div className="flex justify-end gap-3 mt-4">
                    <Button variant="outline" onClick={() => setShowBulkDialog(false)}>Cancel</Button>
                    <Button onClick={handleBulkUpdate} disabled={bulkUpdateDepartment.isPending || !bulkDepartment}>
                      {bulkUpdateDepartment.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Update Groups
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {currentUser?.role === 'ADMIN' && (
            <Dialog open={showCsvDialog} onOpenChange={setShowCsvDialog}>
              <DialogTrigger render={<Button variant="outline" className="mr-2" />}>
                <Upload className="mr-2 h-4 w-4" /> Bulk Upload (CSV)
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Bulk Upload Users</DialogTitle>
                  <DialogDescription>
                    Upload a CSV file containing user details to onboard multiple users at once.
                    Required columns: email, password, name. Optional: role, department, specialId, phoneNo.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="csvFile">CSV File</Label>
                    <Input 
                      id="csvFile" 
                      type="file" 
                      accept=".csv,text/csv" 
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (file) {
                          const isCsv = file.name.toLowerCase().endsWith(".csv") || file.type === "text/csv" || file.type === "application/vnd.ms-excel";
                          if (!isCsv) {
                            toast.error("Invalid file format. Please select a CSV file (.csv)");
                            e.target.value = "";
                            setCsvFile(null);
                            return;
                          }
                          if (file.size > 5 * 1024 * 1024) {
                            toast.error("File size exceeds 5MB limit");
                            e.target.value = "";
                            setCsvFile(null);
                            return;
                          }
                        }
                        setCsvFile(file);
                      }} 
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setShowCsvDialog(false)}>Cancel</Button>
                    <Button onClick={handleCsvUpload} disabled={bulkUploadUsers.isPending || !csvFile}>
                      {bulkUploadUsers.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Upload Users
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}

          <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="mr-2 h-4 w-4" /> Add User
          </DialogTrigger>
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>
                Create a new user account with specific roles and group access.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name <span className="text-destructive">*</span></Label>
                <Input id="name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="Aarav Sharma" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                  <Input id="email" type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="aarav.sharma@example.com" autoComplete="off" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} required minLength={8} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="••••••••" autoComplete="new-password" className="pr-10" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role <span className="text-destructive">*</span></Label>
                  <Select required value={formData.role} onValueChange={(val) => setFormData({...formData, role: val || ""})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="SENIOR_TL">Senior TL</SelectItem>
                      <SelectItem value="TL">Team Leader</SelectItem>
                      <SelectItem value="CAPTAIN">Captain</SelectItem>
                      <SelectItem value="INTERN">Intern</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Group (Project) <span className="text-destructive">*</span></Label>
                  <Select required value={formData.department} onValueChange={(val) => setFormData({...formData, department: val || ""})}>
                    <SelectTrigger id="department">
                      <SelectValue placeholder="Select Group (Project)" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_GROUPS.map((group) => (
                        <SelectItem key={group} value={group}>
                          {group}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="specialId">Special ID <span className="text-destructive">*</span></Label>
                  <Input id="specialId" required value={formData.specialId} onChange={(e) => setFormData({...formData, specialId: e.target.value})} placeholder="EMP-1024" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phoneNo">Phone Number <span className="text-destructive">*</span></Label>
                  <Input id="phoneNo" type="tel" required value={formData.phoneNo} onChange={(e) => setFormData({...formData, phoneNo: e.target.value})} placeholder="+91 98765 43210" />
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={createUser.isPending}>
                  {createUser.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create User
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      
      <div className="rounded-md border bg-card">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col h-48 items-center justify-center text-muted-foreground">
            <UsersIcon className="h-10 w-10 mb-4 opacity-50" />
            <p>No users found.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {currentUser?.role === 'ADMIN' && (
                  <TableHead className="w-[40px]">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300"
                      checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}
                      onChange={handleSelectAll}
                    />
                  </TableHead>
                )}
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Special ID</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Points</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedUsers.map((u: any) => (
                <TableRow key={u.id} className={!u.isActive ? "opacity-50 grayscale" : ""}>
                  {currentUser?.role === 'ADMIN' && (
                    <TableCell>
                      <input 
                        type="checkbox" 
                        className="rounded border-gray-300"
                        checked={selectedUserIds.includes(u.id)}
                        onChange={() => handleSelectUser(u.id)}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="font-medium flex items-center gap-2">
                      {u.name}
                      {!u.isActive && <Badge variant="destructive" className="h-5 px-1 text-[10px]">Disabled</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.role === 'ADMIN' ? 'default' : u.role === 'INTERN' ? 'secondary' : 'outline'}>
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{u.department || "-"}</TableCell>
                  <TableCell>{u.specialId || "-"}</TableCell>
                  <TableCell>{u.phoneNo || "-"}</TableCell>
                  <TableCell>{u.points}</TableCell>
                  <TableCell>
                    {!u.isProtected && currentUser?.role === 'ADMIN' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" className="h-8 w-8 p-0" />}>
                            <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setConfirmDialog({ isOpen: true, type: 'editUser', user: u, newRole: u.role, editData: { name: u.name, department: u.department, specialId: u.specialId || "", phoneNo: u.phoneNo || "", managerId: u.managerId ? String(u.managerId) : "none" } })}>
                            <UserCog className="mr-2 h-4 w-4" />
                            Edit User
                          </DropdownMenuItem>
                          {(currentUser?.role === 'ADMIN' || currentUser?.role === 'SENIOR_TL') && (
                            <DropdownMenuItem onClick={() => setConfirmDialog({ isOpen: true, type: 'changePassword', user: u, newRole: u.role, editData: { newPassword: "" } })}>
                              <UserCog className="mr-2 h-4 w-4" />
                              Change Password
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => setConfirmDialog({ isOpen: true, type: 'editRole', user: u, newRole: u.role, editData: {} })}>
                            <UserCog className="mr-2 h-4 w-4" />
                            Edit Role
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setConfirmDialog({ isOpen: true, type: 'status', user: u, newRole: "", editData: {} })}>
                            <Power className="mr-2 h-4 w-4" />
                            {u.isActive ? "Disable Account" : "Enable Account"}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setConfirmDialog({ isOpen: true, type: 'delete', user: u, newRole: "", editData: {} })} className="text-red-600 focus:text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Account
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredUsers.length)} of {filteredUsers.length} entries
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.isOpen} onOpenChange={(isOpen) => !isOpen && setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmDialog.type === 'delete' ? 'Delete Account' 
                : confirmDialog.type === 'editRole' ? 'Edit User Role' 
                : confirmDialog.type === 'editUser' ? 'Edit User Details'
                : confirmDialog.type === 'changePassword' ? 'Change User Password'
                : (confirmDialog.user?.isActive ? 'Disable Account' : 'Enable Account')}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.type === 'delete' 
                ? `Are you sure you want to permanently delete ${confirmDialog.user?.name}'s account? All their data will be erased. This action cannot be undone.` 
                : confirmDialog.type === 'editRole'
                ? `Change the role for ${confirmDialog.user?.name}. Note: Your own role determines which roles you can assign.`
                : confirmDialog.type === 'editUser'
                ? `Update details for ${confirmDialog.user?.name}.`
                : confirmDialog.type === 'changePassword'
                ? `Set a new password for ${confirmDialog.user?.name}.`
                : `Are you sure you want to ${confirmDialog.user?.isActive ? 'disable' : 'enable'} ${confirmDialog.user?.name}'s account?`}
            </DialogDescription>
          </DialogHeader>
          
          {confirmDialog.type === 'editRole' && (
            <div className="py-4 space-y-2">
              <Label>New Role</Label>
              <Select value={confirmDialog.newRole} onValueChange={(val) => setConfirmDialog({ ...confirmDialog, newRole: val || "" })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="SENIOR_TL">Senior TL</SelectItem>
                  <SelectItem value="TL">Team Leader</SelectItem>
                  <SelectItem value="CAPTAIN">Captain</SelectItem>
                  <SelectItem value="INTERN">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {confirmDialog.type === 'changePassword' && (
            <div className="py-4 space-y-2">
              <Label>New Password</Label>
              <Input
                type="password"
                placeholder="Min 8 chars, upper, lower, number, special"
                value={confirmDialog.editData?.newPassword || ""}
                onChange={(e) => setConfirmDialog({ ...confirmDialog, editData: { ...confirmDialog.editData, newPassword: e.target.value } })}
              />
            </div>
          )}

          {confirmDialog.type === 'editUser' && (
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={confirmDialog.editData?.name} onChange={(e) => setConfirmDialog({...confirmDialog, editData: {...confirmDialog.editData, name: e.target.value}})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input value={confirmDialog.editData?.department} onChange={(e) => setConfirmDialog({...confirmDialog, editData: {...confirmDialog.editData, department: e.target.value}})} />
                </div>
                <div className="space-y-2">
                  <Label>Manager</Label>
                  <Select value={confirmDialog.editData?.managerId} onValueChange={(val) => setConfirmDialog({...confirmDialog, editData: {...confirmDialog.editData, managerId: val || "none"}})}>
                    <SelectTrigger><SelectValue placeholder="Select Manager" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Manager</SelectItem>
                      {users.filter((u: any) => u.id !== confirmDialog.user?.id && ["ADMIN", "SENIOR_TL", "TL", "CAPTAIN"].includes(u.role)).map((u: any) => (
                        <SelectItem key={u.id} value={String(u.id)}>{u.name} ({u.role})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Special ID</Label>
                  <Input value={confirmDialog.editData?.specialId} onChange={(e) => setConfirmDialog({...confirmDialog, editData: {...confirmDialog.editData, specialId: e.target.value}})} />
                </div>
                <div className="space-y-2">
                  <Label>Phone No</Label>
                  <Input value={confirmDialog.editData?.phoneNo} onChange={(e) => setConfirmDialog({...confirmDialog, editData: {...confirmDialog.editData, phoneNo: e.target.value}})} />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 mt-4">
            <Button 
              variant="outline" 
              disabled={isMutating}
              onClick={() => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })}
            >
              Cancel
            </Button>
            <Button 
              variant={confirmDialog.type === 'delete' ? "destructive" : "default"}
              disabled={isMutating}
              onClick={() => {
                if (confirmDialog.type === 'delete') {
                  deleteUser.mutate(confirmDialog.user.id, {
                    onSuccess: () => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })
                  });
                } else if (confirmDialog.type === 'editRole' && confirmDialog.newRole) {
                  promoteUser.mutate({ id: confirmDialog.user.id, newRole: confirmDialog.newRole }, {
                    onSuccess: () => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })
                  });
                } else if (confirmDialog.type === 'changePassword') {
                  if (!confirmDialog.editData?.newPassword) {
                    toast.error("Please enter a new password");
                    return;
                  }
                  changeUserPassword.mutate(
                    { id: confirmDialog.user.id, newPassword: confirmDialog.editData.newPassword },
                    { onSuccess: () => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} }) }
                  );
                } else if (confirmDialog.type === 'editUser') {
                  const payload = {
                    ...confirmDialog.editData,
                    managerId: confirmDialog.editData.managerId === "none" ? null : parseInt(confirmDialog.editData.managerId)
                  };
                  updateUser.mutate({ id: confirmDialog.user.id, data: payload }, {
                    onSuccess: () => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })
                  });
                } else {
                  toggleStatus.mutate(confirmDialog.user.id, {
                    onSuccess: () => setConfirmDialog({ isOpen: false, type: null, user: null, newRole: "", editData: {} })
                  });
                }
              }}
            >
              {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {confirmDialog.type === 'delete' ? 'Delete' : 'Confirm'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
