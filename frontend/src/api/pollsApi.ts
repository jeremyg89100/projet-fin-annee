
import { apiRequest } from "./client";

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface Poll {
  id: string;
  title: string;
  description: string;
  options: PollOption[];
  participantsCount: number;
  closesAt: string | null;
  status: "active" | "closed";
  userVote: string | null;
  resultsVisible: boolean;
}

export interface CreatePollData {
  title: string;
  description: string;
  options: string[];
  closesAt?: string | null;
}

export function getPolls(): Promise<Poll[]> {
  return apiRequest<Poll[]>("/polls");
}

export function getPoll(pollId: string): Promise<Poll> {
  return apiRequest<Poll>(
    `/polls/${encodeURIComponent(pollId)}`,
  );
}

export function createPoll(
  data: CreatePollData,
): Promise<Poll> {
  return apiRequest<Poll>("/polls", {
    method: "POST",
    body: data,
  });
}

export function votePoll(
  pollId: string,
  optionId: string,
): Promise<Poll> {
  return apiRequest<Poll>(
    `/polls/${encodeURIComponent(pollId)}/vote`,
    {
      method: "POST",
      body: { optionId },
    },
  );
}
