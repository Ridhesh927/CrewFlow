"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { MessageCircle, X, Send, Users, User as UserIcon, Globe } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/store/useAuthStore";
import { useGetAllUsers } from "@/hooks/useUsers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ChatFilter = "all" | "team" | "individual";

export function ChatDrawer() {
  const user = useAuthStore((state) => state.user);
  const [isOpen, setIsOpen] = useState(false);
  const [chatFilter, setChatFilter] = useState<ChatFilter>("team");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [messages, setMessages] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const { data: usersData } = useGetAllUsers();
  const ROLE_RANK: Record<string, number> = {
    ADMIN: 5,
    SENIOR_TL: 4,
    TL: 3,
    CAPTAIN: 2,
    INTERN: 1,
  };

  const members = useMemo(() => {
    const list = usersData?.users || [];
    const myRank = ROLE_RANK[user?.role || ""] || 0;
    return list.filter((m: any) => {
      if (String(m.id) === String(user?.id)) return false;
      if (user?.role === "ADMIN") return true;
      const sameTeam = Boolean(user?.department && m.department === user.department);
      const higherLevel = (ROLE_RANK[m.role] || 0) > myRank;
      return sameTeam || higherLevel;
    });
  }, [usersData, user?.id, user?.role, user?.department]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    if (user?.department) set.add(user.department);
    if (user?.role === "ADMIN") {
      (usersData?.users || []).forEach((u: any) => {
        if (u.department) set.add(u.department);
      });
    }
    return Array.from(set).sort();
  }, [usersData, user?.department, user?.role]);

  const activeDepartment = selectedDepartment || user?.department || departments[0] || "General";

  const currentRoom = useMemo(() => {
    if (!user) return "General";
    if (chatFilter === "all") return "General";
    if (chatFilter === "individual") {
      if (!selectedUserId) return "";
      const a = Number(user.id);
      const b = Number(selectedUserId);
      return `dm:${Math.min(a, b)}:${Math.max(a, b)}`;
    }
    return activeDepartment;
  }, [user, chatFilter, selectedUserId, activeDepartment]);

  const selectedMember = useMemo(
    () => members.find((m: any) => String(m.id) === selectedUserId),
    [members, selectedUserId]
  );

  const visibleMessages = useMemo(
    () => messages.filter((m) => m.room === currentRoom),
    [messages, currentRoom]
  );

  useEffect(() => {
    if (!user) return;

    // Initialize socket connection with explicit socket origin and auth token
    const token = typeof window !== "undefined" ? localStorage.getItem("jwt_token") : null;
    const socketOrigin =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      (() => {
        try {
          return process.env.NEXT_PUBLIC_API_URL
            ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
            : "http://localhost:3001";
        } catch {
          return "http://localhost:3001";
        }
      })();

    const socketInstance: Socket = io(socketOrigin, {
      path: "/socket.io",
      auth: { token },
    });
    socketRef.current = socketInstance;

    const onMessageReceived = (data: any) => {
      setMessages((prev) => [...prev, data]);
    };

    socketInstance.on("receive_message", onMessageReceived);

    return () => {
      socketInstance.off("receive_message", onMessageReceived);
      socketInstance.disconnect();
      if (socketRef.current === socketInstance) {
        socketRef.current = null;
      }
    };
  }, [user]);

  useEffect(() => {
    if (!socketRef.current || !currentRoom) return;
    socketRef.current.emit("join_room", currentRoom);
  }, [currentRoom]);

  useEffect(() => {
    // Scroll to bottom on new message
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages, isOpen]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !user || !socketRef.current || !currentRoom) return;

    // Only send room and message; sender identity, role, and timestamp are server-derived
    socketRef.current.emit("send_message", {
      room: currentRoom,
      message: messageInput.trim(),
    });
    setMessageInput("");
  };

  if (!user) return null;

  return (
    <>
      {/* Floating Action Button */}
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed right-0 top-1/2 -translate-y-1/2 h-12 w-10 rounded-l-xl rounded-r-none shadow-xl z-40 bg-primary hover:bg-primary/90 transition-transform hover:-translate-x-0.5"
        size="icon"
      >
        <MessageCircle className="h-6 w-6 text-primary-foreground" />
      </Button>

      {/* Drawer Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/40 z-50 sm:hidden"
            />
            
            {/* Drawer Content */}
            <motion.div
              initial={{ x: "100%", opacity: 0.5 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0.5 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-screen w-full sm:w-[400px] bg-card border-l border-border shadow-2xl z-50 flex flex-col"
            >
              {/* Header */}
              <div className="p-4 border-b border-border/50 bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-primary" />
                      Team Chat
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {chatFilter === "all"
                        ? "Room: All (Company-wide)"
                        : chatFilter === "individual"
                        ? selectedMember
                          ? `Direct: ${selectedMember.name}`
                          : "Select a team member"
                        : `Room: ${activeDepartment}`}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="rounded-full">
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {/* Filter Tabs */}
                <div className="grid grid-cols-3 gap-1.5 bg-background/60 p-1 rounded-lg border border-border/50">
                  <button
                    type="button"
                    onClick={() => setChatFilter("all")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                      chatFilter === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatFilter("team")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                      chatFilter === "team" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Team
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatFilter("individual")}
                    className={cn(
                      "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                      chatFilter === "individual" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <UserIcon className="h-3.5 w-3.5" />
                    Direct
                  </button>
                </div>

                {/* Department Selector for Team Chat */}
                {chatFilter === "team" && departments.length > 0 && (
                  <Select value={activeDepartment} onValueChange={(val) => setSelectedDepartment(val || "")}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Select department..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Member Selector for Individual Chat */}
                {chatFilter === "individual" && (
                  <Select value={selectedUserId} onValueChange={(val) => setSelectedUserId(val || "")}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Choose a member to message..." />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((m: any) => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.name} ({m.role}{m.department ? ` • ${m.department}` : ""})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatFilter === "individual" && !selectedUserId ? (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3 opacity-60">
                    <UserIcon className="h-12 w-12" />
                    <p className="text-sm text-center">Select a member above to start a direct chat.</p>
                  </div>
                ) : visibleMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3 opacity-60">
                    <MessageCircle className="h-12 w-12" />
                    <p className="text-sm">No messages yet. Say hello!</p>
                  </div>
                ) : (
                  visibleMessages.map((msg, i) => {
                    const isMe = msg.senderName === user.name;
                    return (
                      <div
                        key={i}
                        className={cn("flex flex-col max-w-[85%]", isMe ? "ml-auto items-end" : "mr-auto items-start")}
                      >
                        <div className="flex items-center gap-1.5 mb-1 mx-1">
                          <span className="text-[10px] font-medium text-foreground/80">{msg.senderName}</span>
                          <span className="text-[9px] text-muted-foreground border px-1 rounded bg-muted/50">
                            {msg.senderRole}
                          </span>
                        </div>
                        <div
                          className={cn(
                            "px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words",
                            isMe 
                              ? "bg-primary text-primary-foreground rounded-tr-sm" 
                              : "bg-muted text-foreground rounded-tl-sm border"
                          )}
                        >
                          {msg.message}
                        </div>
                        <span className="text-[9px] text-muted-foreground mt-1 mx-1">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-border/50 bg-muted/10">
                <form onSubmit={sendMessage} className="flex items-center gap-2">
                  <Input
                    placeholder="Type a message..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    className="flex-1 rounded-full bg-background"
                  />
                  <Button type="submit" size="icon" className="rounded-full shrink-0" disabled={!messageInput.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
