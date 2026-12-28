"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getKnowledgeTest, submitAttempt, TestQuestion } from "@/lib/api";
import { cn } from "@/lib/utils";

function AnswerInput({
  question,
  answer,
  onChange,
}: {
  question: TestQuestion;
  answer: string;
  onChange: (answer: string) => void;
}) {
  if (question.type === "mcq") {
    return (
      <div className="space-y-2">
        {question.choices?.map((choice, index) => (
          <button
            key={index}
            type="button"
            className={cn(
              "w-full cursor-pointer rounded-md border p-3 text-left text-sm transition-colors",
              "hover:bg-accent",
              answer === String(index) && "border-primary bg-primary/10",
            )}
            onClick={() => onChange(String(index))}
          >
            {choice}
          </button>
        ))}
      </div>
    );
  }
  if (question.type === "short") {
    return (
      <Input
        aria-label="Your answer"
        placeholder="A word, number or short phrase"
        value={answer}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <Textarea
      aria-label="Your answer"
      placeholder="Explain in a few sentences"
      rows={6}
      value={answer}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export default function KnowledgeTestPage() {
  const { knowledgeTestId } = useParams<{ knowledgeTestId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const knowledgeTest = useQuery({
    queryKey: ["knowledge-tests", knowledgeTestId],
    queryFn: () => getKnowledgeTest(knowledgeTestId),
  });
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const submit = useMutation({
    mutationFn: () => submitAttempt(knowledgeTestId, answers),
    onSuccess: (attemptDetail) => {
      queryClient.setQueryData(["attempts", attemptDetail.attempt.id], attemptDetail);
      router.replace(`/knowledge-tests/attempts/${attemptDetail.attempt.id}`);
    },
  });

  if (knowledgeTest.isPending) {
    return <p className="p-6 text-muted-foreground">Loading test...</p>;
  }
  if (knowledgeTest.isError) {
    return <p className="p-6 text-destructive">{knowledgeTest.error.message}</p>;
  }

  const questions = knowledgeTest.data.questions;
  const question = questions[position];
  const isLast = position === questions.length - 1;
  const unanswered = questions.filter((each) => !answers[each.id]?.trim()).length;

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <p className="mb-2 text-sm text-muted-foreground">
        Question {position + 1} of {questions.length}
      </p>
      <Card>
        <CardContent className="space-y-4">
          <p className="font-medium whitespace-pre-line">{question.prompt}</p>
          <AnswerInput
            key={question.id}
            question={question}
            answer={answers[question.id] ?? ""}
            onChange={(answer) => setAnswers({ ...answers, [question.id]: answer })}
          />
        </CardContent>
      </Card>
      <div className="mt-4 flex items-center gap-2">
        <Button
          variant="outline"
          disabled={position === 0}
          onClick={() => setPosition(position - 1)}
        >
          Back
        </Button>
        <div className="ml-auto flex items-center gap-3">
          {isLast && unanswered > 0 && (
            <span className="text-sm text-muted-foreground">{unanswered} unanswered</span>
          )}
          {isLast ? (
            <Button disabled={submit.isPending} onClick={() => submit.mutate()}>
              {submit.isPending ? "Grading..." : "Submit"}
            </Button>
          ) : (
            <Button onClick={() => setPosition(position + 1)}>Next</Button>
          )}
        </div>
      </div>
      <div className="mt-2">
        <ErrorText message={submit.error?.message} />
      </div>
    </div>
  );
}
