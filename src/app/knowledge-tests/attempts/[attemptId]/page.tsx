"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";

import { ErrorText } from "@/components/ErrorText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AttemptDetail, getAttempt, Question, startKnowledgeTest } from "@/lib/api";

// Checks for grades from the user's assistant while explain answers wait.
const WAITING_REFRESH_MS = 10_000;

function shownAnswer(question: Question, answer: string): string {
  if (!answer.trim()) return "No answer";
  if (question.type === "mcq") return question.choices?.[Number(answer)] ?? answer;
  return answer;
}

function expectedAnswer(question: Question): string {
  if (question.type === "mcq") return question.choices?.[question.correct_choice ?? 0] ?? "";
  if (question.type === "short") return question.accepted_answers?.join(" / ") ?? "";
  return question.rubric ?? "";
}

function ScoreLabel({ score }: { score: number | null }) {
  if (score === null) return <Badge variant="outline">Waiting for a grade</Badge>;
  if (score === 1) return <Badge variant="secondary">Correct</Badge>;
  if (score === 0) return <Badge variant="destructive">Wrong</Badge>;
  return <Badge variant="secondary">{Math.round(score * 100)}%</Badge>;
}

function Summary({ attemptDetail }: { attemptDetail: AttemptDetail }) {
  const { attempt, knowledge_test: knowledgeTest } = attemptDetail;
  if (attempt.grade === null) {
    const waiting = attempt.results.filter((result) => result.score === null).length;
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Waiting for grades</h1>
        <p className="text-muted-foreground">
          {waiting} written {waiting === 1 ? "answer is" : "answers are"} waiting for a grade. Ask
          your assistant connected to Questline to grade them; this page updates when it has.
        </p>
        {attempt.grading_error && (
          <ErrorText message={`Grading with your Claude key failed: ${attempt.grading_error}`} />
        )}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{attempt.grade.score}%</h1>
        {attempt.grade.passed ? (
          <Badge variant="secondary">Passed</Badge>
        ) : (
          <Badge variant="outline">Not passed</Badge>
        )}
      </div>
      <p className="text-muted-foreground">Pass mark {knowledgeTest.pass_mark}%.</p>
      {attemptDetail.weakest_nodes.length > 0 && (
        <p>
          Revisit:{" "}
          {attemptDetail.weakest_nodes.map((weakNode) => weakNode.title).join(", ")}
        </p>
      )}
    </div>
  );
}

export default function AttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attempt = useQuery({
    queryKey: ["attempts", attemptId],
    queryFn: () => getAttempt(attemptId),
    refetchInterval: (query) =>
      query.state.data?.attempt.grade === null ? WAITING_REFRESH_MS : false,
  });
  const retake = useMutation({
    mutationFn: (rootNodeId: string) => startKnowledgeTest(rootNodeId),
    onSuccess: (knowledgeTest) =>
      router.push(`/knowledge-tests/${knowledgeTest.knowledge_test.id}`),
  });

  if (attempt.isPending) return <p className="p-6 text-muted-foreground">Loading result...</p>;
  if (attempt.isError) return <p className="p-6 text-destructive">{attempt.error.message}</p>;
  const rootNodeId = attempt.data.knowledge_test.root_node_id;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
      <Summary attemptDetail={attempt.data} />
      <ul className="space-y-3">
        {attempt.data.questions.map(({ question, node_title: nodeTitle, result }, index) => (
          <li key={question.id}>
            <Card>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium whitespace-pre-line">
                    {index + 1}. {question.prompt}
                  </p>
                  <ScoreLabel score={result.score} />
                </div>
                <p className="text-muted-foreground">{nodeTitle}</p>
                <p>
                  <span className="text-muted-foreground">Your answer: </span>
                  <span className="whitespace-pre-line">
                    {shownAnswer(question, result.answer)}
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">
                    {question.type === "explain" ? "Rubric: " : "Answer: "}
                  </span>
                  {expectedAnswer(question)}
                </p>
                {result.feedback && <p>{result.feedback}</p>}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      {rootNodeId !== null && (
        <div className="space-y-2">
          <Button
            variant="outline"
            disabled={retake.isPending}
            onClick={() => retake.mutate(rootNodeId)}
          >
            Take another test
          </Button>
          <ErrorText message={retake.error?.message} />
        </div>
      )}
    </div>
  );
}
