import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

let cachedAccessToken;
let accessTokenExpiresAt = 0;

async function fetchYoutube(url, options, operation) {
  try {
    return await fetch(url, options);
  } catch (error) {
    console.error(`YouTube ${operation} request failed`, { message: error.message });
    throw new AppError(`YouTube ${operation} request failed`, 502);
  }
}

async function readJson(response, operation) {
  try {
    return await response.json();
  } catch (error) {
    console.error(`YouTube ${operation} returned an invalid response`, {
      status: response.status,
      message: error.message,
    });
    return {};
  }
}

export function isMysterySpellConfigured() {
  const { clientId, clientSecret, refreshToken, playlistId } = env.youtube;
  return Boolean(env.mysterySpellHash && clientId && clientSecret && refreshToken && playlistId);
}

async function getAccessToken() {
  if (cachedAccessToken && Date.now() < accessTokenExpiresAt) return cachedAccessToken;

  const response = await fetchYoutube("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.youtube.clientId,
      client_secret: env.youtube.clientSecret,
      refresh_token: env.youtube.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const payload = await readJson(response, "OAuth token refresh");
  if (!response.ok || !payload.access_token) {
    console.error("YouTube OAuth token refresh failed", { status: response.status, error: payload.error });
    throw new AppError("Could not authenticate with YouTube", 502);
  }

  cachedAccessToken = payload.access_token;
  accessTokenExpiresAt = Date.now() + Math.max(0, payload.expires_in - 60) * 1000;
  return cachedAccessToken;
}

async function getMysteryPlaylistVideos(accessToken) {
  const videos = new Map();
  let pageToken;

  do {
    const params = new URLSearchParams({
      part: "snippet,contentDetails",
      maxResults: "50",
      playlistId: env.youtube.playlistId,
      fields: "nextPageToken,items(contentDetails/videoId,snippet(title,thumbnails(default/url,medium/url)))",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const response = await fetchYoutube(
      `https://www.googleapis.com/youtube/v3/playlistItems?${params}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
      "playlist lookup",
    );
    const payload = await readJson(response, "playlist lookup");
    if (!response.ok) {
      console.error("YouTube playlist lookup failed", {
        status: response.status,
        error: payload.error?.message,
      });
      throw new AppError("Could not retrieve videos from the configured YouTube playlist", 502);
    }

    for (const item of payload.items || []) {
      const videoId = item.contentDetails?.videoId;
      if (videoId && !videos.has(videoId)) {
        videos.set(videoId, {
          id: videoId,
          title: item.snippet?.title || "Untitled video",
          thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || "",
        });
      }
    }
    pageToken = payload.nextPageToken;
  } while (pageToken);

  if (videos.size === 0) {
    throw new AppError("The configured YouTube playlist has no videos to update", 422);
  }
  return [...videos.values()];
}

export async function setMysteryVideosPrivacy(privacyStatus) {
  if (!["private", "unlisted"].includes(privacyStatus)) {
    throw new AppError("Invalid YouTube privacy status", 400);
  }

  const accessToken = await getAccessToken();
  const videos = await getMysteryPlaylistVideos(accessToken);
  for (let index = 0; index < videos.length; index += 5) {
    await Promise.all(
      videos.slice(index, index + 5).map(async ({ id: videoId }) => {
        const response = await fetchYoutube(
          "https://www.googleapis.com/youtube/v3/videos?part=status",
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ id: videoId, status: { privacyStatus, embeddable: true } }),
          },
          "video privacy update",
        );
        // if (!response.ok) {
        //   // const payload = await readJson(response, "video privacy update");
        //   // console.error("YouTube video privacy update failed", {
        //   //   videoId,
        //   //   privacyStatus,
        //   //   status: response.status,
        //   //   error: payload.error?.message,
        //   // });
        //   // throw new AppError(`Could not set YouTube video ${videoId} to ${privacyStatus}`, 502);
        // }
        if (!response.ok) {
          console.error("YouTube playlist lookup failed", {
            status: response.status,
            statusText: response.statusText,
            error: payload.error,
          });

          throw new AppError(`YouTube playlist lookup failed: ${payload.error?.message || response.statusText}`, 502);
        }
      }),
    );
  }
  return videos;
}
