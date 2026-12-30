"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ErrorText } from "@/components/ErrorText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { approveUser, getCurrentUser, listUsers, rejectUser, User } from "@/lib/api";

const STATUS_LABELS = { pending: "Waiting", approved: "Approved", rejected: "Rejected" };

function UserCard({ user, isCurrentUser }: { user: User; isCurrentUser: boolean }) {
  const queryClient = useQueryClient();
  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ["users"] });
  const approve = useMutation({ mutationFn: () => approveUser(user.id), onSuccess: refreshUsers });
  const reject = useMutation({ mutationFn: () => rejectUser(user.id), onSuccess: refreshUsers });
  const isSaving = approve.isPending || reject.isPending;

  return (
    <Card className="gap-2 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{user.email}</p>
          <p className="text-sm text-muted-foreground">
            Signed up {new Date(user.created_at).toLocaleDateString()}
          </p>
        </div>
        <Badge variant={user.status === "pending" ? "default" : "secondary"}>
          {STATUS_LABELS[user.status]}
        </Badge>
        {isCurrentUser && <span className="text-sm text-muted-foreground">You</span>}
        {user.status !== "approved" && (
          <Button size="sm" disabled={isSaving} onClick={() => approve.mutate()}>
            Approve
          </Button>
        )}
        {user.status !== "rejected" && !isCurrentUser && (
          <Button
            size="sm"
            variant="outline"
            disabled={isSaving}
            onClick={() => reject.mutate()}
          >
            Reject
          </Button>
        )}
      </div>
      <ErrorText message={approve.error?.message ?? reject.error?.message} />
    </Card>
  );
}

export default function UsersPage() {
  const users = useQuery({ queryKey: ["users"], queryFn: listUsers });
  const currentUser = useQuery({ queryKey: ["current-user"], queryFn: getCurrentUser });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="text-sm text-muted-foreground">
          Only approved accounts can log in. Rejecting one logs it out at once and keeps its data.
        </p>
      </div>
      {users.isPending && <p className="text-muted-foreground">Loading users...</p>}
      <ErrorText message={users.error?.message} />
      {users.data?.map((user) => (
        <UserCard key={user.id} user={user} isCurrentUser={user.id === currentUser.data?.id} />
      ))}
    </div>
  );
}
