"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FinishWorkForm } from "@/components/FinishWorkForm";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ActiveWorkSession,
  endWorkSession,
  getActiveWorkSession,
  WorkSessionFinish,
} from "@/lib/api";

function formatElapsed(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

export default function WorkSessionPage() {
  const activeWorkSession = useQuery({
    queryKey: ["active-work-session"],
    queryFn: getActiveWorkSession,
  });

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 p-4 sm:p-6">
      <ErrorText message={activeWorkSession.error?.message} />
      {activeWorkSession.isPending && <Skeleton className="h-64 w-full rounded-xl" />}
      {activeWorkSession.data === null && (
        <p className="text-muted-foreground">
          No timer is running.{" "}
          <Link className="text-primary underline-offset-4 hover:underline" href="/">
            Pick something on Today
          </Link>
        </p>
      )}
      {activeWorkSession.data && (
        <RunningWorkSession
          key={activeWorkSession.data.work_session.id}
          activeWorkSession={activeWorkSession.data}
        />
      )}
    </div>
  );
}

function RunningWorkSession({ activeWorkSession }: { activeWorkSession: ActiveWorkSession }) {
  const { work_session: workSession, node } = activeWorkSession;
  const queryClient = useQueryClient();
  const router = useRouter();
  // Worked out from the stored start time, so the clock survives a reload.
  const startedAt = Date.parse(workSession.timer?.started_at ?? "");
  const [now, setNow] = useState(() => Date.now());
  // Set when End is pressed; the clock stops and the finish form opens.
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);

  useEffect(() => {
    if (timerMinutes !== null) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timerMinutes]);

  const end = useMutation({
    mutationFn: (finish: WorkSessionFinish) => endWorkSession(workSession.id, finish),
    onSuccess: () => {
      // Cleared straight away so RunningTimerRedirect doesn't send Today back here.
      queryClient.setQueryData(["active-work-session"], null);
      queryClient.invalidateQueries({ queryKey: ["picker"] });
      queryClient.invalidateQueries({ queryKey: ["nodes"] });
      queryClient.invalidateQueries({ queryKey: ["tree"] });
      router.push("/");
    },
  });

  function endTimer() {
    const endedAt = Date.now();
    setNow(endedAt);
    setTimerMinutes(Math.floor((endedAt - startedAt) / 60_000));
  }

  return (
    <>
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Work session</p>
        <h1 className="text-2xl font-semibold">{node.title}</h1>
      </div>

      {node.done_criteria && (
        <Card className="gap-1 p-4">
          <p className="text-xs text-muted-foreground">Done when</p>
          <p>{node.done_criteria}</p>
        </Card>
      )}

      <div className="space-y-1 text-center">
        <p className="font-mono text-6xl tabular-nums">{formatElapsed(now - startedAt)}</p>
        <p className="text-sm text-muted-foreground">Estimate {node.est_minutes} min</p>
      </div>

      {timerMinutes === null ? (
        <Button size="lg" className="w-full" onClick={endTimer}>
          End
        </Button>
      ) : (
        <FinishWorkForm
          node={node}
          initialMinutes={String(timerMinutes)}
          cancelLabel="Keep going"
          isSaving={end.isPending}
          errorMessage={end.error?.message}
          onSubmit={(finish) => end.mutate(finish)}
          onCancel={() => setTimerMinutes(null)}
        />
      )}
    </>
  );
}
