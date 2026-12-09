
import { apiRequest } from "./client";

export interface PollOption {
  id: string;
  label: string;
  votesCount: number;
}

export type PollStatus = "OPEN" | "CLOSED";

export interface Poll {
  id: string;
  title: string;
  description: string | null;
  status: PollStatus;
  closesAt: string | null;
  remainingMs: number | null;
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  totalVotes: number;
  hasVoted: boolean;
  myOptionId: string | null;
  options: PollOption[];
}

export interface CreatePollData {
  title: string;
  description?: string;
  options: string[];
  closesAt?: string | null;
}

export interface UpdatePollDurationData {
  closesAt?: string | null;
  addMinutes?: number;
}

interface PollResponse {
  poll: Poll;
}

interface PollListResponse {
  polls: Poll[];
  serverTime: string;
}

export async function getPolls(): Promise<Poll[]> {
  const response = await apiRequest<PollListResponse>("/polls");
  return response.polls;
}

export async function getPoll(pollId: string): Promise<Poll> {
  const response = await apiRequest<PollResponse>(
    `/polls/${encodeURIComponent(pollId)}`
  );
  return response.poll;
}

export async function createPoll(data: CreatePollData): Promise<Poll> {
  const response = await apiRequest<PollResponse>("/polls", {
    method: "POST",
    body: data,
  });
  return response.poll;
}

export async function votePoll(
  pollId: string,
  optionId: string
): Promise<Poll> {
  const response = await apiRequest<PollResponse>(
    `/polls/${encodeURIComponent(pollId)}/vote`,
    {
      method: "POST",
      body: { optionId },
    }
  );
  return response.poll;
}

export async function updatePollDuration(
  pollId: string,
  data: UpdatePollDurationData
): Promise<Poll> {
  const response = await apiRequest<PollResponse>(
    `/polls/${encodeURIComponent(pollId)}/duration`,
    {
      method: "PATCH",
      body: data,
    }
  );
  return response.poll;
}

export async function closePoll(pollId: string): Promise<Poll> {
  const response = await apiRequest<PollResponse>(
    `/polls/${encodeURIComponent(pollId)}/close`,
    {
      method: "PATCH",
    }
  );
  return response.poll;
}
