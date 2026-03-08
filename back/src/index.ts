"use strict";

import dotenv from "dotenv";
import express from "express";
import { type Request, type Response } from "express";
import http from "http";
import { createTwilioConfigFromEnv, generateVideoToken } from "./twilio.ts";

dotenv.config();

// Load and validate Twilio configuration
let twilioConfig;
try {
  twilioConfig = createTwilioConfigFromEnv();
  console.log("✓ Twilio credentials loaded successfully");
} catch (error) {
  console.error("✗ Failed to load Twilio credentials:");
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

const app = express();

// Enable CORS
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept",
  );
  next();
});

app.get("/token", (request: Request, response: Response) => {
  const { username, room } = request.query;

  // Validate required parameters
  if (!username || !room) {
    return response.status(400).json({
      error: "Missing required parameters: username and room are required",
    });
  }

  console.log("Token request:", { username, room });

  try {
    const token = generateVideoToken(twilioConfig, {
      identity: username as string,
      roomName: room as string,
    });

    console.log("✓ Token generated for user:", username);
    response.send(token);
  } catch (error) {
    console.error("✗ Token generation failed:", error);
    response.status(500).json({
      error: "Failed to generate access token",
    });
  }
});

const server = http.createServer(app);
const port = parseInt(process.env.PORT || "3000", 10);
const hostname = "0.0.0.0"; // Listen on all network interfaces
server.listen(port, hostname, () => {
  console.log(`Express server running on ${hostname}:${port}`);
  console.log(`Local: http://localhost:${port}`);
  console.log(`Network: http://192.168.1.18:${port}`);
});
