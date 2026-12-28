"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { InterviewDate } from "@/components/InterviewDate";
import { InterviewDialog } from "@/components/InterviewForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { deleteInterview, getInterview, InterviewDetail } from "@/lib/api";
import { STATUS_COLORS } from "@/lib/statusColors";

function MatchedNodesCard({ detail }: { detail: InterviewDetail }) {
  const isHeuristic = detail.interview.matched_by === "heuristic";
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nodes to prepare</CardTitle>
        <CardDescription>
          {isHeuristic
            ? "Matched by tags and titles only. Ask your assistant, connected over MCP, to match this interview for nodes that fit by meaning."
            : "Matched by your assistant."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {detail.matched_nodes.length === 0 && (
          <p className="text-sm text-muted-foreground">No nodes match this job description.</p>
        )}
        <ul>
          {detail.matched_nodes.map(({ node, goal, match, reason }) => (
            <li key={node.id} className="flex items-start gap-3 border-t py-2 first:border-t-0">
              <span className="mt-1.5 flex">
                <GoalColorDot color={goal.color} />
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  className="text-sm font-medium underline-offset-4 hover:underline"
                  href={`/goals/${goal.id}`}
                >
                  {node.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  <span style={{ color: STATUS_COLORS[node.status] }}>
                    {node.status.replace("_", " ")}
                  </span>
                  {" · "}
                  {reason}
                </p>
              </div>
              <span className="text-sm font-medium tabular-nums">{Math.round(match * 100)}%</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function InterviewPage() {
  const { interviewId } = useParams<{ interviewId: string }>();
  const router = useRouter();
  const detail = useQuery({
    queryKey: ["interviews", interviewId],
    queryFn: () => getInterview(interviewId),
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteInterview(interviewId),
    onSuccess: () => {
      router.push("/interviews");
      // Exact, so this page doesn't refetch the interview that's now gone.
      queryClient.invalidateQueries({ queryKey: ["interviews"], exact: true });
    },
  });

  if (detail.isPending) return <p className="p-6 text-muted-foreground">Loading interview...</p>;
  if (detail.isError) return <p className="p-6 text-destructive">{detail.error.message}</p>;
  const { interview } = detail.data;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-6">
      <Link
        href="/interviews"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" />
        Interviews
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{interview.company}</h1>
          <InterviewDate roundDate={interview.round_date} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            <Pencil />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsDeleting(true)}>
            <Trash2 />
            Delete
          </Button>
        </div>
      </div>

      <MatchedNodesCard detail={detail.data} />
      <Card>
        <CardHeader>
          <CardTitle>Job description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm break-words whitespace-pre-wrap">{interview.jd_text}</p>
        </CardContent>
      </Card>

      <InterviewDialog
        isOpen={isEditing}
        interview={interview}
        onClose={() => setIsEditing(false)}
      />
      <AlertDialog open={isDeleting} onOpenChange={setIsDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this interview?</AlertDialogTitle>
            <AlertDialogDescription>
              Its nodes stay, but the {interview.company} interview stops pushing them up on Today.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorText message={remove.error?.message} />
          <AlertDialogFooter>
            <AlertDialogCancel>Keep interview</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                // Stays open until the delete finishes, so a failure can be shown here.
                event.preventDefault();
                remove.mutate();
              }}
            >
              Delete interview
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
