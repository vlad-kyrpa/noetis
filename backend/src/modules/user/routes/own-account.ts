/** Names the account a request targets and the account that sent it. */
export interface IsOwnAccountParams {
  readonly principalUserId: string;
  readonly targetUserId: string;
}

/**
 * Tells whether a request targets the caller's own account. Account routes act on that account
 * only; every other id is answered like an unknown one, so ids cannot be probed.
 */
export const isOwnAccount = ({ principalUserId, targetUserId }: IsOwnAccountParams): boolean =>
  principalUserId === targetUserId;
