import twilio from "twilio";

const { jwt } = twilio;
const { AccessToken } = jwt;
const VideoGrant = AccessToken.VideoGrant;

// Maximum session duration in seconds (4 hours)
const MAX_ALLOWED_SESSION_DURATION = 14400;

/**
 * Configuration for Twilio credentials
 */
export interface TwilioConfig {
  accountSid: string;
  apiKey: string;
  apiSecret: string;
}

/**
 * Options for generating a video access token
 */
export interface VideoTokenOptions {
  /** User identity (display name) */
  identity: string;
  /** Room name to join */
  roomName: string;
  /** Optional TTL in seconds (defaults to MAX_ALLOWED_SESSION_DURATION) */
  ttl?: number;
}

/**
 * Generates a Twilio Video access token for a user to join a room
 *
 * @param config - Twilio account credentials
 * @param options - Token generation options (identity, room name, ttl)
 * @returns JWT token string
 *
 * @example
 * ```ts
 * const token = generateVideoToken(
 *   { accountSid, apiKey, apiSecret },
 *   { identity: "John Doe", roomName: "my-room" }
 * );
 * ```
 */
export function generateVideoToken(
  config: TwilioConfig,
  options: VideoTokenOptions,
): string {
  const { accountSid, apiKey, apiSecret } = config;
  const { identity, roomName, ttl = MAX_ALLOWED_SESSION_DURATION } = options;

  // Create an access token with the user's identity
  const token = new AccessToken(accountSid, apiKey, apiSecret, {
    ttl,
    identity,
  });

  // Create a video grant for the specified room
  const grant = new VideoGrant({
    room: roomName,
  });

  // Add the grant to the token
  token.addGrant(grant);

  // Return the serialized JWT
  return token.toJwt();
}

/**
 * Creates a Twilio config object from environment variables
 *
 * @throws Error if any required environment variable is missing
 */
export function createTwilioConfigFromEnv(): TwilioConfig {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKey = process.env.TWILIO_API_KEY;
  const apiSecret = process.env.TWILIO_API_SECRET;

  if (!accountSid || !apiKey || !apiSecret) {
    const missing = [];
    if (!accountSid) missing.push("TWILIO_ACCOUNT_SID");
    if (!apiKey) missing.push("TWILIO_API_KEY");
    if (!apiSecret) missing.push("TWILIO_API_SECRET");
    throw new Error(
      `Missing required Twilio environment variables: ${missing.join(", ")}`,
    );
  }

  return {
    accountSid,
    apiKey,
    apiSecret,
  };
}
