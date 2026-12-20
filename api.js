const YOUTUBE_API_KEYS = [
    "AIzaSyDLoGGd9slnoxhKzx1BBPXI9ijnBnn2MDI",
    "AIzaSyDdi6PbHe80cHlolrQ7mAX4ib-3LweKkw4"
];

let currentKeyIndex = 0;

const exhaustedKeys = new Map();

const KEY_SWITCH_REASONS = new Set([
    "quotaExceeded",
    "dailyLimitExceeded",
    "keyInvalid",
    "ipRefererBlocked",
    "accessNotConfigured",
    "forbidden"
]);

function pacificDay() {
    return new Date().toLocaleDateString("en-CA", {
        timeZone: "America/Los_Angeles"
    });
}

function refreshExhaustedKeys() {
    const today = pacificDay();
    for (const [key, day] of exhaustedKeys) {
        if (day !== today) exhaustedKeys.delete(key);
    }
}

function getYouTubeApiKey() {
    return YOUTUBE_API_KEYS[currentKeyIndex];
}

function switchYouTubeApiKey() {
    refreshExhaustedKeys();
    exhaustedKeys.set(getYouTubeApiKey(), pacificDay());

    for (let step = 1; step < YOUTUBE_API_KEYS.length; step++) {
        const i = (currentKeyIndex + step) % YOUTUBE_API_KEYS.length;
        if (!exhaustedKeys.has(YOUTUBE_API_KEYS[i])) {
            currentKeyIndex = i;
            console.log(`Switching to backup YouTube API key #${i + 1}.`);
            return true;
        }
    }

    console.error("All YouTube API keys have reached their quota.");
    return false;
}

async function youtubeRequest(url, params = {}) {
    const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
    );

    refreshExhaustedKeys();

    const maxAttempts = Math.max(1, YOUTUBE_API_KEYS.length);

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const requestParams = new URLSearchParams({
            ...cleanParams,
            key: getYouTubeApiKey()
        });

        let response, data;

        try {
            response = await fetch(`${url}?${requestParams.toString()}`);
            data = await response.json();
        } catch (networkError) {
            throw new Error(
                "Could not reach the YouTube API: " + networkError.message
            );
        }

        if (response.ok) {
            return data;
        }

        const reason = data?.error?.errors?.[0]?.reason;

        if (KEY_SWITCH_REASONS.has(reason) && switchYouTubeApiKey()) {
            continue;
        }

        const error = new Error(
            data?.error?.message || "YouTube API request failed."
        );
        error.reason = reason;
        error.status = response.status;
        throw error;
    }

    const error = new Error("All YouTube API keys have reached their quota.");
    error.reason = "quotaExceeded";
    throw error;
}

async function youtubeSearch(query, extraParams = {}) {
    return youtubeRequest("https://www.googleapis.com/youtube/v3/search", {
        part: "snippet",
        q: query,
        type: "video",
        videoEmbeddable: "true",
        maxResults: "5",
        ...extraParams
    });
}
