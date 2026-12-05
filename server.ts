import express from "express";
import fs from "fs/promises";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { validateMetadata } from "./src/utils/metadata";

dotenv.config();

let aiClient: GoogleGenAI | null = null;
let cachedApiKey = "";

function getGenAI(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set. Please configure it in Settings > Secrets.");
  }
  if (!aiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

interface ParsedApiError {
  httpStatus: number;
  apiStatus?: string;
  message: string;
}

function parseGeminiError(error: unknown): ParsedApiError {
  const rawMessage = error instanceof Error ? error.message : String(error || "Internal Server Error");
  const statusProp = (error as { status?: number; code?: number })?.status ?? (error as { code?: number })?.code;
  let httpStatus = typeof statusProp === "number" && statusProp >= 400 && statusProp < 600 ? statusProp : 500;
  let apiStatus: string | undefined;

  const jsonMatch = rawMessage.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      const errObj = parsed?.error || parsed;
      if (typeof errObj?.code === "number" && errObj.code >= 400 && errObj.code < 600) {
        httpStatus = errObj.code;
      }
      if (typeof errObj?.status === "string") {
        apiStatus = errObj.status;
      }
    } catch {
      // Ignore JSON parse fallback
    }
  }

  if (rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    httpStatus = 429;
    apiStatus = apiStatus || "RESOURCE_EXHAUSTED";
  } else if (rawMessage.includes("403") || rawMessage.includes("PERMISSION_DENIED")) {
    httpStatus = 403;
    apiStatus = apiStatus || "PERMISSION_DENIED";
  } else if (rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("400")) {
    httpStatus = 400;
    apiStatus = apiStatus || "INVALID_ARGUMENT";
  } else if (rawMessage.includes("404") || rawMessage.includes("NOT_FOUND")) {
    httpStatus = 404;
    apiStatus = apiStatus || "NOT_FOUND";
  }

  return { httpStatus, apiStatus, message: rawMessage };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface PlaceExtraction {
  name: string;
  lat: number;
  lng: number;
  address: string;
  category: string;
  rating?: number;
  reviewCount?: number;
  priceLevel?: string;
  hours?: string;
  highlight?: string;
  mapsUrl?: string;
  website?: string;
}

interface RouteExtraction {
  title: string;
  distance?: string;
  duration?: string;
  mode?: "WALK" | "DRIVE" | "TRANSIT" | "BICYCLE";
  waypoints: { name: string; lat: number; lng: number; stepDescription?: string }[];
  instructions?: string[];
}

