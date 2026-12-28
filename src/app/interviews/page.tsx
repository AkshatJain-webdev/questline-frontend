"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { InterviewDate } from "@/components/InterviewDate";
import { InterviewDialog } from "@/components/InterviewForm";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listInterviews } from "@/lib/api";
import { daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";

export default function InterviewsPage() {
  const router = useRouter();
  const interviews = useQuery({ queryKey: ["interviews"], queryFn: listInterviews });
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Interviews</h1>
        <Button onClick={() => setIsAdding(true)}>
          <Plus />
          Add interview
        </Button>
      </div>

      {interviews.isPending && <p className="text-muted-foreground">Loading interviews...</p>}
      {interviews.isError && <p className="text-destructive">{interviews.error.message}</p>}
      {interviews.data?.length === 0 && (
        <p className="text-muted-foreground">
          No interviews yet. Add one with its job description to see which nodes to prepare.
        </p>
      )}

      <ul className="space-y-2">
        {interviews.data?.map((interview) => (
          <li key={interview.id}>
            <Card
              className={cn(
                "relative flex-row items-center gap-3 p-4 transition-colors hover:bg-accent",
                daysUntil(interview.round_date) < 0 && "opacity-50",
              )}
            >
              <div className="min-w-0 flex-1">
                {/* The ::after layer stretches this link over the whole card. */}
                <Link
                  className="font-medium after:absolute after:inset-0"
                  href={`/interviews/${interview.id}`}
                >
                  {interview.company}
                </Link>
                <InterviewDate roundDate={interview.round_date} />
              </div>
              <span className="text-sm text-muted-foreground">
                {interview.matches.length} {interview.matches.length === 1 ? "node" : "nodes"}
              </span>
            </Card>
          </li>
        ))}
      </ul>

      <InterviewDialog
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
        onSaved={(interview) => router.push(`/interviews/${interview.id}`)}
      />
    </div>
  );
}
