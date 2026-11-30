export interface DeliverUnlessAbortedParams<Value> {
  // Receives the settled value; typically a state setter.
  readonly deliver: (value: Value) => void;
  readonly pending: Promise<Value>;
  // Aborted by the effect cleanup once a newer request replaced this one.
  readonly signal: AbortSignal;
}

/**
 * Waits for a request and hands its value over only if the requesting effect is still current,
 * so a slow, outdated response can never overwrite a newer one.
 * Side effects: calls `deliver`, which usually sets React state.
 */
export const deliverUnlessAborted = async <Value>({
  deliver,
  pending,
  signal,
}: DeliverUnlessAbortedParams<Value>): Promise<void> => {
  const value = await pending;

  if (!signal.aborted) {
    deliver(value);
  }
};
