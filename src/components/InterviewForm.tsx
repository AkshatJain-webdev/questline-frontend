"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createInterview, Interview, updateInterview } from "@/lib/api";

function InterviewForm({
  interview,
  onClose,
  onSaved,
}: {
  interview?: Interview;
  onClose: () => void;
  onSaved?: (interview: Interview) => void;
}) {
  const [company, setCompany] = useState(interview?.company ?? "");
  const [roundDate, setRoundDate] = useState(interview?.round_date ?? "");
  const [jobDescription, setJobDescription] = useState(interview?.jd_text ?? "");

  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => {
      const fields = { company, round_date: roundDate, jd_text: jobDescription };
      return interview ? updateInterview(interview.id, fields) : createInterview(fields);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["interviews"] });
      onClose();
      onSaved?.(saved);
    },
  });

  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid grid-cols-2 gap-4">
        <FormField id="interview-company" label="Company">
          <Input
            id="interview-company"
            required
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </FormField>
        <FormField id="interview-date" label="Date">
          <Input
            id="interview-date"
            type="date"
            required
            value={roundDate}
            onChange={(event) => setRoundDate(event.target.value)}
          />
        </FormField>
      </div>
      <FormField id="interview-jd" label="Job description">
        <Textarea
          id="interview-jd"
          className="max-h-[40svh]"
          rows={8}
          required
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
        />
      </FormField>
      {interview?.matched_by === "assistant" && jobDescription !== interview.jd_text && (
        <p className="text-sm text-muted-foreground">
          Saving a new job description replaces your assistant&apos;s matches.
        </p>
      )}
      <ErrorText message={save.error?.message} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

// With an interview it edits that one; without one it adds a new one.
export function InterviewDialog({
  isOpen,
  interview,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  interview?: Interview;
  onClose: () => void;
  onSaved?: (interview: Interview) => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{interview ? "Edit interview" : "Add interview"}</DialogTitle>
          <DialogDescription>
            Nodes that match the job description rank higher on Today as the date gets closer.
          </DialogDescription>
        </DialogHeader>
        <InterviewForm interview={interview} onClose={onClose} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}
