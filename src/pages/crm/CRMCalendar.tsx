import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Calendar as CalendarIcon, Plus, Clock, MapPin, User, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format, startOfWeek, addDays, isSameDay, parseISO } from "date-fns";

export default function CRMCalendar() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const weekStart = startOfWeek(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["crm-appointments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*, leads(first_name, last_name)")
        .order("start_time", { ascending: true })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const addMutation = useMutation({
    mutationFn: async (form: any) => {
      const { error } = await supabase.from("appointments").insert(form);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-appointments"] });
      setAddOpen(false);
      toast({ title: "Appointment created" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const startTime = `${fd.get("date")}T${fd.get("time")}:00`;
    const endTime = `${fd.get("date")}T${fd.get("end_time")}:00`;
    addMutation.mutate({
      title: fd.get("title") as string,
      start_time: startTime,
      end_time: endTime,
      location: fd.get("location") as string || null,
      notes: fd.get("notes") as string || null,
      status: "scheduled",
    });
  };

  const statusColor: Record<string, string> = {
    scheduled: "bg-blue-500/20 text-blue-400",
    confirmed: "bg-green-500/20 text-green-400",
    completed: "bg-muted text-muted-foreground",
    canceled: "bg-red-500/20 text-red-400",
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Calendar</h1>
          <p className="text-sm text-muted-foreground">{appointments.length} appointments</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> New Appointment</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Appointment</DialogTitle></DialogHeader>
            <form onSubmit={handleAdd} className="space-y-3">
              <div><Label>Title*</Label><Input name="title" required placeholder="Meeting with client" /></div>
              <div className="grid grid-cols-3 gap-2">
                <div><Label>Date*</Label><Input name="date" type="date" required /></div>
                <div><Label>Start*</Label><Input name="time" type="time" required /></div>
                <div><Label>End*</Label><Input name="end_time" type="time" required /></div>
              </div>
              <div><Label>Location</Label><Input name="location" placeholder="Zoom / Office" /></div>
              <div><Label>Notes</Label><Textarea name="notes" rows={2} /></div>
              <Button type="submit" className="w-full" disabled={addMutation.isPending}>
                {addMutation.isPending ? "Creating..." : "Create Appointment"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Week view */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => {
          const dayAppts = appointments.filter((a: any) => isSameDay(parseISO(a.start_time), day));
          const isToday = isSameDay(day, new Date());
          return (
            <div key={day.toISOString()} className="min-h-[120px]">
              <div className={`text-center text-xs font-medium p-1 rounded-t-lg ${isToday ? "bg-primary/20 text-primary" : "bg-muted/30 text-muted-foreground"}`}>
                <p>{format(day, "EEE")}</p>
                <p className={`text-lg font-bold ${isToday ? "text-primary" : "text-foreground"}`}>{format(day, "d")}</p>
              </div>
              <div className="border border-t-0 border-border/30 rounded-b-lg p-1 space-y-1 min-h-[80px]">
                {dayAppts.map((appt: any) => (
                  <div key={appt.id} className={`p-1.5 rounded text-[10px] ${statusColor[appt.status] || "bg-muted/30"}`}>
                    <p className="font-medium truncate">{appt.title}</p>
                    <p className="opacity-70">{format(parseISO(appt.start_time), "h:mm a")}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Upcoming list */}
      <Card className="p-4 border-border/50">
        <h3 className="font-semibold text-sm mb-3">All Appointments</h3>
        <div className="space-y-2">
          {appointments.length === 0 && (
            <p className="text-xs text-muted-foreground py-4 text-center">No appointments scheduled yet.</p>
          )}
          {appointments.map((appt: any) => (
            <div key={appt.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors">
              <div className={`w-1 h-10 rounded-full ${appt.status === "confirmed" ? "bg-green-500" : appt.status === "canceled" ? "bg-red-500" : "bg-blue-500"}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{appt.title}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {format(parseISO(appt.start_time), "MMM d, h:mm a")}
                  </span>
                  {appt.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {appt.location}
                    </span>
                  )}
                </div>
              </div>
              <Badge variant="outline" className={`text-[10px] ${statusColor[appt.status] || ""}`}>
                {appt.status}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
