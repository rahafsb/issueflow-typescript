import { User } from '../users/entities/user.entity';
import { Comment } from './entities/comment.entity';

export interface MentionedUserResponse {
  id: number;
  username: string;
  fullName: string;
}

export interface CommentResponse {
  id: number;
  ticketId: number;
  authorId: number;
  content: string;
  mentionedUsers: MentionedUserResponse[];
  version: number;
}

export function toMentionedUserResponse(user: User): MentionedUserResponse {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
  };
}

export function toCommentResponse(comment: Comment): CommentResponse {
  const mentionedUsers = (comment.mentions ?? [])
    .map((mention) => mention.user)
    .filter((user): user is User => user != null)
    .map(toMentionedUserResponse);

  return {
    id: comment.id,
    ticketId: comment.ticketId,
    authorId: comment.authorId,
    content: comment.content,
    mentionedUsers,
    version: comment.version,
  };
}