function extractStructuredData(rawText: string): {
  cleanText: string;
  places: PlaceExtraction[];
  route: RouteExtraction | null;
} {
  let cleanText = rawText;
  let places: PlaceExtraction[] = [];
  let route: RouteExtraction | null = null;

  // Extract ```json:places ... ``` or ```json_places ... ``` or ```places ... ```
  const placesRegex = /```(?:json:places|json_places|places)\s*([\s\S]*?)\s*```/i;
  const placesMatch = rawText.match(placesRegex);
  if (placesMatch && placesMatch[1]) {
    try {
      const parsed = JSON.parse(placesMatch[1]);
      if (Array.isArray(parsed)) {
        places = parsed;
      } else if (parsed && Array.isArray(parsed.places)) {
        places = parsed.places;
      }
      cleanText = cleanText.replace(placesRegex, "").trim();
    } catch (err) {
      console.warn("Could not parse structured places JSON:", err);
    }
  }

  // Extract ```json:route ... ``` or ```route ... ```
  const routeRegex = /```(?:json:route|json_route|route)\s*([\s\S]*?)\s*```/i;
  const routeMatch = rawText.match(routeRegex);
  if (routeMatch && routeMatch[1]) {
    try {
      const parsedRoute = JSON.parse(routeMatch[1]);
      if (parsedRoute && typeof parsedRoute === "object") {
        route = parsedRoute;
      }
      cleanText = cleanText.replace(routeRegex, "").trim();
    } catch (err) {
      console.warn("Could not parse structured route JSON:", err);
    }
  }

  return { cleanText, places, route };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "5mb" }));

  // API Config endpoint
  app.get("/api/config", (_req, res) => {
    const mapsKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      "";
    res.json({
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      mapsKey,
    });
  });

  // Server-side Metadata validation endpoint
  app.get("/api/metadata", async (req, res) => {
    const source = req.query.source === "module" ? "module" : "portal";
    const relativePath =
      source === "module"
        ? path.join("public", "assets", "aistudio", "METADATA_120fbe4b.json")
        : path.join("public", "METADATA.json");
    const fallbackDistPath =
      source === "module"
        ? path.join("dist", "assets", "aistudio", "METADATA_120fbe4b.json")
        : path.join("dist", "METADATA.json");

    try {
      const candidatePaths = [
        path.join(process.cwd(), relativePath),
        path.join(process.cwd(), fallbackDistPath),
      ];

      let rawContent: string | null = null;
      for (const filePath of candidatePaths) {
        try {
          rawContent = await fs.readFile(filePath, "utf-8");
          break;
        } catch {
          // Try next path
        }
      }

      if (rawContent === null) {
        return res.status(404).json({
          error: `Fichier de métadonnées introuvable (${relativePath}).`,
        });
      }

      const parsed: unknown = JSON.parse(rawContent);
      const validated = validateMetadata(parsed);
      res.setHeader("Cache-Control", "no-store");
      return res.json(validated);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur de validation des métadonnées.";
      return res.status(422).json({ error: message });
    }
  });

  // Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const {
        message,
        history = [],
        modelChoice = "gemini-4-hydrogen",
        role = "local_guide",
        mapContext = null,
      } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const ai = getGenAI();

      const roleDescriptions: Record<string, string> = {
        local_guide:
          "You are an expert Local City Guide and Urban Explorer with real-time knowledge of neighborhoods, local secrets, ratings, and Google Maps places.",
        travel_planner:
          "You are an elite Travel & Itinerary Architect specializing in curated schedules, must-see sights, realistic travel times, and geographically logical routing.",
        route_navigator:
          "You are a Spatial Routing & Transit Specialist who helps users find optimal paths, walking tours, driving shortcuts, transit connections, and distance estimates.",
        foodie_critic:
          "You are a Michelin-grade Food & Culinary Connoisseur with up-to-date insight into authentic eateries, cafes, dietary options, reservation tips, and signature dishes.",
      };

      const baseRolePrompt = roleDescriptions[role] || roleDescriptions.local_guide;

      let mapContextPrompt = "";
      if (mapContext && typeof mapContext.lat === "number" && typeof mapContext.lng === "number") {
        mapContextPrompt = `\n[CURRENT MAP VIEWPORT]: The user is currently viewing map coordinates Lat: ${mapContext.lat.toFixed(5)}, Lng: ${mapContext.lng.toFixed(5)} (Zoom level: ${mapContext.zoom || 13}${mapContext.cityName ? `, near ${mapContext.cityName}` : ""}). Prioritize places within or relevant to this visible area when appropriate.`;
      }

      const systemInstruction = `${baseRolePrompt}${mapContextPrompt}

CORE DIRECTIVES:
1. Provide accurate, real-world, grounded location information using Google Search & Google Maps data (exact addresses, opening hours, verified ratings, price ranges, and standout highlights).
2. Maintain natural conversational formatting in clear Markdown with bold place names, bulleted summaries, and engaging insights.
3. STRUCTURED DATA REQUIREMENT:
Whenever you recommend, mention, or describe specific real-world venues, landmarks, restaurants, cafes, hotels, or points of interest, you MUST append a JSON code block at the very end of your response with the exact coordinates (latitude and longitude) and details, using this exact delimiter:
\`\`\`json:places
[
  {
    "name": "Exact Name",
    "lat": 48.8584,
    "lng": 2.2945,
    "address": "Full Street Address, City",
    "category": "sight" | "restaurant" | "cafe" | "hotel" | "park" | "museum" | "transit" | "shopping" | "other",
    "rating": 4.7,
    "reviewCount": 12400,
    "priceLevel": "$$",
    "hours": "Open 9:00 AM - 11:45 PM",
    "highlight": "Short 1-sentence distinguishing feature or specialty",
    "mapsUrl": "https://www.google.com/maps/search/?api=1&query=..."
  }
]
\`\`\`
4. ROUTE DATA REQUIREMENT (If user asks for a tour, walk, itinerary, or route between points):
Provide a \`\`\`json:route\`\`\` block at the end with waypoints in chronological sequence:
\`\`\`json:route
{
  "title": "Historic Marais Walking Tour",
  "distance": "2.4 km",
  "duration": "35 mins walk",
  "mode": "WALK",
  "waypoints": [
    { "name": "Place des Vosges", "lat": 48.8554, "lng": 2.3658, "stepDescription": "Start at the central fountain square" },
    { "name": "Musée Carnavalet", "lat": 48.8572, "lng": 2.3625, "stepDescription": "Walk 400m northwest along Rue des Francs-Bourgeois" }
  ],
  "instructions": ["Step 1...", "Step 2..."]
}
\`\`\`
Ensure all coordinates are realistic and correspond to real-world locations. Never fabricate fictitious lat/lng numbers.`;

      const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
      for (const item of history) {
        if (item.text && (item.role === "user" || item.role === "model")) {
          contents.push({
            role: item.role,
            parts: [{ text: item.text }],
          });
        }
      }
      contents.push({
        role: "user",
        parts: [{ text: message }],
      });

      const validModels: Record<string, string> = {
        "gemini-4-hydrogen": "gemini-4-hydrogen",
        "gemini-3.1-flash-lite": "gemini-3.1-flash-lite",
      };
      const primaryModel = validModels[modelChoice] || "gemini-4-hydrogen";
      const candidateModels =
        primaryModel === "gemini-3.1-flash-lite"
          ? ["gemini-3.1-flash-lite"]
          : ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let modelUsed = primaryModel;
      let searchGrounded = true;
      let lastError: unknown = null;

      for (const candidateModel of candidateModels) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            response = await ai.models.generateContent({
              model: candidateModel,
              contents,
              config: {
                systemInstruction,
                tools: [{ googleSearch: {} }],
              },
            });
            modelUsed = candidateModel;
            searchGrounded = true;
            break;
          } catch (err) {
            lastError = err;
            const parsedErr = parseGeminiError(err);
            const isRetryable = parsedErr.httpStatus === 429 || parsedErr.httpStatus === 503 || parsedErr.httpStatus === 500;
            if (isRetryable && attempt === 0) {
              await sleep(1000);
              continue;
            }
            break;
          }
        }
        if (response) break;
        const parsedErr = parseGeminiError(lastError);
        if (parsedErr.httpStatus !== 429 && parsedErr.httpStatus !== 404) {
          break;
        }
      }

      // If Google Search Grounding quota/tool caused 429, attempt standard Gemini generation once
      if (!response && parseGeminiError(lastError).httpStatus === 429) {
        try {
          response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents,
            config: {
              systemInstruction,
            },
          });
          modelUsed = "gemini-3.1-flash-lite";
          searchGrounded = false;
        } catch (fallbackErr) {
          lastError = fallbackErr;
        }
      }

      if (!response) {
        throw lastError || new Error("Failed to generate response from Gemini API");
      }

      const rawResponseText = response.text || "";
      const { cleanText, places, route } = extractStructuredData(rawResponseText);

      const sources: { title: string; url: string }[] = [];
      const candidate = response.candidates?.[0];
      const groundingChunks = (
        candidate as unknown as {
          groundingMetadata?: { groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> };
        }
      )?.groundingMetadata?.groundingChunks;
      if (Array.isArray(groundingChunks)) {
        for (const chunk of groundingChunks) {
          if (chunk.web?.uri) {
            sources.push({
              title: chunk.web.title || new URL(chunk.web.uri).hostname,
              url: chunk.web.uri,
            });
          }
        }
      }

      const uniqueSources = sources.filter(
        (src, idx, self) => idx === self.findIndex((s) => s.url === src.url)
      );

      res.json({
        text: cleanText,
        places,
        route,
        sources: uniqueSources,
        modelUsed,
        searchGrounded,
      });
    } catch (error: unknown) {
      const parsed = parseGeminiError(error);
      let clientMessage = parsed.message;

      if (parsed.httpStatus === 429) {
        console.warn("Chat API quota/rate limit (429):", parsed.apiStatus || "RESOURCE_EXHAUSTED", parsed.message);
        clientMessage =
          "Gemini API quota or rate limit exceeded (429 RESOURCE_EXHAUSTED). Wait a moment and retry, or select a billing-enabled API key in Settings > Secrets to increase your quota.";
      } else if (parsed.httpStatus === 403 || parsed.httpStatus === 400) {
        console.warn("Chat API key/request error:", parsed.httpStatus, parsed.apiStatus);
        clientMessage =
          "Gemini API key is invalid or unauthorized. Please check or select a valid API key in the Settings > Secrets panel.";
      } else if (parsed.httpStatus === 404) {
        console.warn("Chat API model not found (404):", parsed.message);
        clientMessage =
          "Requested Gemini model is unavailable. Please switch models or try again.";
      } else if (parsed.message.includes("GEMINI_API_KEY")) {
        console.warn("Missing GEMINI_API_KEY environment variable.");
        return res.status(503).json({ error: parsed.message, code: 503 });
      } else {
        console.error("Chat API Error:", error);
      }

      res.status(parsed.httpStatus).json({
        error: clientMessage,
        code: parsed.httpStatus,
        status: parsed.apiStatus,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Map Chatbot server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
