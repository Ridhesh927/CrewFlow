"use client";

import { useMemo, useState } from "react";
import { Award, Ban, Loader2, Search, Star, UserX } from "lucide-react";
import { useGetAttendances } from "@/hooks/useAttendances";
import { useGetRatings } from "@/hooks/useRatings";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ExitStatus = "Completed" | "Terminated" | "Discontinued";

export default function UserStatusPage() {
  useDocumentTitle("Completed & Exit Records");
  const { data: attendanceData, isLoading: loadingAtt } = useGetAttendances();
  const { data: ratingsData, isLoading: loadingRatings } = useGetRatings();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ExitStatus>("Completed");

  const ratingsByUser = useMemo(() => {
    const map = new Map<number, { sum: number; count: number }>();
    const list = ratingsData?.ratings || [];
    for (const r of list) {
      const uid = r.userId ?? r.user?.id;
      if (!uid) continue;
      const entry = map.get(uid) || { sum: 0, count: 0 };
      entry.sum += Number(r.rating) || 0;
      entry.count += 1;
      map.set(uid, entry);
    }
    return map;
  }, [ratingsData]);

  const recordsByStatus = useMemo(() => {
    const grouped: Record<ExitStatus, any[]> = {
      Completed: [],
      Terminated: [],
      Discontinued: [],
    };
    const seenPerStatus: Record<ExitStatus, Set<number>> = {
      Completed: new Set(),
      Terminated: new Set(),
      Discontinued: new Set(),
    };

    const attendances = attendanceData?.attendances || [];
    const q = searchQuery.trim().toLowerCase();

    for (const rec of attendances) {
      const status = rec.status as ExitStatus;
      if (!grouped[status]) continue;
      if (seenPerStatus[status].has(rec.userId)) continue;

      const name = rec.user?.name || "";
      const email = rec.user?.email || "";
      const dept = typeof rec.user?.department === "string"
        ? rec.user.department
        : rec.user?.department?.name || "";

      if (
        q &&
        !name.toLowerCase().includes(q) &&
        !email.toLowerCase().includes(q) &&
        !dept.toLowerCase().includes(q)
      ) {
        continue;
      }

      seenPerStatus[status].add(rec.userId);
      grouped[status].push({
        ...rec,
        departmentName: dept || "-",
      });
    }

    return grouped;
  }, [attendanceData, searchQuery]);

  const isLoading = loadingAtt || loadingRatings;

  const renderTable = (status: ExitStatus) => {
    const rows = recordsByStatus[status];

    if (isLoading) {
      return (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      );
    }

    if (rows.length === 0) {
      return (
        <div className="flex flex-col h-48 items-center justify-center text-muted-foreground">
          <p className="text-sm">No {status.toLowerCase()} records found.</p>
        </div>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Group</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>{status === "Completed" ? "Rating" : "Reason"}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((rec: any) => {
            const ratingInfo = ratingsByUser.get(rec.userId);
            const avgRating = ratingInfo && ratingInfo.count > 0
              ? (ratingInfo.sum / ratingInfo.count).toFixed(1)
              : null;

            return (
              <TableRow key={rec.id}>
                <TableCell>
                  <div className="font-medium">{rec.user?.name || "Unknown"}</div>
                  <div className="text-xs text-muted-foreground">{rec.user?.email}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{rec.user?.role || "-"}</Badge>
                </TableCell>
                <TableCell>{rec.departmentName}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(rec.date).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {status === "Completed" ? (
                    avgRating ? (
                      <div className="flex items-center gap-1.5 font-medium">
                        <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                        <span>{avgRating} / 5.0</span>
                        <span className="text-xs text-muted-foreground">({ratingInfo?.count})</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">No rating yet</span>
                    )
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {rec.remarks?.trim() || "No reason provided"}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Completed & Exit Records</h1>
          <p className="text-sm text-muted-foreground">
            View completed interns with ratings, and terminated or discontinued members with reasons.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, group..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ExitStatus)}>
        <TabsList>
          <TabsTrigger value="Completed" className="gap-2">
            <Award className="h-4 w-4" />
            Completed ({recordsByStatus.Completed.length})
          </TabsTrigger>
          <TabsTrigger value="Terminated" className="gap-2">
            <UserX className="h-4 w-4" />
            Terminated ({recordsByStatus.Terminated.length})
          </TabsTrigger>
          <TabsTrigger value="Discontinued" className="gap-2">
            <Ban className="h-4 w-4" />
            Discontinued ({recordsByStatus.Discontinued.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="Completed" className="rounded-md border bg-card mt-4">
          {renderTable("Completed")}
        </TabsContent>
        <TabsContent value="Terminated" className="rounded-md border bg-card mt-4">
          {renderTable("Terminated")}
        </TabsContent>
        <TabsContent value="Discontinued" className="rounded-md border bg-card mt-4">
          {renderTable("Discontinued")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
