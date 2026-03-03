import { ChatMessage } from '@time-tracking-app/database';

export type EmitMessage = ChatMessage & {
  isComplete: boolean;
};
